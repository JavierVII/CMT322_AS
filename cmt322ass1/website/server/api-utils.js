export class ApiError extends Error {
  constructor(status, error, details = {}) { super(error); this.status = status; this.error = error; this.details = details; }
}
export const fail = (status, error, details) => { throw new ApiError(status, error, details); };
export const response = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    Pragma: 'no-cache', 'X-Content-Type-Options': 'nosniff', ...extra },
});
export const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
export const first = (db, sql, ...values) => db.prepare(sql).bind(...values).first();
export const all = async (db, sql, ...values) => (await db.prepare(sql).bind(...values).all()).results;
export const statement = (db, sql, ...values) => db.prepare(sql).bind(...values);
export const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
export function checkOrigin(request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin || request.headers.get('X-MutiaLine-Request') !== '1') fail(403, 'csrf');
  const site = request.headers.get('Sec-Fetch-Site');
  if (site && !['same-origin', 'none'].includes(site)) fail(403, 'csrf');
}
export async function readWriteBody(request, maxBytes = 16384) {
  checkOrigin(request);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') fail(415, 'unsupportedMediaType');
  if (Number(request.headers.get('Content-Length') || 0) > maxBytes) fail(413, 'bodyTooLarge');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'invalidJson');
  let length = 0;
  const chunks = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) { await reader.cancel(); fail(413, 'bodyTooLarge'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let body;
  try { body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { fail(400, 'invalidJson'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'invalidJson');
  return body;
}
