import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createSessionMonitor } from '../assets/js/session-monitor.js';

const idleMs = 30 * 60 * 1000;
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function setup(t, {onEmit = () => {}} = {}) {
  let clock = 1_000_000, timerId = 0, handler = async () => ({ authenticated: false });
  const initialTime = clock, timers = new Map(), calls = [], events = [], broadcasts = [];
  const monitor = createSessionMonitor({
    now: () => clock,
    schedule(fn, delay) { const id = ++timerId; timers.set(id, { fn, at: clock + delay }); return id; },
    cancel(id) { timers.delete(id); },
    request(path, payload) { calls.push({ path, payload, at: clock }); return handler(path, payload); },
    emit(type, data) { events.push({ type, data }); onEmit(type,data); },
    broadcast() { broadcasts.push(clock); },
  });
  t.after(() => monitor.destroy());
  const session = (userId = 'user-one', idleDeadline = clock + idleMs, hardDeadline = initialTime + 7 * 86400000) => ({
    authenticated: true, authorized: false, user: { id: userId }, recoveryRequired: false,
    sessionTiming: { idleExpiresAt: idleDeadline, expiresAt: hardDeadline, serverNow: clock, idleTimeoutSeconds: 1800 },
  });
  return {
    monitor, calls, events, broadcasts, session, initialTime,
    now: () => clock,
    replyWith(fn) { handler = fn; },
    async advance(ms) {
      clock += ms;
      for (let count = 0; count < 50; count++) {
        const next = [...timers].filter(([, timer]) => timer.at <= clock).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) { await settle(); return; }
        timers.delete(next[0]); next[1].fn(); await settle();
      }
      throw new Error('Timer loop did not settle');
    },
    ended: () => events.filter(event => event.type === 'ended'),
  };
}

test('passive session checks do not send activity or extend the server deadline', async t => {
  const h = setup(t), deadline = h.initialTime + idleMs;
  h.monitor.observe(h.session('user-one', deadline));
  h.replyWith(async () => h.now() >= deadline ? { authenticated: false, sessionExpired: true } : h.session('user-one', deadline));
  await h.advance(10 * 60000); await h.monitor.check();
  await h.advance(10 * 60000); await h.monitor.check();
  await h.advance(10 * 60000 + 151);
  assert.equal(h.calls.filter(call => call.path === '/api/auth/activity').length, 0);
  assert.equal(h.broadcasts.length, 0);
  assert.equal(h.ended().at(-1).data.reason, 'expired');
});

test('only trusted visible activity is reported and it is throttled to one request per minute', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async (_path, payload) => { assert.equal(payload.expectedUserId, 'user-one'); return h.session(); });
  for (const flags of [{ trusted: false, visible: true }, { trusted: true, visible: false }, { trusted: false, visible: false }]) await h.monitor.activity(flags);
  assert.equal(h.calls.length, 0);
  await h.monitor.activity({ trusted: true, visible: true });
  for (let i = 0; i < 5; i++) await h.monitor.activity({ trusted: true, visible: true });
  await h.advance(59999); await h.monitor.activity({ trusted: true, visible: true });
  assert.equal(h.calls.length, 1);
  await h.advance(1); await h.monitor.activity({ trusted: true, visible: true });
  assert.equal(h.calls.length, 2);
  assert.ok(h.calls.every(call => call.path === '/api/auth/activity'));
  assert.equal(h.broadcasts.length, 2);
});

test('deadline checks allow a session legitimately renewed in another tab', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async path => { assert.equal(path, '/api/auth/session'); return h.session(); });
  await h.advance(idleMs + 151);
  assert.equal(h.calls.length, 1);
  assert.equal(h.ended().length, 0);
  await h.advance(idleMs - 1);
  assert.equal(h.calls.length, 1, 'The refreshed server deadline remains in force');
});

test('activity at or beyond the old deadline rechecks identity before any renewal', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async () => ({ authenticated: false, sessionExpired: true }));
  await h.advance(idleMs);
  await h.monitor.activity({ trusted: true, visible: true });
  assert.deepEqual(h.calls.map(call => call.path), ['/api/auth/session']);
  assert.equal(h.ended().at(-1).data.reason, 'expired');
});

