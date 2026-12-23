import { all, fail, first, hash, readWriteBody, response, statement } from './api-utils.js';
import { demoAnnouncements, demoScenarios, demoAsOf } from '../assets/js/demo-impact-data.js';

const LOCALES = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const CATEGORIES = ['roadClosure', 'progressUpdate', 'officialStatement'];
const STATUSES = ['planned', 'inProgress', 'completed'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TEXT_LIMITS = { title: 120, summary: 400, body: 1500, roadAccess: 800, pedestrianAccess: 800, businessAccess: 800 };
const SCALARS = ['category', 'stationId', 'publishAt', 'impactStartAt', 'impactEndAt', 'dailyStart', 'dailyEnd', 'currentStatus'];
const FIELDS = [...SCALARS, ...Object.keys(TEXT_LIMITS)];
const originals = new Map(demoAnnouncements.map(item => [item.id, item]));
const NEW_ID = /^AN-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const validId = id => originals.has(id) || NEW_ID.test(id);
const scenarios = new Map(demoScenarios.map(item => [item.stationId, item]));
const translated = value => Object.fromEntries(LOCALES.map(locale => [locale, value]));
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validTime(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
function seedValues(original) {
  return Object.fromEntries(FIELDS.map(field => [field,
    field === 'dailyStart' ? '08:00' : field === 'dailyEnd' ? '18:00' : original[field]
  ]));
}

/** Only editable text and schedule fields are accepted; geometry is never client input. */
export function validateAnnouncementValues(input) {
  const errors = {}, values = {};
  if (!isObject(input)) return { errors: { values: 'required' }, values };
  if (Object.keys(input).some(key => key !== 'publication' && !FIELDS.includes(key))) errors.fields = 'unknown';
  if (Object.hasOwn(input,'publication')) {
    if (!['test','community'].includes(input.publication)) errors.publication='choice';
    else values.publication=input.publication;
  }
  for (const field of SCALARS) values[field] = input[field];
  if (!CATEGORIES.includes(input.category)) errors.category = 'choice';
  if (!scenarios.has(input.stationId)) errors.stationId = 'choice';
  if (!STATUSES.includes(input.currentStatus)) errors.currentStatus = 'choice';
  for (const field of ['publishAt', 'impactStartAt', 'impactEndAt']) if (!validDate(input[field])) errors[field] = 'date';
  if (!errors.impactStartAt && !errors.impactEndAt && input.impactEndAt < input.impactStartAt) errors.impactEndAt = 'dateOrder';
  for (const field of ['dailyStart', 'dailyEnd']) if (!validTime(input[field])) errors[field] = 'time';
  if (!errors.dailyStart && !errors.dailyEnd && input.dailyEnd <= input.dailyStart) errors.dailyEnd = 'timeOrder';
  for (const [field, maximum] of Object.entries(TEXT_LIMITS)) {
    values[field] = {};
    const locales = input[field];
    if (!isObject(locales)) { errors[field] = 'locales'; continue; }
    if (Object.keys(locales).some(locale => !LOCALES.includes(locale))) errors[field] = 'locales';
    for (const locale of LOCALES) {
      const value = locales[locale];
      const path = `${field}.${locale}`;
      if (typeof value !== 'string' || !value.trim()) { errors[path] = 'required'; continue; }
      const text = value.trim().replaceAll('\r\n', '\n').replaceAll('\r', '\n');
      if ([...text].length > maximum) errors[path] = 'tooLong';
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) errors[path] = 'text';
      values[field][locale] = text;
    }
  }
  return { errors, values };
}

function publicRecord(id, row) {
  const original = originals.get(id);
  const values = row ? JSON.parse(row.values_json) : seedValues(original);
  const scenario = scenarios.get(values.stationId);
  const daily = `${values.dailyStart}–${values.dailyEnd}`;
  const { dailyStart, dailyEnd, ...content } = values;
  return {
    sourceType: 'demo', example: true, asOf: demoAsOf, id, planningOnly: false, sources: [], checkedOn: null,
    ...original, ...content,
    scenarioId: scenario.id, stationIds: [...scenario.stationIds], locationText: scenario.locationText,
    dailyWindow: translated(daily), sourceWindow: translated(`${values.impactStartAt} – ${values.impactEndAt} · ${daily}`),
    geometry: scenario.geometry.hoarding, geometryProvenance: scenario.geometryProvenance, roadNetwork: scenario.roadNetwork,
    version: row?.version ?? 0, updatedAt: row?.updated_at ?? null,
  };
}
function historyEntry(row) {
  return { version: row.version, timestamp: row.timestamp, actor: { id: row.actor_id, email: row.actor_email },
    actionId: row.action_id, changedFields: JSON.parse(row.changed_fields), operation: row.operation || 'edit' };
}
async function detail(db, id) {
  const original = originals.get(id);
  if (!validId(id)) fail(404, 'notFound');
  const snapshot = await db.batch([
    statement(db, 'SELECT * FROM announcement_overrides WHERE id = ?', id),
    statement(db, 'SELECT * FROM announcement_events WHERE announcement_id = ? ORDER BY version', id),
  ]);
  const row = snapshot[0].results[0];
  if (!original && !row) fail(404, 'notFound');
  return { record: { ...publicRecord(id, row), deletedAt: row?.deleted_at ?? null }, values: row ? JSON.parse(row.values_json) : seedValues(original), history: snapshot[1].results.map(historyEntry) };
}
function changedFields(previous, next) {
  return [...FIELDS,'publication'].flatMap(field => Object.hasOwn(TEXT_LIMITS, field)
    ? LOCALES.filter(locale => previous[field][locale] !== next[field][locale]).map(locale => `${field}.${locale}`)
    : previous[field] !== next[field] ? [field] : []);
}
async function mutationBody(request, actor, operation) {
  const withValues = operation === 'create' || operation === 'edit';
  const withVersion = operation !== 'create';
  const body = await readWriteBody(request, withValues ? 65536 : 16384);
  // A draft is bound to the verified account that opened it, including retries.
  if (body.expectedUserId !== actor.id) fail(409, 'sessionChanged');
  const errors = {};
  const allowed = ['expectedUserId', 'actionId', ...(withVersion ? ['expectedVersion'] : []), ...(withValues ? ['values'] : [])];
  if (Object.keys(body).some(key => !allowed.includes(key))) errors.fields = 'unknown';
  if (withVersion && (!Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 0 || body.expectedVersion >= Number.MAX_SAFE_INTEGER)) errors.expectedVersion = 'version';
  if (typeof body.actionId !== 'string' || !UUID.test(body.actionId)) errors.actionId = 'actionId';
  const checked = withValues ? validateAnnouncementValues(body.values) : null;
  if (checked) {
    Object.assign(errors, checked.errors);
    // Immediate publication uses the same Malaysian calendar day as the editor.
    const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    if (!errors.publishAt && checked.values.publishAt > today) errors.publishAt = 'future';
  }
  if (Object.keys(errors).length) fail(400, 'validation', { errors });
  return { ...body, actionId: body.actionId.toLowerCase(), ...(checked ? { values: checked.values } : {}) };
}
async function replay(db, id, actionId, actionHash, actor, operation) {
  const event = await first(db, 'SELECT * FROM announcement_events WHERE announcement_id = ? AND action_id = ?', id, actionId);
  if (!event) return false;
  if (event.action_hash !== actionHash || event.actor_id !== actor.id || (event.operation || 'edit') !== operation) fail(409, 'actionConflict');
  return true;
}
function auditStatement(db, { id, actionId, actionHash, version, timestamp, actor, changes, operation }) {
  return statement(db, `INSERT INTO announcement_events (announcement_id,action_id,action_hash,version,timestamp,actor_id,actor_email,changed_fields,values_json,operation)
    SELECT id,?,?,version,?,?,?,?,values_json,? FROM announcement_overrides WHERE id = ? AND version = ? AND last_action_id = ?
    ON CONFLICT(announcement_id,action_id) DO NOTHING`, actionId, actionHash, timestamp, actor.id, actor.email, JSON.stringify(changes), operation, id, version, actionId);
}
async function created(request, env, actor) {
  const body = await mutationBody(request, actor, 'create');
  const id = `AN-${body.actionId}`, actionId = body.actionId;
  const actionHash = await hash(JSON.stringify({ operation: 'create', values: body.values }));
  if (await replay(env.DB, id, actionId, actionHash, actor, 'create')) return response({ ok: true, ...await detail(env.DB, id) });
  const timestamp = new Date().toISOString();
  const result = await env.DB.batch([
    statement(env.DB, `INSERT INTO announcement_overrides (id,values_json,version,updated_at,last_action_id,deleted_at)
      VALUES (?,?,1,?,?,NULL) ON CONFLICT(id) DO NOTHING`, id, JSON.stringify(body.values), timestamp, actionId),
    auditStatement(env.DB, { id, actionId, actionHash, version: 1, timestamp, actor, changes: [...FIELDS,...(body.values.publication?['publication']:[])], operation: 'create' }),
  ]);
  const inserted = result[0].meta?.changes === 1;
  if (!inserted && !await replay(env.DB, id, actionId, actionHash, actor, 'create')) fail(409, 'actionConflict');
  return response({ ok: true, ...await detail(env.DB, id) }, inserted ? 201 : 200);
}
async function mutate(request, env, id, actor, operation) {
  if (!validId(id)) fail(404, 'notFound');
  const body = await mutationBody(request, actor, operation);
  const actionId = body.actionId;
  // Preserve the original edit hash format so requests started before this
  // extension still retry against their already-written audit entry.
  const actionHash = await hash(JSON.stringify(operation === 'edit'
    ? { expectedVersion: body.expectedVersion, values: body.values }
    : { operation, expectedVersion: body.expectedVersion }));
  if (await replay(env.DB, id, actionId, actionHash, actor, operation)) return response({ ok: true, ...await detail(env.DB, id) });
  const existing = await first(env.DB, 'SELECT * FROM announcement_overrides WHERE id = ?', id);
  if (!originals.has(id) && !existing) fail(404, 'notFound');
  if ((existing?.version ?? 0) !== body.expectedVersion) {
    // A concurrent identical request may commit between the action and row read.
    if (await replay(env.DB, id, actionId, actionHash, actor, operation)) return response({ ok: true, ...await detail(env.DB, id) });
    fail(409, 'versionConflict', { currentVersion: existing?.version ?? 0 });
  }
  const deleted = Boolean(existing?.deleted_at);
  if (operation === 'edit' && deleted) fail(409, 'archived');
  if (operation === 'delete' && deleted) fail(409, 'alreadyDeleted');
  if (operation === 'restore' && !deleted) fail(409, 'notDeleted');
  const previousValues = existing ? JSON.parse(existing.values_json) : seedValues(originals.get(id));
  const values = operation === 'edit' ? body.values : previousValues;
  const changes = operation === 'edit' ? changedFields(previousValues, values) : ['deletedAt'];
  if (!changes.length) fail(400, 'validation', { errors: { values: 'unchanged' } });
  const timestamp = new Date().toISOString(), version = body.expectedVersion + 1;
  const deletedAt = operation === 'delete' ? timestamp : null;
  const valuesJson = JSON.stringify(values);
  // The conditional content/tombstone write and its audit share one D1
  // transaction. No hard deletion is performed, even for the six bundled seeds.
  const result = await env.DB.batch([
    statement(env.DB, `INSERT INTO announcement_overrides (id,values_json,version,updated_at,last_action_id,deleted_at)
      SELECT ?,?,1,?,?,? WHERE ? = 0 ON CONFLICT(id) DO NOTHING`, id, valuesJson, timestamp, actionId, deletedAt, body.expectedVersion),
    statement(env.DB, `UPDATE announcement_overrides SET values_json = ?,version = version + 1,updated_at = ?,last_action_id = ?,deleted_at = ?
      WHERE id = ? AND version = ? AND ? > 0`, valuesJson, timestamp, actionId, deletedAt, id, body.expectedVersion, body.expectedVersion),
    auditStatement(env.DB, { id, actionId, actionHash, version, timestamp, actor, changes, operation }),
  ]);
  if ((result[0].meta?.changes ?? 0) + (result[1].meta?.changes ?? 0) !== 1 && !await replay(env.DB, id, actionId, actionHash, actor, operation)) {
    const current = await first(env.DB, 'SELECT version FROM announcement_overrides WHERE id = ?', id);
    fail(409, 'versionConflict', { currentVersion: current?.version ?? 0 });
  }
  return response({ ok: true, ...await detail(env.DB, id) });
}

/** Caller applies recovery restrictions and verified administrator authorization. */
export async function handleAnnouncementRequest(request, env, actor) {
  const path = new URL(request.url).pathname;
  if (path === '/api/announcements' || path === '/api/admin/announcements') {
    if (path === '/api/admin/announcements' && request.method === 'POST') return created(request, env, actor);
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    const rows = new Map((await all(env.DB, 'SELECT * FROM announcement_overrides')).map(row => [row.id, row]));
    const admin = path === '/api/admin/announcements';
    const ids = [...originals.keys(), ...[...rows.keys()].filter(id => !originals.has(id) && NEW_ID.test(id))];
    const records = ids.filter(id => admin || !rows.get(id)?.deleted_at).map(id => ({ ...publicRecord(id, rows.get(id)), ...(admin ? { deletedAt: rows.get(id)?.deleted_at ?? null } : {}) }));
    return response(path === '/api/announcements' ? { ok: true, announcements: records } : { ok: true, records });
  }
  const match = path.match(/^\/api\/admin\/announcements\/([^/]+)(?:\/(delete|restore))?$/);
  if (match) {
    if (!validId(match[1])) fail(404, 'notFound');
    if (request.method === 'GET' && !match[2]) return response({ ok: true, ...await detail(env.DB, match[1]) });
    if (request.method === 'POST') return mutate(request, env, match[1], actor, match[2] || 'edit');
    fail(405, 'methodNotAllowed');
  }
  return null;
}
