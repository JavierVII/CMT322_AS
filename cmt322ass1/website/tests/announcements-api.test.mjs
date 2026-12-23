import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { demoAnnouncements, demoScenarios } from '../assets/js/demo-impact-data.js';
import { authFixture, ADMIN, USER, OTHER_UID, OTHER } from './accounts-fixture.mjs';

const ORIGIN = 'https://mutialine.test';
const schema = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8');
const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON'); sqlite.exec(schema);
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
  }
  const DB = {
    failEvents: false,
    prepare(sql) { return new Statement(sql); },
    async batch(statements) {
      sqlite.exec('BEGIN TRANSACTION');
      try {
        const result = statements.map(item => {
          if (DB.failEvents && item.sql.startsWith('INSERT INTO announcement_events')) throw new Error('Injected audit failure');
          const query = sqlite.prepare(item.sql);
          if (/^SELECT\b/i.test(item.sql)) return { results: query.all(...item.args), success: true, meta: { changes: 0 } };
          const write = query.run(...item.args);
          return { results: [], success: true, meta: { changes: write.changes } };
        });
        sqlite.exec('COMMIT'); return result;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return { sqlite, DB, ...authFixture(sqlite, DB) };
}
async function call(env, path, { body, headers = {}, method = body === undefined ? 'GET' : 'POST' } = {}) {
  const request = new Request(`${ORIGIN}${path}`, { method,
    headers: { ...(body === undefined ? {} : { Origin: ORIGIN, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const response = await handleFeedbackRequest(request, env);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  return { status: response.status, body: await response.json() };
}
async function draft(env, id = 'DA01', overrides = {}) {
  const read = await call(env, `/api/admin/announcements/${id}`, { headers: ADMIN });
  assert.equal(read.status, 200, JSON.stringify(read.body));
  return { expectedVersion: read.body.record.version, expectedUserId: 'internal-admin', actionId: randomUUID(), values: {
    ...read.body.values, title: Object.fromEntries(locales.map(locale => [locale, `${read.body.values.title[locale]} updated`])), ...overrides,
  } };
}
const edit = (env, body, id = 'DA01', headers = ADMIN) => call(env, `/api/admin/announcements/${id}`, { body, headers });
async function newDraft(env, values = {}) {
  const input = await draft(env, 'DA01', values);
  delete input.expectedVersion;
  return input;
}
const create = (env, body, headers = ADMIN) => call(env, '/api/admin/announcements', { body, headers });
const lifecycle = (env, id, operation, body, headers = ADMIN) => call(env, `/api/admin/announcements/${id}/${operation}`, { body, headers });
const lifecycleBody = (version, overrides = {}) => ({ expectedVersion: version, expectedUserId: 'internal-admin', actionId: randomUUID(), ...overrides });

test('public list contains all six seed notices, while only verified administrators may read or write the workspace', async () => {
  const { env, sqlite } = setup();
  const read = await call(env, '/api/announcements');
  assert.equal(read.status, 200); assert.equal(read.body.announcements.length, 6);
  assert.deepEqual(read.body.announcements.map(item => item.id), demoAnnouncements.map(item => item.id));
  assert.ok(read.body.announcements.every(item => item.version === 0 && item.updatedAt === null && item.sourceType === 'demo'));
  const input = await draft(env);
  for (const path of ['/api/admin/announcements', '/api/admin/announcements/DA01']) {
    assert.equal((await call(env, path)).status, 401);
    assert.equal((await call(env, path, { headers: USER })).status, 403);
    assert.equal((await call(env, path, { headers: { 'oai-authenticated-user-email': 'owner@example.test', 'X-Admin': 'true' } })).status, 401);
  }
  assert.equal((await edit(env, input, 'DA01', {})).status, 401);
  assert.equal((await edit(env, input, 'DA01', USER)).status, 403);
  assert.equal((await edit({ ...env, SUPABASE_ADMIN_UIDS: '' }, input)).status, 403);
  sqlite.prepare("UPDATE account_users SET status='disabled' WHERE id='internal-admin'").run();
  assert.equal((await edit(env, input)).status, 403);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_overrides').get().count, 0);
});

test('an authorized edit changes all four languages and public fields without leaking identity or audit data', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env, 'DA01', { publishAt: '2026-10-24', dailyStart: '09:30', dailyEnd: '17:00' });
  for (const field of ['summary', 'body', 'roadAccess', 'pedestrianAccess', 'businessAccess']) {
    input.values[field] = Object.fromEntries(locales.map(locale => [locale, `Updated ${field} for ${locale}`]));
  }
  const saved = await edit(env, input);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.record.version, 1); assert.ok(saved.body.record.updatedAt);
  assert.equal(saved.body.history.length, 1); assert.equal(saved.body.history[0].actor.id, 'internal-admin');
  assert.ok(saved.body.history[0].changedFields.includes('title.zh-Hant'));
  const list = await call(env, '/api/announcements');
  const record = list.body.announcements.find(item => item.id === 'DA01');
  assert.deepEqual(record.title, input.values.title); assert.deepEqual(record.body, input.values.body);
  assert.equal(record.dailyWindow.en, '09:30–17:00');
  assert.equal(record.sourceWindow['zh-Hans'], `${record.impactStartAt} – ${record.impactEndAt} · 09:30–17:00`);
  const { deletedAt, ...publicProjection } = saved.body.record;
  assert.equal(deletedAt, null); assert.deepEqual(record, publicProjection);
  for (const key of ['actor', 'history', 'actionId', 'actionHash', 'actor_id', 'actor_email', 'values_json', 'changed_fields', 'expectedUserId', 'deletedAt']) assert.equal(Object.hasOwn(record, key), false);
  assert.equal(JSON.stringify(list.body).includes('owner@example.test'), false);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 1);
});

test('changing a station uses its saved scenario, location and geometry and never accepts invented geographic input', async () => {
  const { env } = setup();
  for (const stationId of ['S07', 'S08', 'S09', 'S19', 'S20']) {
    const input = await draft(env, 'DA02', { stationId });
    const saved = await edit(env, input, 'DA02');
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const scenario = demoScenarios.find(item => item.stationId === stationId);
    assert.equal(saved.body.record.scenarioId, scenario.id);
    assert.deepEqual(saved.body.record.stationIds, [stationId]);
    for (const field of ['locationText', 'roadNetwork', 'geometryProvenance']) assert.deepEqual(saved.body.record[field], scenario[field]);
    assert.deepEqual(saved.body.record.geometry, scenario.geometry.hoarding);
    assert.equal(saved.body.record.geometryProvenance.realWorksVerified, false);
  }
  const bad = await draft(env, 'DA02', { geometry: { type: 'Point', coordinates: [0, 0] } });
  assert.equal((await edit(env, bad, 'DA02')).body.errors.fields, 'unknown');
  assert.equal((await edit(env, await draft(env), 'TN01')).status, 404);
});

test('values require exact categories, five stations, calendar dates, ordered daily times and controlled fields', async () => {
  const { env } = setup();
  for (const [patch, field] of [
    [{ category: 'closure' }, 'category'], [{ currentStatus: 'Resolved' }, 'currentStatus'], [{ stationId: 'S17' }, 'stationId'],
    [{ publishAt: '2099-01-01' }, 'publishAt'], [{ publishAt: '2026-02-29' }, 'publishAt'], [{ impactStartAt: '2026-04-31' }, 'impactStartAt'], [{ publishAt: '0000-01-01' }, 'publishAt'],
    [{ publishAt: '2026-1-01' }, 'publishAt'], [{ impactStartAt: '2026-12-01', impactEndAt: '2026-11-01' }, 'impactEndAt'],
    [{ dailyStart: '24:00' }, 'dailyStart'], [{ dailyEnd: '12:60' }, 'dailyEnd'], [{ dailyStart: '18:00', dailyEnd: '06:00' }, 'dailyEnd'],
    [{ dailyStart: '08:00', dailyEnd: '08:00' }, 'dailyEnd'], [{ sourceType: 'official' }, 'fields'],
  ]) {
    const result = await edit(env, await draft(env, 'DA01', patch));
    assert.equal(result.status, 400, JSON.stringify(patch)); assert.ok(result.body.errors[field]);
  }
  const validLeap = await edit(env, await draft(env, 'DA01', { publishAt: '2024-02-29' }));
  assert.equal(validLeap.status, 200);
});

test('every localized field is required, bounded by Unicode code points and rejects unsupported locales and controls', async () => {
  const { env } = setup();
  for (const field of ['title', 'summary', 'body', 'roadAccess', 'pedestrianAccess', 'businessAccess']) {
    for (const locale of locales) {
      const input = await draft(env); delete input.values[field][locale];
      const result = await edit(env, input);
      assert.equal(result.status, 400); assert.equal(result.body.errors[`${field}.${locale}`], 'required');
    }
  }
  for (const [field, maximum] of Object.entries({ title: 120, summary: 400, body: 1500, roadAccess: 800, pedestrianAccess: 800, businessAccess: 800 })) {
    const { env: boundaryEnv } = setup();
    const input = await draft(boundaryEnv); input.values[field].en = '👷'.repeat(maximum + 1);
    assert.equal((await edit(boundaryEnv, input)).body.errors[`${field}.en`], 'tooLong');
    input.values[field].en = '👷'.repeat(maximum);
    assert.equal((await edit(boundaryEnv, input)).status, 200);
  }
  const unsupported = await draft(env); unsupported.values.title.fr = 'French';
  assert.equal((await edit(env, unsupported)).body.errors.title, 'locales');
  const control = await draft(env); control.values.title.en = 'bad\u0000text';
  assert.equal((await edit(env, control)).body.errors['title.en'], 'text');
});

test('same action retries are idempotent, changed payloads conflict, and stale versions cannot replace a later edit', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  const first = await edit(env, input); assert.equal(first.status, 200);
  const retry = await edit(env, input); assert.equal(retry.status, 200); assert.deepEqual(retry.body, first.body);
  const changed = structuredClone(input); changed.values.title.en += ' changed';
  assert.equal((await edit(env, changed)).body.error, 'actionConflict');
  const next = await draft(env); const second = await edit(env, next); assert.equal(second.body.record.version, 2);
  const oldRetry = await edit(env, input); assert.equal(oldRetry.status, 200); assert.equal(oldRetry.body.record.version, 2);
  const stale = await edit(env, { ...input, actionId: randomUUID() });
  assert.equal(stale.status, 409); assert.equal(stale.body.error, 'versionConflict'); assert.equal(stale.body.currentVersion, 2);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 2);
});

test('concurrent distinct edits admit only one expected version, with exactly one matching audit', async () => {
  const { env, sqlite } = setup();
  const first = await draft(env), second = await draft(env);
  second.values.title.en += ' second';
  const results = await Promise.all([edit(env, first), edit(env, second)]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 409]);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 1);
  const row = sqlite.prepare('SELECT * FROM announcement_overrides WHERE id=?').get('DA01');
  const event = sqlite.prepare('SELECT * FROM announcement_events WHERE announcement_id=?').get('DA01');
  assert.equal(row.version, 1); assert.equal(row.values_json, event.values_json); assert.equal(row.last_action_id, event.action_id);
});

