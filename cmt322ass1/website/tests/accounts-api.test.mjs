import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { safeReturnTo } from '../server/accounts-api.js';
import { authFixture, ADMIN, USER, OTHER, ADMIN_TOKEN, USER_TOKEN, sha } from './accounts-fixture.mjs';

const ORIGIN = 'https://mutialine.test';
const schema = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8');
function setup(databaseSchema = schema) {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON'); sqlite.exec(databaseSchema);
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
    async run() { return { success: true, meta: { changes: sqlite.prepare(this.sql).run(...this.args).changes } }; }
  }
  const DB = {
    prepare(sql) { return new Statement(sql); },
    failProfiles: false,
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(item => {
          if (this.failProfiles && /INSERT INTO user_profiles/.test(item.sql)) throw new Error('database unavailable');
          const prepared = sqlite.prepare(item.sql);
          if (/^SELECT\b|RETURNING/i.test(item.sql)) return { results: prepared.all(...item.args), meta: { changes: 0 } };
          return { results: [], meta: { changes: prepared.run(...item.args).changes } };
        });
        sqlite.exec('COMMIT'); return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return { sqlite, ...authFixture(sqlite, DB) };
}
async function call(env, path, { body, headers = {}, method = body === undefined ? 'GET' : 'POST', origin = ORIGIN } = {}) {
  const response = await handleFeedbackRequest(new Request(`${origin}${path}`, {
    method, headers: { 'cf-connecting-ip': '192.0.2.1', ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }), env);
  const text = await response.text();
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Referrer-Policy'), 'no-referrer');
  return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
}
function cookieHeaders(result, before = '') {
  const map = new Map(before.split(';').filter(Boolean).map(item => { const [key, ...rest] = item.trim().split('='); return [key, rest.join('=')]; }));
  for (const raw of result.headers.getSetCookie()) {
    const pair = raw.split(';')[0], equal = pair.indexOf('='), key = pair.slice(0, equal), value = pair.slice(equal + 1);
    if (/Max-Age=0(?:;|$)/.test(raw)) map.delete(key); else map.set(key, value);
  }
  return { Cookie: [...map].map(([key, value]) => `${key}=${value}`).join('; ') };
}
const loginBody = email => ({ email, password: 'correct-password-123', source: 'official', locale: 'zh-Hant', returnTo: '/map?station=S07&source=official' });
const draft = overrides => ({ locationId: 'S08', category: 'enquiry', title: 'Entrance information', description: 'Please clarify the entrance arrangements for visitors.', email: 'user@example.test', consent: true, source: 'demo', locale: 'en', requestId: randomUUID(), queryToken: 'e'.repeat(64), ...overrides });
async function submit(env, body = draft(), headers = {}) {
  const result = await call(env, '/api/feedback', { body, headers });
  assert.equal(result.status, 201, JSON.stringify(result.body)); return { ...result.body, input: body };
}

test('configuration fails closed and former platform identity cannot authorize users', async () => {
  const { env } = setup();
  const missing = { ...env, SUPABASE_PUBLISHABLE_KEY: '' };
  const state = await call(missing, '/api/auth/session');
  assert.equal(state.body.configured, false); assert.equal(state.body.authenticated, false);
  assert.deepEqual(state.body.providers, { email: false, google: false });
  assert.equal((await call(missing, '/api/auth/login', { body: loginBody('user@example.test') })).body.error, 'authNotConfigured');
  assert.equal((await call(env, '/api/admin/feedback', { headers: { 'oai-authenticated-user-id': 'owner', 'oai-authenticated-user-email': 'owner@example.test', 'x-role': 'admin', Authorization: 'Bearer forged' } })).status, 401);
  assert.equal((await call(env, '/api/auth/session', { headers: { Cookie: '__Host-ml-access=access-admin' } })).body.authenticated, false);
  const anonymous = await submit(missing);
  assert.equal(anonymous.record.status, 'Submitted');
});

test('registration delegates credentials and creates no application user until provider verifies the OTP', async () => {
  const { env, sqlite, state } = setup();
  const signup = await call(env, '/api/auth/signup', { body: loginBody('new@example.test') });
  assert.equal(signup.status, 200); assert.equal(signup.body.step, 'verify'); assert.equal(signup.body.retryAfter, 60);
  assert.equal(signup.headers.getSetCookie().length, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_users').get().n, 3);
  const sent = state.calls.find(item => item.name === 'signUp').input;
  assert.deepEqual(sent.options.data, { preferred_locale: 'zh-Hant' });
  assert.equal((await call(env, '/api/auth/login', { body: loginBody('new@example.test') })).body.error, 'emailNotVerified');
  assert.equal((await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '000000', type: 'signup' } })).body.error, 'invalidOtp');
  const verified = await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '123456', type: 'signup', source: 'official', returnTo: '/map?station=S08' } });
  assert.equal(verified.status, 200); assert.equal(verified.body.user.role, 'user'); assert.equal(verified.body.user.profileComplete, false);
  assert.match(verified.body.next, /^\/account\?section=profile&source=official&returnTo=/);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_users').get().n, 4);
  assert.ok(verified.headers.getSetCookie().every(value => value.includes('HttpOnly') && value.includes('Secure') && value.includes('SameSite=Lax') && value.includes('Path=/')));
  assert.equal(JSON.stringify(verified.body).includes('access_token'), false);
  assert.equal((await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '123456', type: 'signup' } })).body.error, 'invalidOtp');
  assert.equal(state.calls.filter(item => item.name === 'verifyOtp').at(-1).input.type, 'signup');
});

test('signup validates passwords and fields, and refuses disabled provider email confirmation', async () => {
  const { env, state } = setup();
  for (const change of [{ role: 'admin' }, { stakeholders: ['admin'] }, { email: 'invalid' }, { password: 'short' }, { password: 'x'.repeat(129) }]) {
    assert.equal((await call(env, '/api/auth/signup', { body: { ...loginBody('new@example.test'), ...change } })).status, 400);
  }
  assert.equal(state.calls.filter(item => item.name === 'signUp').length, 0);
  state.signupSession = true;
  const result = await call(env, '/api/auth/signup', { body: loginBody('new@example.test') });
  assert.equal(result.body.error, 'verificationRequired');
  assert.equal(result.headers.getSetCookie().some(value => value.includes('__Host-ml-session=')), false);
});

