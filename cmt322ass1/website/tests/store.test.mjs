import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFeedbackStore, validateFeedback, normalizeFeedbackId, isValidFeedbackId,
  isValidLocalRecord, codePointLength, currentStatus, FEEDBACK_KEY_PREFIX, LEGACY_FEEDBACK_KEY_PREFIX, STATUSES,
} from '../assets/js/feedback-store.js';
import { sampleFeedback } from '../assets/js/legacy-data.js';
import { locations, legacyLocations } from '../assets/js/locations.js';
import { strings } from '../assets/js/feedback-strings.js';

const locationIds = locations.map(location => location.id);
const legacyLocationIds = legacyLocations.map(location => location.id);
const validInput = () => ({
  category: 'complaint', title: '  A safer crossing  ', description: 'Please keep the walking route clearly marked.',
  locationId: locationIds[0], email: '', consent: true,
});
function memoryStorage() {
  const values = new Map();
  let writes = 0;
  return { values, get writes() { return writes; }, getItem: key => values.get(key) ?? null, setItem: (key, value) => { writes += 1; values.set(key, value); } };
}
function fixedCrypto(sequences = [[0, 1, 10, 255]]) {
  let calls = 0;
  return { get calls() { return calls; }, getRandomValues(bytes) { assert.equal(bytes.length, 4); bytes.set(sequences[Math.min(calls, sequences.length - 1)]); calls += 1; return bytes; } };
}
function setup(overrides = {}) {
  const storage = memoryStorage();
  const crypto = fixedCrypto();
  const options = { storage, crypto, locations, legacyLocationIds, samples: sampleFeedback, now: () => new Date('2026-10-14T16:15:30.123Z'), ...overrides };
  return { storage: options.storage, crypto: options.crypto, store: createFeedbackStore(options) };
}

test('Unicode code points and trimmed 19/20/2000/2001 boundaries', () => {
  assert.equal(codePointLength('😀中A'), 3);
  for (const [length, expected] of [[19, false], [20, true], [2000, true], [2001, false]]) {
    assert.equal(validateFeedback({ ...validInput(), description: `  ${'😀'.repeat(length)}  ` }, locationIds).valid, expected);
  }
  assert.equal(validateFeedback({ ...validInput(), title: '😀'.repeat(100) }, locationIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), title: '😀'.repeat(101) }, locationIds).valid, false);
  assert.equal(validateFeedback({ ...validInput(), title: '  ' }, locationIds).valid, false);
});

test('required fields, stable enums, consent and email length/format are validated independently', () => {
  const checked = validateFeedback({ category: 'Aduan', title: '', description: 'short', locationId: 'Z99', email: 'no@@example.com', consent: false }, locationIds);
  assert.deepEqual(Object.keys(checked.errors), ['category', 'title', 'description', 'locationId', 'email', 'consent']);
  assert.equal(validateFeedback({ ...validInput(), consent: 'true' }, locationIds).valid, false);
  assert.equal(validateFeedback({ ...validInput(), email: ' a@b.co ' }, locationIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), email: `${'a'.repeat(249)}@b.co` }, locationIds).valid, true);
  assert.equal(validateFeedback({ ...validInput(), email: `${'a'.repeat(250)}@b.co` }, locationIds).valid, false);
});

test('email domain boundaries reject malformed input without storing a record', () => {
  for (const email of ['person@invalid..example', 'person@.example.com', 'person@example.com.', 'person@-example.com', 'person@example-.com', 'person@exam_ple.com', 'person@' + 'a'.repeat(64) + '.com', 'person name@example.com', 'person@example']) {
    const { store, storage } = setup();
    assert.equal(validateFeedback({ ...validInput(), email }, locationIds).errors.email, 'email', email);
    assert.equal(store.submit({ ...validInput(), email }).ok, false, email);
    assert.equal(storage.writes, 0, email);
  }
  for (const email of ['', 'person+updates@example.com.my', "o'brien@example.com", 'person@sub-domain.example', ' PERSON@EXAMPLE.COM ']) {
    assert.equal(validateFeedback({ ...validInput(), email }, locationIds).valid, true, email);
  }
});