test('concurrent duplicate actions return the single saved update', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  const results = await Promise.all([edit(env, input), edit(env, input)]);
  assert.ok(results.every(item => item.status === 200), JSON.stringify(results.map(item => ({ status: item.status, error: item.body.error }))));
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 1);
});

test('audit storage failure rolls back both the first override and an existing revision', async () => {
  const { env, DB, sqlite } = setup();
  const input = await draft(env); DB.failEvents = true;
  assert.equal((await edit(env, input)).status, 503);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_overrides').get().count, 0);
  DB.failEvents = false; assert.equal((await edit(env, input)).status, 200);
  const second = await draft(env); DB.failEvents = true;
  assert.equal((await edit(env, second)).status, 503);
  assert.equal(sqlite.prepare('SELECT version FROM announcement_overrides').get().version, 1);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 1);
  DB.failEvents = false; assert.equal((await edit(env, second)).body.record.version, 2);
});

test('identity-bound drafts and action ownership prevent edits after switching administrator accounts', async () => {
  const { env } = setup();
  const input = await draft(env); assert.equal((await edit(env, { ...input, expectedUserId: 'different-user' })).body.error, 'sessionChanged');
  assert.equal((await edit(env, input)).status, 200);
  const otherEnv = { ...env, SUPABASE_ADMIN_UIDS: `${env.SUPABASE_ADMIN_UIDS},${OTHER_UID}` };
  const oldDraft = await edit(otherEnv, input, 'DA01', OTHER); assert.equal(oldDraft.status, 409); assert.equal(oldDraft.body.error, 'sessionChanged');
  const changedActor = await edit(otherEnv, { ...input, expectedUserId: 'internal-other' }, 'DA01', OTHER);
  assert.equal(changedActor.status, 409); assert.equal(changedActor.body.error, 'actionConflict');
});