test('recovery OTP cannot be redeemed as signup, including for approved administrators', async () => {
  for (const email of ['user@example.test', 'owner@example.test']) {
    const { env, sqlite, state } = setup();
    const before = sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n;
    const denied = await call(env, '/api/auth/verify', { body: { email, token: '654321', type: 'signup' } });
    assert.equal(denied.status, 400);
    assert.equal(denied.body.error, 'invalidOtp');
    assert.equal(denied.headers.getSetCookie().length, 0);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n, before);
    assert.equal(state.codes.has('654321'), true, 'A purpose mismatch must not consume the recovery OTP');
    const verified = await call(env, '/api/auth/verify', { body: { email, token: '654321', type: 'recovery' } });
    assert.equal(verified.status, 200);
    assert.equal(verified.body.step, 'password');
    assert.equal(verified.body.user, null);
    assert.equal(verified.body.recoveryRequired, true);
    const metadata = await call(env, '/api/auth/session', { headers: cookieHeaders(verified) });
    assert.equal(metadata.body.authenticated, false);
    assert.equal(metadata.body.authorized, false);
  }
});

test('signup OTP cannot authorize password recovery and still completes registration normally', async () => {
  const { env, sqlite, state } = setup();
  await call(env, '/api/auth/signup', { body: loginBody('new@example.test') });
  const denied = await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '123456', type: 'recovery' } });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error, 'invalidOtp');
  assert.equal(denied.headers.getSetCookie().length, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_users').get().n, 3);
  assert.equal(state.codes.has('123456'), true);
  const verified = await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '123456', type: 'signup' } });
  assert.equal(verified.status, 200);
  assert.equal(verified.body.step, 'complete');
  assert.equal(verified.body.recoveryRequired, false);
  const metadata = await call(env, '/api/auth/session', { headers: cookieHeaders(verified) });
  assert.equal(metadata.body.authenticated, true);
  assert.equal(metadata.body.authorized, false);
  assert.equal((await call(env, '/api/auth/password', { body: { password: 'a-new-password-123' }, headers: cookieHeaders(verified) })).body.error, 'recoveryRequired');
});

test('login is provider-verified, guards all return paths, and never stores provider tokens in D1', async () => {
  const { env, sqlite } = setup();
  assert.equal((await call(env, '/api/auth/login', { body: { ...loginBody('user@example.test'), password: 'incorrect' } })).body.error, 'invalidCredentials');
  const result = await call(env, '/api/auth/login', { body: loginBody('user@example.test') });
  assert.equal(result.status, 200); assert.equal(result.body.next, '/map?station=S07&source=official');
  assert.equal(result.body.user.id, 'internal-user'); assert.equal(result.body.user.role, 'user');
  const session = await call(env, '/api/auth/session', { headers: cookieHeaders(result) });
  assert.equal(session.body.authenticated, true); assert.equal(session.body.authorized, false);
  assert.equal(Object.hasOwn(session.body.user, 'authUid'), false);
  const rows = sqlite.prepare('SELECT * FROM account_sessions').all();
  assert.ok(rows.every(row => /^[0-9a-f]{64}$/.test(row.token_hash)));
  assert.equal(JSON.stringify(rows).includes('access-user'), false); assert.equal(JSON.stringify(rows).includes('refresh-user'), false);
  for (const target of ['https://evil.test', '//evil.test', '/\\evil.test', '/api/auth/logout', '/login', '/admin/../evil', '/%2f%2fevil.test']) assert.equal(safeReturnTo(target, ORIGIN), '/account?source=demo');
  assert.equal(safeReturnTo('/map?station=S07&queryToken=private&returnTo=https://evil.test#map-section', ORIGIN), '/map?station=S07&source=demo#map-section');
});

test('safe return targets preserve only valid account tabs and still reject external destinations', () => {
  for (const tab of ['feedback', 'profile', 'security']) {
    assert.equal(safeReturnTo(`/account?source=official&tab=${tab}`, ORIGIN), `/account?source=official&tab=${tab}`);
    assert.equal(safeReturnTo(`/account.html?tab=${tab}`, ORIGIN), `/account.html?tab=${tab}&source=demo`);
  }
  for (const tab of ['admin', 'unknown', 'https://evil.test', 'security&queryToken=secret']) {
    const target = safeReturnTo('/account?' + new URLSearchParams({ tab }), ORIGIN);
    assert.equal(target, '/account?source=demo');
  }
  assert.equal(safeReturnTo('/map?station=S07&tab=security&queryToken=secret', ORIGIN), '/map?station=S07&source=demo');
  assert.equal(safeReturnTo('/account?tab=security&tab=unknown', ORIGIN), '/account?source=demo');
  for (const target of ['https://evil.test/account?tab=security', '//evil.test/account?tab=security', '/login?tab=security']) {
    assert.equal(safeReturnTo(target, ORIGIN), '/account?source=demo');
  }
});

test('stakeholder self-classification and provider metadata never grant administration', async () => {
  const { env, sqlite } = setup();
  const result = await call(env, '/api/account/profile', { body: { displayName: 'Penang visitor', locale: 'ms', stakeholders: ['project-team', 'contractor', 'resident'], expectedUserId: 'internal-user' }, headers: USER });
  assert.equal(result.status, 200); assert.equal(result.body.user.role, 'user'); assert.equal(result.body.user.locale, 'ms');
  assert.equal((await call(env, '/api/admin/feedback', { headers: USER })).status, 403);
  for (const body of [
    { displayName: 'Visitor', locale: 'en', stakeholders: [], role: 'admin' },
    { displayName: 'Visitor', locale: 'en', stakeholders: ['admin'] },
    { displayName: 'Visitor', locale: 'en', stakeholders: ['resident', 'resident'] },
    { displayName: ' ', locale: 'en', stakeholders: [] },
  ]) assert.equal((await call(env, '/api/account/profile', { body: { ...body, expectedUserId: 'internal-user' }, headers: USER })).status, 400);
  assert.equal(sqlite.prepare('SELECT role FROM account_users WHERE id=?').get('internal-user').role, 'user');
  const withoutRole = { ...env, SUPABASE_ADMIN_UIDS: '' };
  assert.equal((await call(withoutRole, '/api/admin/feedback', { headers: ADMIN })).status, 403);
  assert.equal(sqlite.prepare('SELECT role FROM account_users WHERE id=?').get('internal-admin').role, 'user');
  assert.equal((await call(env, '/api/admin/feedback', { headers: ADMIN })).status, 200);
  sqlite.prepare("UPDATE account_users SET status='disabled' WHERE id='internal-admin'").run();
  assert.equal((await call(env, '/api/admin/feedback', { headers: ADMIN })).status, 403);
});