test('ID normalization and valid calendar dates include correct leap year behavior', () => {
  assert.equal(normalizeFeedbackId('  fb-20261012-a1b2c3d4 \n'), 'FB-20261012-A1B2C3D4');
  for (const id of ['FB-20240229-AABBCCDD', 'FB-20000229-00000000', 'FB-20261015-12345678']) assert.equal(isValidFeedbackId(id), true, id);
  for (const id of ['FB-20260229-AABBCCDD', 'FB-19000229-AABBCCDD', 'FB-20260431-AABBCCDD', 'FB-20260001-AABBCCDD', 'FB-20261301-AABBCCDD', 'FB-00000101-AABBCCDD', 'FB-20261015-AABBCCDG', 'FB-20261015-AABBCCD', 'fb-20261015-aabbccdd']) assert.equal(isValidFeedbackId(id), false, id);
});

test('successful save uses Kuala Lumpur day, four random bytes and one independent schema-v2 key with a four-language location snapshot', () => {
  const { store, storage, crypto } = setup();
  const result = store.submit(validInput());
  assert.equal(result.ok, true);
  assert.equal(result.id, 'FB-20261015-00010AFF');
  assert.equal(crypto.calls, 1);
  assert.equal(storage.writes, 1);
  assert.equal(storage.values.size, 1);
  assert.deepEqual(JSON.parse(storage.getItem(FEEDBACK_KEY_PREFIX + result.id)), result.record);
  assert.equal(result.record.schemaVersion, 2);
  assert.equal(result.record.locationId, locations[0].id);
  assert.deepEqual(result.record.locationNameSnapshot, locations[0].name);
  assert.notEqual(result.record.locationNameSnapshot, locations[0].name);
  assert.equal(Object.hasOwn(result.record, 'zoneId'), false);
  assert.equal(result.record.title, 'A safer crossing');
  assert.equal(result.record.email, null);
  assert.equal(result.record.submittedAt, '2026-10-14T16:15:30.123Z');
  assert.equal(result.record.consentAcceptedAt, result.record.submittedAt);
  assert.equal(result.record.expectedReplyAt, null);
  assert.deepEqual(result.record.history, [{ status: 'Submitted', timestamp: result.record.submittedAt, noteKey: 'history.submitted' }]);
  assert.equal(currentStatus(result.record), 'Submitted');
  assert.equal(Object.hasOwn(result.record, 'currentStatus'), false);
});

test('new saves do not mutate input or fabricate translations', () => {
  const { store } = setup();
  const input = validInput();
  input.description = '<script>alert("test")</script> & original text 😀';
  const before = structuredClone(input);
  const result = store.submit(input);
  assert.equal(result.ok, true);
  assert.deepEqual(input, before);
  assert.equal(result.record.description, input.description);
  assert.equal(Object.hasOwn(result.record, 'descriptionTranslations'), false);
});

test('invalid form cannot write storage or consume random numbers', () => {
  const { store, storage, crypto } = setup();
  const result = store.submit({ ...validInput(), description: '19'.repeat(9) + 'x' });
  assert.equal(result.error, 'validation');
  assert.equal(result.errors.description, 'description');
  assert.equal(storage.writes, 0);
  assert.equal(crypto.calls, 0);
});

test('all four historical demonstration IDs resolve to exactly their respective history states', () => {
  const { store } = setup();
  assert.deepEqual(sampleFeedback.map(record => record.id), ['FB-20261012-A1B2C3D4', 'FB-20261012-B2C3D4E5', 'FB-20261012-C3D4E5F6', 'FB-20261012-D4E5F6A7']);
  sampleFeedback.forEach((record, index) => {
    const result = store.lookup(`  ${record.id.toLowerCase()} `);
    assert.equal(result.ok, true);
    assert.equal(result.record, record);
    assert.equal(result.id, record.id);
    assert.equal(currentStatus(result.record), STATUSES[index]);
    assert.equal(result.record.history.length, index + 1);
    assert.equal(result.record.sourceType, 'sample');
  });
});