test('password recovery sessions cannot read or edit announcements until a normal login is established', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  sqlite.prepare("UPDATE account_sessions SET recovery_until=? WHERE user_id='internal-admin'").run(Math.floor(Date.now() / 1000) + 600);
  for (const path of ['/api/announcements', '/api/admin/announcements', '/api/admin/announcements/DA01']) {
    const result = await call(env, path, { headers: ADMIN }); assert.equal(result.status, 403); assert.equal(result.body.error, 'recoveryRequired');
  }
  assert.equal((await edit(env, input)).status, 403);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 0);
});

test('editing enforces CSRF, media type, safe request size and the existing smaller body limit elsewhere', async () => {
  const { env } = setup();
  const input = await draft(env);
  for (const headers of [{ Origin: 'https://evil.test' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    const result = await edit(env, input, 'DA01', { ...ADMIN, ...headers }); assert.equal(result.status, 403); assert.equal(result.body.error, 'csrf');
  }
  assert.equal((await edit(env, input, 'DA01', { ...ADMIN, 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await edit(env, { text: 'x'.repeat(65536) })).status, 413);
  assert.equal((await call(env, '/api/feedback', { body: { text: 'x'.repeat(17000) } })).status, 413);
  const largeValid = await draft(env);
  for (const field of ['roadAccess', 'pedestrianAccess', 'businessAccess']) largeValid.values[field] = Object.fromEntries(locales.map(locale => [locale, '字'.repeat(800)]));
  assert.ok(JSON.stringify(largeValid).length > 9000);
  assert.equal((await edit(env, largeValid)).status, 200);
});

test('wrong methods and identities are rejected; unchanged saves do not create audit revisions', async () => {
  const { env, sqlite } = setup();
  const result = await call(env, '/api/admin/announcements/DA01', { headers: ADMIN });
  const same = { expectedVersion: 0, expectedUserId: 'internal-admin', actionId: randomUUID(), values: result.body.values };
  assert.equal((await edit(env, same)).body.errors.values, 'unchanged');
  assert.equal((await call(env, '/api/announcements', { body: same })).status, 405);
  assert.equal((await call(env, '/api/admin/announcements/DA01', { method: 'DELETE', headers: ADMIN })).status, 405);
  for (const patch of [{ expectedVersion: -1 }, { expectedVersion: 0.5 }, { actionId: 'invalid' }, { arbitrary: true }]) {
    assert.equal((await edit(env, { ...same, ...patch })).status, 400);
  }
  for (const expectedUserId of [undefined, null, '', 'internal-other']) assert.equal((await edit(env, { ...same, expectedUserId })).body.error, 'sessionChanged');
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 0);
});

test('creation makes a server-assigned community ID, four-language content and selected saved map context', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env, { stationId: 'S20', publishAt: '2026-10-25' });
  input.actionId = input.actionId.toUpperCase();
  const saved = await create(env, input);
  assert.equal(saved.status, 201, JSON.stringify(saved.body));
  const { record, values, history } = saved.body;
  assert.equal(record.id, `AN-${input.actionId.toLowerCase()}`); assert.equal(record.version, 1); assert.equal(record.deletedAt, null);
  assert.equal(record.stationId, 'S20'); assert.deepEqual(record.stationIds, ['S20']); assert.equal(record.scenarioId, 'DEMO-S20');
  assert.deepEqual(record.title, input.values.title); assert.deepEqual(values, input.values);
  assert.deepEqual(record.geometry, demoScenarios.find(item => item.stationId === 'S20').geometry.hoarding);
  assert.deepEqual(history.map(item => item.operation), ['create']); assert.equal(history[0].actor.id, 'internal-admin');
  const publicList = (await call(env, '/api/announcements')).body.announcements;
  assert.equal(publicList.length, 7); assert.equal(publicList.filter(item => item.id === record.id).length, 1);
  const publicNew = publicList.find(item => item.id === record.id);
  for (const field of ['deletedAt', 'actor', 'actor_id', 'history', 'actionId', 'action_hash', 'expectedUserId', 'operation']) assert.equal(Object.hasOwn(publicNew, field), false);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 1);
});

