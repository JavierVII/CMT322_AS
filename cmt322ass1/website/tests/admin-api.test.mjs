import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { authFixture, ADMIN, USER, ADMIN_UID, OTHER_UID, OTHER } from './accounts-fixture.mjs';

const schema = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8');
const ORIGIN = 'https://mutialine.test';

function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  sqlite.exec(schema);
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
    async run() { const result = sqlite.prepare(this.sql).run(...this.args); return { success: true, meta: { changes: result.changes } }; }
  }
  const DB = {
    prepare(sql) { return new Statement(sql); },
    failEvents: false,
    async batch(statements) {
      sqlite.exec('BEGIN TRANSACTION');
      try {
        const result = statements.map(item => {
          if (DB.failEvents && item.sql.startsWith('INSERT INTO feedback_events')) throw new Error('Injected event persistence failure');
          const query = sqlite.prepare(item.sql);
          if (/RETURNING/i.test(item.sql) || /^SELECT\b/i.test(item.sql)) return { results: query.all(...item.args), success: true, meta: { changes: /^SELECT/i.test(item.sql) ? 0 : 1 } };
          const result = query.run(...item.args);
          return { results: [], success: true, meta: { changes: result.changes } };
        });
        sqlite.exec('COMMIT');
        return result;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return { sqlite, ...authFixture(sqlite, DB) };
}
function draft(overrides = {}) {
  return { locationId: 'S08', category: 'enquiry', title: 'A question about the entrance',
    description: 'Please clarify the station entrance arrangements for visitors.', email: 'visitor@example.test',
    consent: true, source: 'demo', locale: 'en', requestId: randomUUID(), queryToken: 'a'.repeat(64), ...overrides };
}
function request(path, { body, headers = {}, method = body === undefined ? 'GET' : 'POST' } = {}) {
  return new Request(`${ORIGIN}${path}`, { method,
    headers: { ...(body === undefined ? {} : { Origin: ORIGIN, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), 'cf-connecting-ip': '192.0.2.1', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
async function call(env, path, options) {
  const result = await handleFeedbackRequest(request(path, options), env);
  const body = await result.json();
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), null);
  return { status: result.status, body, headers: result.headers };
}
async function create(env, input = draft(), headers = {}) {
  const result = await call(env, '/api/feedback', { body: input, headers });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return { ...result.body, input };
}
const event = (overrides = {}) => ({ expectedVersion: 1, expectedUserId: 'internal-admin', actionId: randomUUID(), status: 'In Review', publicReply: '', internalNote: '', ...overrides });
const update = (env, id, input) => call(env, `/api/admin/feedback/${id}/events`, { body: input, headers: ADMIN });
const lookup = (env, created) => call(env, '/api/feedback/lookup', { body: { id: created.id, queryToken: created.input.queryToken } });

test('anonymous session is safe and every protected endpoint rejects missing or unauthorized identity', async () => {
  const { env } = setup();
  const anonymous = await call(env, '/api/admin/session');
  assert.equal(anonymous.body.authenticated, false);
  assert.equal(anonymous.body.user, null);
  assert.equal(anonymous.body.signInUrl, '/login?returnTo=%2Fadmin');
  for (const path of ['/api/admin/feedback', '/api/admin/feedback/FB-20261023-1234ABCD', '/api/admin/not-a-route']) {
    assert.equal((await call(env, path)).status, 401);
    assert.equal((await call(env, path, { headers: USER })).status, 403);
    assert.equal((await call(env, path, { headers: { Authorization: 'Bearer forged', 'x-admin': 'true', 'x-user-email': 'owner@example.test' } })).status, 401);
  }
  assert.equal((await call(env, '/api/admin/feedback/FB-20261023-1234ABCD/events', { body: event() })).status, 401);
  const session = await call(env, '/api/admin/session', { headers: ADMIN });
  assert.equal(session.body.authorized, true);
  assert.equal(session.body.user.email, 'owner@example.test');
  assert.equal((await call({ ...env, SUPABASE_ADMIN_UIDS: '' }, '/api/admin/feedback', { headers: ADMIN })).status, 403);
  assert.equal((await call(env, '/api/admin/feedback', { headers: { 'oai-authenticated-user-email': 'owner@example.test' } })).status, 401);
});

test('all public/admin writes enforce origin, JSON header, custom header and bounded body', async () => {
  const { env } = setup();
  const created = await create(env);
  for (const [path, body, identity] of [
    ['/api/feedback', draft(), {}], ['/api/feedback/lookup', { id: created.id, queryToken: created.input.queryToken }, {}],
    [`/api/admin/feedback/${created.id}/events`, event(), ADMIN],
  ]) {
    for (const headers of [{ Origin: 'https://evil.test' }, { Origin: '' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
      const result = await call(env, path, { body, headers: { ...identity, ...headers } });
      assert.equal(result.status, 403); assert.equal(result.body.error, 'csrf');
    }
    assert.equal((await call(env, path, { body, headers: { ...identity, 'Content-Type': 'text/plain' } })).status, 415);
    assert.equal((await call(env, path, { body: { text: 'x'.repeat(17000) }, headers: identity })).status, 413);
  }
  const broken = new Request(`${ORIGIN}/api/feedback`, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }, body: '{broken' });
  assert.equal((await handleFeedbackRequest(broken, env)).status, 400);
  assert.equal((await call(env, '/api/feedback', { body: [] })).body.error, 'invalidJson');
});

test('server validates fields and refuses client-specified status or fake station snapshots', async () => {
  const { env, sqlite } = setup();
  const result = await call(env, '/api/feedback', { body: draft({ title: '', description: 'short', category: 'fake', locationId: 'Z01', email: 'bad', consent: false, source: 'bad', locale: 'bad', requestId: 'x', queryToken: 'x' }) });
  assert.equal(result.status, 400);
  assert.deepEqual(Object.keys(result.body.errors).sort(), ['category', 'consent', 'description', 'email', 'locale', 'locationId', 'queryToken', 'requestId', 'source', 'title']);
  for (const body of [draft({ status: 'Resolved' }), draft({ locationNameSnapshot: { en: 'Fake location' } }), draft({ title: '👷'.repeat(101) }), draft({ description: '字'.repeat(2001) })]) {
    assert.equal((await call(env, '/api/feedback', { body })).body.error, 'validation');
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  const created = await create(env, draft({ title: '👷'.repeat(100), description: '字'.repeat(20), email: '', source: 'official', locale: 'zh-Hant' }));
  assert.equal(created.record.email, undefined);
  assert.equal(created.record.locationNameSnapshot.en, 'SPICE');
});

test('creation is server-timed Submitted only and stores hashed secret without public sensitive fields', async () => {
  const { env, sqlite } = setup();
  const created = await create(env);
  assert.match(created.id, /^FB-\d{8}-[0-9A-F]{8}$/);
  assert.equal(created.record.schemaVersion, 3);
  assert.equal(created.record.sourceType, 'remote');
  assert.equal(created.record.status, 'Submitted');
  assert.equal(created.record.version, 1);
  assert.equal(created.record.history.length, 1);
  assert.deepEqual(created.record.history[0], { status: 'Submitted', timestamp: created.record.submittedAt, publicReply: '' });
  assert.ok(Math.abs(Date.now() - Date.parse(created.record.submittedAt)) < 5000);
  const malaysia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(created.record.submittedAt)).replaceAll('-', '');
  assert.equal(created.id.slice(3, 11), malaysia);
  const row = sqlite.prepare('SELECT * FROM feedback WHERE id = ?').get(created.id);
  assert.equal(row.query_token_hash.length, 64);
  assert.notEqual(row.query_token_hash, created.input.queryToken);
  assert.equal(JSON.stringify(row).includes(created.input.queryToken), false);
  for (const key of ['email', 'internalNote', 'actor', 'queryToken', 'queryTokenHash', 'requestId', 'assignedTo']) assert.equal(Object.hasOwn(created.record, key), false);
  const read = await lookup(env, created);
  assert.deepEqual(read.body.record, created.record);
});

test('public lookup uses a secret with generic errors and never accepts query-token URL transport', async () => {
  const { env } = setup();
  const created = await create(env);
  const bodies = [
    { id: created.id, queryToken: 'b'.repeat(64) },
    { id: 'FB-20990101-FFFFFFFF', queryToken: created.input.queryToken },
    { id: created.id }, { id: 'FB-20260230-FFFFFFFF', queryToken: created.input.queryToken },
  ];
  for (const body of bodies) {
    const result = await call(env, '/api/feedback/lookup', { body });
    assert.equal(result.status, 404); assert.deepEqual(result.body, { ok: false, error: 'notFound' });
  }
  assert.equal((await call(env, `/api/feedback/lookup?id=${created.id}&queryToken=${created.input.queryToken}`)).status, 405);
  assert.equal((await call(env, '/api/feedback/lookup', { body: { id: ` ${created.id.toLowerCase()} `, queryToken: created.input.queryToken } })).status, 200);
});

test('lost-response submission retry returns one record, while changed payload or credential conflicts', async () => {
  const { env, sqlite } = setup();
  const input = draft();
  const created = await create(env, input);
  const retry = await call(env, '/api/feedback', { body: input });
  assert.equal(retry.status, 200); assert.equal(retry.body.id, created.id);
  for (const body of [{ ...input, title: 'Changed title' }, { ...input, queryToken: 'b'.repeat(64) }, { ...input, source: 'official' }]) {
    const result = await call(env, '/api/feedback', { body });
    assert.equal(result.status, 409); assert.equal(result.body.error, 'requestConflict');
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, 1);
});

test('concurrent duplicate public submits do not create multiple feedback records', async () => {
  const { env, sqlite } = setup();
  const input = draft();
  const results = await Promise.all([call(env, '/api/feedback', { body: input }), call(env, '/api/feedback', { body: input })]);
  assert.ok(results.every(item => [200, 201].includes(item.status)), JSON.stringify(results));
  assert.equal(results[0].body.id, results[1].body.id);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, 1);
});

test('private notes/assignment and admin identity never enter public history or responses', async () => {
  const { env } = setup();
  const created = await create(env);
  const note = await update(env, created.id, event({ status: 'Submitted', internalNote: 'Private follow-up detail', assignedTo: 'contractor' }));
  assert.equal(note.status, 200, JSON.stringify(note.body));
  assert.equal(note.body.record.version, 2);
  assert.equal(note.body.record.history.length, 2);
  assert.equal(note.body.record.history[1].actor.id, 'internal-admin');
  assert.equal(note.body.record.history[1].internalNote, 'Private follow-up detail');
  const publicResult = await lookup(env, created);
  assert.equal(publicResult.body.record.history.length, 1);
  assert.equal(publicResult.body.record.status, 'Submitted');
  const text = JSON.stringify(publicResult.body);
  for (const sensitive of ['Private follow-up detail', 'owner@example.test', 'visitor@example.test', 'verified-owner-id', 'internalNote', 'assignedTo', 'actor']) assert.equal(text.includes(sensitive), false);
  const detail = await call(env, `/api/admin/feedback/${created.id}`, { headers: ADMIN });
  assert.equal(detail.body.record.email, 'visitor@example.test');
  assert.equal(detail.body.record.assignedTo, 'contractor');
});

test('admin-only state progression is audited, cannot skip initial review, and needs a resolution reply', async () => {
  const { env } = setup();
  const created = await create(env);
  assert.equal((await update(env, created.id, event({ status: 'In Progress' }))).body.error, 'transition');
  assert.equal((await update(env, created.id, event({ status: 'Resolved', publicReply: 'Resolved.' }))).body.error, 'transition');
  assert.equal((await update(env, created.id, event({ status: 'Submitted' }))).body.error, 'transition');
  const reviewed = await update(env, created.id, event({ publicReply: 'We are reviewing this question.' }));
  assert.equal(reviewed.status, 200, JSON.stringify(reviewed.body));
  assert.equal(reviewed.body.record.status, 'In Review');
  assert.equal((await update(env, created.id, event({ expectedVersion: 2, status: 'Resolved' }))).body.error, 'replyRequired');
  const progress = await update(env, created.id, event({ expectedVersion: 2, status: 'In Progress', assignedTo: 'project-team' }));
  assert.equal(progress.body.record.version, 3);
  const done = await update(env, created.id, event({ expectedVersion: 3, status: 'Resolved', publicReply: 'Entrance access has been clarified.' }));
  assert.equal(done.body.record.version, 4);
  assert.deepEqual(done.body.record.history.map(item => item.status), ['Submitted', 'In Review', 'In Progress', 'Resolved']);
  assert.equal((await update(env, created.id, event({ expectedVersion: 4, status: 'Resolved', internalNote: 'Edit closed' }))).body.error, 'closed');
  const publicResult = await lookup(env, created);
  assert.equal(publicResult.body.record.status, 'Resolved');
  assert.equal(publicResult.body.record.history[3].publicReply, 'Entrance access has been clarified.');
});

test('reviewed consultation can resolve directly without inventing an In Progress event', async () => {
  const { env } = setup();
  const created = await create(env);
  await update(env, created.id, event());
  const result = await update(env, created.id, event({ expectedVersion: 2, status: 'Resolved', publicReply: 'The entrance is described in the published information.' }));
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.record.history.map(item => item.status), ['Submitted', 'In Review', 'Resolved']);
  assert.deepEqual((await lookup(env, created)).body.record.history.map(item => item.status), ['Submitted', 'In Review', 'Resolved']);
});

test('stale version cannot overwrite and simultaneous updates produce exactly one transition and audit', async () => {
  const { env, sqlite } = setup();
  const created = await create(env);
  const results = await Promise.all([
    update(env, created.id, event({ internalNote: 'First operator action' })),
    update(env, created.id, event({ internalNote: 'Second operator action' })),
  ]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 409]);
  assert.equal(sqlite.prepare('SELECT version FROM feedback WHERE id = ?').get(created.id).version, 2);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events WHERE feedback_id = ?').get(created.id).n, 2);
  assert.equal((await update(env, created.id, event({ status: 'In Progress' }))).body.error, 'versionConflict');
});

test('admin action retry is idempotent including concurrent same-action requests', async () => {
  const { env, sqlite } = setup();
  const created = await create(env);
  const input = event({ internalNote: 'One audited operation' });
  const results = await Promise.all([update(env, created.id, input), update(env, created.id, input)]);
  assert.deepEqual(results.map(item => item.status), [200, 200], JSON.stringify(results));
  assert.equal((await update(env, created.id, input)).status, 200);
  assert.equal((await update(env, created.id, { ...input, internalNote: 'Changed operation' })).body.error, 'actionConflict');
  assert.equal(sqlite.prepare('SELECT version FROM feedback WHERE id = ?').get(created.id).version, 2);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, 2);
});

test('feedback actions require the original draft owner before writes or idempotent replay', async () => {
  const { env, sqlite } = setup();
  const created = await create(env);
  const input = event({ internalNote: 'Account-bound operation' });
  for (const expectedUserId of [undefined, null, '', 'internal-other']) {
    const result = await update(env, created.id, { ...input, expectedUserId });
    assert.equal(result.status, 409); assert.equal(result.body.error, 'sessionChanged');
  }
  const switchedEnv = { ...env, SUPABASE_ADMIN_UIDS: `${ADMIN_UID},${OTHER_UID}` };
  const switched = await call(switchedEnv, `/api/admin/feedback/${created.id}/events`, { body: input, headers: OTHER });
  assert.equal(switched.status, 409); assert.equal(switched.body.error, 'sessionChanged');
  assert.equal(sqlite.prepare('SELECT version FROM feedback WHERE id=?').get(created.id).version, 1);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM feedback_events WHERE feedback_id=?').get(created.id).count, 1);
  assert.equal((await update(env, created.id, input)).status, 200);
  const switchedReplay = await call(switchedEnv, `/api/admin/feedback/${created.id}/events`, { body: input, headers: OTHER });
  assert.equal(switchedReplay.status, 409); assert.equal(switchedReplay.body.error, 'sessionChanged');
  const changedActor = await call(switchedEnv, `/api/admin/feedback/${created.id}/events`, { body: { ...input, expectedUserId: 'internal-other' }, headers: OTHER });
  assert.equal(changedActor.status, 409); assert.equal(changedActor.body.error, 'actionConflict');
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM feedback_events WHERE feedback_id=?').get(created.id).count, 2);
});

test('database transaction rolls back both creation and state updates when audit insert fails', async () => {
  const { env, sqlite } = setup();
  env.DB.failEvents = true;
  assert.equal((await call(env, '/api/feedback', { body: draft() })).status, 503);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  env.DB.failEvents = false;
  const created = await create(env);
  env.DB.failEvents = true;
  const result = await update(env, created.id, event());
  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { ok: false, error: 'unavailable' });
  assert.equal(sqlite.prepare('SELECT version FROM feedback WHERE id = ?').get(created.id).version, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, 1);
});

