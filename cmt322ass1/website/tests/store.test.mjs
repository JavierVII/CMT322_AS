import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFeedbackStore, validateFeedback, normalizeFeedbackId, isValidFeedbackId,
  isValidLocalRecord, codePointLength, currentStatus, FEEDBACK_KEY_PREFIX, STATUSES,
} from '../assets/js/feedback-store.js';
import { sampleFeedback, zones } from '../assets/js/data.js';
import { strings } from '../assets/js/feedback-strings.js';

const zoneIds = zones.map(zone => zone.id);
const validInput = () => ({
  category: 'complaint', title: '  A safer crossing  ', description: 'Please keep the walking route clearly marked.',
  zoneId: zoneIds[0], email: '', consent: true,
});
function memoryStorage() {
  const values = new Map();
  let writes = 0;
  return { values, get writes() { return writes; }, getItem: key => values.get(key) ?? null, setItem: (key, value) => { writes += 1; values.set(key, value); } };
}
function fixedCrypto(sequences = [[0, 1, 10, 255]]) {
  let calls = 0;
  return { get calls() { return calls; }, getRandomValues(bytes) { assert.equal(bytes.length, 4); bytes.set(sequences[Math.min(calls, sequences.length - 1)]); calls += 1; return bytes; } };
}
function setup(overrides = {}) {
  const storage = memoryStorage();
  const crypto = fixedCrypto();
  const options = { storage, crypto, zoneIds, samples: sampleFeedback, now: () => new Date('2026-10-14T16:15:30.123Z'), ...overrides };
  return { storage: options.storage, crypto: options.crypto, store: createFeedbackStore(options) };
}

test('Unicode code points and trimmed 19/20/2000/2001 boundaries', () => {
  assert.equal(codePointLength('😀中A'), 3);
  for (const [length, expected] of [[19, false], [20, true], [2000, true], [2001, false]]) {
    assert.equal(validateFeedback({ ...validInput(), description: `  ${'😀'.repeat(length)}  ` }, zoneIds).valid, expected);
  }
  assert.equal(validateFeedback({ ...validInput(), title: '😀'.repeat(100) }, zoneIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), title: '😀'.repeat(101) }, zoneIds).valid, false);
  assert.equal(validateFeedback({ ...validInput(), title: '  ' }, zoneIds).valid, false);
});

test('required fields, stable enums, consent and email length/format are validated independently', () => {
  const checked = validateFeedback({ category: 'Aduan', title: '', description: 'short', zoneId: 'Z99', email: 'no@@example.com', consent: false }, zoneIds);
  assert.deepEqual(Object.keys(checked.errors), ['category', 'title', 'description', 'zoneId', 'email', 'consent']);
  assert.equal(validateFeedback({ ...validInput(), consent: 'true' }, zoneIds).valid, false);
  assert.equal(validateFeedback({ ...validInput(), email: ' a@b.co ' }, zoneIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), email: `${'a'.repeat(249)}@b.co` }, zoneIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), email: `${'a'.repeat(250)}@b.co` }, zoneIds).valid, false);
});

test('email domain boundaries reject malformed input without storing a record', () => {
  for (const email of ['person@invalid..example', 'person@.example.com', 'person@example.com.', 'person@-example.com', 'person@example-.com', 'person@exam_ple.com', 'person@' + 'a'.repeat(64) + '.com', 'person name@example.com', 'person@example']) {
    const { store, storage } = setup();
    assert.equal(validateFeedback({ ...validInput(), email }, zoneIds).errors.email, 'email', email);
    assert.equal(store.submit({ ...validInput(), email }).ok, false, email);
    assert.equal(storage.writes, 0, email);
  }
  for (const email of ['', 'person+updates@example.com.my', "o'brien@example.com", 'person@sub-domain.example', ' PERSON@EXAMPLE.COM ']) {
    assert.equal(validateFeedback({ ...validInput(), email }, zoneIds).valid, true, email);
  }
});