test('creation is idempotent across concurrency and later deletion; another actor or changed content cannot reuse its identity', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env);
  const results = await Promise.all([create(env, input), create(env, input)]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 201]);
  const id = results[0].body.record.id;
  assert.equal(results[1].body.record.id, id);
  const changed = structuredClone(input); changed.values.title.en += ' changed';
  assert.equal((await create(env, changed)).body.error, 'actionConflict');
  const otherEnv = { ...env, SUPABASE_ADMIN_UIDS: `${env.SUPABASE_ADMIN_UIDS},${OTHER_UID}` };
  assert.equal((await create(otherEnv, { ...input, expectedUserId: 'internal-other' }, OTHER)).body.error, 'actionConflict');
  assert.equal((await lifecycle(env, id, 'delete', lifecycleBody(1))).status, 200);
  const afterDelete = await create(env, input);
  assert.equal(afterDelete.status, 200); assert.equal(afterDelete.body.record.version, 2); assert.ok(afterDelete.body.record.deletedAt);
  assert.equal((await call(env, '/api/announcements')).body.announcements.some(item => item.id === id), false);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_overrides WHERE id=?').get(id).count, 1);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events WHERE announcement_id=?').get(id).count, 2);
});

test('all new operations enforce admin identity, CSRF and exact payload fields', async () => {
  const { env } = setup();
  const input = await newDraft(env);
  for (const headers of [{}, USER]) assert.equal((await create(env, input, headers)).status, Object.keys(headers).length ? 403 : 401);
  const wrong = await create(env, { ...input, expectedUserId: 'internal-other' }); assert.equal(wrong.status, 409); assert.equal(wrong.body.error, 'sessionChanged');
  for (const expectedUserId of [null, undefined, '']) assert.equal((await create(env, { ...input, expectedUserId })).body.error, 'sessionChanged');
  for (const patch of [{ id: 'DA01' }, { expectedVersion: 0 }, { actionId: 'not-a-uuid' }]) assert.equal((await create(env, { ...input, ...patch })).status, 400);
  const invalid = structuredClone(input); invalid.values.title['zh-Hant'] = ''; invalid.values.stationId = 'S17';
  const errors = (await create(env, invalid)).body.errors; assert.equal(errors['title.zh-Hant'], 'required'); assert.equal(errors.stationId, 'choice');
  for (const operation of ['delete', 'restore']) {
    const body = lifecycleBody(0);
    assert.equal((await lifecycle(env, 'DA01', operation, body, {})).status, 401);
    assert.equal((await lifecycle(env, 'DA01', operation, body, USER)).status, 403);
    assert.equal((await lifecycle(env, 'DA01', operation, { ...body, expectedUserId: null })).body.error, 'sessionChanged');
    assert.equal((await lifecycle(env, 'DA01', operation, { ...body, values: input.values })).status, 400);
    assert.equal((await lifecycle(env, 'DA01', operation, body, { ...ADMIN, Origin: 'https://evil.test' })).body.error, 'csrf');
    assert.equal((await call(env, `/api/admin/announcements/DA01/${operation}`, { headers: ADMIN })).status, 405);
  }
  assert.equal((await create(env, input, { ...ADMIN, 'X-MutiaLine-Request': '' })).body.error, 'csrf');
  for (const id of ['OA01', 'AN-not-real', `AN-${randomUUID()}`]) assert.equal((await lifecycle(env, id, 'delete', lifecycleBody(0))).status, 404);
});

