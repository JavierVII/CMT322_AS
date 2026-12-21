// Local-only HTTP acceptance: real handler and SQLite, simulated administrator.
// The target is intentionally fixed; this script must not mutate a public Site.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { SCENARIO_IDS, SCENARIO_LOCALES, SCENARIO_FIELDS, SCENARIO_TEXT_LIMITS,
  scenarioSeedValues, trustedScenarioFields } from '../../assets/js/scenario-contract.js';

const origin = 'http://localhost:3222';
const report = { startedAt: new Date().toISOString(), origin,
  environment: 'Real HTTP and handler; in-memory SQLite; fixture injects a simulated administrator. No public writes.',
  scenarios: [], passed: false };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const localized = (en, ms, simplified, traditional) => ({ en, ms, 'zh-Hans': simplified, 'zh-Hant': traditional });
const changedText = {
  description: localized('Local acceptance: revised construction schedule.', 'Semakan setempat: jadual pembinaan dikemas kini.', '本地验收：施工安排已调整。', '本地驗收：施工安排已調整。'),
  vehicleAccess: localized('Local acceptance: follow the saved vehicle route.', 'Semakan setempat: ikut laluan kenderaan yang disimpan.', '本地验收：车辆按已保存路线通行。', '本地驗收：車輛按已儲存路線通行。'),
  pedestrianAccess: localized('Local acceptance: use the saved pedestrian connection.', 'Semakan setempat: gunakan laluan pejalan kaki yang disimpan.', '本地验收：行人使用已保存连接路线。', '本地驗收：行人使用已儲存連接路線。'),
  businessAccess: localized('Local acceptance: use the saved business entrances.', 'Semakan setempat: gunakan pintu masuk perniagaan yang disimpan.', '本地验收：商家入口仍使用已保存接入点。', '本地驗收：商家入口仍使用已儲存接入點。'),
};
const expectedChanges = SCENARIO_FIELDS.flatMap(field => Object.hasOwn(SCENARIO_TEXT_LIMITS, field)
  ? SCENARIO_LOCALES.map(locale => `${field}.${locale}`) : [field]).sort();
let userId;
async function call(path, body) {
  const response = await fetch(`${origin}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { Origin: origin, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' } : {},
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(10000),
  });
  return { status: response.status, body: await response.json() };
}
async function detail(id) {
  const result = await call(`/api/admin/scenarios/${id}`); assert.equal(result.status, 200);
  return result.body;
}
const edit = (id, version, values) => call(`/api/admin/scenarios/${id}`, {
  expectedUserId: userId, expectedVersion: version, actionId: randomUUID(), values,
});
function fixedFields(record, id) {
  const expected = trustedScenarioFields(id);
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(record[key], value, `${id}: fixed ${key}`);
}
async function publicRecord(id) {
  const response = await call('/api/scenarios'); assert.equal(response.status, 200);
  assert.deepEqual(response.body.scenarios.map(record => record.id), SCENARIO_IDS);
  return response.body.scenarios.find(record => record.id === id);
}

try {
  const session = await call('/api/admin/session');
  assert.equal(session.status, 200); assert.equal(session.body.authorized, true);
  userId = session.body.user.id;
  // Do not overwrite an unrelated local edit when this script is rerun.
  for (const id of SCENARIO_IDS) assert.deepEqual((await detail(id)).values, scenarioSeedValues(id), `${id}: baseline precondition`);
  const unrelatedBefore = {};
  for (const type of ['announcements', 'businesses']) unrelatedBefore[type] = (await call(`/api/${type}`)).body;
  for (const id of SCENARIO_IDS) {
    const before = await detail(id), seed = scenarioSeedValues(id);
    const changed = { status: seed.status === 'completed' ? 'planned' : 'completed',
      impactStartAt: '2030-03-04', impactEndAt: '2030-03-24', expectedCompletionAt: '2030-03-22',
      dailyStart: '09:15', dailyEnd: '17:45', ...changedText };
    const entry = { id, startVersion: before.record.version, passed: false, restored: false, rejected: [] };
    report.scenarios.push(entry);
    try {
      const written = await edit(id, before.record.version, changed);
      assert.equal(written.status, 200); assert.deepEqual(written.body.values, changed);
      assert.equal(written.body.record.version, before.record.version + 1);
      assert.deepEqual([...written.body.history.at(-1).changedFields].sort(), expectedChanges);
      entry.changedFieldCount = expectedChanges.length;
      const current = await publicRecord(id);
      for (const field of SCENARIO_FIELDS) assert.deepEqual(current[field], changed[field]);
      fixedFields(current, id); fixedFields(written.body.record, id);
      assert.deepEqual(current.summary, changed.description); assert.deepEqual(current.roadAccess, changed.vehicleAccess);
      for (const locale of SCENARIO_LOCALES) {
        assert.equal(current.dailyWindow[locale], '09:15–17:45');
        assert.equal(current.sourceWindow[locale], '2030-03-04 – 2030-03-24 · 09:15–17:45');
      }
      for (const key of ['actor', 'history', 'actionId', 'action_hash', 'actor_email']) assert.equal(Object.hasOwn(current, key), false);
      entry.geometrySha256 = digest(current.geometry); entry.roadNetworkSha256 = digest(current.roadNetwork);
      for (const [label, invalid, errorField] of [
        ['invalid calendar date', { ...changed, impactEndAt: '2030-02-30' }, 'impactEndAt'],
        ['client geometry injection', { ...changed, geometry: { type: 'Point', coordinates: [100, 5] } }, 'fields'],
      ]) {
        const rejected = await edit(id, current.version, invalid);
        assert.equal(rejected.status, 400); assert.equal(rejected.body.error, 'validation');
        assert.ok(rejected.body.errors[errorField]);
        assert.deepEqual(await detail(id), written.body);
        assert.deepEqual(await publicRecord(id), current);
        entry.rejected.push({ case: label, status: rejected.status, error: rejected.body.error, field: errorField });
      }
      entry.passed = true;
    } finally {
      const latest = await detail(id);
      if (JSON.stringify(latest.values) !== JSON.stringify(seed)) {
        const restored = await edit(id, latest.record.version, seed); assert.equal(restored.status, 200);
      }
      const restored = await detail(id), current = await publicRecord(id);
      assert.deepEqual(restored.values, seed); fixedFields(current, id);
      for (const field of SCENARIO_FIELDS) assert.deepEqual(current[field], seed[field]);
      assert.equal(digest(current.geometry), digest(before.record.geometry));
      assert.equal(digest(current.roadNetwork), digest(before.record.roadNetwork));
      entry.restored = true; entry.finalVersion = restored.record.version;
    }
  }
  for (const type of ['announcements', 'businesses']) assert.deepEqual((await call(`/api/${type}`)).body, unrelatedBefore[type]);
  report.independentAnnouncementAndBusinessContentUnchanged = true;
  report.passed = true;
} catch (error) {
  report.error = error.message; process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(new URL('./scenario-http-results.json', import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ passed: report.passed, scenarios: report.scenarios.length,
    restored: report.scenarios.filter(item => item.restored).length,
    invalidRequestsRejected: report.scenarios.reduce((count, item) => count + item.rejected.length, 0), error: report.error }));
}