test('list combines source, station, status and literal search with pagination and scoped counts', async () => {
  const { env } = setup();
  const first = await create(env, draft({ title: '100% access_question', source: 'official', locationId: 'S31' }));
  await update(env, first.id, event());
  for (let index = 0; index < 21; index++) await create(env, draft({ title: `Access question ${index}` }), { 'cf-connecting-ip': `192.0.2.${index + 10}` });
  const page1 = await call(env, '/api/admin/feedback?source=demo', { headers: ADMIN });
  assert.equal(page1.body.total, 21); assert.equal(page1.body.records.length, 20); assert.equal(page1.body.counts.Submitted, 21);
  const page2 = await call(env, '/api/admin/feedback?source=demo&page=2', { headers: ADMIN });
  assert.equal(page2.body.records.length, 1);
  const filter = await call(env, '/api/admin/feedback?source=official&station=S31&status=In%20Review&q=100%25', { headers: ADMIN });
  assert.equal(filter.body.total, 1); assert.equal(filter.body.records[0].id, first.id);
  assert.equal((await call(env, '/api/admin/feedback?q=%27%20OR%201%3D1--', { headers: ADMIN })).body.total, 0);
  for (const query of ['page=-1', 'page=abc', 'page=0', 'station=Z01', 'status=Bad', 'source=other']) {
    assert.equal((await call(env, `/api/admin/feedback?${query}`, { headers: ADMIN })).status, 400);
  }
});