test('deleting a bundled seed creates a tombstone and restoring keeps the original ID, dates and exact content', async () => {
  const { env, sqlite } = setup();
  const original = (await call(env, '/api/admin/announcements/DA01', { headers: ADMIN })).body;
  const deletion = lifecycleBody(0);
  const removed = await lifecycle(env, 'DA01', 'delete', deletion);
  assert.equal(removed.status, 200, JSON.stringify(removed.body)); assert.equal(removed.body.record.version, 1); assert.ok(removed.body.record.deletedAt);
  assert.deepEqual(removed.body.values, original.values); assert.equal(removed.body.history[0].operation, 'delete');
  assert.deepEqual(removed.body.history[0].changedFields, ['deletedAt']);
  assert.equal((await call(env, '/api/announcements')).body.announcements.length, 5);
  const admin = (await call(env, '/api/admin/announcements', { headers: ADMIN })).body.records;
  assert.equal(admin.length, 6); assert.ok(admin.find(item => item.id === 'DA01').deletedAt);
  assert.equal((await lifecycle(env, 'DA01', 'delete', deletion)).body.record.version, 1);
  assert.equal((await lifecycle(env, 'DA01', 'delete', lifecycleBody(1))).body.error, 'alreadyDeleted');
  assert.equal((await edit(env, await draft(env))).body.error, 'archived');
  const restored = await lifecycle(env, 'DA01', 'restore', lifecycleBody(1));
  assert.equal(restored.status, 200); assert.equal(restored.body.record.id, 'DA01'); assert.equal(restored.body.record.deletedAt, null); assert.equal(restored.body.record.version, 2);
  assert.deepEqual(restored.body.values, original.values); assert.equal(restored.body.record.publishAt, original.record.publishAt);
  assert.deepEqual(restored.body.history.map(item => item.operation), ['delete', 'restore']);
  assert.equal((await lifecycle(env, 'DA01', 'restore', lifecycleBody(2))).body.error, 'notDeleted');
  assert.equal((await call(env, '/api/announcements')).body.announcements.length, 6);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events WHERE announcement_id=?').get('DA01').count, 2);
});

