import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createAuthContext } from '../server/accounts-api.js';

// The deployment checkout owns the real SDK dependency. Unit tests do not need
// an SDK install; set the module URL or run this file with --sdk-module=<URL>.
const moduleUrl = process.env.MUTIALINE_AUTH_SDK_MODULE || process.argv.find(argument => argument.startsWith('--sdk-module='))?.slice('--sdk-module='.length);
test('actual Supabase SDK preserves PKCE across BFF requests without persisting session objects', { skip: !moduleUrl }, async () => {
  const { createClient } = await import(moduleUrl);
  const origin = 'https://mutialine.test', calls = [];
  const user = { id: '22222222-2222-4222-8222-222222222222', aud: 'authenticated', email: 'sdk@example.test', email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(), app_metadata: { provider: 'google' }, user_metadata: {} };
  const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, iss: 'https://fixture.supabase.co/auth/v1', aud: 'authenticated' })}.fixture`;
  const fetchMock = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const body = String(url).includes('/token') ? { access_token: token, token_type: 'bearer', refresh_token: 'provider-refresh-fixture', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user } : user;
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const env = { DB: {}, SUPABASE_URL: 'https://fixture.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_not_real', AUTH_CLIENT_FACTORY: (url, key, options) => createClient(url, key, { ...options, global: { fetch: fetchMock } }) };
  const first = createAuthContext(new Request(`${origin}/api/auth/google`), env);
  const sdk = await first.client();
  const started = await sdk.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${origin}/api/auth/callback`, skipBrowserRedirect: true } });
  assert.equal(started.error, null);
  const provider = new URL(started.data.url);
  assert.equal(provider.searchParams.get('redirect_to'), `${origin}/api/auth/callback`);
  const saved = first.finish(new Response());
  const cookieLines = saved.headers.getSetCookie();
  assert.equal(cookieLines.length, 1); assert.match(cookieLines[0], /^__Host-ml-pkce=/);
  const cookie = cookieLines[0].split(';')[0];
  const second = createAuthContext(new Request(`${origin}/api/auth/callback?code=returned-code`, { headers: { Cookie: cookie } }), env);
  const nextSdk = await second.client();
  const exchanged = await nextSdk.auth.exchangeCodeForSession('returned-code');
  assert.equal(exchanged.error, null);
  const tokenCall = calls.find(item => item.url.includes('grant_type=pkce'));
  const tokenBody = JSON.parse(tokenCall.init.body);
  assert.equal(tokenBody.auth_code, 'returned-code');
  assert.equal(createHash('sha256').update(tokenBody.code_verifier).digest('base64url'), provider.searchParams.get('code_challenge'));
  const updated = await nextSdk.auth.updateUser({ password: 'new-password-for-sdk-fixture' });
  assert.equal(updated.error, null, 'The SDK must retain the verified session in request-local memory for updateUser');
  const outgoing = second.finish(new Response()).headers.getSetCookie();
  assert.ok(outgoing.every(value => value.startsWith('__Host-ml-pkce=') && value.includes('Max-Age=0')));
  assert.equal(outgoing.some(value => value.includes(token) || value.includes('provider-refresh-fixture')), false);
});

test('actual Supabase SDK preserves explicit signup and recovery OTP verification purposes', { skip: !moduleUrl }, async () => {
  const { createClient } = await import(moduleUrl);
  const calls = [], expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: '22222222-2222-4222-8222-222222222222', aud: 'authenticated', email: 'sdk-otp@example.test', email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(), app_metadata: { provider: 'email' }, user_metadata: {} };
  const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp: expiresAt, iss: 'https://fixture.supabase.co/auth/v1', aud: 'authenticated' })}.fixture`;
  const fetchMock = async (url, init = {}) => {
    calls.push({ url: String(url), body: JSON.parse(init.body || '{}') });
    return new Response(JSON.stringify({ access_token: token, refresh_token: 'provider-refresh-fixture', token_type: 'bearer', expires_in: 3600, expires_at: expiresAt, user }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    });
  };
  const env = { DB: {}, SUPABASE_URL: 'https://fixture.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_not_real',
    AUTH_CLIENT_FACTORY: (url, key, options) => createClient(url, key, { ...options, global: { fetch: fetchMock } }) };
  const auth = createAuthContext(new Request('https://mutialine.test/api/auth/verify'), env);
  const sdk = await auth.client();
  for (const [type, code] of [['signup', '123456'], ['recovery', '654321']]) {
    const verified = await sdk.auth.verifyOtp({ email: user.email, token: code, type });
    assert.equal(verified.error, null);
  }
  assert.equal(calls.length, 2);
  assert.ok(calls.every(call => call.url === 'https://fixture.supabase.co/auth/v1/verify'));
  // A generic email verification can accept recovery codes, so it is not an
  // equivalent replacement for signup in this application's permission model.
  assert.deepEqual(calls.map(call => call.body.type), ['signup', 'recovery']);
});