test('empty, malformed, invalid-date and unknown IDs stay distinct and never return unrelated samples', () => {
  const { store } = setup();
  assert.equal(store.lookup(' \n ').error, 'empty');
  assert.equal(store.lookup('arbitrary text').error, 'invalid');
  assert.equal(store.lookup('FB-20260230-ABCDEF01').error, 'invalid');
  const unknown = store.lookup('FB-20261015-DEADBEEF');
  assert.equal(unknown.error, 'notFound');
  assert.equal(Object.hasOwn(unknown, 'record'), false);
});

test('persistence works across store instances and does not touch unrelated keys', () => {
  const { store, storage } = setup();
  storage.values.set('unrelated-key', 'keep me');
  const saved = store.submit(validInput());
  const reopened = setup({ storage }).store;
  assert.deepEqual(reopened.lookup(saved.id).record, saved.record);
  assert.equal(storage.getItem('unrelated-key'), 'keep me');
});

test('storage read refusal is not reported as missing; samples still work', () => {
  const { store } = setup({ storage: { getItem() { throw new Error('SecurityError'); } } });
  assert.equal(store.lookup('FB-20261015-DEADBEEF').error, 'storageFailure');
  assert.equal(store.lookup(sampleFeedback[0].id).ok, true);
  assert.equal(store.submit(validInput()).error, 'storageFailure');
});

test('storage property getter refusal is caught rather than crashing', () => {
  const options = { samples: sampleFeedback, locations, legacyLocationIds, crypto: fixedCrypto() };
  Object.defineProperty(options, 'storage', { get() { throw new Error('SecurityError'); } });
  const store = createFeedbackStore(options);
  assert.equal(store.lookup('FB-20261015-DEADBEEF').error, 'storageFailure');
  assert.equal(store.submit(validInput()).error, 'storageFailure');
});

test('write rejection returns failure and preserves input and existing storage', () => {
  const storage = memoryStorage();
  storage.values.set('another-key', 'untouched');
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const { store } = setup({ storage });
  const input = validInput();
  const before = structuredClone(input);
  assert.equal(store.submit(input).error, 'storageFailure');
  assert.deepEqual(input, before);
  assert.deepEqual([...storage.values], [['another-key', 'untouched']]);
});

test('malformed JSON and unsupported schema are corrupt and remain stored', () => {
  const { store, storage } = setup();
  const id = 'FB-20261015-ABCDEF01';
  for (const raw of ['{not JSON', 'null', '[]', '{}', '{"schemaVersion":2}']) {
    storage.values.set(FEEDBACK_KEY_PREFIX + id, raw);
    assert.equal(store.lookup(id).error, 'corrupt');
    assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + id), raw);
  }
  assert.equal(storage.writes, 0);
});