test('anonymous and account-owned feedback remain isolated with public projections', async () => {
  const { env, sqlite } = setup();
  const anonymous = await submit(env), owned = await submit(env, draft({ source: 'official' }), USER), other = await submit(env, draft(), OTHER);
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, null);
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(owned.id).owner_user_id, 'internal-user');
  const list = await call(env, '/api/account/feedback', { headers: USER });
  assert.equal(list.body.total, 1); assert.equal(list.body.records[0].id, owned.id);
  assert.equal(list.body.records[0].status, 'Submitted');
  for (const key of ['email', 'owner_user_id', 'internalNote', 'actor', 'assignedTo']) assert.equal(Object.hasOwn(list.body.records[0], key), false);
  for (const id of [anonymous.id, other.id, 'FB-20990101-FFFFFFFF']) assert.equal((await call(env, `/api/account/feedback/${id}`, { headers: USER })).status, 404);
  assert.equal((await call(env, `/api/account/feedback/${owned.id}`, { headers: USER })).status, 200);
  assert.equal((await call(env, `/api/account/feedback/${owned.id}`)).status, 401);
  assert.equal((await call(env, '/api/feedback', { body: draft({ owner_user_id: 'internal-user' }) })).status, 400);
  assert.equal((await call(env, '/api/feedback/lookup', { body: { id: owned.id, queryToken: owned.input.queryToken } })).status, 200);
});

test('feedback idempotency freezes first-write ownership across login/logout/switches', async () => {
  const { env, sqlite } = setup();
  const anonymous = await submit(env), owned = await submit(env, draft(), USER);
  assert.equal((await call(env, '/api/feedback', { body: anonymous.input, headers: USER })).status, 200);
  assert.equal((await call(env, '/api/feedback', { body: owned.input })).status, 200);
  assert.equal((await call(env, '/api/feedback', { body: owned.input, headers: OTHER })).status, 200);
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, null);
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(owned.id).owner_user_id, 'internal-user');
  const before = sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n;
  assert.equal((await call(env, '/api/feedback', { body: draft(), headers: { Cookie: '__Host-ml-session=invalid' } })).body.error, 'sessionExpired');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, before);
});

// The Sites deployment checkout owns its generated migrations. Opt in with
// MUTIALINE_MIGRATIONS_DIR=<checkout>/drizzle to exercise those exact SQL files.
const migrationsDirectory = process.env.MUTIALINE_MIGRATIONS_DIR;
for (const databaseSource of ['current schema', 'Sites migrations']) {
  test(`${databaseSource}: fresh signup claims anonymous feedback without changing its public history`, {
    skip: databaseSource === 'Sites migrations' && !migrationsDirectory ? 'Set MUTIALINE_MIGRATIONS_DIR to the deployment drizzle directory' : false,
  }, async t => {
    let databaseSchema = schema;
    if (databaseSource === 'Sites migrations') {
      const files = readdirSync(migrationsDirectory).filter(name => /^\d+.*\.sql$/.test(name)).sort();
      assert.ok(files.length > 0, 'The configured migration directory must contain SQL migrations');
      databaseSchema = files.map(name => readFileSync(join(migrationsDirectory, name), 'utf8')).join('\n');
    }
    const { env, sqlite } = setup(databaseSchema);
    t.after(() => sqlite.close());
    const anonymous = await submit(env);
    assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, null);
    assert.equal(anonymous.record.status, 'Submitted');
    assert.equal(anonymous.record.history.length, 1);
    const usersBefore = sqlite.prepare('SELECT COUNT(*) AS count FROM account_users').get().count;

    const signup = await call(env, '/api/auth/signup', { body: loginBody('new@example.test') });
    assert.equal(signup.status, 200); assert.equal(signup.body.step, 'verify');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM account_users').get().count, usersBefore);
    const verified = await call(env, '/api/auth/verify', { body: { email: 'new@example.test', token: '123456', type: 'signup' } });
    assert.equal(verified.status, 200);
    const headers = cookieHeaders(verified);
    const session = await call(env, '/api/auth/session', { headers });
    assert.equal(session.status, 200); assert.equal(session.body.authenticated, true);
    assert.equal(session.body.user.profileComplete, false, 'The claim API accepts the new session before profile completion');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM account_users').get().count, usersBefore + 1);
    const userId = session.body.user.id;
    const claimBody = { id: anonymous.id, queryToken: anonymous.input.queryToken, expectedUserId: userId };
    const claimed = await call(env, '/api/account/feedback/claim', { body: claimBody, headers });
    assert.equal(claimed.status, 200);
    assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, userId);
    assert.deepEqual(claimed.body.record, anonymous.record, 'Claiming must not change status, version, timestamps or public history');

    const list = await call(env, '/api/account/feedback', { headers });
    assert.equal(list.status, 200); assert.equal(list.body.total, 1);
    assert.equal(list.body.records[0].id, anonymous.id); assert.equal(list.body.records[0].status, 'Submitted');
    const detail = await call(env, `/api/account/feedback/${anonymous.id}`, { headers });
    assert.equal(detail.status, 200); assert.deepEqual(detail.body.record, anonymous.record);
    const replay = await call(env, '/api/account/feedback/claim', { body: claimBody, headers });
    assert.equal(replay.status, 200); assert.deepEqual(replay.body.record, anonymous.record);
    const lookup = await call(env, '/api/feedback/lookup', { body: { id: anonymous.id, queryToken: anonymous.input.queryToken } });
    assert.equal(lookup.status, 200); assert.deepEqual(lookup.body.record, anonymous.record);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM feedback_events WHERE feedback_id=?').get(anonymous.id).count, 1);
    assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
  });
}

