import { createHash } from 'node:crypto';

export const ADMIN_UID = '11111111-1111-4111-8111-111111111111';
export const USER_UID = '22222222-2222-4222-8222-222222222222';
export const OTHER_UID = '33333333-3333-4333-8333-333333333333';
export const ADMIN_TOKEN = 'a'.repeat(64), USER_TOKEN = 'b'.repeat(64), OTHER_TOKEN = 'c'.repeat(64);
export const ADMIN = { Cookie: `__Host-ml-session=${ADMIN_TOKEN}; __Host-ml-access=access-admin; __Host-ml-refresh=refresh-admin` };
export const USER = { Cookie: `__Host-ml-session=${USER_TOKEN}; __Host-ml-access=access-user; __Host-ml-refresh=refresh-user` };
export const OTHER = { Cookie: `__Host-ml-session=${OTHER_TOKEN}; __Host-ml-access=access-other; __Host-ml-refresh=refresh-other` };
export const sha = value => createHash('sha256').update(value).digest('hex');
export function authFixture(sqlite, DB) {
  const now = new Date().toISOString(), future = Math.floor(Date.now() / 1000) + 86400;
  const issuer = 'https://fixture.supabase.co/auth/v1';
  const users = new Map();
  for (const [label, uid, email, token, role] of [
    ['admin', ADMIN_UID, 'owner@example.test', ADMIN_TOKEN, 'admin'],
    ['user', USER_UID, 'user@example.test', USER_TOKEN, 'user'],
    ['other', OTHER_UID, 'other@example.test', OTHER_TOKEN, 'user'],
  ]) {
    users.set(email, { id: uid, email, email_confirmed_at: now, label, user_metadata: { role: 'admin' } });
    sqlite.prepare('INSERT INTO account_users VALUES (?,?,?,?,?,?,?)').run(`internal-${label}`, issuer, uid, role, 'active', now, now);
    sqlite.prepare('INSERT INTO user_profiles VALUES (?,?,?,?,?,?)').run(`internal-${label}`, label, email, 'en', 1, now);
    sqlite.prepare('INSERT INTO account_sessions (token_hash,user_id,auth_uid,expires_at,recovery_until,created_at,last_activity_at) VALUES (?,?,?,?,?,?,?)').run(sha(token), `internal-${label}`, uid, future, 0, now, Math.floor(Date.now() / 1000));
  }
  const state = { calls: [], users, fail: {}, signupSession: false, codes: new Map([['123456', 'signup'], ['654321', 'recovery']]), refreshCount: 0, signoutFail: false, providerUrl: null };
  const ok = data => ({ data, error: null });
  const error = (code, status = 400) => ({ data: {}, error: { code, status } });
  const session = user => ({ access_token: `access-${user.label}`, refresh_token: `refresh-${user.label}` });
  const factory = (_url, _key, options) => {
    let active = null;
    const operation = (name, fn) => async input => {
      state.calls.push({ name, input });
      if (state.fail[name]) return error(state.fail[name].code || 'failed', state.fail[name].status || 400);
      return fn(input);
    };
    return { auth: {
      signUp: operation('signUp', input => {
        if (!users.has(input.email)) users.set(input.email, { id: '44444444-4444-4444-8444-444444444444', email: input.email, email_confirmed_at: null, label: 'new', user_metadata: input.options?.data });
        const user = users.get(input.email);
        return ok({ user, session: state.signupSession ? session(user) : null });
      }),
      signInWithPassword: operation('signInWithPassword', input => {
        const user = users.get(input.email);
        if (!user || input.password !== 'correct-password-123') return error('invalid_credentials');
        if (!user.email_confirmed_at) return error('email_not_confirmed');
        active = user; return ok({ user, session: session(user) });
      }),
      getUser: operation('getUser', token => {
        const user = [...users.values()].find(item => token === `access-${item.label}` || token === `renewed-${item.label}`);
        return user ? ok({ user }) : error('bad_jwt', 401);
      }),
      refreshSession: operation('refreshSession', input => {
        const user = [...users.values()].find(item => input.refresh_token === `refresh-${item.label}` || input.refresh_token === `renewed-refresh-${item.label}`);
        state.refreshCount++;
        return user ? ok({ session: { access_token: `renewed-${user.label}`, refresh_token: `renewed-refresh-${user.label}` }, user }) : error('refresh_token_not_found', 401);
      }),
      verifyOtp: operation('verifyOtp', input => {
        const user = users.get(input.email);
        const purpose = state.codes.get(input.token);
        // Supabase's broad email type accepts confirmation AND recovery OTPs.
        // Keep that behavior in the fixture so it catches accidental widening.
        if (!user || !purpose || (input.type !== purpose && input.type !== 'email')) return error('otp_expired');
        state.codes.delete(input.token); user.email_confirmed_at = now; active = user;
        return ok({ user, session: session(user) });
      }),
      resend: operation('resend', () => ok({})),
      resetPasswordForEmail: operation('resetPasswordForEmail', () => ok({})),
      setSession: operation('setSession', input => {
        active = [...users.values()].find(item => input.access_token === `access-${item.label}` || input.access_token === `renewed-${item.label}`);
        return active ? ok({ user: active, session: session(active) }) : error('bad_jwt');
      }),
      updateUser: operation('updateUser', input => active ? ok({ user: active }) : error('unauthenticated', 401)),
      signOut: operation('signOut', () => { if (state.signoutFail) throw new Error('provider network failed'); return ok({}); }),
      signInWithOAuth: operation('signInWithOAuth', async input => {
        await options.auth.storage.setItem('mutialine-auth-code-verifier', 'verifier-from-sdk');
        return ok({ url: state.providerUrl || `https://fixture.supabase.co/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(input.options.redirectTo)}&code_challenge=sdk-challenge` });
      }),
      exchangeCodeForSession: operation('exchangeCodeForSession', async code => {
        if (code !== 'valid-code' || await options.auth.storage.getItem('mutialine-auth-code-verifier') !== 'verifier-from-sdk') return error('bad_code_verifier');
        await options.auth.storage.removeItem('mutialine-auth-code-verifier');
        const user = users.get('user@example.test'); return ok({ user, session: session(user) });
      }),
    } };
  };
  return { state, env: { DB, SUPABASE_URL: 'https://fixture.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_not_real', SUPABASE_ADMIN_UIDS: ADMIN_UID,
    AUTH_GOOGLE_ENABLED: 'true', AUTH_CLIENT_FACTORY: factory, FEEDBACK_RATE_SALT: 'test-only-salt' } };
}
