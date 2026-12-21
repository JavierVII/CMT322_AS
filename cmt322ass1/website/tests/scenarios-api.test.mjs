import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { demoScenarios } from '../assets/js/demo-impact-data.js';
import { SCENARIO_IDS, SCENARIO_TEXT_LIMITS, SCENARIO_FIELDS, scenarioSeedValues, trustedScenarioFields } from '../assets/js/scenario-contract.js';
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
          if (DB.failEvents && item.sql.startsWith('INSERT INTO scenario_events')) throw new Error('Injected audit failure');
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
async function draft(env, id = 'DEMO-S07', overrides = {}) {
  const read = await call(env, `/api/admin/scenarios/${id}`, { headers: ADMIN });
  assert.equal(read.status, 200, JSON.stringify(read.body));
  return { expectedVersion: read.body.record.version, expectedUserId: 'internal-admin', actionId: randomUUID(), values: {
    ...read.body.values, description: Object.fromEntries(locales.map(locale => [locale, `${[...read.body.values.description[locale]].slice(0, 1400).join('')} updated`])), ...overrides,
  } };
}
const edit = (env, body, id = 'DEMO-S07', headers = ADMIN) => call(env, `/api/admin/scenarios/${id}`, { body, headers });

test('public scenarios expose exactly five baseline records with fixed geography and editable seed metadata', async () => {
  const { env } = setup();
  const result = await call(env, '/api/scenarios');
  assert.equal(result.status, 200); assert.deepEqual(result.body.scenarios.map(record => record.id), SCENARIO_IDS);
  for (const record of result.body.scenarios) {
    assert.equal(record.version, 0); assert.equal(record.updatedAt, null);
    for (const [field, value] of Object.entries(trustedScenarioFields(record.id))) assert.deepEqual(record[field], value);
    for (const [field, value] of Object.entries(scenarioSeedValues(record.id))) assert.deepEqual(record[field], value);
    assert.equal(record.geometryProvenance.realWorksVerified, false); assert.equal(record.geometryProvenance.navigationSuitable, false);
    assert.equal(Object.hasOwn(record, 'announcementIds'), false); assert.equal(Object.hasOwn(record, 'businessIds'), false);
  }
});

test('editing dates, status and all four text languages updates derived aliases and audit exactly once', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env, 'DEMO-S07', { status: 'completed', impactStartAt: '2026-12-01', impactEndAt: '2026-12-31', expectedCompletionAt: '2026-12-15', dailyStart: '09:15', dailyEnd: '16:45' });
  for (const field of Object.keys(SCENARIO_TEXT_LIMITS)) input.values[field] = Object.fromEntries(locales.map(locale => [locale, `New ${field} ${locale}`]));
  const result = await edit(env, input);
  assert.equal(result.status, 200, JSON.stringify(result.body)); assert.equal(result.body.record.version, 1);
  assert.deepEqual(result.body.values, input.values); assert.deepEqual(result.body.record.summary, input.values.description);
  assert.deepEqual(result.body.record.roadAccess, input.values.vehicleAccess);
  for (const locale of locales) {
    assert.equal(result.body.record.dailyWindow[locale], '09:15–16:45');
    assert.equal(result.body.record.sourceWindow[locale], '2026-12-01 – 2026-12-31 · 09:15–16:45');
  }
  assert.equal(result.body.history[0].actor.id, 'internal-admin'); assert.equal(result.body.history[0].operation, 'edit');
  assert.ok(result.body.history[0].changedFields.includes('description.zh-Hant'));
  const publicRecord = (await call(env, '/api/scenarios')).body.scenarios.find(item => item.id === 'DEMO-S07');
  assert.deepEqual(publicRecord, result.body.record);
  for (const key of ['actor', 'history', 'actionId', 'actionHash', 'actor_id', 'actor_email', 'values_json', 'last_action_id', 'expectedUserId']) assert.equal(Object.hasOwn(publicRecord, key), false);
  assert.equal(JSON.stringify(publicRecord).includes('owner@example.test'), false);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 1);
});