test('logout invalidates a pending session response rather than restoring a signed-out account', async t => {
  const h = setup(t), gate = deferred();
  h.monitor.observe(h.session()); h.replyWith(() => gate.promise);
  const pending = h.monitor.check();
  h.monitor.end('logout', true);
  const afterLogout = h.events.length;
  gate.resolve(h.session()); await pending;
  assert.equal(h.events.length, afterLogout);
  assert.equal(h.ended().at(-1).data.reason, 'logout');
  await h.monitor.activity({ trusted: true, visible: true });
  assert.equal(h.calls.length, 1);
});

test('a changed account invalidates old pending activity results and their cross-tab broadcasts', async t => {
  const h = setup(t), gate = deferred();
  h.monitor.observe(h.session()); h.replyWith(() => gate.promise);
  const pending = h.monitor.activity({ trusted: true, visible: true });
  h.monitor.observe(h.session('user-two'));
  const count = h.events.length;
  gate.resolve(h.session('user-one')); await pending;
  assert.equal(h.events.length, count);
  assert.equal(h.events.at(-1).data.user.id, 'user-two');
  assert.equal(h.broadcasts.length, 0);
  assert.equal(h.ended().at(-1).data.reason, 'changed');
});

test('same-account permission changes invalidate an older real auth request before it can restore stale navigation', async t => {
  const strip=source=>source.replace(/^import .*;\r?\n/gm,'').replace(/^export\s+\{[^}]+\}\s+from .*;\r?\n/gm,'').replace(/^export /gm,'');
  const auth=strip(readFileSync(new URL('../assets/js/auth-api.js',import.meta.url),'utf8'));
  const navigation=strip(readFileSync(new URL('../assets/js/account-nav.js',import.meta.url),'utf8'));
  for(const previousRole of ['admin','user']){
    const nextRole=previousRole==='admin'?'user':'admin';
    const listeners=new Map(),oldResponse=deferred(),adminSlot={innerHTML:''};
    const h=setup(t,{onEmit:(type,data)=>listeners.get('mutialine:session-'+type)?.({detail:data})});
    const session=role=>({...h.session(),authorized:role==='admin',user:{id:'user-one',role}});
    const context=vm.createContext({URL,URLSearchParams,AbortController,setTimeout,clearTimeout,
      location:new URL('https://mutialine.test/map?source=demo&station=S07'),a:key=>key,
      observeSession:h.monitor.observe,sessionRevision:h.monitor.revision,
      checkActiveSession:h.monitor.check,endActiveSession:h.monitor.end,
      fetch:()=>oldResponse.promise.then(data=>({ok:true,status:200,json:async()=>data})),
      window:{addEventListener(type,callback){listeners.set(type,callback);}},
      document:{addEventListener(){},querySelectorAll:selector=>selector==='[data-admin-navigation]'?[adminSlot]:[]}
    });
    vm.runInContext(auth+'\nconst e=escapeHTML;\n'+navigation+'\nglobalThis.readNavigationSession=readAccountSession;',context);
    h.monitor.observe(session(previousRole));
    assert.equal(adminSlot.innerHTML.includes('data-account-destination="admin"'),previousRole==='admin');
    const previousRevision=h.monitor.revision();
    const pending=context.readNavigationSession({refresh:true});
    h.replyWith(async()=>session(nextRole));
    await h.monitor.check();
    const eventsAfterChange=h.events.length;
    oldResponse.resolve(session(previousRole));
    const result=await pending;
    assert.equal(result.authenticated,true,'a permission change does not log the normal account out');
    assert.equal(result.user.role,nextRole,'the old authRequest result must not replace the newer cached session');
    assert.equal(adminSlot.innerHTML.includes('data-account-destination="admin"'),nextRole==='admin');
    assert.equal(h.events.length,eventsAfterChange,'the old response must not emit its stale permission');
    assert.equal(h.monitor.revision(),previousRevision+1);
    assert.equal(h.ended().length,0);
  }
});

