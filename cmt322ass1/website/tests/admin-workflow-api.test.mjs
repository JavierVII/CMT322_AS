import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { authFixture, ADMIN, USER, OTHER, OTHER_UID } from './accounts-fixture.mjs';

const ORIGIN = 'https://mutialine.test';
const schema = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8');
const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const translated = text => Object.fromEntries(locales.map(locale => [locale, `${locale}: ${text}`]));
const modules = [['announcements', 'DA01'], ['businesses', 'DB01'], ['scenarios', 'DEMO-S07']];
const dataTables = ['announcement_overrides', 'announcement_events', 'business_overrides', 'business_events', 'scenario_overrides', 'scenario_events', 'feedback', 'feedback_events'];

function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON'); sqlite.exec(schema);
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
    async run() { return { success: true, meta: { changes: sqlite.prepare(this.sql).run(...this.args).changes } }; }
  }
  const DB = {
    failAudit: '',
    prepare(sql) { return new Statement(sql); },
    async batch(statements) {
      sqlite.exec('BEGIN TRANSACTION');
      try {
        const results = statements.map(item => {
          if (DB.failAudit && item.sql.startsWith(`INSERT INTO ${DB.failAudit}`)) throw new Error('Injected audit storage failure');
          const query = sqlite.prepare(item.sql);
          if (/^SELECT\b/i.test(item.sql) || /\bRETURNING\b/i.test(item.sql)) {
            return { results: query.all(...item.args), success: true, meta: { changes: /^SELECT/i.test(item.sql) ? 0 : 1 } };
          }
          return { results: [], success: true, meta: { changes: query.run(...item.args).changes } };
        });
        sqlite.exec('COMMIT'); return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return { sqlite, DB, ...authFixture(sqlite, DB) };
}
async function call(env, path, { body, headers = {} } = {}) {
  const result = await handleFeedbackRequest(new Request(`${ORIGIN}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body === undefined ? {} : { Origin: ORIGIN, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }),
      'cf-connecting-ip': '192.0.2.41', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }), env);
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), null);
  return { status: result.status, body: await result.json() };
}
async function submit(env, headers = USER, overrides = {}) {
  const input = { locationId: 'S07', category: 'enquiry', title: 'Entrance access question',
    description: 'Please clarify the pedestrian entrance during construction.', email: 'visitor@example.test', consent: true,
    source: 'demo', locale: 'zh-Hant', requestId: randomUUID(), queryToken: 'd'.repeat(64), ...overrides };
  const result = await call(env, '/api/feedback', { body: input, headers });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return { ...result.body, input };
}
const adminPost = (env, path, body, headers = ADMIN) => call(env, path, { body, headers });
const action = (expectedVersion, values) => ({ expectedVersion, expectedUserId: 'internal-admin', actionId: randomUUID(), ...(values ? { values } : {}) });
const feedbackAction = (expectedVersion, status, extra = {}) => ({ ...action(expectedVersion), status, publicReply: '', internalNote: '', ...extra });
const lookup = (env, receipt) => call(env, '/api/feedback/lookup', { body: { id: receipt.id, queryToken: receipt.input.queryToken } });
async function changedDraft(env, module, id) {
  const result = await call(env, `/api/admin/${module}/${id}`, { headers: ADMIN });
  assert.equal(result.status, 200);
  const values = structuredClone(result.body.values);
  if (module === 'announcements') { values.title = translated('Revised community notice'); values.stationId = 'S19'; }
  if (module === 'businesses') { values.name = translated('Revised business'); values.entranceId = 'DB06'; }
  if (module === 'scenarios') { values.description = translated('Revised construction information'); values.status = 'completed'; }
  return action(result.body.record.version, values);
}
function snapshot(sqlite) {
  return Object.fromEntries(dataTables.map(table => [table, sqlite.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
}
function assertPublic(value) {
  const privateKeys = new Set(['email', 'actor', 'actor_id', 'actor_email', 'actionId', 'action_hash', 'internalNote', 'assignedTo', 'owner_user_id', 'query_token_hash', 'payload_hash']);
  if (Array.isArray(value)) value.forEach(assertPublic);
  else if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) {
    assert.equal(privateKeys.has(key), false, `private field exposed: ${key}`); assertPublic(child);
  }
}

test('content relocation and completion cannot alter feedback ownership, saved location or Submitted status', async () => {
  const { env, sqlite } = setup();
  const receipt = await submit(env);
  const original = receipt.record;
  for (const [module, id] of modules) {
    const result = await adminPost(env, `/api/admin/${module}/${id}`, await changedDraft(env, module, id));
    assert.equal(result.status, 200);
    assert.deepEqual((await lookup(env, receipt)).body.record, original);
  }
  for (const [module, id] of modules.slice(0, 2)) assert.equal((await adminPost(env, `/api/admin/${module}/${id}/delete`, action(1))).status, 200);
  const publicRecord = (await lookup(env, receipt)).body.record;
  assert.deepEqual(publicRecord, original);
  assert.equal(publicRecord.locationId, 'S07'); assert.equal(publicRecord.status, 'Submitted');
  assert.equal(publicRecord.source, 'demo'); assert.equal(publicRecord.locale, 'zh-Hant');
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(receipt.id).owner_user_id, 'internal-user');
  assert.equal((await call(env, `/api/account/feedback/${receipt.id}`, { headers: OTHER })).status, 404);
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

test('administrator feedback processing produces the same private-safe public and owner timeline after content changes', async () => {
  const { env } = setup();
  const receipt = await submit(env);
  const path = `/api/admin/feedback/${receipt.id}/events`;
  const sequence = [
    feedbackAction(1, 'In Review', { internalNote: 'PRIVATE review', assignedTo: 'project-team' }),
    feedbackAction(2, 'In Review', { internalNote: 'PRIVATE dispatch', assignedTo: 'contractor' }),
    feedbackAction(3, 'In Progress', { publicReply: 'The entrance is being checked.', internalNote: 'PRIVATE inspection' }),
    feedbackAction(4, 'Resolved', { publicReply: 'The pedestrian entrance has been checked.', internalNote: 'PRIVATE closure' }),
  ];
  for (const request of sequence) {
    const updated = await adminPost(env, path, request);
    assert.equal(updated.status, 200);
    const publicRead = await lookup(env, receipt);
    const ownedRead = await call(env, `/api/account/feedback/${receipt.id}`, { headers: USER });
    assert.deepEqual(ownedRead.body.record, publicRead.body.record);
    assertPublic(publicRead.body); assert.equal(JSON.stringify(publicRead.body).includes('PRIVATE'), false);
    assert.equal(publicRead.body.record.locationId, receipt.record.locationId);
    assert.deepEqual(publicRead.body.record.locationNameSnapshot, receipt.record.locationNameSnapshot);
  }
  const result = (await lookup(env, receipt)).body.record;
  assert.deepEqual(result.history.map(item => item.status), ['Submitted', 'In Review', 'In Progress', 'Resolved']);
  assert.equal(result.version, 5);
  assert.equal((await adminPost(env, path, feedbackAction(5, 'In Progress'))).status, 409);
  const replay = await adminPost(env, path, sequence[0]);
  assert.equal(replay.status, 200); assert.equal(replay.body.record.version, 5); assert.equal(replay.body.record.status, 'Resolved');
});

test('empty community lists do not remove frozen map scenarios or prevent a new anonymous feedback closure', async () => {
  const { env, sqlite } = setup();
  const geographyBefore = (await call(env, '/api/scenarios')).body.scenarios;
  for (const module of ['announcements', 'businesses']) {
    const rows = (await call(env, `/api/admin/${module}`, { headers: ADMIN })).body.records;
    for (const row of rows) assert.equal((await adminPost(env, `/api/admin/${module}/${row.id}/delete`, action(row.version))).status, 200);
    const current = await call(env, `/api/${module}`);
    assert.equal(current.status, 200); assert.deepEqual(current.body[module], []);
  }
  assert.deepEqual((await call(env, '/api/scenarios')).body.scenarios, geographyBefore);
  const receipt = await submit(env, {});
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(receipt.id).owner_user_id, null);
  assert.equal((await adminPost(env, `/api/admin/feedback/${receipt.id}/events`, feedbackAction(1, 'In Review'))).status, 200);
  assert.equal((await adminPost(env, `/api/admin/feedback/${receipt.id}/events`, feedbackAction(2, 'Resolved', { publicReply: 'The enquiry was answered.' }))).status, 200);
  assert.deepEqual((await lookup(env, receipt)).body.record.history.map(item => item.status), ['Submitted', 'In Review', 'Resolved']);
  for (const module of ['announcements', 'businesses']) {
    const rows = (await call(env, `/api/admin/${module}`, { headers: ADMIN })).body.records;
    assert.ok(rows.every(row => row.deletedAt && row.version === 1));
  }
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

test('simultaneous mutations with the same action UUID remain isolated across all four modules and retry once', async () => {
  const { env, sqlite } = setup();
  const receipt = await submit(env);
  const actionId = randomUUID();
  const requests = await Promise.all(modules.map(async ([module, id]) => ({ path: `/api/admin/${module}/${id}`, body: { ...await changedDraft(env, module, id), actionId } })));
  requests.push({ path: `/api/admin/feedback/${receipt.id}/events`, body: feedbackAction(1, 'In Review', { actionId }) });
  const writes = await Promise.all(requests.map(({ path, body }) => adminPost(env, path, body)));
  assert.ok(writes.every(result => result.status === 200));
  const saved = snapshot(sqlite);
  const retries = await Promise.all(requests.map(({ path, body }) => adminPost(env, path, body)));
  assert.ok(retries.every(result => result.status === 200)); assert.deepEqual(snapshot(sqlite), saved);
  for (const table of ['announcement_events', 'business_events', 'scenario_events', 'feedback_events']) {
    assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE action_id=?`).get(actionId).n, 1);
  }
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

test('revoking administration or switching accounts rejects prepared cross-module writes and old-action replays', async () => {
  const { env, sqlite } = setup();
  const receipt = await submit(env);
  const requests = await Promise.all(modules.map(async ([module, id]) => ({ path: `/api/admin/${module}/${id}`, body: await changedDraft(env, module, id) })));
  requests.push({ path: `/api/admin/feedback/${receipt.id}/events`, body: feedbackAction(1, 'In Review') });
  for (const { path, body } of requests) assert.equal((await adminPost(env, path, body)).status, 200);
  const saved = snapshot(sqlite);
  for (const { path, body } of requests) {
    assert.equal((await adminPost({ ...env, SUPABASE_ADMIN_UIDS: '' }, path, body)).status, 403);
    const switched = await adminPost({ ...env, SUPABASE_ADMIN_UIDS: `${env.SUPABASE_ADMIN_UIDS},${OTHER_UID}` }, path, body, OTHER);
    assert.equal(switched.status, 409); assert.equal(switched.body.error, 'sessionChanged');
    const spoofed = await adminPost(env, path, body, { ...USER, 'x-oai-user-id': 'internal-admin', 'x-oai-user-email': 'owner@example.test' });
    assert.equal(spoofed.status, 403);
  }
  sqlite.prepare("UPDATE account_users SET status='disabled' WHERE id='internal-admin'").run();
  for (const { path, body } of requests) assert.equal((await adminPost(env, path, body)).status, 403);
  assert.deepEqual(snapshot(sqlite), saved);
});

test('a failed audit rolls back only its attempted module and same-payload retry preserves all other records', async () => {
  const { env, sqlite, DB } = setup();
  const receipt = await submit(env);
  const requests = await Promise.all(modules.map(async ([module, id]) => ({ path: `/api/admin/${module}/${id}`, body: await changedDraft(env, module, id), audit: `${module === 'announcements' ? 'announcement' : module === 'businesses' ? 'business' : 'scenario'}_events` })));
  requests.push({ path: `/api/admin/feedback/${receipt.id}/events`, body: feedbackAction(1, 'In Review'), audit: 'feedback_events' });
  for (const { path, body, audit } of requests) {
    const before = snapshot(sqlite); DB.failAudit = audit;
    const failed = await adminPost(env, path, body);
    assert.equal(failed.status, 503); assert.equal(failed.body.error, 'unavailable');
    assert.deepEqual(snapshot(sqlite), before);
    DB.failAudit = '';
    const retry = await adminPost(env, path, body); assert.equal(retry.status, 200);
    const after = snapshot(sqlite);
    assert.equal(after[audit].length, before[audit].length + 1);
    assert.equal((await adminPost(env, path, body)).status, 200); assert.deepEqual(snapshot(sqlite), after);
  }
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});