test('all five scenarios retain exact title, station, three layers, road steps and provenance after edits', async () => {
  const { env } = setup();
  for (const original of demoScenarios) {
    const result = await edit(env, await draft(env, original.id), original.id);
    assert.equal(result.status, 200);
    for (const [field, value] of Object.entries(trustedScenarioFields(original.id))) assert.deepEqual(result.body.record[field], value);
    assert.deepEqual(Object.keys(result.body.record.geometry), ['hoarding', 'detour', 'pedestrian']);
  }
  const changed = trustedScenarioFields('DEMO-S07'); changed.geometry.hoarding.coordinates[0][0][0] = 0;
  assert.notEqual(trustedScenarioFields('DEMO-S07').geometry.hoarding.coordinates[0][0][0], 0);
});

test('only dates, hours, explicit status and controlled text can be submitted; no coordinates or title edits', async () => {
  const { env, sqlite } = setup();
  for (const patch of [
    { id: 'DEMO-S08' }, { stationId: 'S17' }, { stationIds: ['S17'] }, { geometry: {} }, { roadNetwork: {} },
    { title: { en: 'Invented title' } }, { name: 'Name' }, { sourceType: 'official' }, { geometryProvenance: {} },
    { dailyWindow: {} }, { summary: {} }, { roadAccess: {} }, { deletedAt: '2026-10-25' },
  ]) assert.equal((await edit(env, await draft(env, 'DEMO-S07', patch))).body.errors.fields, 'unknown');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_overrides').get().count, 0);
});

test('calendar and time validation rejects invalid and reversed ranges without inferring status from the current day', async () => {
  const { env } = setup();
  for (const [patch, field, reason] of [
    [{ status: 'Submitted' }, 'status', 'choice'], [{ impactStartAt: '2026-02-29' }, 'impactStartAt', 'date'],
    [{ impactEndAt: '2026-13-01' }, 'impactEndAt', 'date'], [{ expectedCompletionAt: '0000-01-01' }, 'expectedCompletionAt', 'date'],
    [{ impactStartAt: '2026-1-01' }, 'impactStartAt', 'date'], [{ impactEndAt: '2026-10-18' }, 'impactEndAt', 'dateOrder'],
    [{ expectedCompletionAt: '2026-10-18' }, 'expectedCompletionAt', 'dateOrder'],
    [{ dailyStart: '24:00' }, 'dailyStart', 'time'], [{ dailyEnd: '18:60' }, 'dailyEnd', 'time'],
    [{ dailyStart: '18:00', dailyEnd: '06:00' }, 'dailyEnd', 'timeOrder'], [{ dailyEnd: '08:00' }, 'dailyEnd', 'timeOrder'],
  ]) {
    const result = await edit(env, await draft(env, 'DEMO-S07', patch));
    assert.equal(result.status, 400); assert.equal(result.body.errors[field], reason);
  }
  const input = await draft(env, 'DEMO-S07', { impactStartAt: '2024-02-29', impactEndAt: '2024-03-10', expectedCompletionAt: '2024-03-01', status: 'planned' });
  assert.equal((await edit(env, input)).body.record.status, 'planned');
});

test('every language is required and code-point limits, text normalization and locale schema apply', async () => {
  const { env } = setup();
  for (const [field, limit] of Object.entries(SCENARIO_TEXT_LIMITS)) {
    for (const locale of locales) {
      const input = await draft(env); delete input.values[field][locale];
      assert.equal((await edit(env, input)).body.errors[`${field}.${locale}`], 'required');
      input.values[field][locale] = '🟡'.repeat(limit + 1);
      assert.equal((await edit(env, input)).body.errors[`${field}.${locale}`], 'tooLong');
    }
    const boundary = await draft(env); boundary.values[field].en = '🟡'.repeat(limit);
    assert.equal((await edit(env, boundary)).status, 200);
    const invalid = await draft(env); invalid.values[field].fr = 'No translation service';
    assert.equal((await edit(env, invalid)).body.errors[field], 'locales');
  }
  const input = await draft(env); input.values.description.en = '  Line one\r\nLine two\rLine three  ';
  assert.equal((await edit(env, input)).body.values.description.en, 'Line one\nLine two\nLine three');
  const invalid = await draft(env); invalid.values.description.en = 'Control\u0000value';
  assert.equal((await edit(env, invalid)).body.errors['description.en'], 'text');
});

