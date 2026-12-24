import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createSubmission, feedbackRequest, saveReceipt, readReceipt, validQueryToken, progressStages, submissionUncertain, receiptTrackingLink, sourceForFeedback } from '../assets/js/feedback-api.js';
import { withDataSource } from '../assets/js/navigation-context.js';
import { remoteFeedbackStrings } from '../assets/js/remote-feedback-strings.js';

test('submission credentials use independent secure bytes and immutable request identity', () => {
  const first = createSubmission({ title: 'A' }, 'demo', 'en', webcrypto);
  const second = createSubmission({ title: 'A' }, 'demo', 'en', webcrypto);
  assert.ok(validQueryToken(first.queryToken));
  assert.notEqual(first.queryToken, second.queryToken);
  assert.notEqual(first.requestId, second.requestId);
  assert.ok(Object.isFrozen(first));
});

test('ambiguous network retry sends exactly the same credentials and payload', async () => {
  const submission = createSubmission({ title: 'A' }, 'official', 'zh-Hans', webcrypto);
  const bodies = [];
  const fetcher = async (path, options) => {
    assert.equal(path, '/api/feedback');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['X-MutiaLine-Request'], '1');
    assert.equal(options.credentials, 'same-origin');
    bodies.push(options.body);
    if (bodies.length === 1) throw new TypeError('Network lost after server received request');
    return Response.json({ ok: true, id: 'FB-20261023-12345678', record: { id: 'FB-20261023-12345678' } });
  };
  assert.deepEqual(await feedbackRequest('/api/feedback', submission, { fetcher }), { ok: false, error: 'network', ambiguous: true });
  assert.equal((await feedbackRequest('/api/feedback', submission, { fetcher })).ok, true);
  assert.equal(bodies[0], bodies[1]);
});

test('transport distinguishes definitive validation and uncertain server responses', async () => {
  const checked = await feedbackRequest('/api/feedback', {}, { fetcher: async () => Response.json({ ok: false, error: 'validation', errors: { title: 'title' } }, { status: 400 }) });
  assert.equal(checked.ambiguous, false);
  assert.equal(checked.errors.title, 'title');
  const server = await feedbackRequest('/api/feedback', {}, { fetcher: async () => Response.json({ ok: false, error: 'unavailable' }, { status: 503 }) });
  assert.equal(server.ambiguous, true);
  const malformed = await feedbackRequest('/api/feedback', {}, { fetcher: async () => new Response('<html>Error</html>', { status: 502 }) });
  assert.equal(malformed.ambiguous, true);
  assert.equal(malformed.ok, false);
});

test('lost-response then rate-limited retry stays locked to the original submission until confirmed', async () => {
  const submission = createSubmission({ title: 'Original question' }, 'official', 'zh-Hans', webcrypto);
  const bodies = [];
  const fetcher = async (_path, options) => {
    bodies.push(options.body);
    if (bodies.length === 1) throw new TypeError('Response lost after commit');
    if (bodies.length === 2) return Response.json({ ok: false, error: 'rateLimited' }, { status: 429 });
    return Response.json({ ok: true, id: 'FB-20261023-12345678', record: { id: 'FB-20261023-12345678' } });
  };
  let uncertain = false;
  for (const expected of [true, true, false]) {
    const result = await feedbackRequest('/api/feedback', submission, { fetcher });
    uncertain = submissionUncertain(uncertain, result);
    assert.equal(uncertain, expected);
  }
  assert.equal(new Set(bodies).size, 1);
  assert.equal(submissionUncertain(false, { ok: false, error: 'validation', ambiguous: false }), false);
  assert.equal(submissionUncertain(true, { ok: false, error: 'csrf', ambiguous: false }), true);
});

test('storage failure tracking link includes ID and source but never the private credential', () => {
  const receipt = { id: 'FB-20261023-12345678', queryToken: 'a'.repeat(64), saved: false };
  assert.equal(saveReceipt(receipt.id, receipt.queryToken, 'official', { setItem() { throw new Error('blocked'); } }), false);
  for (const source of ['demo', 'official']) {
    const link = receiptTrackingLink(receipt, source);
    const url = new URL(link, 'https://mutialine.test');
    assert.equal(url.searchParams.get('id'), receipt.id);
    assert.equal(url.searchParams.get('source'), source);
    assert.deepEqual([...url.searchParams.keys()].sort(), ['id', 'source']);
    assert.equal(url.hash, '');
    assert.equal(link.includes(receipt.queryToken), false);
  }
});

