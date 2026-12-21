// Creates exactly one explicitly labelled deployment QA record per invocation.
// The lookup token exists only in this process, never in output, files, or URLs.
// Keep the process alive, update the record in the real admin UI, then send check.
import { randomBytes, randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

const origin = 'https://mutialine-hub.hanbowen9698397.chatgpt.site';
const reportURL = new URL('public-v31-smoke.json', import.meta.url);
const report = { origin, version: 31, startedAt: new Date().toISOString(), recordId: null, phase: 'initial', checks: [],
  limits: ['Anonymous HTTP checks only; real authenticated browser/provider checks are separate.', 'Exactly one labelled QA feedback record is intentionally retained in production.', 'The private lookup key is held only in process memory.'] };
const internalMarker = 'INTERNAL-QA-V31-DO-NOT-EXPOSE';
const publicReply = 'Deployment QA v31: admin review confirmed. This is a test record, not a real report.';
function ensure(name, condition, details = {}) {
  report.checks.push({ name, pass: !!condition, ...details });
  if (!condition) throw new Error(name);
}
async function persist() { await writeFile(reportURL, JSON.stringify(report, null, 2) + '\n'); }
function emit(data) { console.log(JSON.stringify(data)); }
async function api(path, body, extraHeaders = {}) {
  const res = await fetch(origin + path, { method: body === undefined ? 'GET' : 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Accept: 'application/json', ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), ...extraHeaders },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const data = await res.json();
  ensure(`${path}: no-store`, /(?:^|,)\s*no-store(?:\s*,|$)/i.test(res.headers.get('cache-control') || ''));
  ensure(`${path}: no-referrer`, res.headers.get('referrer-policy') === 'no-referrer');
  return { status: res.status, data };
}
const deniedFields = new Set(['email', 'assignedTo', 'internalNote', 'actor', 'actorId', 'actorEmail', 'ownerUserId', 'owner_user_id', 'requestId', 'queryToken', 'query_token_hash', 'payload_hash', 'actionId']);
function publicOnly(value) {
  if (!value || typeof value !== 'object') return true;
  return Object.entries(value).every(([key, child]) => !deniedFields.has(key) && publicOnly(child));
}
let queryToken, recordId;
async function initial() {
  const session = await api('/api/auth/session');
  ensure('Anonymous auth session exposes configured email and Google, without identity', session.status === 200 && session.data.configured === true && session.data.providers?.email === true && session.data.providers?.google === true && session.data.authenticated === false && session.data.authorized === false && session.data.user === null);
  const adminSession = await api('/api/admin/session');
  ensure('Anonymous admin session is unauthorized without identity', adminSession.status === 200 && adminSession.data.authenticated === false && adminSession.data.authorized === false && adminSession.data.user === null);
  for (const path of ['/api/account/profile', '/api/account/feedback', '/api/admin/feedback']) {
    const result = await api(path);
    ensure(`${path}: anonymous access denied`, result.status === 401 && result.data.error === 'unauthenticated', { status: result.status });
  }
  const forged = await api('/api/admin/feedback', undefined, { 'oai-authenticated-user-id': 'deployment-qa-forged', 'oai-authenticated-user-email': 'qa@example.test', 'x-role': 'admin', Authorization: 'Bearer deployment-qa-forged' });
  ensure('Forged platform identity headers cannot authorize admin access', forged.status === 401 && forged.data.error === 'unauthenticated', { status: forged.status });
  const crossOrigin = await api('/api/feedback', {}, { Origin: 'https://deployment-qa.example.test', 'Sec-Fetch-Site': 'cross-site' });
  ensure('Cross-origin feedback write is rejected before validation or mutation', crossOrigin.status === 403 && crossOrigin.data.error === 'csrf', { status: crossOrigin.status });
  for (const path of ['/', '/announcements', '/map', '/directory', '/feedback', '/track', '/login', '/account', '/project']) {
    const res = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(20000) });
    const html = await res.text();
    ensure(`${path}: HTML page is available and no-store`, res.status === 200 && /text\/html/i.test(res.headers.get('content-type') || '') && /<html\b/i.test(html) && res.headers.get('cache-control') === 'no-store', { status: res.status, cacheControl: res.headers.get('cache-control') });
    if (['/login', '/account'].includes(path)) ensure(`${path}: account page framing/indexing protection`, res.headers.get('x-frame-options') === 'DENY' && res.headers.get('x-robots-tag') === 'noindex, nofollow');
  }
  queryToken = randomBytes(32).toString('hex');
  const draft = { locationId: 'S07', category: 'enquiry', title: 'Deployment QA account v31', description: 'Deployment QA test of account v31 and administrator-to-public feedback tracking. This is not a real incident or service request. No real-world action is required.', email: '', consent: true, source: 'demo', locale: 'en', requestId: randomUUID(), queryToken };
  const created = await api('/api/feedback', draft);
  // Retain a returned ID in the report even when a subsequent assertion fails.
  if (typeof created.data.id === 'string' && /^FB-\d{8}-[0-9A-F]{8}$/.test(created.data.id)) report.recordId = recordId = created.data.id;
  ensure('Exactly one new QA feedback is created', created.status === 201 && !!recordId, { status: created.status });
  const record = created.data.record;
  ensure('New QA feedback starts Submitted with exactly one event and version 1', record?.status === 'Submitted' && record.version === 1 && record.history?.length === 1 && record.history[0].status === 'Submitted');
  ensure('QA feedback preserves title, source, station and category', record.title === draft.title && record.source === 'demo' && record.locationId === 'S07' && record.category === 'enquiry');
  ensure('Creation response is a public projection without private fields', publicOnly(record));
  const repeat = await api('/api/feedback', draft);
  ensure('Same request is idempotent and adds no extra event', repeat.status === 200 && repeat.data.id === recordId && repeat.data.record?.history?.length === 1 && repeat.data.record?.version === 1, { status: repeat.status });
  const conflict = await api('/api/feedback', { ...draft, title: 'Deployment QA account v31 changed payload' });
  ensure('Same request identity with changed payload is rejected', conflict.status === 409 && conflict.data.error === 'requestConflict', { status: conflict.status });
  const lookup = await api('/api/feedback/lookup', { id: recordId, queryToken });
  ensure('Private-key lookup returns only the matching Submitted public record', lookup.status === 200 && lookup.data.record?.id === recordId && lookup.data.record.status === 'Submitted' && lookup.data.record.history?.length === 1 && publicOnly(lookup.data.record));
  const wrong = await api('/api/feedback/lookup', { id: recordId, queryToken: randomBytes(32).toString('hex') });
  ensure('Wrong private key cannot retrieve the record', wrong.status === 404 && wrong.data.error === 'notFound' && !wrong.data.record, { status: wrong.status });
  report.phase = 'awaiting-admin';
  await persist();
  emit({ phase: report.phase, recordId, passedChecks: report.checks.filter(check => check.pass).length, command: 'check', expectedStatus: 'In Review', expectedPublicReply: publicReply, suggestedInternalNote: internalMarker, report: reportURL.pathname });
}
async function check() {
  const result = await api('/api/feedback/lookup', { id: recordId, queryToken });
  ensure('Updated record can be read with its original private key', result.status === 200 && result.data.record?.id === recordId, { status: result.status });
  const record = result.data.record;
  if (record.status === 'Submitted' && record.history?.length === 1) {
    await persist(); emit({ phase: 'awaiting-admin', recordId, observedStatus: record.status }); return;
  }
  ensure('Administrator review reaches the public timeline exactly once', record.status === 'In Review' && record.version === 2 && record.history?.length === 2 && record.history[0].status === 'Submitted' && record.history[1].status === 'In Review');
  ensure('Administrator public reply is visible unchanged', record.history[1].publicReply === publicReply);
  ensure('Internal notes, assignment and actor identity never enter the public projection', publicOnly(record) && !JSON.stringify(result.data).includes(internalMarker));
  report.phase = 'complete'; report.completedAt = new Date().toISOString();
  report.finalRecord = { id: record.id, status: record.status, version: record.version, historyCount: record.history.length, publicReply: record.history[1].publicReply };
  await persist(); emit({ phase: report.phase, recordId, passedChecks: report.checks.filter(item => item.pass).length, failedChecks: report.checks.filter(item => !item.pass).length, finalRecord: report.finalRecord });
}
async function failure(error) {
  // Never emit arbitrary response bodies, request payloads, or exception text.
  report.phase = 'failed'; report.failedAt = new Date().toISOString();
  report.failure = report.checks.findLast(item => !item.pass)?.name || 'HTTP/network/runtime failure';
  await persist(); emit({ phase: report.phase, recordId: report.recordId, failure: report.failure });
}
try { await initial(); } catch (error) { await failure(error); process.exitCode = 1; }
if (recordId) {
  const lines = createInterface({ input: process.stdin, terminal: false });
  for await (const line of lines) {
    if (line.trim() === 'check') { try { await check(); } catch (error) { await failure(error); } }
    else if (line.trim() === 'exit') { lines.close(); break; }
    else emit({ phase: report.phase, recordId, acceptedCommands: ['check', 'exit'] });
  }
}