test('claim requires the private key, is atomic, and never links records by email', async () => {
  const { env, sqlite } = setup();
  const anonymous = await submit(env);
  const body = { id: anonymous.id, queryToken: anonymous.input.queryToken };
  assert.equal((await call(env, '/api/account/feedback/claim', { body: { ...body, queryToken: 'f'.repeat(64), expectedUserId: 'internal-user' }, headers: USER })).body.error, 'claimUnavailable');
  const contenders = await Promise.all([
    call(env, '/api/account/feedback/claim', { body: { ...body, expectedUserId: 'internal-user' }, headers: USER }),
    call(env, '/api/account/feedback/claim', { body: { ...body, expectedUserId: 'internal-other' }, headers: OTHER }),
  ]);
  assert.deepEqual(contenders.map(item => item.status).sort(), [200, 404]);
  const owner = sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id;
  const headers = owner === 'internal-user' ? USER : OTHER;
  assert.equal((await call(env, '/api/account/feedback/claim', { body: { ...body, expectedUserId: owner }, headers })).status, 200);
  assert.equal((await call(env, '/api/feedback/lookup', { body })).status, 200);
  assert.equal(sqlite.prepare('SELECT status FROM feedback WHERE id=?').get(anonymous.id).status, 'Submitted');
});

test('profile and claim writes reject a missing or changed draft owner before mutation', async () => {
  const { env, sqlite } = setup();
  const anonymous = await submit(env);
  for (const expectedUserId of [undefined, 'internal-user', 'unknown-user']) {
    const profile = await call(env, '/api/account/profile', {
      body: { displayName: 'Previous account draft', locale: 'zh-Hans', stakeholders: ['resident'], expectedUserId }, headers: OTHER,
    });
    assert.equal(profile.status, 409);
    assert.equal(profile.body.error, 'sessionChanged');
    const claim = await call(env, '/api/account/feedback/claim', {
      body: { id: anonymous.id, queryToken: anonymous.input.queryToken, expectedUserId }, headers: OTHER,
    });
    assert.equal(claim.status, 409);
    assert.equal(claim.body.error, 'sessionChanged');
    assert.equal(sqlite.prepare('SELECT display_name FROM user_profiles WHERE user_id=?').get('internal-other').display_name, 'other');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM user_stakeholders WHERE user_id=?').get('internal-other').n, 0);
    assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, null);
  }
  const profile = await call(env, '/api/account/profile', {
    body: { displayName: 'Current account draft', locale: 'en', stakeholders: [], expectedUserId: 'internal-other' }, headers: OTHER,
  });
  assert.equal(profile.status, 200);
  const claim = await call(env, '/api/account/feedback/claim', {
    body: { id: anonymous.id, queryToken: anonymous.input.queryToken, expectedUserId: 'internal-other' }, headers: OTHER,
  });
  assert.equal(claim.status, 200);
  assert.equal(sqlite.prepare('SELECT owner_user_id FROM feedback WHERE id=?').get(anonymous.id).owner_user_id, 'internal-other');
});

test('logout revokes a copied app cookie even when provider logout fails', async () => {
  const { env, state } = setup(); state.signoutFail = true;
  const result = await call(env, '/api/auth/logout', { body: {}, headers: USER });
  assert.equal(result.status, 200);
  assert.ok(result.headers.getSetCookie().filter(value => /access=|refresh=|session=/.test(value)).every(value => value.includes('Max-Age=0')));
  assert.equal((await call(env, '/api/account/profile', { headers: USER })).status, 401);
  assert.equal((await call(env, '/api/account/profile', { headers: OTHER })).status, 200);
});

test('password changes require a fresh recovery OTP and revoke all app sessions', async () => {
  const { env, sqlite, state } = setup();
  assert.equal((await call(env, '/api/auth/password', { body: { password: 'a-new-password-123' }, headers: USER })).body.error, 'recoveryRequired');
  const verify = await call(env, '/api/auth/verify', { body: { email: 'user@example.test', token: '654321', type: 'recovery' } });
  assert.equal(verify.body.step, 'password');
  assert.equal(state.calls.find(item => item.name === 'verifyOtp').input.type, 'recovery');
  const recoveredCookie = cookieHeaders(verify);
  const reset = await call(env, '/api/auth/password', { body: { password: 'a-new-password-123' }, headers: recoveredCookie });
  assert.equal(reset.status, 200); assert.equal(reset.body.next, '/login?reset=complete');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE user_id=?').get('internal-user').n, 0);
  assert.equal((await call(env, '/api/account/profile', { headers: USER })).status, 401);
  assert.equal((await call(env, '/api/account/profile', { headers: recoveredCookie })).status, 401);
  assert.equal(state.calls.filter(item => item.name === 'signOut').at(-1).input.scope, 'global');
});

test('expired recovery authorization cannot update passwords', async () => {
  const { env, sqlite } = setup();
  sqlite.prepare('UPDATE account_sessions SET recovery_until=1 WHERE token_hash=?').run(sha(USER_TOKEN));
  const result = await call(env, '/api/auth/password', { body: { password: 'a-new-password-123' }, headers: USER });
  assert.equal(result.body.error, 'recoveryRequired');
});