test('server feedback restores source for cross-device receipt and map links without reinterpreting legacy records', () => {
  const values = new Map();
  const storage = { setItem: (key, value) => values.set(key, value), getItem: key => values.get(key) ?? null };
  const record = { id: 'FB-20261023-12345678', sourceType: 'remote', source: 'official', locationId: 'S31' };
  const source = sourceForFeedback(record, 'demo');
  assert.equal(source, 'official');
  assert.equal(saveReceipt(record.id, 'b'.repeat(64), source, storage), true);
  assert.equal(readReceipt(record.id, storage).source, 'official');
  const map = new URL(withDataSource('map.html', source, { station: record.locationId, view: 'streets' }), 'https://mutialine.test');
  assert.equal(map.searchParams.get('source'), 'official');
  assert.equal(map.searchParams.get('station'), 'S31');
  assert.equal(new URL(receiptTrackingLink(record, source), 'https://mutialine.test').searchParams.get('source'), 'official');
  assert.equal(sourceForFeedback({ ...record, source: 'demo' }, 'official'), 'demo');
  assert.equal(sourceForFeedback({ sourceType: 'local', source: 'official', schemaVersion: 2 }, 'demo'), 'demo');
  assert.equal(sourceForFeedback({ sourceType: 'sample', source: 'demo', schemaVersion: 1 }, 'official'), 'official');
  assert.equal(sourceForFeedback({ ...record, source: 'untrusted' }, 'official'), 'official');
});

test('only a confirmed server success is accepted', async () => {
  for (const body of [{ ok: true }, { ok: true, id: 'FB-20261023-12345678' }, { ok: false }]) {
    assert.equal((await feedbackRequest('/api/feedback', {}, { fetcher: async () => Response.json(body) })).ok, false);
  }
});

test('receipt stores only credentials, reports storage failures and rejects invalid tokens', () => {
  const records = new Map();
  const storage = { setItem: (key, value) => records.set(key, value), getItem: key => records.get(key) ?? null };
  const key = 'a'.repeat(64);
  assert.equal(saveReceipt('FB-20261023-12345678', key, 'demo', storage), true);
  assert.deepEqual(readReceipt('FB-20261023-12345678', storage), { id: 'FB-20261023-12345678', queryToken: key, source: 'demo' });
  assert.equal(readReceipt('FB-20261023-87654321', storage), null);
  assert.equal(saveReceipt('id', 'short', 'demo', storage), false);
  assert.equal(saveReceipt('id', key, 'demo', { setItem() { throw new Error('quota'); } }), false);
  assert.equal(saveReceipt('id', key, 'demo', { setItem() {}, getItem() { return null; } }), false);
});

test('resolved consultation never marks an omitted work stage as completed', () => {
  const record = { status: 'Resolved', history: [{ status: 'Submitted' }, { status: 'In Review' }, { status: 'In Review', publicReply: '<script>not markup</script>' }, { status: 'Resolved' }] };
  const stages = progressStages(record, ['Submitted', 'In Review', 'In Progress', 'Resolved']);
  assert.equal(stages[1].events.length, 2);
  assert.equal(stages[2].events.length, 0);
  assert.equal(stages[2].skipped, true);
  assert.equal(stages[3].current, true);
});

test('new feedback has one actual stage and three pending stages', () => {
  const stages = progressStages({ status: 'Submitted', history: [{ status: 'Submitted' }] }, ['Submitted', 'In Review', 'In Progress', 'Resolved']);
  assert.equal(stages.filter(stage => stage.events.length).length, 1);
  assert.equal(stages.filter(stage => stage.skipped).length, 0);
  assert.equal(stages.filter(stage => !stage.events.length).length, 3);
});

test('remote feedback UI has the same complete keys in all four languages', () => {
  const keys = Object.keys(remoteFeedbackStrings.en).sort();
  assert.deepEqual(Object.keys(remoteFeedbackStrings).sort(), ['en', 'ms', 'zh-Hans', 'zh-Hant'].sort());
  for (const [language, dictionary] of Object.entries(remoteFeedbackStrings)) {
    assert.deepEqual(Object.keys(dictionary).sort(), keys, language);
    assert.ok(Object.values(dictionary).every(value => typeof value === 'string' && value.trim()));
  }
});

test('legacy storage refusals suppress stale receipts until the same ID is explicitly saved',()=>{
  const id='FB-20261023-12345678', other='FB-20261023-87654321';
  const records=new Map();
  const storage={setItem:(k,v)=>records.set(k,v),getItem:k=>records.get(k)??null,removeItem:k=>records.delete(k)};
  const key='a'.repeat(64);
  saveReceipt(id,key,'demo',storage);
  for(const entry of [id,other]) storage.setItem('mutialine.forget.'+entry,'1');
  assert.equal(readReceipt(id,storage),null);
  assert.equal(saveReceipt(id,key,'demo',storage),true);
  assert.equal(readReceipt(id,storage).queryToken,key);
  assert.equal(storage.getItem('mutialine.forget.'+other),'1');
});
