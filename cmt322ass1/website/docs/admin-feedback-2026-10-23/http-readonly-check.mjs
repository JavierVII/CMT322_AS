import assert from 'node:assert/strict';
const origin = new URL(process.argv[2] || 'http://127.0.0.1:3221').origin;
const results = [];
for (const path of ['/', '/project', '/announcements', '/map', '/directory', '/feedback', '/track', '/admin']) {
  const response = await fetch(`${origin}${path}?source=demo`, { signal: AbortSignal.timeout(20000) });
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /text\/html/, path);
  assert.match(html, /MutiaLine/, path);
  results.push({ path, status: response.status });
}
for (const path of ['/index.html', '/map.html', '/feedback.html', '/track.html', '/admin.html']) {
  const response = await fetch(`${origin}${path}?source=official&station=S08`, { redirect: 'manual' });
  assert.equal(response.status, 307, path);
  assert.match(response.headers.get('location'), /source=official&station=S08$/, path);
  results.push({ path, status: response.status, queryPreserved: true });
}
for (const headers of [{}, { 'oai-authenticated-user-id': 'forged-qa', 'oai-authenticated-user-email': 'untrusted@example.test' }]) {
  const response = await fetch(`${origin}/api/admin/session`, { headers });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.authenticated, false, 'Untrusted identity headers must not create a session');
  assert.equal(data.authorized, false);
  results.push({ test: Object.keys(headers).length ? 'forged identity stripped' : 'anonymous session', passed: true });
}
const privateResponse = await fetch(`${origin}/api/admin/feedback`);
assert.equal(privateResponse.status, 401);
assert.match(privateResponse.headers.get('cache-control'), /no-store/);
results.push({ test: 'anonymous queue denied', status: privateResponse.status });
const missing = await fetch(`${origin}/missing-qa-page`);
assert.equal(missing.status, 404);
results.push({ test: 'missing page', status: missing.status });
console.log(JSON.stringify({ origin, checkedAt: new Date().toISOString(), results }, null, 2));