test('strict schema checks IDs, Unicode limits, locations, snapshots, ISO dates, consent, status order and notes', () => {
  const { store, storage } = setup();
  const saved = store.submit(validInput());
  assert.equal(isValidLocalRecord(saved.record, saved.id, locationIds), true);
  const mutations = [
    record => { record.id = 'FB-20261015-AABBCCDD'; },
    record => { record.title = ' '; },
    record => { record.description = '😀'.repeat(19); },
    record => { record.locationId = 'Z99'; },
    record => { record.locationNameSnapshot.en = ''; },
    record => { record.locationNameSnapshot.extra = 'unsupported'; },
    record => { delete record.locationNameSnapshot['zh-Hant']; },
    record => { record.sourceType = 'sample'; },
    record => { record.email = 'bad email'; },
    record => { record.submittedAt = '2026-02-30T00:00:00.000Z'; },
    record => { record.submittedAt = '2026-10-13T16:15:30.123Z'; record.consentAcceptedAt = record.submittedAt; record.history[0].timestamp = record.submittedAt; },
    record => { record.consentAcceptedAt = '2026-10-15T16:15:30.123Z'; },
    record => { record.expectedReplyAt = '2020-01-01T00:00:00.000Z'; },
    record => { record.history = []; },
    record => { record.history[0].status = 'Resolved'; },
    record => { record.history[0].timestamp = '2020-01-01T00:00:00.000Z'; },
    record => { record.history[0].noteKey = 'history.fabricated'; },
    record => { record.currentStatus = 'Resolved'; },
    record => { delete record.consentAcceptedAt; },
  ];
  for (const mutate of mutations) {
    const record = structuredClone(saved.record);
    mutate(record);
    const raw = JSON.stringify(record);
    storage.values.set(FEEDBACK_KEY_PREFIX + saved.id, raw);
    assert.equal(store.lookup(saved.id).error, 'corrupt', mutate.toString());
    assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + saved.id), raw);
  }
});

test('collision checks include reserved sample IDs and bad local data, then retry without overwriting', () => {
  const storage = memoryStorage();
  const occupiedId = 'FB-20261012-11223344';
  storage.values.set(FEEDBACK_KEY_PREFIX + occupiedId, 'broken record kept');
  const crypto = fixedCrypto([[0xa1, 0xb2, 0xc3, 0xd4], [0x11, 0x22, 0x33, 0x44], [0xab, 0xcd, 0xef, 0x01]]);
  const { store } = setup({ storage, crypto, now: () => new Date('2026-10-12T01:00:00Z') });
  const result = store.submit(validInput());
  assert.equal(result.id, 'FB-20261012-ABCDEF01');
  assert.equal(crypto.calls, 3);
  assert.equal(storage.writes, 1);
  assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + occupiedId), 'broken record kept');
});

test('after exactly five occupied candidates, collision returns failure with no write', () => {
  const crypto = fixedCrypto([[0xa1, 0xb2, 0xc3, 0xd4]]);
  const { store, storage } = setup({ crypto, now: () => new Date('2026-10-12T01:00:00Z') });
  const result = store.submit(validInput());
  assert.equal(result.error, 'collision');
  assert.equal(crypto.calls, 5);
  assert.equal(storage.writes, 0);
});

test('unavailable or throwing secure random generator fails without storage writes', () => {
  for (const crypto of [null, { getRandomValues() { throw new Error('unavailable'); } }]) {
    const { store, storage } = setup({ crypto });
    assert.equal(store.submit(validInput()).error, 'randomFailure');
    assert.equal(storage.writes, 0);
  }
});

test('invalid clock fails without creating a record', () => {
  const { store, storage, crypto } = setup({ now: () => new Date('invalid') });
  assert.equal(store.submit(validInput()).error, 'clockFailure');
  assert.equal(storage.writes, 0);
  assert.equal(crypto.calls, 0);
});

test('history status is derived from an ordered contiguous sequence with no duplicate or future stage gap', () => {
  const { store } = setup();
  const { record, id } = store.submit(validInput());
  record.history.push({ status: 'In Review', timestamp: '2026-10-15T01:00:00.000Z', noteKey: 'history.review' });
  assert.equal(isValidLocalRecord(record, id, locationIds), true);
  assert.equal(currentStatus(record), 'In Review');
  record.history.push({ status: 'Resolved', timestamp: '2026-10-15T02:00:00.000Z', noteKey: 'history.resolved' });
  assert.equal(isValidLocalRecord(record, id, locationIds), false);
  record.history.pop();
  record.history[1].timestamp = '2026-10-14T10:00:00.000Z';
  assert.equal(isValidLocalRecord(record, id, locationIds), false);
});

