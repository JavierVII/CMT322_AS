import { ApiError, fail, response, hash, first, all, statement, readWriteBody } from './api-utils.js';
import { createAuthContext, handleAccountRequest } from './accounts-api.js';
import { handleAnnouncementRequest } from './announcements-api.js';
import { handleBusinessRequest } from './businesses-api.js';
import { handleScenarioRequest } from './scenarios-api.js';
import { locations } from '../assets/js/locations.js';
import { validateFeedback, codePointLength, isValidFeedbackId, normalizeFeedbackId, STATUSES } from '../assets/js/feedback-store.js';

const LOCALES = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const SOURCES = ['demo', 'official'];
const ASSIGNEES = ['', 'project-team', 'contractor', 'administrator'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
const PAGE_SIZE = 20;
const locationIds = locations.map(item => item.id);

async function limitPublic(request, env, operation) {
  const now = Math.floor(Date.now() / 1000);
  const seconds = operation === 'submit' ? 3600 : 900;
  const maximum = operation === 'submit' ? 10 : 60;
  const window = Math.floor(now / seconds);
  // Cloudflare provides this header. A missing header uses a shared conservative
  // bucket; it must never enable an unrestricted fallback or trust X-Forwarded-For.
  const ip = request.headers.get('cf-connecting-ip') || 'unknown-origin';
  const key = await hash(`mutialine-v3|${env.FEEDBACK_RATE_SALT || ''}|${operation}|${window}|${ip}`);
  const expiry = (window + 1) * seconds;
  const result = await env.DB.batch([
    statement(env.DB, 'DELETE FROM feedback_rate_limits WHERE expires_at <= ?', now),
    statement(env.DB, 'INSERT INTO feedback_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count', key, expiry),
  ]);
  const count = result[1].results[0]?.count;
  if (!Number.isInteger(count)) fail(503, 'unavailable');
  if (count > maximum) fail(429, 'rateLimited', { retryAfter: Math.max(1, expiry - now) });
}

function publicRecord(row, events) {
  return {
    schemaVersion: 3, sourceType: 'remote', id: row.id, category: row.category,
    title: row.title, description: row.description, locationId: row.location_id,
    locationNameSnapshot: JSON.parse(row.location_name_snapshot), source: row.source, locale: row.locale,
    submittedAt: row.submitted_at, consentAcceptedAt: row.consent_accepted_at,
    expectedReplyAt: null, updatedAt: row.updated_at, status: row.status, version: row.version,
    history: events.filter(event => event.is_public === 1).map(event => ({ status: event.status, timestamp: event.timestamp, publicReply: event.public_reply })),
  };
}
function adminRecord(row, events) {
  return {
    ...publicRecord(row, events), email: row.email, assignedTo: row.assigned_to,
    history: events.map(event => ({
      status: event.status, previousStatus: event.previous_status, timestamp: event.timestamp,
      publicReply: event.public_reply, internalNote: event.internal_note,
      actor: event.actor_id ? { id: event.actor_id, email: event.actor_email, name: null } : null,
      assignedTo: event.assigned_to, actionId: event.action_id, version: event.version,
    })),
  };
}
async function loadRecord(db, id, admin = false) {
  // Read row and audit in one transaction so a simultaneous administrator action
  // cannot produce an old status paired with a newer public history.
  const snapshot = await db.batch([
    statement(db, 'SELECT * FROM feedback WHERE id = ?', id),
    statement(db, 'SELECT * FROM feedback_events WHERE feedback_id = ? ORDER BY version', id),
  ]);
  const row = snapshot[0].results[0];
  if (!row) fail(404, 'notFound');
  const events = snapshot[1].results;
  return admin ? adminRecord(row, events) : publicRecord(row, events);
}

function malaysiaDate(date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type).value).join('');
}
function feedbackId(date) {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `FB-${malaysiaDate(date)}-${suffix}`;
}