test('administrator endpoints reject anonymous, normal, revoked and disabled accounts or spoofed platform identity', async () => {
  const { env, sqlite } = setup(); const input = await draft(env);
  for (const path of ['/api/admin/scenarios', '/api/admin/scenarios/DEMO-S07']) {
    assert.equal((await call(env, path)).status, 401); assert.equal((await call(env, path, { headers: USER })).status, 403);
    assert.equal((await call(env, path, { headers: { 'oai-authenticated-user-email': 'owner@example.test', 'X-Admin': 'true' } })).status, 401);
  }
  assert.equal((await edit(env, input, 'DEMO-S07', {})).status, 401); assert.equal((await edit(env, input, 'DEMO-S07', USER)).status, 403);
  assert.equal((await edit({ ...env, SUPABASE_ADMIN_UIDS: '' }, input)).status, 403);
  sqlite.prepare("UPDATE account_users SET status='disabled' WHERE id='internal-admin'").run();
  assert.equal((await edit(env, input)).status, 403);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 0);
});

test('identity is bound before edits and idempotent replay, including another authorized administrator', async () => {
  const { env, sqlite } = setup(); const input = await draft(env);
  for (const expectedUserId of [undefined, 'internal-other']) {
    const result = await edit(env, { ...input, expectedUserId });
    assert.equal(result.status, 409); assert.equal(result.body.error, 'sessionChanged');
  }
  assert.equal((await edit(env, input)).status, 200);
  assert.equal((await edit(env, { ...input, expectedUserId: 'internal-other' })).body.error, 'sessionChanged');
  const secondAdmin = { ...env, SUPABASE_ADMIN_UIDS: `${env.SUPABASE_ADMIN_UIDS},${OTHER_UID}` };
  assert.equal((await edit(secondAdmin, { ...input, expectedUserId: 'internal-other' }, 'DEMO-S07', OTHER)).body.error, 'actionConflict');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 1);
});

test('CSRF, exact envelopes, body limits and unsupported add/delete routes fail without writes', async () => {
  const { env, sqlite } = setup(); const input = await draft(env);
  for (const headers of [{ Origin: 'https://evil.test' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await call(env, '/api/admin/scenarios/DEMO-S07', { body: input, headers: { ...ADMIN, ...headers } })).status, 403);
  }
  assert.equal((await edit(env, { ...input, actionId: 'wrong' })).body.errors.actionId, 'actionId');
  assert.equal((await edit(env, { ...input, expectedVersion: -1 })).body.errors.expectedVersion, 'version');
  assert.equal((await edit(env, { ...input, action: 'delete' })).body.errors.fields, 'unknown');
  const large = structuredClone(input); large.values.description.en = 'x'.repeat(70000);
  assert.equal((await edit(env, large)).status, 413);
  assert.equal((await call(env, '/api/admin/scenarios', { body: input, headers: ADMIN })).status, 405);
  assert.equal((await call(env, '/api/scenarios', { body: input, headers: ADMIN })).status, 405);
  assert.equal((await call(env, '/api/admin/scenarios/DEMO-S07', { method: 'DELETE', headers: ADMIN })).status, 405);
  assert.equal((await call(env, '/api/admin/scenarios/DEMO-S07/delete', { body: input, headers: ADMIN })).status, 404);
  for (const id of ['DEMO-S17', 'DEMO-S31', 'TN01', 'new', `AN-${randomUUID()}`]) assert.equal((await edit(env, input, id)).status, 404);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_overrides').get().count, 0);
});

test('unchanged saves do not create history and failed infrastructure does not silently return bundled success', async () => {
  const { env, sqlite } = setup(); const input = await draft(env); input.values = scenarioSeedValues('DEMO-S07');
  assert.equal((await edit(env, input)).body.errors.values, 'unchanged');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 0);
  const missing = await call({ ...env, DB: null }, '/api/scenarios');
  assert.equal(missing.status, 503); assert.equal(missing.body.error, 'unavailable');
  assert.equal(Object.hasOwn(missing.body, 'scenarios'), false);
});