test('new announcements remain editable through archive and restore without changing their publication date', async () => {
  const { env } = setup();
  const saved = await create(env, await newDraft(env, { publishAt: '2026-11-20' }));
  const id = saved.body.record.id;
  const update = await edit(env, await draft(env, id, { stationId: 'S09' }), id); assert.equal(update.body.record.version, 2);
  const deleteRequest = lifecycleBody(2);
  assert.equal((await lifecycle(env, id, 'delete', deleteRequest)).body.record.version, 3);
  const restoreRequest = lifecycleBody(3);
  const restored = await lifecycle(env, id, 'restore', restoreRequest);
  assert.equal(restored.body.record.version, 4); assert.equal(restored.body.record.publishAt, '2026-11-20'); assert.equal(restored.body.record.stationId, 'S09');
  assert.deepEqual(restored.body.history.map(item => item.operation), ['create', 'edit', 'delete', 'restore']);
  assert.equal((await lifecycle(env, id, 'delete', deleteRequest)).body.record.deletedAt, null);
  assert.equal((await lifecycle(env, id, 'restore', restoreRequest)).body.record.version, 4);
});

test('deleting every community announcement yields a successful empty public list and recoverable administrator records', async () => {
  const { env } = setup();
  for (const original of demoAnnouncements) assert.equal((await lifecycle(env, original.id, 'delete', lifecycleBody(0))).status, 200);
  const empty = await call(env, '/api/announcements'); assert.equal(empty.status, 200); assert.deepEqual(empty.body, { ok: true, announcements: [] });
  const all = (await call(env, '/api/admin/announcements', { headers: ADMIN })).body.records;
  assert.equal(all.length, 6); assert.ok(all.every(item => item.deletedAt));
  assert.equal((await lifecycle(env, 'DA06', 'restore', lifecycleBody(1))).status, 200);
  const returned = (await call(env, '/api/announcements')).body.announcements;
  assert.deepEqual(returned.map(item => item.id), ['DA06']);
});

