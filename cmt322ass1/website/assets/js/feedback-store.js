/** Browser-local feedback contract. UI-independent dependencies make failure paths testable. */
export const FEEDBACK_KEY_PREFIX = 'mutialine.feedback.v1.';
export const CATEGORIES = Object.freeze(['complaint', 'enquiry', 'suggestion']);
export const STATUSES = Object.freeze(['Submitted', 'In Review', 'In Progress', 'Resolved']);
const NOTE_KEYS = ['history.submitted', 'history.review', 'history.progress', 'history.resolved'];
const RECORD_KEYS = ['schemaVersion', 'id', 'category', 'title', 'description', 'zoneId', 'email', 'submittedAt', 'consentAcceptedAt', 'expectedReplyAt', 'history', 'sourceType'];

export const codePointLength = value => Array.from(String(value ?? '')).length;
export const normalizeFeedbackId = value => String(value ?? '').trim().toUpperCase();
export const currentStatus = record => record.history[record.history.length - 1].status;

/** Validate both the shape and the real Gregorian date (including leap years). */
export function isValidFeedbackId(value) {
  if (typeof value !== 'string' || !/^FB-\d{8}-[0-9A-F]{8}$/.test(value)) return false;
  const year = Number(value.slice(3, 7));
  const month = Number(value.slice(7, 9));
  const day = Number(value.slice(9, 11));
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}

// HTML email-style ASCII syntax, with a dotted domain and non-empty DNS labels.
// This checks format only; a course demonstration never contacts an email server.
const validEmail = value => codePointLength(value) <= 254 && /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(value);

/** Errors use stable identifiers; every displayed message comes from the language dictionary. */
export function validateFeedback(input, zoneIds) {
  const values = {
    category: typeof input.category === 'string' ? input.category : '',
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    zoneId: typeof input.zoneId === 'string' ? input.zoneId : '',
    email: typeof input.email === 'string' ? input.email.trim() : '',
    consent: input.consent === true,
  };
  const errors = {};
  if (!CATEGORIES.includes(values.category)) errors.category = 'category';
  if (codePointLength(values.title) < 1 || codePointLength(values.title) > 100) errors.title = 'title';
  if (codePointLength(values.description) < 20 || codePointLength(values.description) > 2000) errors.description = 'description';
  if (!zoneIds.includes(values.zoneId)) errors.zoneId = 'zone';
  if (values.email && !validEmail(values.email)) errors.email = 'email';
  if (!values.consent) errors.consent = 'consent';
  return { valid: Object.keys(errors).length === 0, values, errors };
}

