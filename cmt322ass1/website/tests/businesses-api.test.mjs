import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { handleFeedbackRequest } from '../server/feedback-api.js';
import { demoBusinesses } from '../assets/js/demo-impact-data.js';
import { BUSINESS_TEXT_LIMITS, BUSINESS_FIELDS, businessEntranceChoices, businessSeedValues, trustedBusinessFields } from '../assets/js/business-contract.js';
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
          if (DB.failEvents && item.sql.startsWith('INSERT INTO business_events')) throw new Error('Injected audit failure');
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
async function draft(env, id = 'DB01', overrides = {}) {
  const read = await call(env, `/api/admin/businesses/${id}`, { headers: ADMIN });
  assert.equal(read.status, 200, JSON.stringify(read.body));
  return { expectedVersion: read.body.record.version, expectedUserId: 'internal-admin', actionId: randomUUID(), values: {
    ...read.body.values, name: Object.fromEntries(locales.map(locale => [locale, `${[...read.body.values.name[locale]].slice(0, 110).join('')} updated`])), ...overrides,
  } };
}
const edit = (env, body, id = 'DB01', headers = ADMIN) => call(env, `/api/admin/businesses/${id}`, { body, headers });
async function newDraft(env, values = {}) {
  const input = await draft(env, 'DB01', values);
  delete input.expectedVersion;
  return input;
}
const create = (env, body, headers = ADMIN) => call(env, '/api/admin/businesses', { body, headers });
const lifecycle = (env, id, operation, body, headers = ADMIN) => call(env, `/api/admin/businesses/${id}/${operation}`, { body, headers });
const lifecycleBody = (version, overrides = {}) => ({ expectedVersion: version, expectedUserId: 'internal-admin', actionId: randomUUID(), ...overrides });

test('public seeds preserve the eight entries, four-language brands and trusted source evidence', async () => {
  const { env } = setup();
  const read = await call(env, '/api/businesses');
  assert.equal(read.status, 200); assert.equal(read.body.businesses.length, 8);
  for (const original of demoBusinesses) {
    const record = read.body.businesses.find(item => item.id === original.id);
    assert.equal(record.version, 0); assert.equal(record.updatedAt, null);
    assert.deepEqual(record.name, Object.fromEntries(locales.map(locale => [locale, original.name])));
    assert.equal(record.entranceId, original.id);
    for (const [field, value] of Object.entries(trustedBusinessFields(original.id))) assert.deepEqual(record[field], value);
    assert.equal(record.geometryProvenance.realWorksVerified, false);
    assert.equal(record.geometryProvenance.navigationSuitable, false);
    assert.equal(record.relationship, 'fictional-course-premise');
    assert.ok(record.entranceReference.source);
  }
});

test('all administration endpoints require an active verified administrator and ignore spoofed identity headers', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  for (const path of ['/api/admin/businesses', '/api/admin/businesses/DB01']) {
    assert.equal((await call(env, path)).status, 401);
    assert.equal((await call(env, path, { headers: USER })).status, 403);
    assert.equal((await call(env, path, { headers: { 'oai-authenticated-user-email': 'owner@example.test' } })).status, 401);
  }
  for (const headers of [{}, USER]) {
    const status = headers === USER ? 403 : 401;
    assert.equal((await create(env, await newDraft(env), headers)).status, status);
    assert.equal((await edit(env, input, 'DB01', headers)).status, status);
    assert.equal((await lifecycle(env, 'DB01', 'delete', lifecycleBody(0), headers)).status, status);
    assert.equal((await lifecycle(env, 'DB01', 'restore', lifecycleBody(0), headers)).status, status);
  }
  assert.equal((await edit({ ...env, SUPABASE_ADMIN_UIDS: '' }, input)).status, 403);
  sqlite.prepare("UPDATE account_users SET status='disabled' WHERE id='internal-admin'").run();
  assert.equal((await edit(env, input)).status, 403);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_overrides').get().count, 0);
});