test('ID normalization and valid calendar dates include correct leap year behavior', () => {
  assert.equal(normalizeFeedbackId('  fb-20261012-a1b2c3d4 \n'), 'FB-20261012-A1B2C3D4');
  for (const id of ['FB-20240229-AABBCCDD', 'FB-20000229-00000000', 'FB-20261015-12345678']) assert.equal(isValidFeedbackId(id), true, id);
  for (const id of ['FB-20260229-AABBCCDD', 'FB-19000229-AABBCCDD', 'FB-20260431-AABBCCDD', 'FB-20260001-AABBCCDD', 'FB-20261301-AABBCCDD', 'FB-00000101-AABBCCDD', 'FB-20261015-AABBCCDG', 'FB-20261015-AABBCCD', 'fb-20261015-aabbccdd']) assert.equal(isValidFeedbackId(id), false, id);
});

test('successful save uses Kuala Lumpur day, four random bytes and one independent schema-v1 key', () => {
  const { store, storage, crypto } = setup();
  const result = store.submit(validInput());
  assert.equal(result.ok, true);
  assert.equal(result.id, 'FB-20261015-00010AFF');
  assert.equal(crypto.calls, 1);
  assert.equal(storage.writes, 1);
  assert.equal(storage.values.size, 1);
  assert.deepEqual(JSON.parse(storage.getItem(FEEDBACK_KEY_PREFIX + result.id)), result.record);
  assert.equal(result.record.schemaVersion, 1);
  assert.equal(result.record.title, 'A safer crossing');
  assert.equal(result.record.email, null);
  assert.equal(result.record.submittedAt, '2026-10-14T16:15:30.123Z');
  assert.equal(result.record.consentAcceptedAt, result.record.submittedAt);
  assert.equal(result.record.expectedReplyAt, null);
  assert.deepEqual(result.record.history, [{ status: 'Submitted', timestamp: result.record.submittedAt, noteKey: 'history.submitted' }]);
  assert.equal(currentStatus(result.record), 'Submitted');
  assert.equal(Object.hasOwn(result.record, 'currentStatus'), false);
});

test('new saves do not mutate input or fabricate translations', () => {
  const { store } = setup();
  const input = validInput();
  input.description = '<script>alert("test")</script> & original text 😀';
  const before = structuredClone(input);
  const result = store.submit(input);
  assert.equal(result.ok, true);
  assert.deepEqual(input, before);
  assert.equal(result.record.description, input.description);
  assert.equal(Object.hasOwn(result.record, 'descriptionTranslations'), false);
});

test('invalid form cannot write storage or consume random numbers', () => {
  const { store, storage, crypto } = setup();
  const result = store.submit({ ...validInput(), description: '19'.repeat(9) + 'x' });
  assert.equal(result.error, 'validation');
  assert.equal(result.errors.description, 'description');
  assert.equal(storage.writes, 0);
  assert.equal(crypto.calls, 0);
});

test('all four official sample IDs resolve to exactly their respective history states', () => {
  const { store } = setup();
  assert.deepEqual(sampleFeedback.map(record => record.id), ['FB-20261012-A1B2C3D4', 'FB-20261012-B2C3D4E5', 'FB-20261012-C3D4E5F6', 'FB-20261012-D4E5F6A7']);
  sampleFeedback.forEach((record, index) => {
    const result = store.lookup(`  ${record.id.toLowerCase()} `);
    assert.equal(result.ok, true);
    assert.equal(result.record, record);
    assert.equal(result.id, record.id);
    assert.equal(currentStatus(result.record), STATUSES[index]);
    assert.equal(result.record.history.length, index + 1);
    assert.equal(result.record.sourceType, 'sample');
  });
});

test('empty, malformed, invalid-date and unknown IDs stay distinct and never return unrelated samples', () => {
  const { store } = setup();
  assert.equal(store.lookup(' \n ').error, 'empty');
  assert.equal(store.lookup('arbitrary text').error, 'invalid');
  assert.equal(store.lookup('FB-20260230-ABCDEF01').error, 'invalid');
  const unknown = store.lookup('FB-20261015-DEADBEEF');
  assert.equal(unknown.error, 'notFound');
  assert.equal(Object.hasOwn(unknown, 'record'), false);
});

