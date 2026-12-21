import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const origin = 'http://localhost:3221';
const results = [];
async function call(path, body, extra = {}) {
  const response = await fetch(origin + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' }), ...extra },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { data = { error: raw }; }
  return { status: response.status, body: data };
}
const session = await call('/api/auth/session');
assert.equal(session.status, 200);
assert.equal(session.body.configured, true);
assert.equal(session.body.authenticated, false);
results.push('Configured anonymous session exposes no user');
for (const path of ['/api/account/profile', '/api/account/feedback', '/api/admin/feedback']) {
  assert.equal((await call(path)).status, 401);
}
assert.equal((await call('/api/admin/feedback', undefined, { 'oai-authenticated-user-email': 'owner@example.test', 'x-admin': 'true' })).status, 401);
results.push('Anonymous and forged platform headers cannot access user/admin records');
assert.equal((await call('/api/auth/logout', {}, { Origin: 'https://untrusted.example' })).status, 403);
results.push('Cross-origin write rejected');
const queryToken = randomBytes(32).toString('hex');
const draft = { locationId: 'S08', category: 'enquiry', title: 'Account rollout local QA', description: 'Local integration test for anonymous feedback and Submitted-only tracking. No response needed.', email: '', consent: true, source: 'official', locale: 'zh-Hans', requestId: randomUUID(), queryToken };
const created = await call('/api/feedback', draft);
assert.equal(created.status, 201);
const repeat = await call('/api/feedback', draft);
assert.equal(repeat.body.id, created.body.id);
const lookup = await call('/api/feedback/lookup', { id: created.body.id, queryToken });
assert.equal(lookup.status, 200);
assert.equal(lookup.body.record.status, 'Submitted');
assert.equal(lookup.body.record.source, 'official');
assert.equal(lookup.body.record.locationId, 'S08');
assert.equal(lookup.body.record.history.length, 1);
assert.equal('email' in lookup.body.record, false);
assert.equal('ownerUserId' in lookup.body.record, false);
results.push('Anonymous submission is idempotent and tracks only Submitted with source/station preserved');
assert.equal((await call('/api/feedback/lookup', { id: created.body.id, queryToken: randomBytes(32).toString('hex') })).status, 404);
results.push('Wrong private query key rejected');
const report = { origin, recordedAt: new Date().toISOString(), localRecordId: created.body.id, results, limits: ['No real user/provider authentication tested by this script.', 'Local D1 only; no production feedback created.'] };
await writeFile(new URL('local-api-smoke.json', import.meta.url), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