test('four-language edit updates public fields and audit without leaking private metadata', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env, 'DB01', { operatingStatus: 'temporarilyClosed', category: 'service' });
  for (const field of Object.keys(BUSINESS_TEXT_LIMITS)) input.values[field] = Object.fromEntries(locales.map(locale => [locale, `Updated ${field} ${locale}`]));
  const saved = await edit(env, input);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.record.version, 1); assert.equal(saved.body.record.deletedAt, null);
  assert.deepEqual(saved.body.values, input.values);
  assert.equal(saved.body.history[0].actor.id, 'internal-admin');
  assert.equal(saved.body.history[0].operation, 'edit');
  assert.ok(saved.body.history[0].changedFields.includes('name.zh-Hant'));
  const publicRecord = (await call(env, '/api/businesses')).body.businesses.find(item => item.id === 'DB01');
  const { deletedAt, ...expected } = saved.body.record;
  assert.deepEqual(publicRecord, expected);
  for (const key of ['history', 'actor', 'actionId', 'actionHash', 'actor_id', 'actor_email', 'values_json', 'deletedAt', 'last_action_id']) assert.equal(Object.hasOwn(publicRecord, key), false);
  assert.equal(JSON.stringify(publicRecord).includes('owner@example.test'), false);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 1);
});

test('entry selection derives exact saved points, station association and OSM proof without coordinate input', async () => {
  const { env } = setup();
  for (const choice of businessEntranceChoices) {
    const input = await draft(env, 'DB01', { entranceId: choice.id });
    const saved = await edit(env, input);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    for (const [field, value] of Object.entries(trustedBusinessFields(choice.id))) assert.deepEqual(saved.body.record[field], value);
    assert.deepEqual(saved.body.record.stationIds, [choice.stationId]);
  }
  for (const patch of [{ stationId: 'S17' }, { geometry: { type: 'Point', coordinates: [0, 0] } }, { entrance: [0, 0] }, { sourceType: 'official' }, { geometryProvenance: {} }]) {
    assert.equal((await edit(env, await draft(env, 'DB01', patch))).body.errors.fields, 'unknown');
  }
  assert.equal((await edit(env, await draft(env), 'B01')).status, 404);
  assert.equal((await edit(env, await draft(env), `BU-${randomUUID()}`)).status, 404);
});

test('controlled fields require exact supported choices and all four languages with Unicode length limits', async () => {
  const { env } = setup();
  for (const [patch, field] of [[{ category: 'other' }, 'category'], [{ operatingStatus: 'open' }, 'operatingStatus'], [{ entranceId: 'S17' }, 'entranceId'], [{ entranceId: `BU-${randomUUID()}` }, 'entranceId']]) {
    const result = await edit(env, await draft(env, 'DB01', patch));
    assert.equal(result.status, 400); assert.equal(result.body.errors[field], 'choice');
  }
  for (const [field, limit] of Object.entries(BUSINESS_TEXT_LIMITS)) {
    for (const locale of locales) {
      const input = await draft(env); delete input.values[field][locale];
      assert.equal((await edit(env, input)).body.errors[`${field}.${locale}`], 'required');
      input.values[field][locale] = '🛍'.repeat(limit + 1);
      assert.equal((await edit(env, input)).body.errors[`${field}.${locale}`], 'tooLong');
      input.values[field][locale] = ' \r\n ';
      assert.equal((await edit(env, input)).body.errors[`${field}.${locale}`], 'required');
    }
    const invalid = await draft(env); invalid.values[field].fr = 'Unplanned language';
    assert.equal((await edit(env, invalid)).body.errors[field], 'locales');
    const boundary = await draft(env); boundary.values[field].en = '🛍'.repeat(limit);
    assert.equal((await edit(env, boundary)).status, 200);
  }
  const input = await draft(env); input.values.name.en = 'Control\u0000character';
  assert.equal((await edit(env, input)).body.errors['name.en'], 'text');
  input.values.name = 'String is not a locale map';
  assert.equal((await edit(env, input)).body.errors.name, 'locales');
});