test('create, delete and restore roll back completely when their audit cannot be persisted', async () => {
  const { env, DB, sqlite } = setup();
  const input = await newDraft(env); DB.failEvents = true;
  assert.equal((await create(env, input)).status, 503); assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_overrides').get().count, 0);
  const deletion = lifecycleBody(0);
  assert.equal((await lifecycle(env, 'DA01', 'delete', deletion)).status, 503); assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_overrides').get().count, 0);
  DB.failEvents = false; assert.equal((await lifecycle(env, 'DA01', 'delete', deletion)).status, 200);
  const removed = sqlite.prepare('SELECT * FROM announcement_overrides WHERE id=?').get('DA01');
  DB.failEvents = true; const restoreRequest = lifecycleBody(1);
  assert.equal((await lifecycle(env, 'DA01', 'restore', restoreRequest)).status, 503);
  assert.deepEqual(sqlite.prepare('SELECT * FROM announcement_overrides WHERE id=?').get('DA01'), removed);
  DB.failEvents = false; assert.equal((await lifecycle(env, 'DA01', 'restore', restoreRequest)).status, 200);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events').get().count, 2);
});

test('concurrent edit versus delete has one winner, and duplicate lifecycle actions produce one revision', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  const results = await Promise.all([edit(env, input), lifecycle(env, 'DA01', 'delete', lifecycleBody(0))]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 409]);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events WHERE announcement_id=?').get('DA01').count, 1);
  const deletion = lifecycleBody(0);
  const duplicates = await Promise.all([lifecycle(env, 'DA02', 'delete', deletion), lifecycle(env, 'DA02', 'delete', deletion)]);
  assert.deepEqual(duplicates.map(item => item.status), [200, 200]);
  const restoreRequest = lifecycleBody(1);
  const restores = await Promise.all([lifecycle(env, 'DA02', 'restore', restoreRequest), lifecycle(env, 'DA02', 'restore', restoreRequest)]);
  assert.deepEqual(restores.map(item => item.status), [200, 200]);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM announcement_events WHERE announcement_id=?').get('DA02').count, 2);
  assert.equal((await lifecycle(env, 'DA02', 'delete', { ...restoreRequest, expectedVersion: 2 })).body.error, 'actionConflict');
});

test('current stored revisions and legacy edit action hashes remain readable and replayable after the lifecycle extension', async () => {
  const { env, sqlite } = setup();
  const first = await draft(env, 'DA06', { publishAt: '2026-10-24' });
  assert.equal((await edit(env, first, 'DA06')).status, 200);
  const second = await draft(env, 'DA06');
  assert.equal((await edit(env, second, 'DA06')).body.record.version, 2);
  const row = sqlite.prepare('SELECT * FROM announcement_overrides WHERE id=?').get('DA06');
  const list = (await call(env, '/api/announcements')).body.announcements;
  assert.equal(list.find(item => item.id === 'DA06').version, 2);
  assert.deepEqual(list.find(item => item.id === 'DA06').title, second.values.title);
  assert.equal((await edit(env, first, 'DA06')).body.record.version, 2);
  const deletion = await lifecycle(env, 'DA06', 'delete', lifecycleBody(2)); assert.equal(deletion.body.record.version, 3);
  const restored = await lifecycle(env, 'DA06', 'restore', lifecycleBody(3)); assert.equal(restored.body.record.version, 4);
  assert.equal(JSON.stringify(restored.body.values), row.values_json);
  assert.equal(restored.body.record.publishAt, '2026-10-24');
});

test('Q05 Q14 test notices require explicit promotion and reject future creates',async()=>{
 const {env}=setup();
 const {isTestRecord}=await import('../assets/js/portal-context.js');
 for(const publication of ['test','community']){
  const result=await create(env,await newDraft(env,{publication}));
  assert.equal(result.body.record.publication,publication);
  assert.equal(isTestRecord(result.body.record),publication==='test');
  assert.ok(isTestRecord({id:result.body.record.id}));
 }
 assert.equal((await create(env,await newDraft(env,{publication:'invalid'}))).status,400);
 assert.equal((await create(env,await newDraft(env,{publishAt:'2099-01-01'}))).status,400);
});

test('Q10 shop notice names both access points and identifies the shared scenario in each locale',async()=>{
 const {env}=setup();
 const data=(await call(env,'/api/announcements')).body.announcements;
 const shops=data.find(item=>item.id==='DA06'),roads=data.find(item=>item.id==='DA01');
 for(const lang of locales){
  assert.notEqual(shops.summary[lang],shops.body[lang]);
  assert.notEqual(shops.body[lang],roads.body[lang]);
  for(const term of ['DA01','S07','DB01','DB02'])assert.ok(shops.body[lang].includes(term));
 }
});