test('sample history and multilingual notes are ordered, contiguous and self-consistent', async () => {
  const { historyStrings } = await import('../assets/js/legacy-data.js');
  sampleFeedback.forEach(record => {
    assert.equal(legacyLocationIds.includes(record.zoneId), true);
    assert.equal(record.history[0].timestamp, record.submittedAt);
    let previous = Date.parse(record.submittedAt);
    record.history.forEach((event, index) => {
      assert.equal(event.status, STATUSES[index]);
      assert.equal(Date.parse(event.timestamp) >= previous, true);
      previous = Date.parse(event.timestamp);
      for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
        assert.equal(typeof historyStrings[language][event.noteKey], 'string');
        assert.equal(typeof record.titleTranslations[language], 'string');
        assert.equal(typeof record.descriptionTranslations[language], 'string');
      }
    });
  });
});

test('two successful saves have separate keys and preserve the first record', () => {
  const crypto = fixedCrypto([[0, 0, 0, 1], [0, 0, 0, 2]]);
  const { store, storage } = setup({ crypto });
  const first = store.submit(validInput());
  const second = store.submit({ ...validInput(), title: 'Second concern' });
  assert.notEqual(first.id, second.id);
  assert.equal(storage.values.size, 2);
  assert.deepEqual(store.lookup(first.id).record, first.record);
  assert.equal(store.lookup(second.id).record.title, 'Second concern');
});

test('all feedback and tracking messages have nonempty strings in all four languages', () => {
  const keys = Object.keys(strings.en).sort();
  for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
    assert.deepEqual(Object.keys(strings[language]).sort(), keys, language);
    for (const key of keys) assert.equal(typeof strings[language][key] === 'string' && strings[language][key].length > 0, true, `${language}: ${key}`);
  }
});

function legacyRecord() {
  return {
    schemaVersion: 1, id: 'FB-20261015-11223344', category: 'enquiry',
    title: 'Original example area question', description: 'Keep this original area association unchanged.',
    zoneId: 'Z03', email: null, submittedAt: '2026-10-14T16:15:30.123Z',
    consentAcceptedAt: '2026-10-14T16:15:30.123Z', expectedReplyAt: null,
    history: [{ status: 'Submitted', timestamp: '2026-10-14T16:15:30.123Z', noteKey: 'history.submitted' }],
    sourceType: 'local',
  };
}

test('v1 feedback remains readable without migration, renaming, or any storage write', () => {
  const { store, storage } = setup();
  const original = legacyRecord();
  const raw = JSON.stringify(original, null, 2);
  storage.values.set(LEGACY_FEEDBACK_KEY_PREFIX + original.id, raw);
  const result = store.lookup(original.id);
  assert.equal(result.ok, true);
  assert.deepEqual(result.record, original);
  assert.equal(result.record.zoneId, 'Z03');
  assert.equal(Object.hasOwn(result.record, 'locationId'), false);
  assert.equal(storage.getItem(LEGACY_FEEDBACK_KEY_PREFIX + original.id), raw);
  assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + original.id), null);
  assert.equal(storage.writes, 0);
});

test('v1 validation does not accept station IDs or rewrite corrupt historical records', () => {
  const { store, storage } = setup();
  for (const invalidLocation of ['S03', 'Z99']) {
    const record = { ...legacyRecord(), zoneId: invalidLocation };
    const raw = JSON.stringify(record);
    storage.values.set(LEGACY_FEEDBACK_KEY_PREFIX + record.id, raw);
    assert.equal(store.lookup(record.id).error, 'corrupt');
    assert.equal(storage.getItem(LEGACY_FEEDBACK_KEY_PREFIX + record.id), raw);
  }
  assert.equal(storage.writes, 0);
});