test('writes enforce same-origin headers, bounded bodies and exact mutation envelopes', async () => {
  const { env } = setup();
  const input = await draft(env);
  for (const headers of [{ Origin: 'https://evil.test' }, { 'X-MutiaLine-Request': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await call(env, '/api/admin/businesses/DB01', { body: input, headers: { ...ADMIN, ...headers } })).status, 403);
  }
  assert.equal((await edit(env, { ...input, unexpected: true })).body.errors.fields, 'unknown');
  assert.equal((await edit(env, { ...input, expectedVersion: -1 })).body.errors.expectedVersion, 'version');
  assert.equal((await edit(env, { ...input, actionId: 'invalid' })).body.errors.actionId, 'actionId');
  const over = structuredClone(input); over.values.name.en = 'x'.repeat(70000);
  assert.equal((await edit(env, over)).status, 413);
  assert.equal((await call(env, '/api/businesses', { body: {}, headers: ADMIN })).status, 405);
  assert.equal((await call(env, '/api/admin/businesses/DB01', { method: 'DELETE', headers: ADMIN })).status, 405);
});

test('account changes and missing expected identity reject every mutation before writing', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  for (const expectedUserId of [undefined, 'internal-other']) {
    assert.equal((await edit(env, { ...input, expectedUserId })).body.error, 'sessionChanged');
    assert.equal((await create(env, { ...await newDraft(env), expectedUserId })).body.error, 'sessionChanged');
    for (const operation of ['delete', 'restore']) {
      const result = await lifecycle(env, 'DB01', operation, lifecycleBody(0, { expectedUserId }));
      assert.equal(result.status, 409); assert.equal(result.body.error, 'sessionChanged');
    }
  }
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_overrides').get().count, 0);
});

test('new business IDs derive from action identity with no eight-record ceiling', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env, { entranceId: 'DB08' }); input.actionId = input.actionId.toUpperCase();
  const saved = await create(env, input);
  assert.equal(saved.status, 201, JSON.stringify(saved.body));
  assert.equal(saved.body.record.id, `BU-${input.actionId.toLowerCase()}`);
  assert.equal(saved.body.record.version, 1); assert.equal(saved.body.history[0].operation, 'create');
  assert.deepEqual(saved.body.history[0].changedFields, BUSINESS_FIELDS);
  assert.equal(saved.body.record.entranceId, 'DB08'); assert.equal(saved.body.record.stationId, 'S20');
  const retry = await create(env, input);
  assert.equal(retry.status, 200); assert.deepEqual(retry.body, saved.body);
  await create(env, await newDraft(env));
  assert.equal((await call(env, '/api/businesses')).body.businesses.length, 10);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 2);
});

test('create action reuse with changed values or actor cannot overwrite or duplicate a business', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env); const saved = await create(env, input);
  const changed = structuredClone(input); changed.values.name.en = 'Different';
  assert.equal((await create(env, changed)).body.error, 'actionConflict');
  const secondAdmin = { ...env, SUPABASE_ADMIN_UIDS: `${env.SUPABASE_ADMIN_UIDS},${OTHER_UID}` };
  const other = await create(secondAdmin, { ...input, expectedUserId: 'internal-other' }, OTHER);
  assert.equal(other.status, 409); assert.equal(other.body.error, 'actionConflict');
  assert.deepEqual((await call(env, `/api/admin/businesses/${saved.body.record.id}`, { headers: ADMIN })).body.values, input.values);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 1);
});