test('recovery OTP grants only reset/logout/status capability, including for approved administrators', async () => {
  for (const email of ['user@example.test', 'owner@example.test']) {
    const { env, sqlite } = setup();
    const existing = await submit(env);
    const recovery = await call(env, '/api/auth/verify', { body: { email, token: '654321', type: 'recovery' } });
    assert.equal(recovery.status, 200); assert.equal(recovery.body.user, null); assert.equal(recovery.body.recoveryRequired, true);
    const headers = cookieHeaders(recovery);
    const sessionRow = sqlite.prepare('SELECT * FROM account_sessions WHERE recovery_until>0').get();
    assert.equal(sessionRow.expires_at, sessionRow.recovery_until);
    assert.ok(sessionRow.expires_at <= Math.floor(Date.now() / 1000) + 600);
    assert.ok(recovery.headers.getSetCookie().every(value => /Max-Age=600(?:;|$)/.test(value)));
    for (const path of ['/api/auth/session', '/api/admin/session']) {
      const metadata = await call(env, path, { headers });
      assert.equal(metadata.body.authenticated, false); assert.equal(metadata.body.authorized, false);
      assert.equal(metadata.body.user, null); assert.equal(metadata.body.recoveryRequired, true);
      assert.equal(metadata.body.next, '/login?step=password');
      assert.equal(JSON.stringify(metadata.body).includes(email), false);
    }
    for (const [path, body] of [
      ['/api/account/profile'], ['/api/account/feedback'], [`/api/account/feedback/${existing.id}`],
      ['/api/admin/feedback'], [`/api/admin/feedback/${existing.id}`],
      ['/api/account/profile', { displayName: 'Bypass', locale: 'en', stakeholders: ['contractor'] }],
      ['/api/account/feedback/claim', { id: existing.id, queryToken: existing.input.queryToken }],
      ['/api/feedback', draft()],
      ['/api/feedback', existing.input], // Even a retry must not turn recovery into normal identity.
      ['/api/feedback/lookup', { id: existing.id, queryToken: existing.input.queryToken }],
      [`/api/admin/feedback/${existing.id}/events`, { expectedVersion: 1, actionId: randomUUID(), status: 'In Review', publicReply: 'Attempt from recovery context' }],
      ['/api/auth/login', loginBody(email)], ['/api/auth/signup', loginBody('new@example.test')],
      ['/api/auth/verify', { email, token: '123456', type: 'signup' }],
      ['/api/auth/google'], ['/api/auth/callback?code=valid-code'],
    ]) {
      const denied = await call(env, path, { body, headers });
      assert.equal(denied.status, 403, path); assert.equal(denied.body.error, 'recoveryRequired', path);
    }
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 1);
    assert.equal(sqlite.prepare('SELECT owner_user_id,status FROM feedback').get().owner_user_id, null);
    assert.equal(sqlite.prepare('SELECT owner_user_id,status FROM feedback').get().status, 'Submitted');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback_events').get().n, 1);
    assert.equal((await call(env, '/api/auth/logout', { body: {}, headers })).status, 200);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE recovery_until>0').get().n, 0);
  }
});