test('persistence works across store instances and does not touch unrelated keys', () => {
  const { store, storage } = setup();
  storage.values.set('unrelated-key', 'keep me');
  const saved = store.submit(validInput());
  const reopened = setup({ storage }).store;
  assert.deepEqual(reopened.lookup(saved.id).record, saved.record);
  assert.equal(storage.getItem('unrelated-key'), 'keep me');
});

test('storage read refusal is not reported as missing; samples still work', () => {
  const { store } = setup({ storage: { getItem() { throw new Error('SecurityError'); } } });
  assert.equal(store.lookup('FB-20261015-DEADBEEF').error, 'storageFailure');
  assert.equal(store.lookup(sampleFeedback[0].id).ok, true);
  assert.equal(store.submit(validInput()).error, 'storageFailure');
});

test('storage property getter refusal is caught rather than crashing', () => {
  const options = { samples: sampleFeedback, zoneIds, crypto: fixedCrypto() };
  Object.defineProperty(options, 'storage', { get() { throw new Error('SecurityError'); } });
  const store = createFeedbackStore(options);
  assert.equal(store.lookup('FB-20261015-DEADBEEF').error, 'storageFailure');
  assert.equal(store.submit(validInput()).error, 'storageFailure');
});

test('write rejection returns failure and preserves input and existing storage', () => {
  const storage = memoryStorage();
  storage.values.set('another-key', 'untouched');
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const { store } = setup({ storage });
  const input = validInput();
  const before = structuredClone(input);
  assert.equal(store.submit(input).error, 'storageFailure');
  assert.deepEqual(input, before);
  assert.deepEqual([...storage.values], [['another-key', 'untouched']]);
});

test('malformed JSON and unsupported schema are corrupt and remain stored', () => {
  const { store, storage } = setup();
  const id = 'FB-20261015-ABCDEF01';
  for (const raw of ['{not JSON', 'null', '[]', '{}', '{"schemaVersion":2}']) {
    storage.values.set(FEEDBACK_KEY_PREFIX + id, raw);
    assert.equal(store.lookup(id).error, 'corrupt');
    assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + id), raw);
  }
  assert.equal(storage.writes, 0);
});

test('strict schema checks IDs, Unicode limits, zones, ISO dates, consent, status order and notes', () => {
  const { store, storage } = setup();
  const saved = store.submit(validInput());
  assert.equal(isValidLocalRecord(saved.record, saved.id, zoneIds), true);
  const mutations = [
    record => { record.id = 'FB-20261015-AABBCCDD'; },
    record => { record.title = ' '; },
    record => { record.description = '😀'.repeat(19); },
    record => { record.zoneId = 'Z99'; },
    record => { record.sourceType = 'sample'; },
    record => { record.email = 'bad email'; },
    record => { record.submittedAt = '2026-02-30T00:00:00.000Z'; },
    record => { record.submittedAt = '2026-10-13T16:15:30.123Z'; record.consentAcceptedAt = record.submittedAt; record.history[0].timestamp = record.submittedAt; },
    record => { record.consentAcceptedAt = '2026-10-15T16:15:30.123Z'; },
    record => { record.expectedReplyAt = '2020-01-01T00:00:00.000Z'; },
    record => { record.history = []; },
    record => { record.history[0].status = 'Resolved'; },
    record => { record.history[0].timestamp = '2020-01-01T00:00:00.000Z'; },
    record => { record.history[0].noteKey = 'history.fabricated'; },
    record => { record.currentStatus = 'Resolved'; },
    record => { delete record.consentAcceptedAt; },
  ];
  for (const mutate of mutations) {
    const record = structuredClone(saved.record);
    mutate(record);
    const raw = JSON.stringify(record);
    storage.values.set(FEEDBACK_KEY_PREFIX + saved.id, raw);
    assert.equal(store.lookup(saved.id).error, 'corrupt', mutate.toString());
    assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + saved.id), raw);
  }
});