test('concurrent identical creates and edits commit exactly once and divergent writes conflict', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env);
  const results = await Promise.all([create(env, input), create(env, input)]);
  assert.deepEqual(results.map(item => item.status).sort(), [200, 201]);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 1);
  const editInput = await draft(env);
  const same = await Promise.all([edit(env, editInput), edit(env, editInput)]);
  assert.ok(same.every(item => item.status === 200 && item.body.record.version === 1));
  const a = await draft(env), b = await draft(env); b.values.name.en = 'Concurrent competing text';
  const competing = await Promise.all([edit(env, a), edit(env, b)]);
  assert.deepEqual(competing.map(item => item.status).sort(), [200, 409]);
  assert.equal(competing.find(item => item.status === 409).body.error, 'versionConflict');
  assert.equal(sqlite.prepare("SELECT count(*) count FROM business_events WHERE business_id='DB01'").get().count, 2);
});

test('soft deleting a seed creates a tombstone and restoring preserves exact content and entrance', async () => {
  const { env, sqlite } = setup();
  const original = (await call(env, '/api/admin/businesses/DB01', { headers: ADMIN })).body;
  const deleted = await lifecycle(env, 'DB01', 'delete', lifecycleBody(0));
  assert.equal(deleted.status, 200); assert.equal(deleted.body.record.version, 1); assert.ok(deleted.body.record.deletedAt);
  assert.equal((await call(env, '/api/businesses')).body.businesses.some(item => item.id === 'DB01'), false);
  assert.equal((await call(env, '/api/admin/businesses', { headers: ADMIN })).body.records.length, 8);
  assert.equal((await edit(env, await draft(env))).body.error, 'archived');
  assert.equal((await lifecycle(env, 'DB01', 'delete', lifecycleBody(1))).body.error, 'alreadyDeleted');
  const restored = await lifecycle(env, 'DB01', 'restore', lifecycleBody(1));
  assert.equal(restored.body.record.version, 2); assert.equal(restored.body.record.deletedAt, null);
  assert.deepEqual(restored.body.values, original.values);
  assert.deepEqual(restored.body.record.geometry, original.record.geometry);
  assert.equal((await lifecycle(env, 'DB01', 'restore', lifecycleBody(2))).body.error, 'notDeleted');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 2);
});

test('deleted original businesses do not remove or move the immutable saved entrance registry', async () => {
  const { env } = setup();
  const before = trustedBusinessFields('DB01');
  await edit(env, await draft(env, 'DB01', { entranceId: 'DB08' }));
  await lifecycle(env, 'DB01', 'delete', lifecycleBody(1));
  const saved = await create(env, await newDraft(env, { entranceId: 'DB01' }));
  assert.equal(saved.status, 201);
  for (const [field, value] of Object.entries(before)) assert.deepEqual(saved.body.record[field], value);
  const returned = trustedBusinessFields('DB01'); returned.entrance.coordinates[0] = 0;
  assert.deepEqual(trustedBusinessFields('DB01'), before);
  assert.equal(businessEntranceChoices.length, 8); assert.ok(Object.isFrozen(businessEntranceChoices[0].label));
});

test('zero active businesses is a successful empty response and recovery retains IDs', async () => {
  const { env } = setup();
  for (const seed of demoBusinesses) assert.equal((await lifecycle(env, seed.id, 'delete', lifecycleBody(0))).status, 200);
  assert.deepEqual((await call(env, '/api/businesses')).body, { ok: true, businesses: [] });
  const admin = await call(env, '/api/admin/businesses', { headers: ADMIN });
  assert.equal(admin.body.records.length, 8); assert.ok(admin.body.records.every(record => record.deletedAt));
  const restored = await lifecycle(env, 'DB06', 'restore', lifecycleBody(1));
  assert.equal(restored.body.record.id, 'DB06');
  assert.deepEqual((await call(env, '/api/businesses')).body.businesses.map(item => item.id), ['DB06']);
});

