import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { authFixture } from './accounts-fixture.mjs';

// Integration tests execute the application handlers and real SQLite transactions.
// Only Supabase's network boundary is substituted; these are not live-login tests.
const origin = 'https://mutialine.test';
function harness(t) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  sqlite.exec(readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  t.after(() => sqlite.close());
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
    async run() { return { success: true, meta: { changes: sqlite.prepare(this.sql).run(...this.args).changes } }; }
  }
  const DB = {
    prepare(sql) { return new Statement(sql); },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const result = statements.map(({ sql, args }) => {
          const statement = sqlite.prepare(sql);
          if (/^\s*SELECT\b|\bRETURNING\b/i.test(sql)) return { results: statement.all(...args), meta: { changes: 0 } };
          return { results: [], meta: { changes: statement.run(...args).changes } };
        });
        sqlite.exec('COMMIT');
        return result;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  const fixture = authFixture(sqlite, DB);
  const call = async (path, { body, cookies = '', extraHeaders = {}, env = fixture.env } = {}) => {
    const result = await handleFeedbackRequest(new Request(origin + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'cf-connecting-ip': '192.0.2.73', Cookie: cookies,
        ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), ...extraHeaders },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }), env);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.equal(result.headers.get('Referrer-Policy'), 'no-referrer');
    return { status: result.status, body: await result.json(), headers: result.headers };
  };
  const login = async email => {
    const result = await call('/api/auth/login', { body: { email, password: 'correct-password-123', source: 'demo', locale: 'en', returnTo: '/account' } });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    const cookies = result.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
    assert.ok(cookies.includes('__Host-ml-session='));
    return { cookies, user: result.body.user };
  };
  return { ...fixture, sqlite, call, login };
}

const privateKeys = new Set(['email', 'internalNote', 'assignedTo', 'actor', 'actorId', 'actorEmail', 'owner_user_id', 'queryTokenHash', 'query_token_hash']);
function assertPublicProjection(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    assert.equal(privateKeys.has(key), false, `Private field escaped into public response: ${key}`);
    assertPublicProjection(child);
  }
}

