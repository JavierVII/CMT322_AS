import { fail, response, hash, first, all, statement, randomToken, readWriteBody } from './api-utils.js';
import { isValidFeedbackId, normalizeFeedbackId } from '../assets/js/feedback-store.js';

const LOCALES = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
export const STAKEHOLDERS = ['resident', 'commuter', 'visitor', 'business', 'customer', 'project-team', 'contractor', 'other'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX = /^[0-9a-f]{64}$/;
const SESSION_SECONDS = 7 * 86400;
const IDLE_SECONDS = 30 * 60;
const RETURN_PATHS = new Set(['/', '/index', '/index.html', '/project', '/project.html', '/map', '/map.html', '/announcements', '/announcements.html', '/directory', '/directory.html', '/feedback', '/feedback.html', '/track', '/track.html', '/account', '/account.html', '/admin', '/admin.html']);
const CONTEXT_KEYS = ['source', 'station','category','view', 'scenario', 'impacts', 'hoarding', 'detour', 'pedestrian', 'business', 'announcement', 'notice', 'id', 'section', 'tab'];
const ACCOUNT_TABS = new Set(['feedback', 'profile', 'security']);
const nowSeconds = () => Math.floor(Date.now() / 1000);
const fields = (body, allowed) => { if (Object.keys(body).some(key => !allowed.includes(key))) fail(400, 'validation', { errors: { fields: 'fields' } }); };
const localeOf = value => LOCALES.includes(value) ? value : 'en';
const sourceOf = value => value === 'official' ? 'official' : 'demo';
const encode = value => btoa(unescape(encodeURIComponent(value))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
function decode(value) { try { return decodeURIComponent(escape(atob(value.replaceAll('-', '+').replaceAll('_', '/')))); } catch { return ''; } }

export function safeReturnTo(value, origin, source = 'demo') {
  let url;
  try {
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x1f]/.test(value)) throw new Error();
    url = new URL(value, origin);
    if (url.origin !== origin || !RETURN_PATHS.has(url.pathname)) throw new Error();
  } catch { url = new URL('/account', origin); }
  for (const key of [...url.searchParams.keys()]) if (!CONTEXT_KEYS.includes(key)) url.searchParams.delete(key);
  const tabs = url.searchParams.getAll('tab');
  if (!['/account', '/account.html'].includes(url.pathname) || tabs.length !== 1 || !ACCOUNT_TABS.has(tabs[0])) url.searchParams.delete('tab');
  url.searchParams.set('source', sourceOf(url.searchParams.get('source') || source));
  // Only a simple anchor is preserved; credentials are never transported here.
  if (!/^#[a-zA-Z][a-zA-Z0-9_-]{0,80}$/.test(url.hash)) url.hash = '';
  return `${url.pathname}${url.search}${url.hash}`;
}
function config(env) {
  let url;
  try { url = new URL(env.SUPABASE_URL || ''); } catch { return null; }
  if (url.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) || url.pathname !== '/') return null;
  if (typeof env.SUPABASE_PUBLISHABLE_KEY !== 'string' || env.SUPABASE_PUBLISHABLE_KEY.length < 20) return null;
  return { url: url.origin, issuer: `${url.origin}/auth/v1`, key: env.SUPABASE_PUBLISHABLE_KEY };
}
function providerError(error, fallback = 'invalidCredentials') {
  if (!error) return;
  if (error.status === 429 || ['over_request_rate_limit', 'over_email_send_rate_limit'].includes(error.code)) fail(429, 'rateLimited', { retryAfter: 60 });
  if (!error.status || error.status >= 500) fail(503, 'unavailable');
  if (error.code === 'email_not_confirmed') fail(403, 'emailNotVerified');
  if (['weak_password', 'same_password'].includes(error.code)) fail(400, 'validation', { errors: { password: 'password' } });
  fail(400, fallback);
}
function validateEmail(value) {
  if (typeof value !== 'string' || value.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) fail(400, 'validation', { errors: { email: 'email' } });
  return value.trim().toLowerCase();
}
function validatePassword(value) {
  if (typeof value !== 'string' || [...value].length < 12 || [...value].length > 128) fail(400, 'validation', { errors: { password: 'password' } });
  return value;
}
async function rateLimit(request, env, operation, email = '') {
  const now = nowSeconds(), seconds = 900, window = Math.floor(now / seconds);
  const maximum = operation === 'verify' ? 20 : operation === 'claim' ? 30 : 15;
  const keys = [await hash(`account|${env.FEEDBACK_RATE_SALT || ''}|${operation}|${window}|${request.headers.get('cf-connecting-ip') || 'unknown-origin'}`)];
  if (email) keys.push(await hash(`account-email|${env.FEEDBACK_RATE_SALT || ''}|${operation}|${window}|${email}`));
  for (const key of keys) {
    const result = await env.DB.batch([
      statement(env.DB, 'DELETE FROM feedback_rate_limits WHERE expires_at <= ?', now),
      statement(env.DB, 'INSERT INTO feedback_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count', key, (window + 1) * seconds),
    ]);
    if (result[1].results[0]?.count > maximum) fail(429, 'rateLimited', { retryAfter: (window + 1) * seconds - now });
  }
  if (['signup', 'resend', 'recovery'].includes(operation) && email) {
    const key = await hash(`account-send|${env.FEEDBACK_RATE_SALT || ''}|${email}`);
    const result = await env.DB.batch([statement(env.DB,
      'INSERT INTO feedback_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO NOTHING RETURNING count', key, now + 60)]);
    if (result[0].results.length !== 1) fail(429, 'rateLimited', { retryAfter: 60 });
  }
}