test('public submit/lookup rate limits use hashed expiring counters and do not store raw IP', async () => {
  const { env, sqlite } = setup();
  let created;
  for (let index = 0; index < 10; index++) created = await create(env);
  const limited = await call(env, '/api/feedback', { body: draft() });
  assert.equal(limited.status, 429); assert.equal(limited.body.error, 'rateLimited');
  assert.ok(Number(limited.headers.get('Retry-After')) > 0);
  for (let index = 0; index < 60; index++) assert.equal((await lookup(env, created)).status, 200);
  assert.equal((await lookup(env, created)).status, 429);
  const counters = sqlite.prepare('SELECT * FROM feedback_rate_limits').all();
  assert.equal(counters.length, 2);
  assert.ok(counters.every(item => /^[0-9a-f]{64}$/.test(item.key)));
  assert.equal(JSON.stringify(counters).includes('192.0.2.1'), false);
  sqlite.prepare('INSERT INTO feedback_rate_limits VALUES (?,?,?)').run('expired-fixture', 999, 1);
  await call(env, '/api/feedback/lookup', { body: { id: created.id, queryToken: created.input.queryToken }, headers: { 'cf-connecting-ip': '192.0.2.222' } });
  assert.equal(sqlite.prepare('SELECT * FROM feedback_rate_limits WHERE key = ?').get('expired-fixture'), undefined);
});

test('unsupported methods and missing infrastructure never expose records or success', async () => {
  const { env } = setup();
  assert.equal((await call(env, '/api/feedback')).status, 405);
  assert.equal((await call(env, '/api/feedback', { method: 'OPTIONS' })).status, 405);
  assert.equal((await call(env, '/api/admin/session', { body: {}, headers: ADMIN })).status, 405);
  assert.equal((await call(env, '/api/not-a-route')).status, 404);
  assert.equal((await call({ ...env, DB: null }, '/api/feedback', { body: draft() })).status, 503);
});