async function createFeedback(request, env, auth) {
  const body = await readWriteBody(request);
  const checked = validateFeedback(body, locationIds);
  const errors = { ...checked.errors };
  if (!SOURCES.includes(body.source)) errors.source = 'source';
  if (!LOCALES.includes(body.locale)) errors.locale = 'locale';
  if (typeof body.requestId !== 'string' || !UUID.test(body.requestId)) errors.requestId = 'requestId';
  if (typeof body.queryToken !== 'string' || !TOKEN.test(body.queryToken)) errors.queryToken = 'queryToken';
  const allowed = ['locationId', 'category', 'title', 'description', 'email', 'consent', 'source', 'locale', 'requestId', 'queryToken'];
  if (Object.keys(body).some(key => !allowed.includes(key))) errors.fields = 'fields';
  if (Object.keys(errors).length) fail(400, 'validation', { errors });
  await limitPublic(request, env, 'submit');
  const { locationId, category, title, description, email } = checked.values;
  const requestId = body.requestId.toLowerCase();
  const tokenHash = await hash(body.queryToken);
  const payloadHash = await hash(JSON.stringify({ locationId, category, title, description, email, consent: true, source: body.source, locale: body.locale }));
  let prior = await first(env.DB, 'SELECT * FROM feedback WHERE request_id = ?', requestId);
  if (prior) {
    if (prior.payload_hash !== payloadHash || prior.query_token_hash !== tokenHash) fail(409, 'requestConflict');
    return response({ ok: true, id: prior.id, record: await loadRecord(env.DB, prior.id) });
  }
  // Ownership is captured only on the first successful write. An idempotent retry
  // retains that original owner even after login, logout or a different login.
  const owner = await auth.optionalSubmitUser();
  const date = new Date();
  const timestamp = date.toISOString();
  const snapshot = JSON.stringify(locations.find(item => item.id === locationId).name);
  const actionId = `submitted:${requestId}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = feedbackId(date);
    await env.DB.batch([
      statement(env.DB, `INSERT INTO feedback (id,request_id,payload_hash,query_token_hash,category,title,description,email,location_id,location_name_snapshot,source,locale,submitted_at,consent_accepted_at,updated_at,status,version,assigned_to,last_action_id,owner_user_id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Submitted',1,'',?,?) ON CONFLICT DO NOTHING`,
      id, requestId, payloadHash, tokenHash, category, title, description, email || null, locationId, snapshot, body.source, body.locale, timestamp, timestamp, timestamp, actionId, owner?.id || null),
      statement(env.DB, `INSERT INTO feedback_events (feedback_id,action_id,action_hash,version,status,previous_status,timestamp,public_reply,internal_note,assigned_to,actor_id,actor_email,is_public)
        SELECT id,?,payload_hash,1,'Submitted',NULL,submitted_at,'','','',NULL,NULL,1 FROM feedback
        WHERE id = ? AND request_id = ? AND payload_hash = ? AND query_token_hash = ?
        ON CONFLICT(feedback_id,action_id) DO NOTHING`, actionId, id, requestId, payloadHash, tokenHash),
    ]);
    prior = await first(env.DB, 'SELECT * FROM feedback WHERE request_id = ?', requestId);
    if (prior) {
      if (prior.payload_hash !== payloadHash || prior.query_token_hash !== tokenHash) fail(409, 'requestConflict');
      return response({ ok: true, id: prior.id, record: await loadRecord(env.DB, prior.id) }, 201);
    }
  }
  fail(503, 'unavailable');
}

async function lookupFeedback(request, env) {
  const body = await readWriteBody(request);
  await limitPublic(request, env, 'lookup');
  const id = normalizeFeedbackId(body.id);
  if (!isValidFeedbackId(id) || typeof body.queryToken !== 'string' || !TOKEN.test(body.queryToken)) fail(404, 'notFound');
  const row = await first(env.DB, 'SELECT * FROM feedback WHERE id = ? AND query_token_hash = ?', id, await hash(body.queryToken));
  if (!row) fail(404, 'notFound');
  return response({ ok: true, record: await loadRecord(env.DB, id) });
}