test('same-account revocation ignores older monitor checks and heartbeats without ending the user session', async t => {
  for(const kind of ['check','activity']){
    const h=setup(t),gate=deferred();
    const admin={...h.session(),authorized:true,user:{id:'user-one',role:'admin'}};
    const user={...h.session(),authorized:false,user:{id:'user-one',role:'user'}};
    h.monitor.observe(admin);h.replyWith(()=>gate.promise);
    const pending=kind==='check'?h.monitor.check():h.monitor.activity({trusted:true,visible:true});
    h.monitor.observe(user);
    const eventsAfterRevocation=h.events.length;
    gate.resolve(admin);await pending;
    assert.equal(h.events.length,eventsAfterRevocation,kind);
    assert.equal(h.events.at(-1).data.user.role,'user');
    assert.equal(h.ended().length,0);
    assert.equal(h.broadcasts.length,0,'an obsolete heartbeat must not announce a renewal');
    h.replyWith(async()=>({...user,sessionTiming:{...user.sessionTiming,serverNow:h.now(),idleExpiresAt:h.now()+idleMs}}));
    await h.advance(60000);
    await h.monitor.activity({trusted:true,visible:true});
    assert.equal(h.events.at(-1).data.authenticated,true);
    assert.equal(h.events.at(-1).data.user.role,'user');
    assert.equal(h.calls.at(-1).path,'/api/auth/activity','normal activity remains available after revocation');
    assert.equal(h.broadcasts.length,1);
  }
});

test('ordinary user and administrator renewals keep the same revision and retain their server deadline', async t => {
  for(const role of ['user','admin']){
    const h=setup(t);
    const session=()=>({...h.session(),authorized:role==='admin',user:{id:'user-one',role}});
    h.monitor.observe(session());
    const revision=h.monitor.revision();
    h.replyWith(async()=>session());
    await h.monitor.check();await h.monitor.activity({trusted:true,visible:true});
    assert.equal(h.monitor.revision(),revision);
    assert.equal(h.events.at(-1).data.user.role,role);
    await h.advance(idleMs-1);
    assert.equal(h.calls.length,2);
    await h.advance(152);
    assert.equal(h.calls.at(-1).path,'/api/auth/session');
    assert.equal(h.ended().length,0);
    assert.equal(h.monitor.revision(),revision);
  }
});

test('network failure at the deadline ends private UI access without extending a session', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async () => { throw new TypeError('Offline'); });
  await h.advance(idleMs + 151);
  assert.equal(h.ended().at(-1).data.reason, 'unavailable');
  const count = h.calls.length;
  await h.monitor.activity({ trusted: true, visible: true });
  assert.equal(h.calls.length, count);
});

test('a failed activity request spanning the deadline cannot swallow the expiry check', async t => {
  const h = setup(t), gate = deferred();
  h.monitor.observe(h.session());
  h.replyWith(path => path === '/api/auth/activity' ? gate.promise : Promise.reject(new TypeError('Offline')));
  await h.advance(idleMs - 100);
  const active = h.monitor.activity({ trusted: true, visible: true });
  await h.advance(251);
  gate.reject(new TypeError('Connection lost')); await active; await settle();
  assert.equal(h.ended().at(-1)?.data.reason, 'unavailable');
  assert.deepEqual(h.calls.map(call => call.path), ['/api/auth/activity', '/api/auth/session']);
});

test('a cross-tab logout recheck waits for pending activity and still checks before idle expiry', async t => {
  const h = setup(t), gate = deferred();
  h.monitor.observe(h.session());
  h.replyWith(path => path === '/api/auth/activity' ? gate.promise : Promise.resolve({ authenticated: false, sessionExpired: true }));
  const activity = h.monitor.activity({ trusted: true, visible: true });
  const recheck = h.monitor.check(); // Broadcast/visibility event while heartbeat is pending.
  assert.deepEqual(h.calls.map(call => call.path), ['/api/auth/activity']);
  gate.resolve(h.session());
  await activity; await recheck;
  assert.deepEqual(h.calls.map(call => call.path), ['/api/auth/activity', '/api/auth/session']);
  assert.equal(h.now(), h.initialTime, 'This is an explicit logout recheck, not an idle deadline');
  assert.equal(h.ended().at(-1).data.reason, 'expired');
  assert.equal(h.events.at(-1).data.authenticated, false);
  await h.monitor.activity({ trusted: true, visible: true });
  assert.equal(h.calls.length, 2, 'The confirmed signed-out state must stop further activity');
});

test('malformed success data at expiry cannot leave authenticated UI without a timer', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async () => ({ ok: true }));
  await h.advance(idleMs + 151);
  assert.equal(h.ended().at(-1)?.data.reason, 'unavailable');
});

test('password-recovery sessions never send normal activity heartbeats', async t => {
  const h = setup(t);
  h.monitor.observe(h.session());
  h.monitor.observe({ authenticated: false, recoveryRequired: true, user: null });
  await h.monitor.activity({ trusted: true, visible: true });
  await h.advance(idleMs + 151);
  assert.equal(h.calls.length, 0);
  assert.equal(h.events.at(-1).data.recoveryRequired, true);
});