/** Per-request adapter; all password, OTP, PKCE and provider verification is delegated to Supabase. */
export function createAuthContext(request, env) {
  const requestUrl = new URL(request.url), conf = config(env);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(requestUrl.hostname);
  const secure = requestUrl.protocol === 'https:';
  const prefix = secure ? '__Host-ml-' : 'ml-local-';
  const cookies = new Map();
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (cookies.has(key)) { cookies.set(key, ''); continue; } // Reject ambiguous duplicate cookies.
    try { cookies.set(key, decodeURIComponent(part.slice(separator + 1).trim())); } catch { cookies.set(key, ''); }
  }
  const pendingCookies = new Map();
  const get = key => cookies.get(`${prefix}${key}`) || '';
  const hadAuthCookie = !!get('session') || !!get('access') || !!get('refresh');
  function set(key, value, maxAge = SESSION_SECONDS) {
    if (!secure && !loopback) fail(503, 'authNotConfigured');
    if (value.length > 3500) fail(503, 'unavailable');
    const name = `${prefix}${key}`;
    cookies.set(name, value);
    pendingCookies.set(name, `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0, maxAge)}${secure ? '; Secure' : ''}`);
  }
  function clear() { for (const key of ['access', 'refresh', 'session']) set(key, '', 0); }
  function finish(result) {
    for (const cookie of pendingCookies.values()) result.headers.append('Set-Cookie', cookie);
    result.headers.set('Cache-Control', 'no-store');
    result.headers.set('Referrer-Policy', 'no-referrer');
    return result;
  }
  let clientPromise, identityPromise, sessionPromise, currentSession, recoveryExpired = false, sessionExpired = false;
  async function client() {
    if (!conf || !env.DB) fail(503, 'authNotConfigured');
    if (!clientPromise) clientPromise = (async () => {
      const memory = new Map();
      const verifierKey = 'mutialine-auth-code-verifier';
      const storage = {
        isServer: true,
        getItem: key => key === verifierKey ? decode(get('pkce')) || null : memory.get(key) || null,
        setItem: (key, value) => { if (key === verifierKey) set('pkce', encode(value), 600); else memory.set(key, value); },
        removeItem: key => { if (key === verifierKey) set('pkce', '', 0); else memory.delete(key); },
      };
      // persistSession enables the SDK's custom storage adapter. Session/user
      // objects stay in this request's memory; ONLY its legacy PKCE verifier key
      // crosses requests. Newer SDK per-flow/index keys must not clobber that key.
      const options = { auth: { flowType: 'pkce', autoRefreshToken: false, detectSessionInUrl: false, persistSession: true, storage, storageKey: 'mutialine-auth' } };
      // The only test seam is a server-owned function; no HTTP input can inject it.
      if (typeof env.AUTH_CLIENT_FACTORY === 'function') return env.AUTH_CLIENT_FACTORY(conf.url, conf.key, options);
      const { createClient } = await import('@supabase/supabase-js');
      return createClient(conf.url, conf.key, options);
    })();
    return clientPromise;
  }
  function approved(uid) { return String(env.SUPABASE_ADMIN_UIDS || '').split(',').map(value => value.trim().toLowerCase()).filter(value => UUID.test(value)).includes(uid.toLowerCase()); }
  async function syncUser(providerUser, locale = 'en') {
    if (!providerUser || !UUID.test(providerUser.id || '') || !providerUser.email_confirmed_at || !providerUser.email) fail(403, 'emailNotVerified');
    const email = validateEmail(providerUser.email);
    const uid = providerUser.id.toLowerCase(), role = approved(uid) ? 'admin' : 'user';
    const timestamp = new Date().toISOString(), id = crypto.randomUUID();
    await env.DB.batch([
      statement(env.DB, `INSERT INTO account_users (id,auth_issuer,auth_uid,role,status,created_at,updated_at) VALUES (?,?,?,?,'active',?,?)
        ON CONFLICT(auth_issuer,auth_uid) DO UPDATE SET role=excluded.role,updated_at=excluded.updated_at`, id, conf.issuer, uid, role, timestamp, timestamp),
      statement(env.DB, `INSERT INTO user_profiles (user_id,display_name,email,locale,profile_complete,updated_at)
        SELECT id,'',?,?,0,? FROM account_users WHERE auth_issuer=? AND auth_uid=?
        ON CONFLICT(user_id) DO UPDATE SET email=excluded.email`, email, localeOf(locale), timestamp, conf.issuer, uid),
    ]);
    const row = await first(env.DB, `SELECT u.*,p.display_name,p.email,p.locale,p.profile_complete FROM account_users u JOIN user_profiles p ON p.user_id=u.id WHERE u.auth_issuer=? AND u.auth_uid=?`, conf.issuer, uid);
    if (row.status !== 'active') fail(403, 'forbidden');
    const stakeholders = (await all(env.DB, 'SELECT stakeholder FROM user_stakeholders WHERE user_id=? ORDER BY stakeholder', row.id)).map(item => item.stakeholder);
    return { id: row.id, authUid: uid, email: row.email, displayName: row.display_name, name: row.display_name || null, role, locale: row.locale, stakeholders, profileComplete: !!row.profile_complete };
  }
  async function verifiedUser(access) {
    const result = await (await client()).auth.getUser(access);
    return result;
  }
  function writeTokens(session, maxAge = SESSION_SECONDS) {
    if (typeof session?.access_token !== 'string' || typeof session?.refresh_token !== 'string') fail(503, 'unavailable');
    set('access', session.access_token, maxAge); set('refresh', session.refresh_token, maxAge);
  }
  async function establish(session, locale, recovery = false) {
    if (!session?.access_token || !session.refresh_token) fail(403, 'emailNotVerified');
    const checked = await verifiedUser(session.access_token);
    providerError(checked.error);
    const user = await syncUser(checked.data.user, locale);
    const token = randomToken(), tokenHash = await hash(token), now = nowSeconds();
    const duration = recovery ? 600 : SESSION_SECONDS;
    const old = get('session');
    await env.DB.batch([
      statement(env.DB, 'DELETE FROM account_sessions WHERE expires_at <= ? OR token_hash=?', now, HEX.test(old) ? await hash(old) : ''),
      statement(env.DB, 'INSERT INTO account_sessions (token_hash,user_id,auth_uid,expires_at,recovery_until,created_at,last_activity_at) VALUES (?,?,?,?,?,?,?)', tokenHash, user.id, user.authUid, now + duration, recovery ? now + duration : 0, new Date().toISOString(), now),
    ]);
    writeTokens(session, duration); set('session', token, duration);
    currentSession = { token_hash: tokenHash, user_id: user.id, auth_uid: user.authUid, expires_at: now + duration, recovery_until: recovery ? now + duration : 0, last_activity_at: now };
    sessionPromise = Promise.resolve(currentSession);
    identityPromise = Promise.resolve(user);
    return user;
  }
  const expired = (row, now) => row.expires_at <= now || (row.recovery_until > 0
    ? row.recovery_until <= now
    : !Number.isInteger(row.last_activity_at) || row.last_activity_at <= 0 || row.last_activity_at + IDLE_SECONDS <= now);
  function clearExpired(row) {
    recoveryExpired = row?.recovery_until > 0;
    sessionExpired = !recoveryExpired;
    currentSession = null;
    clear();
  }
  async function loadSession(force = false) {
    if (!sessionPromise || force) sessionPromise = (async () => {
      if (!hadAuthCookie) return null;
      if (!conf || !env.DB) fail(503, 'authNotConfigured');
      if (!HEX.test(get('session')) || !get('access') || !get('refresh')) { clearExpired(); return null; }
      let row = await first(env.DB, 'SELECT * FROM account_sessions WHERE token_hash=?', await hash(get('session')));
      if (!row) { clearExpired(); return null; }
      const now = nowSeconds();
      if (expired(row, now)) {
        // A concurrent valid activity request may have extended the idle deadline.
        // Delete only a row that is still expired; never remove that renewed session.
        await statement(env.DB, `DELETE FROM account_sessions WHERE token_hash=? AND
          (expires_at<=? OR (recovery_until>0 AND recovery_until<=?) OR
          (recovery_until=0 AND (last_activity_at<=0 OR last_activity_at<=?)))`, row.token_hash, now, now, now - IDLE_SECONDS).run();
        const refreshed = await first(env.DB, 'SELECT * FROM account_sessions WHERE token_hash=?', row.token_hash);
        if (!refreshed || expired(refreshed, nowSeconds())) { clearExpired(row); return null; }
        row = refreshed;
      }
      return row;
    })();
    return sessionPromise;
  }
  async function guardRecovery(path) {
    const row = await loadSession();
    if (recoveryExpired && !['/api/auth/session', '/api/admin/session', '/api/auth/logout'].includes(path)) fail(401, 'recoveryRequired');
    if (row?.recovery_until > 0 && !['/api/auth/session', '/api/admin/session', '/api/auth/password', '/api/auth/logout'].includes(path)) fail(403, 'recoveryRequired');
  }
  async function identity() {
    if (!identityPromise) identityPromise = (async () => {
      const row = await loadSession();
      if (!row) return null;
      let checked = await verifiedUser(get('access'));
      if (checked.error) {
        if (!checked.error.status || checked.error.status >= 500) fail(503, 'unavailable');
        const refreshed = await (await client()).auth.refreshSession({ refresh_token: get('refresh') });
        if (refreshed.error) {
          if (!refreshed.error.status || refreshed.error.status >= 500) fail(503, 'unavailable');
          await statement(env.DB, 'DELETE FROM account_sessions WHERE token_hash=?', row.token_hash).run(); clearExpired(row); return null;
        }
        checked = await verifiedUser(refreshed.data.session?.access_token);
        if (checked.error) { providerError(checked.error); }
        writeTokens(refreshed.data.session, Math.max(0, row.expires_at - nowSeconds()));
      }
      if (checked.data.user?.id?.toLowerCase() !== row.auth_uid || !checked.data.user?.email_confirmed_at) { clearExpired(row); return null; }
      const user = await syncUser(checked.data.user);
      if (user.id !== row.user_id) { clearExpired(row); return null; }
      // Provider verification/refresh can take time. Re-read the authoritative row
      // so expiry or logout during that I/O cannot grant access from a cached row.
      const active = await loadSession(true);
      if (!active || active.user_id !== user.id || active.auth_uid !== row.auth_uid) return null;
      currentSession = active;
      return user;
    })();
    return identityPromise;
  }
  async function requireUser() {
    const user = await identity();
    if (!user) fail(401, recoveryExpired ? 'recoveryRequired' : sessionExpired ? 'sessionExpired' : 'unauthenticated');
    if (currentSession?.recovery_until > 0) fail(403, 'recoveryRequired');
    return user;
  }
  async function requireRecovery() {
    const user = await identity();
    if (!user) fail(401, 'recoveryRequired');
    if (!currentSession?.recovery_until || currentSession.recovery_until <= nowSeconds()) fail(403, 'recoveryRequired');
    return user;
  }
  async function optionalSubmitUser() {
    const user = await identity();
    if (hadAuthCookie && !user) fail(401, recoveryExpired ? 'recoveryRequired' : 'sessionExpired');
    if (currentSession?.recovery_until > 0) fail(403, 'recoveryRequired');
    return user;
  }
  async function requireAdmin() { const user = await requireUser(); if (user.role !== 'admin') fail(403, 'forbidden'); return user; }
  async function activity(expectedUserId) {
    const user = await requireUser();
    if (expectedUserId !== user.id) fail(409, 'sessionChanged');
    const now = nowSeconds();
    // Renewal is explicit and same-origin, and bound to the account whose UI
    // generated it. It cannot revive expired, removed or recovery-only sessions.
    const renewed = await first(env.DB, `UPDATE account_sessions SET last_activity_at=MAX(last_activity_at,?)
      WHERE token_hash=? AND user_id=? AND auth_uid=? AND expires_at>?
      AND recovery_until=0 AND last_activity_at>0 AND last_activity_at>?
      RETURNING *`, now, currentSession.token_hash, user.id, user.authUid, now, now - IDLE_SECONDS);
    if (!renewed) { clearExpired(); fail(401, 'sessionExpired'); }
    currentSession = renewed;
    sessionPromise = Promise.resolve(renewed);
    return user;
  }
  function timing() {
    if (!currentSession || currentSession.recovery_until > 0) return null;
    return { idleExpiresAt: Math.min(currentSession.expires_at, currentSession.last_activity_at + IDLE_SECONDS) * 1000,
      expiresAt: currentSession.expires_at * 1000, serverNow: nowSeconds() * 1000, idleTimeoutSeconds: IDLE_SECONDS };
  }
  async function logout(allSessions = false) {
    const token = get('session');
    if (HEX.test(token) && env.DB) {
      if (allSessions && currentSession) await statement(env.DB, 'DELETE FROM account_sessions WHERE user_id=?', currentSession.user_id).run();
      else await statement(env.DB, 'DELETE FROM account_sessions WHERE token_hash=?', await hash(token)).run();
    }
    // Provider revocation is best effort; local server revocation is authoritative for this app.
    if (conf && get('access')) {
      try { const sdk = await client(); await sdk.auth.setSession({ access_token: get('access'), refresh_token: get('refresh') }); await sdk.auth.signOut({ scope: allSessions ? 'global' : 'local' }); } catch { /* Local session has already been revoked. */ }
    }
    clear(); set('pkce', '', 0); set('flow', '', 0); currentSession = null; sessionPromise = Promise.resolve(null); identityPromise = Promise.resolve(null);
  }
  function dto(user) { if (!user) return null; const { authUid, name, ...publicUser } = user; return publicUser; }
  function next(user, body) {
    const target = safeReturnTo(body.returnTo, requestUrl.origin, body.source);
    if (user.profileComplete) return target;
    return `/account?section=profile&source=${sourceOf(body.source)}&returnTo=${encodeURIComponent(target)}`;
  }
  return { request, env, conf, origin: requestUrl.origin, get, set, clear, finish, client, identity, requireUser, requireRecovery, requireAdmin, optionalSubmitUser, establish, logout, dto, next, guardRecovery, activity, timing,
    session: () => currentSession, recoveryExpired: () => recoveryExpired, sessionExpired: () => sessionExpired, providers: { email: !!conf && env.AUTH_EMAIL_ENABLED !== 'false', google: !!conf && env.AUTH_GOOGLE_ENABLED === 'true' } };
}