test('new business lifecycle retries return current state without replaying historical effects', async () => {
  const { env, sqlite } = setup();
  const input = await newDraft(env); const saved = await create(env, input); const id = saved.body.record.id;
  const del = lifecycleBody(1); const deleted = await lifecycle(env, id, 'delete', del);
  assert.equal(deleted.body.record.version, 2);
  const createRetry = await create(env, input);
  assert.equal(createRetry.body.record.version, 2); assert.ok(createRetry.body.record.deletedAt);
  assert.equal((await lifecycle(env, id, 'delete', del)).body.record.version, 2);
  const restore = lifecycleBody(2); await lifecycle(env, id, 'restore', restore);
  const deleteRetry = await lifecycle(env, id, 'delete', del);
  assert.equal(deleteRetry.body.record.version, 3); assert.equal(deleteRetry.body.record.deletedAt, null);
  assert.equal((await lifecycle(env, id, 'restore', restore)).body.record.version, 3);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_events').get().count, 3);
});

test('concurrent delete and edit versions cannot silently overwrite each other and repeated lifecycle is idempotent', async () => {
  const { env, sqlite } = setup();
  const a = await draft(env), del = lifecycleBody(0);
  const race = await Promise.all([edit(env, a), lifecycle(env, 'DB01', 'delete', del)]);
  assert.deepEqual(race.map(item => item.status).sort(), [200, 409]);
  const version = (await call(env, '/api/admin/businesses/DB02', { headers: ADMIN })).body.record.version;
  const request = lifecycleBody(version);
  const same = await Promise.all([lifecycle(env, 'DB02', 'delete', request), lifecycle(env, 'DB02', 'delete', request)]);
  assert.ok(same.every(item => item.status === 200 && item.body.record.version === 1));
  assert.equal(sqlite.prepare("SELECT count(*) count FROM business_events WHERE business_id='DB02'").get().count, 1);
});

test('audit failures roll back create, seed delete, later edit and restore atomically', async () => {
  const { env, DB, sqlite } = setup();
  const input = await newDraft(env); DB.failEvents = true;
  assert.equal((await create(env, input)).status, 503);
  assert.equal((await lifecycle(env, 'DB01', 'delete', lifecycleBody(0))).status, 503);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_overrides').get().count, 0);
  DB.failEvents = false;
  const created = await create(env, input); const id = created.body.record.id;
  const editInput = await draft(env, id); DB.failEvents = true;
  assert.equal((await edit(env, editInput, id)).status, 503);
  assert.equal((await call(env, `/api/admin/businesses/${id}`, { headers: ADMIN })).body.record.version, 1);
  DB.failEvents = false; await lifecycle(env, id, 'delete', lifecycleBody(1)); DB.failEvents = true;
  assert.equal((await lifecycle(env, id, 'restore', lifecycleBody(2))).status, 503);
  const state = (await call(env, `/api/admin/businesses/${id}`, { headers: ADMIN })).body;
  assert.equal(state.record.version, 2); assert.ok(state.record.deletedAt); assert.equal(state.history.length, 2);
});

test('password recovery sessions cannot read or write the business API as anonymous or administrator', async () => {
  const { env, sqlite } = setup();
  const input = await draft(env);
  sqlite.prepare("UPDATE account_sessions SET recovery_until=? WHERE user_id='internal-admin'").run(Date.now() + 600000);
  assert.equal((await call(env, '/api/businesses', { headers: ADMIN })).body.error, 'recoveryRequired');
  assert.equal((await call(env, '/api/admin/businesses', { headers: ADMIN })).body.error, 'recoveryRequired');
  assert.equal((await edit(env, input)).body.error, 'recoveryRequired');
  assert.equal(sqlite.prepare('SELECT count(*) count FROM business_overrides').get().count, 0);
});

test('failed or unavailable database requests never masquerade as static success', async () => {
  const { env } = setup();
  const result = await call({ ...env, DB: null }, '/api/businesses');
  assert.equal(result.status, 503); assert.equal(result.body.error, 'unavailable');
  assert.equal(Object.hasOwn(result.body, 'businesses'), false);
});