test('server-relative timing tolerates local clock offsets and obeys the shorter hard expiry', async t => {
  const h = setup(t);
  const data = h.session();
  data.sessionTiming = { serverNow: 20_000, idleExpiresAt: 20_000 + idleMs, expiresAt: 25_000, idleTimeoutSeconds: 1800 };
  h.monitor.observe(data);
  h.replyWith(async () => ({ authenticated: false, sessionExpired: true }));
  await h.advance(4999);
  assert.equal(h.calls.length, 0);
  await h.advance(152);
  assert.equal(h.calls.length, 1);
  assert.equal(h.ended().at(-1).data.reason, 'expired');
});

function accountNavigationHarness() {
  let revision = 0;
  const listeners = new Map(), gate = deferred();
  const source = readFileSync(new URL('../assets/js/account-nav.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '').replace(/^export /gm, '');
  const api = vm.runInNewContext(source + '\n({readAccountSession});', {
    window: { addEventListener(type, fn) { listeners.set(type, fn); } },
    document: { addEventListener() {}, querySelectorAll() { return []; } },
    location: { origin: 'https://mutialine.test', search: '?source=demo' }, URL, URLSearchParams,
    authRequest: () => gate.promise, sessionRevision: () => revision,
    loginURL: () => '/login?source=demo', recoveryURL: () => '/login?step=password',
    isRecoverySession: value => !!value?.recoveryRequired, e: value => String(value), a: key => key,
  });
  return { api, gate, emit(type, data) { revision++; listeners.get(type)?.({ detail: data }); } };
}

test('account navigation cannot restore old admin links from a pre-logout response', async () => {
  const h = accountNavigationHarness();
  const pending = h.api.readAccountSession({ refresh: true });
  h.emit('mutialine:session-ended', { reason: 'logout' });
  h.gate.resolve({ authenticated: true, user: { id: 'old-admin', role: 'admin' } });
  assert.equal((await pending).authenticated, false);
  assert.equal((await h.api.readAccountSession()).authenticated, false);
});

test('account navigation ignores an old request failure after a new account is confirmed', async () => {
  const h = accountNavigationHarness();
  const pending = h.api.readAccountSession({ refresh: true });
  h.emit('mutialine:session-session', { authenticated: true, user: { id: 'new-user', role: 'user' } });
  h.gate.reject(new TypeError('Old request failed'));
  assert.equal((await pending).user.id, 'new-user');
  assert.equal((await h.api.readAccountSession()).user.id, 'new-user');
});

for(const reason of ['logout','expired','unavailable']) test('Q04 single confirmed reason '+reason,async t=>{
 const h=setup(t);h.monitor.observe(h.session());
 h.replyWith(async()=>{if(reason==='unavailable')throw Error('offline');return {authenticated:false,sessionExpired:reason==='expired'};});
 await h.monitor.check(reason);
 assert.deepEqual(h.events.filter(e=>e.type==='ended').map(e=>e.data.reason),[reason]);
});

test('failed heartbeat hides private data before the deadline if a passive recheck also fails', async t => {
  const h=setup(t);
  h.monitor.observe(h.session());
  h.replyWith(async()=>{throw new TypeError('offline');});
  await h.monitor.activity({trusted:true,visible:true});
  assert.deepEqual(h.calls.map(c=>c.path),['/api/auth/activity','/api/auth/session']);
  assert.deepEqual(h.ended().map(event=>event.data.reason),['unavailable']);
  assert.equal(h.broadcasts.length,0);
  h.replyWith(async()=>h.session());
  await h.monitor.check();
  assert.equal(h.events.at(-1).data.authenticated,true);
});
test('transient activity failure reads back the original expiry without replay or false logout',async t=>{
  const h=setup(t), original=h.session();
  h.monitor.observe(original);
  h.replyWith(async path=>{
    if(path==='/api/auth/activity')throw {status:503};
    return {...original,sessionTiming:{...original.sessionTiming,serverNow:h.now()}};
  });
  await h.advance(60000);
  await h.monitor.activity({trusted:true,visible:true});
  assert.equal(h.ended().length,0);
  assert.equal(h.broadcasts.length,0);
  assert.deepEqual(h.calls.map(c=>c.path),['/api/auth/activity','/api/auth/session']);
  h.replyWith(async()=>({authenticated:false,sessionExpired:true}));
  await h.advance(idleMs-60000+151);
  assert.equal(h.ended().at(-1).data.reason,'expired');
});