test('collision checks include reserved sample IDs and bad local data, then retry without overwriting', () => {
  const storage = memoryStorage();
  const occupiedId = 'FB-20261012-11223344';
  storage.values.set(FEEDBACK_KEY_PREFIX + occupiedId, 'broken record kept');
  const crypto = fixedCrypto([[0xa1, 0xb2, 0xc3, 0xd4], [0x11, 0x22, 0x33, 0x44], [0xab, 0xcd, 0xef, 0x01]]);
  const { store } = setup({ storage, crypto, now: () => new Date('2026-10-12T01:00:00Z') });
  const result = store.submit(validInput());
  assert.equal(result.id, 'FB-20261012-ABCDEF01');
  assert.equal(crypto.calls, 3);
  assert.equal(storage.writes, 1);
  assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + occupiedId), 'broken record kept');
});

test('after exactly five occupied candidates, collision returns failure with no write', () => {
  const crypto = fixedCrypto([[0xa1, 0xb2, 0xc3, 0xd4]]);
  const { store, storage } = setup({ crypto, now: () => new Date('2026-10-12T01:00:00Z') });
  const result = store.submit(validInput());
  assert.equal(result.error, 'collision');
  assert.equal(crypto.calls, 5);
  assert.equal(storage.writes, 0);
});

test('unavailable or throwing secure random generator fails without storage writes', () => {
  for (const crypto of [null, { getRandomValues() { throw new Error('unavailable'); } }]) {
    const { store, storage } = setup({ crypto });
    assert.equal(store.submit(validInput()).error, 'randomFailure');
    assert.equal(storage.writes, 0);
  }
});

test('invalid clock fails without creating a record', () => {
  const { store, storage, crypto } = setup({ now: () => new Date('invalid') });
  assert.equal(store.submit(validInput()).error, 'clockFailure');
  assert.equal(storage.writes, 0);
  assert.equal(crypto.calls, 0);
});

test('history status is derived from an ordered contiguous sequence with no duplicate or future stage gap', () => {
  const { store } = setup();
  const { record, id } = store.submit(validInput());
  record.history.push({ status: 'In Review', timestamp: '2026-10-15T01:00:00.000Z', noteKey: 'history.review' });
  assert.equal(isValidLocalRecord(record, id, zoneIds), true);
  assert.equal(currentStatus(record), 'In Review');
  record.history.push({ status: 'Resolved', timestamp: '2026-10-15T02:00:00.000Z', noteKey: 'history.resolved' });
  assert.equal(isValidLocalRecord(record, id, zoneIds), false);
  record.history.pop();
  record.history[1].timestamp = '2026-10-14T10:00:00.000Z';
  assert.equal(isValidLocalRecord(record, id, zoneIds), false);
});

test('sample history and multilingual notes are ordered, contiguous and self-consistent', async () => {
  const { historyStrings } = await import('../assets/js/data.js');
  sampleFeedback.forEach(record => {
    assert.equal(zoneIds.includes(record.zoneId), true);
    assert.equal(record.history[0].timestamp, record.submittedAt);
    let previous = Date.parse(record.submittedAt);
    record.history.forEach((event, index) => {
      assert.equal(event.status, STATUSES[index]);
      assert.equal(Date.parse(event.timestamp) >= previous, true);
      previous = Date.parse(event.timestamp);
      for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
        assert.equal(typeof historyStrings[language][event.noteKey], 'string');
        assert.equal(typeof record.titleTranslations[language], 'string');
        assert.equal(typeof record.descriptionTranslations[language], 'string');
      }
    });
  });
});

test('two successful saves have separate keys and preserve the first record', () => {
  const crypto = fixedCrypto([[0, 0, 0, 1], [0, 0, 0, 2]]);
  const { store, storage } = setup({ crypto });
  const first = store.submit(validInput());
  const second = store.submit({ ...validInput(), title: 'Second concern' });
  assert.notEqual(first.id, second.id);
  assert.equal(storage.values.size, 2);
  assert.deepEqual(store.lookup(first.id).record, first.record);
  assert.equal(store.lookup(second.id).record.title, 'Second concern');
});

test('all feedback and tracking messages have nonempty strings in all four languages', () => {
  const keys = Object.keys(strings.en).sort();
  for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
    assert.deepEqual(Object.keys(strings[language]).sort(), keys, language);
    for (const key of keys) assert.equal(typeof strings[language][key] === 'string' && strings[language][key].length > 0, true, `${language}: ${key}`);
  }
});