test('expired recovery state is deleted, clears cookies, and never becomes an anonymous or normal session', async () => {
  const { env, sqlite } = setup();
  const recovery = await call(env, '/api/auth/verify', { body: { email: 'owner@example.test', token: '654321', type: 'recovery' } });
  const headers = cookieHeaders(recovery);
  sqlite.prepare('UPDATE account_sessions SET recovery_until=1 WHERE recovery_until>0').run();
  const denied = await call(env, '/api/feedback', { body: draft(), headers });
  assert.equal(denied.status, 401); assert.equal(denied.body.error, 'recoveryRequired');
  assert.ok(denied.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE recovery_until>0').get().n, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  assert.equal((await call(env, '/api/admin/feedback', { headers })).status, 401);
  assert.equal((await call(env, '/api/auth/password', { body: { password: 'a-new-password-123' }, headers })).status, 401);
  const second = setup();
  const secondRecovery = await call(second.env, '/api/auth/verify', { body: { email: 'user@example.test', token: '654321', type: 'recovery' } });
  second.sqlite.prepare('UPDATE account_sessions SET expires_at=1 WHERE recovery_until>0').run();
  const metadata = await call(second.env, '/api/auth/session', { headers: cookieHeaders(secondRecovery) });
  assert.equal(metadata.body.authenticated, false); assert.equal(metadata.body.authorized, false);
  assert.equal(metadata.body.user, null); assert.equal(metadata.body.recoveryRequired, false); assert.equal(metadata.body.recoveryExpired, true);
  assert.equal(second.sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE recovery_until>0').get().n, 0);
});

test('email verification obeys disabled email capability for signup and recovery alike', async () => {
  const { env, state, sqlite } = setup();
  const disabled = { ...env, AUTH_EMAIL_ENABLED: 'false' };
  for (const type of ['signup', 'recovery']) {
    const result = await call(disabled, '/api/auth/verify', { body: { email: 'user@example.test', token: '123456', type } });
    assert.equal(result.status, 503); assert.equal(result.body.error, 'authNotConfigured');
    assert.equal(result.headers.getSetCookie().length, 0);
  }
  assert.equal(state.calls.filter(item => item.name === 'verifyOtp').length, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n, 3);
});

test('Google delegates PKCE, uses a fixed callback, consumes flow, and rejects forged redirects', async () => {
  const { env, state } = setup();
  const start = await call(env, '/api/auth/google?returnTo=%2Fmap%3Fstation%3DS19&source=official&locale=zh-Hans');
  assert.equal(start.status, 303); assert.match(start.headers.get('Location'), /^https:\/\/fixture\.supabase\.co\/auth\/v1\/authorize/);
  const invocation = state.calls.find(item => item.name === 'signInWithOAuth').input;
  assert.equal(invocation.provider, 'google'); assert.equal(invocation.options.redirectTo, `${ORIGIN}/api/auth/callback`);
  assert.equal(invocation.options.queryParams.state, undefined);
  assert.ok(start.headers.getSetCookie().every(value => value.includes('HttpOnly') && value.includes('Max-Age=600')));
  const cookies = cookieHeaders(start);
  const callback = await call(env, '/api/auth/callback?code=valid-code', { headers: cookies });
  assert.equal(callback.status, 303); assert.equal(callback.headers.get('Location'), '/map?station=S19&source=official');
  const after = cookieHeaders(callback, cookies.Cookie);
  assert.equal(after.Cookie.includes('__Host-ml-pkce='), false); assert.equal(after.Cookie.includes('__Host-ml-flow='), false);
  const replay = await call(env, '/api/auth/callback?code=valid-code', { headers: after });
  assert.equal(replay.headers.get('Location'), '/login?error=invalidCallback');
  const forged = await call(env, '/api/auth/callback?code=valid-code');
  assert.equal(forged.headers.get('Location'), '/login?error=invalidCallback');
  assert.equal((await call(env, '/api/auth/google', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  state.providerUrl = 'https://evil.test/login';
  assert.equal((await call(env, '/api/auth/google')).status, 503);
});

test('Google cancellation and missing provider configuration fail without creating sessions', async () => {
  const { env } = setup();
  assert.equal((await call({ ...env, AUTH_GOOGLE_ENABLED: 'false' }, '/api/auth/google')).body.error, 'authNotConfigured');
  const start = await call(env, '/api/auth/google?locale=ms&source=official');
  const cancel = await call(env, '/api/auth/callback?error=access_denied', { headers: cookieHeaders(start) });
  const destination = new URL(cancel.headers.get('Location'), ORIGIN);
  assert.equal(destination.pathname, '/login');assert.equal(destination.searchParams.get('error'), 'oauthCancelled');
  assert.equal(destination.searchParams.get('source'), 'official');assert.equal(destination.searchParams.get('locale'), 'ms');
  assert.equal(destination.searchParams.get('returnTo'), '/account?source=official');
  assert.equal(cancel.headers.getSetCookie().some(value => /^__Host-ml-session=/.test(value)), false);
});

test('Google cancellation and exchange errors preserve sanitized task targets for retry', async () => {
  for (const outcome of ['cancel', 'exchange']) {
    for (const target of ['/map?source=official&station=S19&view=streets&queryToken=secret', '/account?tab=security&source=official', 'https://evil.test/steal']) {
      const { env, state } = setup();
      const start = await call(env, '/api/auth/google?' + new URLSearchParams({ returnTo: target, source: 'official', locale: 'zh-Hant' }));
      if (outcome === 'exchange') state.fail.exchangeCodeForSession = { status: 400, code: 'invalid_grant' };
      const callback = await call(env, outcome === 'cancel' ? '/api/auth/callback?error=access_denied' : '/api/auth/callback?code=expired-code', { headers: cookieHeaders(start) });
      const destination = new URL(callback.headers.get('Location'), ORIGIN);
      assert.equal(destination.origin, ORIGIN);assert.equal(destination.pathname, '/login');
      assert.equal(destination.searchParams.get('error'), outcome === 'cancel' ? 'oauthCancelled' : 'invalidCallback');
      assert.equal(destination.searchParams.get('source'), 'official');assert.equal(destination.searchParams.get('locale'), 'zh-Hant');
      assert.equal(destination.searchParams.get('returnTo'), safeReturnTo(target, ORIGIN, 'official'));
      assert.equal(destination.href.includes('secret'), false);
      assert.equal(callback.headers.getSetCookie().some(value => /^__Host-ml-session=/.test(value)), false);
      const after = cookieHeaders(callback, cookieHeaders(start).Cookie);
      assert.equal(after.Cookie.includes('__Host-ml-pkce='), false);assert.equal(after.Cookie.includes('__Host-ml-flow='), false);
    }
  }
});

test('expired access tokens refresh through provider and invalid refresh clears authentication', async () => {
  const { env, state } = setup();
  const expired = { Cookie: USER.Cookie.replace('access-user', 'expired-access') };
  const result = await call(env, '/api/auth/session', { headers: expired });
  assert.equal(result.body.authenticated, true); assert.equal(state.refreshCount, 1);
  assert.ok(result.headers.getSetCookie().some(value => value.startsWith('__Host-ml-access=renewed-user')));
  const badRefresh = { Cookie: USER.Cookie.replace('access-user', 'expired-access').replace('refresh-user', 'revoked-refresh') };
  const invalid = await call(env, '/api/auth/session', { headers: badRefresh });
  assert.equal(invalid.body.authenticated, false);
  assert.ok(invalid.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
});

test('provider outage never silently downgrades signed-in feedback to anonymous', async () => {
  const { env, state, sqlite } = setup(); state.fail.getUser = { status: 503 };
  const result = await call(env, '/api/feedback', { body: draft(), headers: USER });
  assert.equal(result.status, 503); assert.equal(result.body.error, 'unavailable');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  assert.equal(result.headers.getSetCookie().length, 0);
});

test('auth/profile/claim writes require same origin and expose no provider errors', async () => {
  const { env, state } = setup();
  for (const [path, body, identity] of [
    ['/api/auth/login', loginBody('user@example.test'), {}], ['/api/auth/logout', {}, USER],
    ['/api/account/profile', { displayName: 'Name', locale: 'en', stakeholders: [] }, USER],
    ['/api/account/feedback/claim', { id: 'FB-20261023-1234ABCD', queryToken: 'e'.repeat(64) }, USER],
  ]) {
    for (const headers of [{ Origin: 'https://evil.test' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) assert.equal((await call(env, path, { body, headers: { ...identity, ...headers } })).status, 403);
  }
  state.fail.signInWithPassword = { code: 'SQL provider-secret invalid server response', status: 400 };
  assert.deepEqual((await call(env, '/api/auth/login', { body: loginBody('user@example.test') })).body, { ok: false, error: 'invalidCredentials' });
});

test('OTP/mail attempts are limited and generic recovery does not enumerate accounts', async () => {
  const { env } = setup();
  const recover = await call(env, '/api/auth/recovery', { body: { email: 'unknown@example.test' } });
  assert.equal(recover.status, 200); assert.equal(recover.body.step, 'verify');
  assert.equal((await call(env, '/api/auth/recovery', { body: { email: 'unknown@example.test' } })).status, 429);
  for (let index = 0; index < 20; index++) assert.equal((await call(env, '/api/auth/verify', { body: { email: 'user@example.test', token: '000000', type: 'signup' } })).status, 400);
  const limited = await call(env, '/api/auth/verify', { body: { email: 'user@example.test', token: '000000', type: 'signup' } });
  assert.equal(limited.status, 429); assert.ok(Number(limited.headers.get('Retry-After')) > 0);
});

test('failed account profile persistence never reports login success', async () => {
  const { env, sqlite } = setup(); env.DB.failProfiles = true;
  const before = sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n;
  const result = await call(env, '/api/auth/login', { body: loginBody('user@example.test') });
  assert.equal(result.status, 503); assert.equal(result.body.ok, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n, before);
  assert.equal(result.headers.getSetCookie().length, 0);
});

test('normal user and admin sessions expire exactly after 30 idle minutes despite polling', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  for (const [headers, token, endpoint] of [[USER, USER_TOKEN, '/api/auth/session'], [ADMIN, ADMIN_TOKEN, '/api/admin/session']]) {
    const { env, sqlite } = setup();
    const started = Math.floor(Date.now() / 1000);
    for (const seconds of [600, 600, 599]) {
      t.mock.timers.tick(seconds * 1000);
      const polled = await call(env, endpoint, { headers });
      assert.equal(polled.body.authenticated, true);
      assert.equal(polled.body.sessionTiming.idleExpiresAt, (started + 1800) * 1000);
      assert.equal(polled.body.sessionTiming.idleTimeoutSeconds, 1800);
      assert.equal(sqlite.prepare('SELECT last_activity_at FROM account_sessions WHERE token_hash=?').get(sha(token)).last_activity_at, started);
    }
    t.mock.timers.tick(1000);
    const expired = await call(env, endpoint, { headers });
    assert.equal(expired.body.authenticated, false);
    assert.equal(expired.body.authorized, false);
    assert.equal(expired.body.user, null);
    assert.equal(expired.body.sessionExpired, true);
    assert.equal(Object.hasOwn(expired.body, 'sessionTiming'), false);
    assert.ok(expired.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE token_hash=?').get(sha(token)).n, 0);
    assert.equal((await call(env, '/api/account/profile', { headers })).status, 401);
    const attempted = await call(env, '/api/feedback', { body: draft(), headers });
    assert.equal(attempted.status, 401); assert.equal(attempted.body.error, 'sessionExpired');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
    sqlite.close();
  }
});

test('explicit account-bound activity renews normal sessions without extending their hard deadline', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  for (const [headers, token, uid] of [[USER, USER_TOKEN, 'internal-user'], [ADMIN, ADMIN_TOKEN, 'internal-admin']]) {
    const { env, sqlite } = setup();
    const started = Math.floor(Date.now() / 1000);
    const hard = sqlite.prepare('SELECT expires_at FROM account_sessions WHERE token_hash=?').get(sha(token)).expires_at;
    t.mock.timers.tick(1700000);
    const renewed = await call(env, '/api/auth/activity', { headers, body: { expectedUserId: uid } });
    assert.equal(renewed.status, 200);
    assert.equal(renewed.body.authenticated, true);
    assert.equal(renewed.body.user.id, uid);
    assert.equal(renewed.body.sessionTiming.idleExpiresAt, (started + 3500) * 1000);
    assert.equal(renewed.body.sessionTiming.expiresAt, hard * 1000);
    assert.equal(renewed.body.sessionTiming.serverNow, (started + 1700) * 1000);
    t.mock.timers.tick(100000);
    assert.equal((await call(env, '/api/account/profile', { headers })).status, 200, 'Activity extends the session past its original idle deadline');
    sqlite.close();
  }
});

test('activity rejects missing or changed account identity, unsafe origins and GET without renewal', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  const { env, sqlite } = setup();
  const before = sqlite.prepare('SELECT last_activity_at FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).last_activity_at;
  t.mock.timers.tick(600000);
  for (const body of [{}, { expectedUserId: 'internal-admin' }, { expectedUserId: 'internal-other' }]) {
    const result = await call(env, '/api/auth/activity', { headers: USER, body });
    assert.equal(result.status, 409); assert.equal(result.body.error, 'sessionChanged');
  }
  for (const headers of [{ Origin: 'https://evil.test' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await call(env, '/api/auth/activity', { headers: { ...USER, ...headers }, body: { expectedUserId: 'internal-user' } })).status, 403);
  }
  assert.equal((await call(env, '/api/auth/activity', { headers: USER })).status, 405);
  assert.equal((await call(env, '/api/auth/activity', { body: { expectedUserId: 'internal-user' } })).status, 401);
  assert.equal(sqlite.prepare('SELECT last_activity_at FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).last_activity_at, before);
});

test('activity cannot revive an idle-expired, logged-out or pre-migration session', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  for (const reason of ['idle', 'logout', 'migration']) {
    const { env, sqlite } = setup();
    if (reason === 'idle') t.mock.timers.tick(1800000);
    if (reason === 'logout') assert.equal((await call(env, '/api/auth/logout', { headers: USER, body: {} })).status, 200);
    if (reason === 'migration') sqlite.prepare('UPDATE account_sessions SET last_activity_at=0 WHERE token_hash=?').run(sha(USER_TOKEN));
    const result = await call(env, '/api/auth/activity', { headers: USER, body: { expectedUserId: 'internal-user' } });
    assert.equal(result.status, 401, reason); assert.equal(result.body.error, 'sessionExpired', reason);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).n, 0);
    assert.ok(result.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
    sqlite.close();
  }
});

test('seven-day absolute expiry caps the idle deadline and cannot be renewed', async t => {
  const start = 2000000000000;
  t.mock.timers.enable({ apis: ['Date'], now: start });
  const { env, sqlite } = setup();
  const loggedIn = await call(env, '/api/auth/login', { body: loginBody('user@example.test') });
  const headers = cookieHeaders(loggedIn);
  const row = sqlite.prepare('SELECT * FROM account_sessions WHERE user_id=? ORDER BY expires_at DESC').get('internal-user');
  assert.equal(row.expires_at * 1000, start + 7 * 86400000);
  // Represent a session that has been actively used up to the last minute.
  t.mock.timers.tick(7 * 86400000 - 60000);
  sqlite.prepare('UPDATE account_sessions SET last_activity_at=? WHERE token_hash=?').run(Math.floor(Date.now() / 1000), row.token_hash);
  const lastActivity = await call(env, '/api/auth/activity', { headers, body: { expectedUserId: 'internal-user' } });
  assert.equal(lastActivity.status, 200);
  assert.equal(lastActivity.body.sessionTiming.idleExpiresAt, row.expires_at * 1000);
  t.mock.timers.tick(60000);
  const expired = await call(env, '/api/auth/activity', { headers, body: { expectedUserId: 'internal-user' } });
  assert.equal(expired.status, 401); assert.equal(expired.body.error, 'sessionExpired');
});

test('recovery sessions keep their fixed ten-minute scope and cannot renew through activity', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  const { env, sqlite } = setup();
  const recovery = await call(env, '/api/auth/verify', { body: { email: 'owner@example.test', token: '654321', type: 'recovery' } });
  const headers = cookieHeaders(recovery);
  const row = sqlite.prepare('SELECT * FROM account_sessions WHERE recovery_until>0').get();
  t.mock.timers.tick(599000);
  const metadata = await call(env, '/api/auth/session', { headers });
  assert.equal(metadata.body.recoveryRequired, true);
  assert.equal(Object.hasOwn(metadata.body, 'sessionTiming'), false);
  const activity = await call(env, '/api/auth/activity', { headers, body: { expectedUserId: 'internal-admin' } });
  assert.equal(activity.status, 403); assert.equal(activity.body.error, 'recoveryRequired');
  assert.deepEqual(sqlite.prepare('SELECT * FROM account_sessions WHERE recovery_until>0').get(), row);
  t.mock.timers.tick(1000);
  const expired = await call(env, '/api/auth/session', { headers });
  assert.equal(expired.body.recoveryExpired, true); assert.equal(expired.body.authenticated, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE recovery_until>0').get().n, 0);
});

test('provider I/O crossing the idle boundary cannot authorize a protected mutation', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  const { env, sqlite } = setup();
  t.mock.timers.tick(1799000);
  const factory = env.AUTH_CLIENT_FACTORY;
  env.AUTH_CLIENT_FACTORY = (...args) => {
    const sdk = factory(...args), getUser = sdk.auth.getUser;
    sdk.auth.getUser = async token => { t.mock.timers.tick(1000); return getUser(token); };
    return sdk;
  };
  const result = await call(env, '/api/account/profile', { headers: USER, body: { expectedUserId: 'internal-user', displayName: 'Must not save', locale: 'en', stakeholders: [] } });
  assert.equal(result.status, 401); assert.equal(result.body.error, 'sessionExpired');
  assert.equal(sqlite.prepare('SELECT display_name FROM user_profiles WHERE user_id=?').get('internal-user').display_name, 'user');
});

test('logout during provider verification is respected before a protected write', async () => {
  const { env, sqlite } = setup();
  const factory = env.AUTH_CLIENT_FACTORY;
  env.AUTH_CLIENT_FACTORY = (...args) => {
    const sdk = factory(...args), getUser = sdk.auth.getUser;
    sdk.auth.getUser = async token => {
      const logout = await call(env, '/api/auth/logout', { headers: USER, body: {} });
      assert.equal(logout.status, 200);
      return getUser(token);
    };
    return sdk;
  };
  const result = await call(env, '/api/feedback', { headers: USER, body: draft() });
  assert.equal(result.status, 401); assert.equal(result.body.error, 'sessionExpired');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).n, 0);
});

test('atomic activity update never recreates a session removed after identity verification', async () => {
  const { env, sqlite } = setup();
  const prepare = env.DB.prepare;
  env.DB.prepare = sql => {
    const statement = prepare(sql);
    if (!sql.startsWith('UPDATE account_sessions SET last_activity_at=')) return statement;
    const bind = statement.bind.bind(statement);
    statement.bind = (...args) => {
      const bound = bind(...args), first = bound.first.bind(bound);
      bound.first = async () => { sqlite.prepare('DELETE FROM account_sessions WHERE token_hash=?').run(sha(USER_TOKEN)); return first(); };
      return bound;
    };
    return statement;
  };
  const result = await call(env, '/api/auth/activity', { headers: USER, body: { expectedUserId: 'internal-user' } });
  assert.equal(result.status, 401); assert.equal(result.body.error, 'sessionExpired');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).n, 0);
});

test('expiry cleanup does not delete a concurrently renewed valid session', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000000000000 });
  const { env, sqlite } = setup();
  const started = Math.floor(Date.now() / 1000);
  t.mock.timers.tick(1800000);
  const prepare = env.DB.prepare;
  let renewed = false;
  env.DB.prepare = sql => {
    const statement = prepare(sql);
    if (!sql.startsWith('DELETE FROM account_sessions WHERE token_hash=? AND')) return statement;
    const bind = statement.bind.bind(statement);
    statement.bind = (...args) => {
      const bound = bind(...args), run = bound.run.bind(bound);
      bound.run = async () => {
        if (!renewed) { sqlite.prepare('UPDATE account_sessions SET last_activity_at=? WHERE token_hash=?').run(started + 1799, sha(USER_TOKEN)); renewed = true; }
        return run();
      };
      return bound;
    };
    return statement;
  };
  const result = await call(env, '/api/auth/session', { headers: USER });
  assert.equal(result.body.authenticated, true);
  assert.equal(result.body.sessionTiming.idleExpiresAt, (started + 3599) * 1000);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE token_hash=?').get(sha(USER_TOKEN)).n, 1);
});