async function listFeedback(request, env) {
  const params = new URL(request.url).searchParams;
  const status = params.get('status') || '';
  const station = params.get('station') || '';
  const source = params.get('source') || '';
  const q = (params.get('q') || '').trim();
  const rawPage = params.get('page') || '1';
  let page = Number(rawPage);
  if ((status && !STATUSES.includes(status)) || (station && !locationIds.includes(station)) || (source && !SOURCES.includes(source)) || codePointLength(q) > 100 || !/^\d+$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1 || page > 100000) fail(400, 'validation');
  const clauses = [], values = [];
  if (station) { clauses.push('location_id = ?'); values.push(station); }
  if (source) { clauses.push('source = ?'); values.push(source); }
  if (q) {
    const escaped = `%${q.replace(/[\\%_]/g, char => `\\${char}`)}%`;
    clauses.push("(id LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\')"); values.push(escaped, escaped);
  }
  const countWhere = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const groups = await all(env.DB, `SELECT status,COUNT(*) AS count FROM feedback ${countWhere} GROUP BY status`, ...values);
  const counts = Object.fromEntries(STATUSES.map(item => [item, 0]));
  for (const group of groups) counts[group.status] = group.count;
  counts.all = groups.reduce((sum, group) => sum + group.count, 0);
  page = Math.min(page, Math.max(1, Math.ceil((status ? counts[status] : counts.all) / PAGE_SIZE)));
  if (status) { clauses.push('status = ?'); values.push(status); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await all(env.DB, `SELECT * FROM feedback ${where} ORDER BY submitted_at DESC,id DESC LIMIT ? OFFSET ?`, ...values, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  const records = rows.map(row => ({ ...adminRecord(row, []), history: undefined }));
  return response({ ok: true, records, total: status ? counts[status] : counts.all, page, pageSize: PAGE_SIZE, counts });
}

async function addEvent(request, env, id, actor) {
  const body = await readWriteBody(request);
  // Bind the draft to the account that opened it. A second tab may replace the
  // cookies between reading the record and submitting this action.
  if (body.expectedUserId !== actor.id) fail(409, 'sessionChanged');
  const allowed = ['expectedVersion', 'expectedUserId', 'actionId', 'status', 'publicReply', 'internalNote', 'assignedTo'];
  if (Object.keys(body).some(key => !allowed.includes(key)) || !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1 || typeof body.actionId !== 'string' || !UUID.test(body.actionId) || !STATUSES.includes(body.status)) fail(400, 'validation');
  for (const key of ['publicReply', 'internalNote']) if (body[key] !== undefined && (typeof body[key] !== 'string' || codePointLength(body[key].trim()) > 2000)) fail(400, 'validation', { errors: { [key]: key } });
  if (body.assignedTo !== undefined && !ASSIGNEES.includes(body.assignedTo)) fail(400, 'validation', { errors: { assignedTo: 'assignedTo' } });
  const row = await first(env.DB, 'SELECT * FROM feedback WHERE id = ?', id);
  if (!row) fail(404, 'notFound');
  const actionId = body.actionId.toLowerCase();
  const publicReply = (body.publicReply || '').trim();
  const internalNote = (body.internalNote || '').trim();
  const assignedTo = body.assignedTo ?? row.assigned_to;
  const actionHash = await hash(JSON.stringify({ expectedVersion: body.expectedVersion, status: body.status, publicReply, internalNote, assignedTo: body.assignedTo ?? null }));
  const previousAction = await first(env.DB, 'SELECT * FROM feedback_events WHERE feedback_id = ? AND action_id = ?', id, actionId);
  if (previousAction) {
    if (previousAction.action_hash !== actionHash || previousAction.actor_id !== actor.id) fail(409, 'actionConflict');
    return response({ ok: true, record: await loadRecord(env.DB, id, true) });
  }
  if (row.version !== body.expectedVersion) fail(409, 'versionConflict', { currentVersion: row.version });
  if (row.status === 'Resolved') fail(409, 'closed');
  const transitions = { Submitted: ['In Review'], 'In Review': ['In Progress', 'Resolved'], 'In Progress': ['Resolved'] };
  if (body.status === row.status ? !publicReply && !internalNote : !transitions[row.status].includes(body.status)) fail(400, 'transition');
  if (body.status === 'Resolved' && !publicReply) fail(400, 'replyRequired');
  const timestamp = new Date().toISOString();
  const version = row.version + 1;
  const result = await env.DB.batch([
    statement(env.DB, 'UPDATE feedback SET status = ?,version = version + 1,assigned_to = ?,updated_at = ?,last_action_id = ? WHERE id = ? AND version = ? AND status = ?',
      body.status, assignedTo, timestamp, actionId, id, body.expectedVersion, row.status),
    statement(env.DB, `INSERT INTO feedback_events (feedback_id,action_id,action_hash,version,status,previous_status,timestamp,public_reply,internal_note,assigned_to,actor_id,actor_email,is_public)
      SELECT id,?,?,version,status,?,?,?,?,?,?,?,? FROM feedback WHERE id = ? AND version = ? AND last_action_id = ?
      ON CONFLICT(feedback_id,action_id) DO NOTHING`,
      actionId, actionHash, row.status, timestamp, publicReply, internalNote, assignedTo, actor.id, actor.email,
      Number(body.status !== row.status || !!publicReply), id, version, actionId),
  ]);
  if (result[0].meta?.changes !== 1) {
    const replay = await first(env.DB, 'SELECT * FROM feedback_events WHERE feedback_id = ? AND action_id = ?', id, actionId);
    if (!replay || replay.action_hash !== actionHash || replay.actor_id !== actor.id) fail(409, 'versionConflict');
  }
  return response({ ok: true, record: await loadRecord(env.DB, id, true) });
}

/** Authorization uses a verified Supabase user and the current server UID allowlist. */
export async function handleFeedbackRequest(request, env) {
  const auth = createAuthContext(request, env);
  return auth.finish(await dispatch(request, env, auth));
}
async function dispatch(request, env, auth) {
  try {
    const path = new URL(request.url).pathname;
    await auth.guardRecovery(path);
    const accountResponse = await handleAccountRequest(auth, loadRecord, publicRecord);
    if (accountResponse) return accountResponse;
    const admin = path.startsWith('/api/admin/');
    const actor = admin ? await auth.requireAdmin() : null;
    if (!env.DB) fail(503, 'unavailable');
    const announcementResponse = await handleAnnouncementRequest(request, env, actor);
    if (announcementResponse) return announcementResponse;
    const businessResponse = await handleBusinessRequest(request, env, actor);
    if (businessResponse) return businessResponse;
    const scenarioResponse = await handleScenarioRequest(request, env, actor);
    if (scenarioResponse) return scenarioResponse;
    if (path === '/api/feedback' && request.method === 'POST') return await createFeedback(request, env, auth);
    if (path === '/api/feedback/lookup' && request.method === 'POST') return await lookupFeedback(request, env);
    if (path === '/api/admin/feedback' && request.method === 'GET') return await listFeedback(request, env);
    const detail = path.match(/^\/api\/admin\/feedback\/(FB-\d{8}-[0-9A-F]{8})(\/events)?$/);
    if (detail && isValidFeedbackId(detail[1])) {
      if (detail[2] && request.method === 'POST') return await addEvent(request, env, detail[1], actor);
      if (!detail[2] && request.method === 'GET') return response({ ok: true, record: await loadRecord(env.DB, detail[1], true) });
      fail(405, 'methodNotAllowed');
    }
    if (['/api/feedback', '/api/feedback/lookup', '/api/admin/feedback'].includes(path)) fail(405, 'methodNotAllowed');
    fail(404, 'notFound');
  } catch (error) {
    if (error instanceof ApiError) return response({ ok: false, error: error.error, ...error.details }, error.status,
      error.status === 429 ? { 'Retry-After': String(error.details.retryAfter) } : {});
    // Avoid returning SQL, credentials, user text or platform internals to clients.
    return response({ ok: false, error: 'unavailable' }, 503);
  }
}