function isIsoDate(value) {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Schema v1 is deliberately strict. Bad data is reported and left untouched. */
export function isValidLocalRecord(record, expectedId, zoneIds) {
  if (!isObject(record) || record.schemaVersion !== 1 || record.sourceType !== 'local') return false;
  if (Object.keys(record).length !== RECORD_KEYS.length || !RECORD_KEYS.every(key => Object.hasOwn(record, key))) return false;
  if (record.id !== expectedId || !isValidFeedbackId(record.id)) return false;
  if (typeof record.title !== 'string' || typeof record.description !== 'string') return false;
  if (record.title !== record.title.trim() || record.description !== record.description.trim()) return false;
  if (!CATEGORIES.includes(record.category) || !zoneIds.includes(record.zoneId)) return false;
  if (codePointLength(record.title) < 1 || codePointLength(record.title) > 100) return false;
  if (codePointLength(record.description) < 20 || codePointLength(record.description) > 2000) return false;
  if (!(record.email === null || (typeof record.email === 'string' && record.email === record.email.trim() && validEmail(record.email)))) return false;
  if (!isIsoDate(record.submittedAt) || !isIsoDate(record.consentAcceptedAt)) return false;
  if (record.id.slice(3, 11) !== malaysiaDate(new Date(record.submittedAt))) return false;
  if (record.consentAcceptedAt > record.submittedAt) return false;
  if (!(record.expectedReplyAt === null || (isIsoDate(record.expectedReplyAt) && record.expectedReplyAt >= record.submittedAt))) return false;
  if (!Array.isArray(record.history) || record.history.length < 1 || record.history.length > STATUSES.length) return false;
  let previousTime = record.submittedAt;
  return record.history.every((item, index) => {
    if (!isObject(item) || Object.keys(item).length !== 3) return false;
    if (item.status !== STATUSES[index] || item.noteKey !== NOTE_KEYS[index] || !isIsoDate(item.timestamp)) return false;
    if (index === 0 && item.timestamp !== record.submittedAt) return false;
    if (item.timestamp < previousTime) return false;
    previousTime = item.timestamp;
    return true;
  });
}

function malaysiaDate(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year').padStart(4, '0')}${get('month')}${get('day')}`;
}

export function createFeedbackStore(options = {}) {
  const samples = options.samples ?? [];
  const zoneIds = options.zoneIds ?? [];
  const now = options.now ?? (() => new Date());
  // Resolve browser APIs inside try blocks: privacy policies can even reject their getters.
  const getStorage = () => Object.hasOwn(options, 'storage') ? options.storage : globalThis.localStorage;
  const getCrypto = () => Object.hasOwn(options, 'crypto') ? options.crypto : globalThis.crypto;

  function lookup(value) {
    const id = normalizeFeedbackId(value);
    if (!id) return { ok: false, error: 'empty', id };
    if (!isValidFeedbackId(id)) return { ok: false, error: 'invalid', id };
    const sample = samples.find(item => item.id === id);
    if (sample) return { ok: true, id, record: sample };
    let raw;
    try { raw = getStorage().getItem(FEEDBACK_KEY_PREFIX + id); }
    catch { return { ok: false, error: 'storageFailure', id }; }
    if (raw === null) return { ok: false, error: 'notFound', id };
    let record;
    try { record = JSON.parse(raw); }
    catch { return { ok: false, error: 'corrupt', id }; }
    if (!isValidLocalRecord(record, id, zoneIds)) return { ok: false, error: 'corrupt', id };
    return { ok: true, id, record };
  }

  function submit(input) {
    const checked = validateFeedback(input, zoneIds);
    if (!checked.valid) return { ok: false, error: 'validation', errors: checked.errors };
    let submittedAt;
    let datePart;
    try {
      const date = new Date(now());
      submittedAt = date.toISOString();
      datePart = malaysiaDate(date);
      if (!isValidFeedbackId(`FB-${datePart}-00000000`)) throw new Error('Unsupported calendar year');
    } catch { return { ok: false, error: 'clockFailure' }; }
    let storage;
    try { storage = getStorage(); }
    catch { return { ok: false, error: 'storageFailure' }; }
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const bytes = new Uint8Array(4);
      try { getCrypto().getRandomValues(bytes); }
      catch { return { ok: false, error: 'randomFailure' }; }
      const suffix = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('').toUpperCase();
      const id = `FB-${datePart}-${suffix}`;
      let exists;
      try { exists = samples.some(item => item.id === id) || storage.getItem(FEEDBACK_KEY_PREFIX + id) !== null; }
      catch { return { ok: false, error: 'storageFailure' }; }
      if (exists) continue;
      const { category, title, description, zoneId, email } = checked.values;
      const record = {
        schemaVersion: 1, id, category, title, description, zoneId, email: email || null,
        submittedAt, consentAcceptedAt: submittedAt, expectedReplyAt: null,
        history: [{ status: 'Submitted', timestamp: submittedAt, noteKey: 'history.submitted' }],
        sourceType: 'local',
      };
      try { storage.setItem(FEEDBACK_KEY_PREFIX + id, JSON.stringify(record)); }
      catch { return { ok: false, error: 'storageFailure' }; }
      return { ok: true, id, record };
    }
    return { ok: false, error: 'collision' };
  }

  return Object.freeze({ lookup, submit });
}