test('QA Q09/Q11: clamp filtered pages and batch private histories regardless of page size',async()=>{
  const {env,sqlite}=setup();
  const insert=sqlite.prepare("INSERT INTO feedback VALUES (?,?,'x','y','enquiry','Example','Synthetic question',NULL,'internal-user','S07','{}','demo','en','2026-10-22','2026-10-22','2026-10-22','Submitted',1,'','initial')");
  let reads=0;
  const prepare=env.DB.prepare.bind(env.DB);
  env.DB.prepare=sql=>{if(/FROM feedback\b|FROM feedback_events/.test(sql))reads++;return prepare(sql);};
  for(const [total,page,expected,count] of [[0,1,1,0],[1,1,1,1],[20,2,1,20],[21,2,2,1],[40,3,2,20]]){
    for(let i=sqlite.prepare('SELECT count(*) AS n FROM feedback').get().n;i<total;i++) insert.run('FB-20261022-'+String(i).padStart(8,'0'),randomUUID());
    const queue=await call(env,'/api/admin/feedback?status=Submitted&page='+page,{headers:ADMIN});
    assert.equal(queue.body.page,expected);assert.equal(queue.body.records.length,count);
    reads=0;
    const start=performance.now();
    const own=await call(env,'/api/account/feedback',{headers:USER});
    assert.equal(own.body.records.length,Math.min(total,20));
    assert.equal(reads,3);
    console.log('QA history',total,reads,Buffer.byteLength(JSON.stringify(own.body)),(performance.now()-start).toFixed(2));
    const other=await call(env,'/api/account/feedback',{headers:OTHER});
    assert.equal(other.body.records.length,0);
  }
});