test('new feedback accepts all 22 station references including unlocated S17, but rejects legacy zones', () => {
  assert.equal(locationIds.length, 22);
  assert.equal(locationIds.includes('S17'), true);
  for (const locationId of locationIds) {
    const { store } = setup();
    const result = store.submit({ ...validInput(), locationId });
    assert.equal(result.ok, true, locationId);
    assert.equal(result.record.locationId, locationId);
    assert.equal(Object.hasOwn(result.record, 'coordinates'), false);
  }
  for (const locationId of legacyLocationIds) {
    const { store, storage } = setup();
    assert.equal(store.submit({ ...validInput(), locationId }).error, 'validation');
    assert.equal(storage.writes, 0);
  }
});

test('new IDs avoid occupied keys in both schema versions, including corrupted records', () => {
  const storage = memoryStorage();
  storage.values.set(LEGACY_FEEDBACK_KEY_PREFIX + 'FB-20261015-11223344', 'old corrupt record retained');
  storage.values.set(FEEDBACK_KEY_PREFIX + 'FB-20261015-AABBCCDD', 'new corrupt record retained');
  const crypto = fixedCrypto([[0x11, 0x22, 0x33, 0x44], [0xaa, 0xbb, 0xcc, 0xdd], [0xab, 0xcd, 0xef, 0x01]]);
  const { store } = setup({ storage, crypto });
  assert.equal(store.submit(validInput()).id, 'FB-20261015-ABCDEF01');
  assert.equal(crypto.calls, 3);
  assert.equal(storage.writes, 1);
  assert.equal(storage.getItem(LEGACY_FEEDBACK_KEY_PREFIX + 'FB-20261015-11223344'), 'old corrupt record retained');
  assert.equal(storage.getItem(FEEDBACK_KEY_PREFIX + 'FB-20261015-AABBCCDD'), 'new corrupt record retained');
});

test('conflicting records with one ID across versions are reported without choosing or overwriting either', () => {
  const storage = memoryStorage();
  const { store } = setup({ storage, crypto: fixedCrypto([[0x11, 0x22, 0x33, 0x44]]) });
  const saved = store.submit(validInput());
  const legacy = legacyRecord();
  assert.equal(saved.id, legacy.id);
  storage.values.set(LEGACY_FEEDBACK_KEY_PREFIX + legacy.id, JSON.stringify(legacy));
  const before = [...storage.values];
  assert.equal(store.lookup(saved.id).error, 'corrupt');
  assert.deepEqual([...storage.values], before);
  assert.equal(storage.writes, 1);
});

test('schema must match its key prefix and a refusal reading the legacy prefix is not notFound', () => {
  const { store, storage } = setup();
  const legacy = legacyRecord();
  storage.values.set(FEEDBACK_KEY_PREFIX + legacy.id, JSON.stringify(legacy));
  assert.equal(store.lookup(legacy.id).error, 'corrupt');
  storage.values.clear();
  const saved = store.submit(validInput());
  storage.values.clear();
  storage.values.set(LEGACY_FEEDBACK_KEY_PREFIX + saved.id, JSON.stringify(saved.record));
  assert.equal(store.lookup(saved.id).error, 'corrupt');
  const blocked = setup({ storage: { getItem(key) { if (key.startsWith(LEGACY_FEEDBACK_KEY_PREFIX)) throw new Error('SecurityError'); return null; } } }).store;
  assert.equal(blocked.lookup('FB-20261015-ABCDEF01').error, 'storageFailure');
  assert.equal(blocked.submit(validInput()).error, 'storageFailure');
});

test('a saved name snapshot remains independent of later catalogue wording changes', () => {
  const catalogue = structuredClone(locations);
  const { store, storage } = setup({ locations: catalogue });
  const saved = store.submit(validInput());
  const originalName = saved.record.locationNameSnapshot.en;
  catalogue[0].name.en = 'Revised catalogue wording';
  assert.equal(saved.record.locationNameSnapshot.en, originalName);
  const reopened = setup({ storage, locations: catalogue }).store;
  assert.equal(reopened.lookup(saved.id).record.locationNameSnapshot.en, originalName);
});