function redirect(url) { return new Response(null, { status: 303, headers: { Location: url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } }); }
function oauthRetryURL(error, flow, origin) {
  return '/login?' + new URLSearchParams({ error, source: sourceOf(flow.source), locale: localeOf(flow.locale),
    returnTo: safeReturnTo(flow.returnTo, origin, flow.source) });
}
export async function handleAccountRequest(auth, loadPublicRecord, publicRecord) {
  const { request, env, origin } = auth, url = new URL(request.url), path = url.pathname;
  if (path === '/api/auth/session' || path === '/api/admin/session') {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    const user = await auth.identity();
    const recoveryRequired = !!user && auth.session()?.recovery_until > 0;
    return response({ ok: true, configured: !!auth.conf, authenticated: !!user && !recoveryRequired, authorized: !recoveryRequired && user?.role === 'admin',
      user: recoveryRequired ? null : auth.dto(user), recoveryRequired, recoveryExpired: auth.recoveryExpired(), sessionExpired: auth.sessionExpired(),
      ...(!recoveryRequired && user ? { sessionTiming: auth.timing() } : {}),
      ...(recoveryRequired ? { next: '/login?step=password' } : {}), providers: auth.providers, signInUrl: '/login?returnTo=%2Fadmin', signOutUrl: '/api/auth/logout' });
  }
  if (path === '/api/auth/google') {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    if (!auth.providers.google) fail(503, 'authNotConfigured');
    const site = request.headers.get('Sec-Fetch-Site');
    if (site === 'cross-site') fail(403, 'csrf');
    await rateLimit(request, env, 'google');
    const flow = { returnTo: safeReturnTo(url.searchParams.get('returnTo'), origin, url.searchParams.get('source')), source: sourceOf(url.searchParams.get('source')), locale: localeOf(url.searchParams.get('locale')), expires: nowSeconds() + 600 };
    auth.set('flow', encode(JSON.stringify(flow)), 600);
    const callback = new URL('/api/auth/callback', origin);
    const result = await (await auth.client()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback.href, scopes: 'openid email profile', skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
    providerError(result.error, 'unavailable');
    let providerUrl;
    try { providerUrl = new URL(result.data.url); } catch { fail(503, 'unavailable'); }
    if (providerUrl.origin !== auth.conf.url || providerUrl.pathname !== '/auth/v1/authorize') fail(503, 'unavailable');
    return redirect(providerUrl.href);
  }
  if (path === '/api/auth/callback') {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    let flow;
    try { flow = JSON.parse(decode(auth.get('flow'))); } catch { flow = null; }
    auth.set('flow', '', 0);
    if (!flow || !Number.isInteger(flow.expires) || flow.expires < nowSeconds() || !auth.get('pkce')) {
      auth.set('pkce', '', 0); return redirect('/login?error=invalidCallback');
    }
    if (url.searchParams.has('error') || !url.searchParams.get('code')) { auth.set('pkce', '', 0); return redirect(oauthRetryURL('oauthCancelled', flow, origin)); }
    const result = await (await auth.client()).auth.exchangeCodeForSession(url.searchParams.get('code'));
    auth.set('pkce', '', 0);
    if (result.error) return redirect(oauthRetryURL('invalidCallback', flow, origin));
    const user = await auth.establish(result.data.session, flow.locale);
    return redirect(auth.next(user, flow));
  }
  if (path.startsWith('/api/auth/')) {
    if (request.method !== 'POST') fail(405, 'methodNotAllowed');
    const body = await readWriteBody(request);
    if (path === '/api/auth/logout') { fields(body, []); await auth.logout(); return response({ ok: true, next: '/' }); }
    if (!auth.conf || !env.DB) fail(503, 'authNotConfigured');
    if (path === '/api/auth/activity') {
      fields(body, ['expectedUserId']);
      const user = await auth.activity(body.expectedUserId);
      return response({ ok: true, authenticated: true, authorized: user.role === 'admin', user: auth.dto(user), sessionExpired: false, sessionTiming: auth.timing() });
    }
    const common = ['locale', 'source', 'returnTo'];
    const sdk = await auth.client();
    if (['/api/auth/signup', '/api/auth/login'].includes(path)) {
      fields(body, ['email', 'password', ...common]);
      if (!auth.providers.email) fail(503, 'authNotConfigured');
      const email = validateEmail(body.email);
      const password = path.endsWith('signup') ? validatePassword(body.password) : typeof body.password === 'string' && body.password.length <= 512 ? body.password : '';
      if (!password) fail(400, 'invalidCredentials');
      await rateLimit(request, env, path.endsWith('signup') ? 'signup' : 'login', email);
      if (path.endsWith('signup')) {
        const result = await sdk.auth.signUp({ email, password, options: { data: { preferred_locale: localeOf(body.locale) } } });
        providerError(result.error);
        // Fail closed if email confirmation was disabled at the provider by mistake.
        if (result.data.session) { try { await sdk.auth.signOut(); } catch {} fail(503, 'verificationRequired'); }
        return response({ ok: true, step: 'verify', email, retryAfter: 60 });
      }
      const result = await sdk.auth.signInWithPassword({ email, password }); providerError(result.error);
      const user = await auth.establish(result.data.session, body.locale);
      return response({ ok: true, user: auth.dto(user), next: auth.next(user, body) });
    }
    if (path === '/api/auth/verify') {
      fields(body, ['email', 'token', 'type', ...common]);
      if (!auth.providers.email) fail(503, 'authNotConfigured');
      const email = validateEmail(body.email);
      if (!['signup', 'recovery'].includes(body.type) || typeof body.token !== 'string' || !/^\d{6,10}$/.test(body.token)) fail(400, 'invalidOtp');
      await rateLimit(request, env, 'verify', email);
      // The broad Supabase "email" type also accepts recovery OTPs. Use the
      // explicit purpose so a recovery code cannot establish a normal session.
      const result = await sdk.auth.verifyOtp({ email, token: body.token, type: body.type });
      providerError(result.error, 'invalidOtp');
      const user = await auth.establish(result.data.session, body.locale, body.type === 'recovery');
      return response({ ok: true, user: body.type === 'recovery' ? null : auth.dto(user), recoveryRequired: body.type === 'recovery', step: body.type === 'recovery' ? 'password' : 'complete', next: body.type === 'recovery' ? `/login?step=password&source=${sourceOf(body.source)}` : auth.next(user, body) });
    }
    if (path === '/api/auth/resend' || path === '/api/auth/recovery') {
      fields(body, ['email', 'type', ...common]);
      if (!auth.providers.email) fail(503, 'authNotConfigured');
      const email = validateEmail(body.email), recover = path.endsWith('recovery');
      if (!recover && body.type !== undefined && body.type !== 'signup') fail(400, 'validation');
      await rateLimit(request, env, recover ? 'recovery' : 'resend', email);
      const result = recover ? await sdk.auth.resetPasswordForEmail(email) : await sdk.auth.resend({ type: 'signup', email });
      if (result.error && !['user_not_found', 'email_not_found', 'email_exists'].includes(result.error.code)) providerError(result.error, 'unavailable');
      return response({ ok: true, step: 'verify', email, retryAfter: 60 });
    }
    if (path === '/api/auth/password') {
      fields(body, ['password']); await auth.requireRecovery();
      const password = validatePassword(body.password);
      await rateLimit(request, env, 'password');
      const sessionResult = await sdk.auth.setSession({ access_token: auth.get('access'), refresh_token: auth.get('refresh') }); providerError(sessionResult.error);
      const result = await sdk.auth.updateUser({ password }); providerError(result.error);
      await auth.logout(true);
      return response({ ok: true, next: '/login?reset=complete' });
    }
    fail(404, 'notFound');
  }
  if (!path.startsWith('/api/account/')) return null;
  const user = await auth.requireUser();
  if (path === '/api/account/profile') {
    if (request.method === 'GET') return response({ ok: true, user: auth.dto(user) });
    if (request.method !== 'POST') fail(405, 'methodNotAllowed');
    const body = await readWriteBody(request); fields(body, ['displayName', 'locale', 'stakeholders', 'expectedUserId']);
    // This binds the draft to its original account; it never grants identity.
    if (body.expectedUserId !== user.id) fail(409, 'sessionChanged');
    if (typeof body.displayName !== 'string' || !body.displayName.trim() || [...body.displayName.trim()].length > 80 || /[\x00-\x1f\x7f]/.test(body.displayName) || !LOCALES.includes(body.locale) || !Array.isArray(body.stakeholders) || body.stakeholders.length > STAKEHOLDERS.length || body.stakeholders.some(value => !STAKEHOLDERS.includes(value)) || new Set(body.stakeholders).size !== body.stakeholders.length) fail(400, 'validation');
    await env.DB.batch([
      statement(env.DB, 'UPDATE user_profiles SET display_name=?,locale=?,profile_complete=1,updated_at=? WHERE user_id=?', body.displayName.trim(), body.locale, new Date().toISOString(), user.id),
      statement(env.DB, 'DELETE FROM user_stakeholders WHERE user_id=?', user.id),
      ...body.stakeholders.map(value => statement(env.DB, 'INSERT INTO user_stakeholders (user_id,stakeholder) VALUES (?,?)', user.id, value)),
    ]);
    return response({ ok: true, user: { ...auth.dto(user), displayName: body.displayName.trim(), locale: body.locale, stakeholders: body.stakeholders, profileComplete: true } });
  }
  if (path === '/api/account/feedback/claim') {
    if (request.method !== 'POST') fail(405, 'methodNotAllowed');
    const body = await readWriteBody(request); fields(body, ['id', 'queryToken', 'expectedUserId']);
    if (body.expectedUserId !== user.id) fail(409, 'sessionChanged');
    await rateLimit(request, env, 'claim');
    const id = normalizeFeedbackId(body.id);
    if (!isValidFeedbackId(id) || typeof body.queryToken !== 'string' || !HEX.test(body.queryToken)) fail(404, 'claimUnavailable');
    const tokenHash = await hash(body.queryToken);
    await env.DB.batch([statement(env.DB, 'UPDATE feedback SET owner_user_id=? WHERE id=? AND query_token_hash=? AND owner_user_id IS NULL', user.id, id, tokenHash)]);
    const row = await first(env.DB, 'SELECT id FROM feedback WHERE id=? AND query_token_hash=? AND owner_user_id=?', id, tokenHash, user.id);
    if (!row) fail(404, 'claimUnavailable');
    return response({ ok: true, record: await loadPublicRecord(env.DB, id) });
  }
  if (path === '/api/account/feedback') {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    const raw = url.searchParams.get('page') || '1', page = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(page) || page < 1 || page > 100000) fail(400, 'validation');
    const total = (await first(env.DB, 'SELECT COUNT(*) AS count FROM feedback WHERE owner_user_id=?', user.id)).count;
    // Both reads see the same version and independently enforce ownership.
    const pageSql = 'SELECT * FROM feedback WHERE owner_user_id=? ORDER BY submitted_at DESC,id DESC LIMIT 20 OFFSET ?';
    const offset = (page - 1) * 20;
    const [rows, events] = await env.DB.batch([
      statement(env.DB, pageSql, user.id, offset),
      statement(env.DB, 'SELECT feedback_id,status,timestamp,public_reply,is_public FROM feedback_events WHERE is_public=1 AND feedback_id IN (SELECT id FROM (' + pageSql + ')) ORDER BY feedback_id,version', user.id, offset),
    ]);
    const histories = new Map(rows.results.map(row => [row.id, []]));
    for (const event of events.results) histories.get(event.feedback_id)?.push(event);
    const records = rows.results.map(row => publicRecord(row,histories.get(row.id)));
    return response({ ok: true, records, total, page, pageSize: 20 });
  }
  const detail = path.match(/^\/api\/account\/feedback\/(FB-\d{8}-[0-9A-F]{8})$/);
  if (detail) {
    if (request.method !== 'GET') fail(405, 'methodNotAllowed');
    if (!await first(env.DB, 'SELECT id FROM feedback WHERE id=? AND owner_user_id=?', detail[1], user.id)) fail(404, 'notFound');
    return response({ ok: true, record: await loadPublicRecord(env.DB, detail[1]) });
  }
  fail(404, 'notFound');
}