for (const [index, locale] of ['en', 'ms', 'zh-Hans', 'zh-Hant'].entries()) {
  test(`Part B complete feedback ownership, admin processing and signed-out tracking flow (${locale})`, async t => {
    const { call, login, sqlite } = harness(t);
    const source = index % 2 ? 'official' : 'demo';
    const queryToken = randomBytes(32).toString('hex');
    const input = { requestId: randomUUID(), queryToken, source, locale, locationId: 'S07', category: 'enquiry',
      title: `Entrance access ${locale}`, description: 'Please clarify which entrance is available during the works.',
      email: 'contact-private@example.test', consent: true };
    const submitted = await call('/api/feedback', { body: input });
    assert.equal(submitted.status, 201, JSON.stringify(submitted.body));
    const id = submitted.body.id;
    assert.equal(submitted.body.record.status, 'Submitted');
    assert.deepEqual(submitted.body.record.history.map(event => event.status), ['Submitted']);
    assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(id).owner_user_id, null);

    const user = await login('user@example.test');
    assert.equal((await call(`/api/account/feedback/${id}`, { cookies: user.cookies })).status, 404);
    const claim = await call('/api/account/feedback/claim', { cookies: user.cookies,
      body: { id, queryToken, expectedUserId: user.user.id } });
    assert.equal(claim.status, 200, JSON.stringify(claim.body));
    assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(id).owner_user_id, user.user.id);
    const owned = await call(`/api/account/feedback/${id}`, { cookies: user.cookies });
    assert.equal(owned.body.record.status, 'Submitted', 'Claiming and signing in must never process the feedback');
    assert.equal(owned.body.record.source, source);
    assert.equal(owned.body.record.locale, locale);
    assert.equal(owned.body.record.locationId, 'S07');

    const other = await login('other@example.test');
    assert.equal((await call(`/api/account/feedback/${id}`, { cookies: other.cookies })).status, 404);
    assert.equal((await call('/api/account/feedback', { cookies: other.cookies })).body.total, 0);
    assert.notEqual((await call('/api/account/feedback/claim', { cookies: other.cookies,
      body: { id, queryToken, expectedUserId: other.user.id } })).status, 200);

    const admin = await login('owner@example.test');
    const eventsURL = `/api/admin/feedback/${id}/events`;
    const update = (status, expectedVersion, publicReply = '') => ({
      expectedUserId: admin.user.id, expectedVersion, actionId: randomUUID(), status, publicReply,
      internalNote: 'Internal triage notes: private to the project team.', assignedTo: 'contractor',
    });
    const reviewAction = update('In Review', 1, `Review received (${locale}).`);
    assert.equal((await call(eventsURL, { cookies: user.cookies, body: reviewAction })).status, 403);
    assert.equal((await call(eventsURL, { body: reviewAction })).status, 401);
    assert.equal((await call('/api/feedback/lookup', { body: { id, queryToken } })).body.record.status, 'Submitted');
    assert.equal((await call(eventsURL, { cookies: admin.cookies, body: reviewAction })).status, 200);
    // Retry the exact authorized operation: one state change and one audit event.
    assert.equal((await call(eventsURL, { cookies: admin.cookies, body: reviewAction })).status, 200);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events WHERE feedback_id=?').get(id).n, 2);
    assert.equal((await call(eventsURL, { cookies: admin.cookies, body: update('In Review', 2) })).status, 200);
    const internalOnly = await call('/api/feedback/lookup', { body: { id, queryToken } });
    assert.equal(internalOnly.body.record.history.length, 2, 'An internal-only note is not a public update');
    assert.equal((await call(eventsURL, { cookies: admin.cookies, body: update('In Progress', 3, 'Access arrangements are being checked.') })).status, 200);
    const resolved = await call(eventsURL, { cookies: admin.cookies, body: update('Resolved', 4, 'The entrance information has been confirmed.') });
    assert.equal(resolved.status, 200, JSON.stringify(resolved.body));
    assert.equal(resolved.body.record.history.length, 5, 'The administrator retains the internal audit event');

    const signedOut = await call('/api/auth/logout', { cookies: admin.cookies, body: {} });
    assert.equal(signedOut.status, 200);
    assert.ok(signedOut.headers.getSetCookie().filter(value => /__Host-ml-(session|access|refresh)=/.test(value)).every(value => value.includes('Max-Age=0')));
    assert.equal((await call(`/api/admin/feedback/${id}`, { cookies: admin.cookies })).status, 401, 'Replaying pre-logout cookies must not restore administrator access');
    const tracked = await call('/api/feedback/lookup', { body: { id, queryToken } });
    assert.equal(tracked.status, 200);
    assert.equal(tracked.body.record.status, 'Resolved');
    assert.deepEqual(tracked.body.record.history.map(event => event.status), ['Submitted', 'In Review', 'In Progress', 'Resolved']);
    assert.equal(tracked.body.record.source, source);
    assert.equal(tracked.body.record.locale, locale);
    assert.equal(tracked.body.record.locationId, 'S07');
    assertPublicProjection(tracked.body);
    assert.equal(JSON.stringify(tracked.body).includes('Internal triage notes'), false);
    assert.deepEqual((await call(`/api/account/feedback/${id}`, { cookies: user.cookies })).body.record, tracked.body.record);
    assert.equal((await call('/api/feedback/lookup', { body: { id, queryToken: '0'.repeat(64) } })).status, 404);
    assert.equal((await call('/api/auth/logout', { cookies: user.cookies, body: {} })).status, 200);
    assert.equal((await call('/api/account/feedback', { cookies: user.cookies })).status, 401);
    assert.equal((await call('/api/feedback/lookup', { body: { id, queryToken } })).status, 200, 'The original receipt remains usable after account logout');
  });
}

test('Part B all administration modules reject public/user access and revoked administrator sessions', async t => {
  const { call, login, env, sqlite } = harness(t);
  const user = await login('user@example.test');
  const spoof = await call('/api/account/profile', { cookies: user.cookies, body: {
    expectedUserId: user.user.id, displayName: 'Self-declared project team', locale: 'en', stakeholders: ['project-team', 'contractor'],
  } });
  assert.equal(spoof.status, 200);
  assert.equal(spoof.body.user.role, 'user');
  const paths = ['/api/admin/feedback', '/api/admin/announcements', '/api/admin/businesses', '/api/admin/scenarios'];
  const before = sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n;
  for (const path of paths) for (const body of [undefined, {}]) {
    assert.equal((await call(path, { body, extraHeaders: { 'x-role': 'admin', 'oai-authenticated-user-email': 'owner@example.test' } })).status, 401, path);
    assert.equal((await call(path, { body, cookies: user.cookies })).status, 403, path);
  }
  const admin = await login('owner@example.test');
  for (const path of paths) assert.equal((await call(path, { cookies: admin.cookies })).status, 200, path);
  const revoked = { ...env, SUPABASE_ADMIN_UIDS: '' };
  for (const path of paths) assert.equal((await call(path, { cookies: admin.cookies, env: revoked })).status, 403, path);
  assert.equal((await call('/api/auth/session', { cookies: admin.cookies, env: revoked })).body.user.role, 'user');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, before);
});