test('same action is idempotent, payload conflicts cannot overwrite and an older retry returns the latest record', async () => {
  const { env, sqlite } = setup(); const first = await draft(env);
  const saved = await edit(env, first); const retry = await edit(env, first);
  assert.deepEqual(retry.body, saved.body);
  const changed = structuredClone(first); changed.values.description.en = 'Same action but different';
  assert.equal((await edit(env, changed)).body.error, 'actionConflict');
  const later = await draft(env); await edit(env, later);
  const oldRetry = await edit(env, first); assert.equal(oldRetry.body.record.version, 2); assert.deepEqual(oldRetry.body.values, later.values);
  assert.equal((await edit(env, { ...first, actionId: randomUUID() })).body.error, 'versionConflict');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 2);
});

test('concurrent duplicate actions commit one revision, while distinct expected-version edits have one winner', async () => {
  const { env, sqlite } = setup(); const input = await draft(env);
  const same = await Promise.all([edit(env, input), edit(env, input)]);
  assert.ok(same.every(item => item.status === 200 && item.body.record.version === 1));
  const a = await draft(env), b = await draft(env); b.values.description.en = 'Competing draft';
  const results = await Promise.all([edit(env, a), edit(env, b)]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 409]);
  assert.equal(results.find(item => item.status === 409).body.error, 'versionConflict');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 2);
});

test('audit failure rolls back both the initial override and a later edit', async () => {
  const { env, DB, sqlite } = setup(); const input = await draft(env); DB.failEvents = true;
  assert.equal((await edit(env, input)).status, 503);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_overrides').get().count, 0);
  DB.failEvents = false; await edit(env, input); const later = await draft(env); DB.failEvents = true;
  assert.equal((await edit(env, later)).status, 503);
  const current = (await call(env, '/api/admin/scenarios/DEMO-S07', { headers: ADMIN })).body;
  assert.equal(current.record.version, 1); assert.deepEqual(current.values, input.values); assert.equal(current.history.length, 1);
});

test('recovery sessions cannot access scenario data or write as ordinary or administrator sessions', async () => {
  const { env, sqlite } = setup(); const input = await draft(env);
  sqlite.prepare("UPDATE account_sessions SET recovery_until=? WHERE user_id='internal-admin'").run(Math.floor(Date.now() / 1000) + 600);
  for (const path of ['/api/scenarios', '/api/admin/scenarios', '/api/admin/scenarios/DEMO-S07']) {
    assert.equal((await call(env, path, { headers: ADMIN })).body.error, 'recoveryRequired');
  }
  assert.equal((await edit(env, input)).body.error, 'recoveryRequired');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM scenario_events').get().count, 0);
});

test('scenario metadata edits do not rewrite independently edited announcements or businesses', async () => {
  const { env } = setup();
  const announcement = (await call(env, '/api/admin/announcements/DA06', { headers: ADMIN })).body;
  announcement.values.title.en = 'Independent announcement title'; announcement.values.impactEndAt = '2026-12-31';
  assert.equal((await call(env, '/api/admin/announcements/DA06', { headers: ADMIN, body: { expectedUserId: 'internal-admin', expectedVersion: 0, actionId: randomUUID(), values: announcement.values } })).status, 200);
  const business = (await call(env, '/api/admin/businesses/DB01', { headers: ADMIN })).body;
  business.values.accessNote.en = 'Independent shop entrance note'; business.values.entranceId = 'DB06';
  assert.equal((await call(env, '/api/admin/businesses/DB01', { headers: ADMIN, body: { expectedUserId: 'internal-admin', expectedVersion: 0, actionId: randomUUID(), values: business.values } })).status, 200);
  const beforeNotices = (await call(env, '/api/announcements')).body, beforeShops = (await call(env, '/api/businesses')).body;
  await edit(env, await draft(env, 'DEMO-S07', { status: 'planned', dailyStart: '10:00', dailyEnd: '12:00' }));
  await edit(env, await draft(env, 'DEMO-S19'), 'DEMO-S19');
  assert.deepEqual((await call(env, '/api/announcements')).body, beforeNotices);
  assert.deepEqual((await call(env, '/api/businesses')).body, beforeShops);
});
