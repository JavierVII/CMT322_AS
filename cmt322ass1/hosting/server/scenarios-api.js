import { all, fail, first, hash, readWriteBody, response, statement } from './api-utils.js';
import { SCENARIO_LOCALES as LOCALES, SCENARIO_IDS as IDS, SCENARIO_STATUSES as STATUSES,
  SCENARIO_TEXT_LIMITS as TEXT_LIMITS, SCENARIO_SCALAR_FIELDS as SCALARS, SCENARIO_FIELDS as FIELDS,
  scenarioSeedValues as seedValues, trustedScenarioFields, isScenarioId } from '../assets/js/scenario-contract.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const translated = value => Object.fromEntries(LOCALES.map(locale => [locale, value]));
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validTime(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }

export function validateScenarioValues(input) {
  const errors = {}, values = {};
  if (!isObject(input)) return { errors: { values: 'required' }, values };
  if (Object.keys(input).some(key => !FIELDS.includes(key))) errors.fields = 'unknown';
  for (const field of SCALARS) values[field] = input[field];
  if (!STATUSES.includes(input.status)) errors.status = 'choice';
  for (const field of ['impactStartAt', 'impactEndAt', 'expectedCompletionAt']) if (!validDate(input[field])) errors[field] = 'date';
  if (!errors.impactStartAt && !errors.impactEndAt && input.impactEndAt < input.impactStartAt) errors.impactEndAt = 'dateOrder';
  if (!errors.impactStartAt && !errors.expectedCompletionAt && input.expectedCompletionAt < input.impactStartAt) errors.expectedCompletionAt = 'dateOrder';
  for (const field of ['dailyStart', 'dailyEnd']) if (!validTime(input[field])) errors[field] = 'time';
  if (!errors.dailyStart && !errors.dailyEnd && input.dailyEnd <= input.dailyStart) errors.dailyEnd = 'timeOrder';
  for (const [field, maximum] of Object.entries(TEXT_LIMITS)) {
    values[field] = {};
    const locales = input[field];
    if (!isObject(locales)) { errors[field] = 'locales'; continue; }
    if (Object.keys(locales).some(locale => !LOCALES.includes(locale))) errors[field] = 'locales';
    for (const locale of LOCALES) {
      const value = locales[locale], path = `${field}.${locale}`;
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
  const values = row ? JSON.parse(row.values_json) : seedValues(id);
  const daily = `${values.dailyStart}–${values.dailyEnd}`;
  return { ...trustedScenarioFields(id), ...values, summary: values.description, roadAccess: values.vehicleAccess,
    dailyWindow: translated(daily), sourceWindow: translated(`${values.impactStartAt} – ${values.impactEndAt} · ${daily}`),
    version: row?.version ?? 0, updatedAt: row?.updated_at ?? null };
}
function historyEntry(row) {
  return { version: row.version, timestamp: row.timestamp, actor: { id: row.actor_id, email: row.actor_email },
    actionId: row.action_id, changedFields: JSON.parse(row.changed_fields), operation: 'edit' };
}
async function detail(db, id) {
  if (!isScenarioId(id)) fail(404, 'notFound');
  const snapshot = await db.batch([
    statement(db, 'SELECT * FROM scenario_overrides WHERE id = ?', id),
    statement(db, 'SELECT * FROM scenario_events WHERE scenario_id = ? ORDER BY version', id),
  ]);
  const row = snapshot[0].results[0];
  return { record: publicRecord(id, row), values: row ? JSON.parse(row.values_json) : seedValues(id), history: snapshot[1].results.map(historyEntry) };
}
function changedFields(previous, next) {
  return FIELDS.flatMap(field => Object.hasOwn(TEXT_LIMITS, field)
    ? LOCALES.filter(locale => previous[field][locale] !== next[field][locale]).map(locale => `${field}.${locale}`)
    : previous[field] !== next[field] ? [field] : []);
}
async function editBody(request, actor) {
  const body = await readWriteBody(request, 65536);
  if (body.expectedUserId !== actor.id) fail(409, 'sessionChanged');
  const errors = {};
  if (Object.keys(body).some(key => !['expectedUserId', 'expectedVersion', 'actionId', 'values'].includes(key))) errors.fields = 'unknown';
  if (!Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 0 || body.expectedVersion >= Number.MAX_SAFE_INTEGER) errors.expectedVersion = 'version';
  if (typeof body.actionId !== 'string' || !UUID.test(body.actionId)) errors.actionId = 'actionId';
  const checked = validateScenarioValues(body.values); Object.assign(errors, checked.errors);
  if (Object.keys(errors).length) fail(400, 'validation', { errors });
  return { ...body, actionId: body.actionId.toLowerCase(), values: checked.values };
}
async function replay(db, id, actionId, actionHash, actor) {
  const event = await first(db, 'SELECT * FROM scenario_events WHERE scenario_id = ? AND action_id = ?', id, actionId);
  if (!event) return false;
  if (event.action_hash !== actionHash || event.actor_id !== actor.id) fail(409, 'actionConflict');
  return true;
}
async function edit(request, env, id, actor) {
  const body = await editBody(request, actor), actionId = body.actionId;
  const actionHash = await hash(JSON.stringify({ expectedVersion: body.expectedVersion, values: body.values }));
  if (await replay(env.DB, id, actionId, actionHash, actor)) return response({ ok: true, ...await detail(env.DB, id) });
  const existing = await first(env.DB, 'SELECT * FROM scenario_overrides WHERE id = ?', id);
  if ((existing?.version ?? 0) !== body.expectedVersion) {
    if (await replay(env.DB, id, actionId, actionHash, actor)) return response({ ok: true, ...await detail(env.DB, id) });
    fail(409, 'versionConflict', { currentVersion: existing?.version ?? 0 });
  }
  const previous = existing ? JSON.parse(existing.values_json) : seedValues(id);
  const changes = changedFields(previous, body.values);
  if (!changes.length) fail(400, 'validation', { errors: { values: 'unchanged' } });
  const timestamp = new Date().toISOString(), version = body.expectedVersion + 1, valuesJson = JSON.stringify(body.values);
  const result = await env.DB.batch([
    statement(env.DB, `INSERT INTO scenario_overrides (id,values_json,version,updated_at,last_action_id)
      SELECT ?,?,1,?,? WHERE ? = 0 ON CONFLICT(id) DO NOTHING`, id, valuesJson, timestamp, actionId, body.expectedVersion),
    statement(env.DB, `UPDATE scenario_overrides SET values_json = ?,version = version + 1,updated_at = ?,last_action_id = ?
      WHERE id = ? AND version = ? AND ? > 0`, valuesJson, timestamp, actionId, id, body.expectedVersion, body.expectedVersion),
    statement(env.DB, `INSERT INTO scenario_events (scenario_id,action_id,action_hash,version,timestamp,actor_id,actor_email,changed_fields,values_json)
      SELECT id,?,?,version,?,?,?,?,values_json FROM scenario_overrides WHERE id = ? AND version = ? AND last_action_id = ?
      ON CONFLICT(scenario_id,action_id) DO NOTHING`, actionId, actionHash, timestamp, actor.id, actor.email, JSON.stringify(changes), id, version, actionId),
  ]);
  if ((result[0].meta?.changes ?? 0) + (result[1].meta?.changes ?? 0) !== 1 && !await replay(env.DB, id, actionId, actionHash, actor)) {
    const current = await first(env.DB, 'SELECT version FROM scenario_overrides WHERE id = ?', id);
    fail(409, 'versionConflict', { currentVersion: current?.version ?? 0 });
  }
  return response({ ok: true, ...await detail(env.DB, id) });
}

/** Caller enforces recovery restrictions and administrator authorization. */
export async function handleScenarioRequest(request, env, actor) {
  const path = new URL(request.url).pathname;
  if (path === '/api/scenarios' || path === '/api/admin/scenarios') {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    const rows = new Map((await all(env.DB, 'SELECT * FROM scenario_overrides')).map(row => [row.id, row]));
    const records = IDS.map(id => publicRecord(id, rows.get(id)));
    return response(path === '/api/scenarios' ? { ok: true, scenarios: records } : { ok: true, records });
  }
  const match = path.match(/^\/api\/admin\/scenarios\/([^/]+)$/);
  if (match) {
    if (!isScenarioId(match[1])) fail(404, 'notFound');
    if (request.method === 'GET') return response({ ok: true, ...await detail(env.DB, match[1]) });
    if (request.method === 'POST') return edit(request, env, match[1], actor);
    fail(405, 'methodNotAllowed');
  }
  return null;
}
