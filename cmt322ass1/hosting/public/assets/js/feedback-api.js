/** Public feedback transport. Never substitutes a browser-local write for a server acknowledgement. */
import { withDataSource } from './navigation-context.js';

export const RECEIPT_PREFIX = 'mutialine.feedback.receipt.v3.';
// Older releases may have recorded an explicit refusal alongside a stale key.
const optOutKey = id => 'mutialine.forget.' + id;
export const validQueryToken = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export const normalizeQueryToken = value => String(value ?? '').trim().toLowerCase();

export function createSubmission(values, source, locale, crypto = globalThis.crypto) {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Object.freeze({ ...values, source, locale, requestId: crypto.randomUUID(), queryToken: Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('') });
}

export async function feedbackRequest(path, payload, { fetcher = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(path, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }, body: JSON.stringify(payload), signal: controller.signal });
    let data;
    try { data = await response.json(); } catch { return { ok: false, error: 'unavailable', ambiguous: true }; }
    if (response.ok && data?.ok === true && data.record && typeof data.record.id === 'string') return { ...data, id: data.id ?? data.record.id };
    return { ok: false, error: typeof data?.error === 'string' ? data.error : 'unavailable', errors: data?.errors, ambiguous: response.status >= 500 || response.status === 408 };
  } catch { return { ok: false, error: 'network', ambiguous: true }; }
  finally { clearTimeout(timer); }
}

export const submitFeedback = (payload, options) => feedbackRequest('/api/feedback', payload, options);
export const lookupFeedback = (id, queryToken, options) => feedbackRequest('/api/feedback/lookup', { id, queryToken }, options);

// A later rejection (for example rate limiting) cannot prove that an earlier
// request with a lost response did not commit. Preserve the original attempt.
export const submissionUncertain = (previous, result) => result.ok ? false : Boolean(previous || result.ambiguous);

// Even when browser storage is unavailable, navigation contains only public
// identifiers. The user copies the private key separately into the tracking form.
export const receiptTrackingLink = (receipt, source) => withDataSource('track.html', source, { id: receipt.id });

// Successful server lookup restores the record's own data context on any device.
// Historical browser/sample records do not acquire a new source interpretation.
export function sourceForFeedback(record, currentSource) {
  if (record?.sourceType === 'remote' && ['demo', 'official'].includes(record.source)) return record.source;
  return currentSource === 'official' ? 'official' : 'demo';
}

export function saveReceipt(id, queryToken, source, storage) {
  if (!validQueryToken(queryToken)) return false;
  try {
    const target = storage ?? globalThis.localStorage;
    const value = JSON.stringify({ id, queryToken, source });
    target.setItem(RECEIPT_PREFIX + id, value);
    if (target.getItem(RECEIPT_PREFIX + id) !== value) return false;
    // A successful opt-in supersedes this receipt's old opt-out marker only.
    if (target.getItem(optOutKey(id)) === '1') target.removeItem(optOutKey(id));
    return true;
  } catch { return false; }
}

export function readReceipt(id, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const saved = JSON.parse(target.getItem(RECEIPT_PREFIX + id));
    if (saved && target.getItem(optOutKey(id)) === '1') return null;
    return saved?.id === id && validQueryToken(saved.queryToken) ? saved : null;
  } catch { return null; }
}

/** A completed consultation may legitimately omit In Progress. */
export function progressStages(record, statuses) {
  const current = record.status ?? record.history.at(-1)?.status;
  const index = statuses.indexOf(current);
  return statuses.map((status, position) => {
    const events = record.history.filter(event => event.status === status);
    return { status, events, current: status === current, skipped: events.length === 0 && position < index };
  });
}
