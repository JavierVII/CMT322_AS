// No credentials or private account data are persisted by this monitor.
export function createSessionMonitor({request, now = Date.now, schedule = setTimeout, cancel = clearTimeout, emit = () => {}, broadcast = () => {}}) {
  let userId = null, authorized = null, deadline = 0, timer, pending, revision = 0, lastActivity = -Infinity;
  const clearTimer = () => { if (timer) cancel(timer); timer = null; };
  function end(reason = 'expired', notify = false) {
    const hadUser = !!userId;
    revision++; userId = null; authorized = null; deadline = 0; clearTimer();
    if (hadUser || reason === 'expired') emit('ended', {reason});
    if (notify) broadcast(reason);
  }
  function observe(data, expectedRevision = revision, reason) {
    if (expectedRevision !== revision || typeof data?.authenticated !== 'boolean') return;
    if (!data.authenticated || data.recoveryRequired) {
      if (userId || data.sessionExpired) end(data.sessionExpired || reason==='expired' || now()>=deadline ? 'expired' : 'logout');
      emit('session', data); return;
    }
    if (userId && userId !== data.user?.id) end('changed');
    // Permission changes invalidate earlier session reads and heartbeats, just
    // like identity changes, while keeping the normal account signed in.
    if (userId && userId === data.user?.id && authorized !== (data.authorized === true)) revision++;
    userId = data.user?.id || null;
    authorized = data.authorized === true;
    const timing = data.sessionTiming;
    if (userId && Number.isFinite(timing?.idleExpiresAt) && Number.isFinite(timing?.expiresAt) && Number.isFinite(timing?.serverNow)) {
      // Compute a relative deadline using server time; an incorrect device clock
      // cannot extend the authoritative server expiry.
      deadline = now() + Math.max(0, Math.min(timing.idleExpiresAt, timing.expiresAt) - timing.serverNow);
      clearTimer(); timer = schedule(() => check(), Math.max(0, deadline - now()) + 150);
    }
    emit('session', data);
  }
  function verifiedTiming(data) {
    const timing = data?.sessionTiming;
    return data?.user?.id && Number.isFinite(timing?.idleExpiresAt)
      && Number.isFinite(timing?.expiresAt) && Number.isFinite(timing?.serverNow);
  }
  async function verify(epoch, reason) {
    try {
      const data = await request('/api/auth/session');
      if (typeof data?.authenticated !== 'boolean' || (data.authenticated && !verifiedTiming(data))) {
        throw new Error('Invalid session response');
      }
      observe(data, epoch, reason);
    } catch {
      if (epoch === revision && userId) end('unavailable');
    }
  }
  async function check(reason) {
    // A cross-tab logout still needs a fresh read after an in-flight request.
    if (pending) return pending.then(() => check(reason));
    pending = verify(revision, reason).finally(() => { pending = null; });
    return pending;
  }
  async function activity({trusted, visible}) {
    if (!trusted || !visible || !userId || pending) return;
    if (now() >= deadline) { await check(); return; }
    if (now() - lastActivity < 60000) return;
    lastActivity = now();
    const epoch = revision, expectedUserId = userId;
    pending = request('/api/auth/activity', {expectedUserId}).then(data => {
      if (epoch !== revision) return;
      if (!data?.authenticated || !verifiedTiming(data)) { end('unavailable'); return; }
      observe(data, epoch); broadcast();
    }).catch(error => {
      if (epoch !== revision) return;
      if ([401,403,409].includes(error?.status)) {
        end(error.status === 409 ? 'changed' : 'expired', true);
        return;
      }
      // A lost POST response does not prove either expiry or renewal. Never
      // replay the write. A deadline already reached has its own queued read.
      if (now() < deadline) return verify(epoch);
    }).finally(() => { pending = null; });
    return pending;
  }
  return {observe, check, activity, end, revision: () => revision, destroy() { clearTimer(); revision++; userId = null; authorized = null; }};
}
