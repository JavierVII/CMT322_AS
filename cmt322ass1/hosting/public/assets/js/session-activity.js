import {createSessionMonitor} from './session-monitor.js';
import {a} from './account-strings.js';
import {onLocaleChange} from './i18n.js';

let monitor, channel, notice = '';
const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
function renderNotice() {
  if (!isBrowser || !document.body) return;
  let banner = document.getElementById('session-notice');
  if (!notice || document.getElementById('feedback-session-gate') || document.getElementById('account-gate') || document.getElementById('admin-main')) { banner?.remove(); return; }
  if (!banner) {
    banner = document.createElement('aside'); banner.id = 'session-notice';
    banner.className = 'session-notice'; banner.setAttribute('role','alert');
    const text = document.createElement('p'); text.dataset.sessionMessage = '';
    const link = document.createElement('a'); link.dataset.sessionLogin = ''; link.dataset.accountDestination = 'login';
    banner.append(text,link); document.body.append(banner);
  }
  banner.querySelector('[data-session-message]').textContent = a(notice === 'logout' ? 'sessionLogout' : notice === 'unavailable' ? 'sessionUnavailable' : notice === 'changed' ? 'errorSessionChanged' : 'sessionIdleExpired');
  const link = banner.querySelector('[data-session-login]');
  const source = new URLSearchParams(location.search).get('source') === 'official' ? 'official' : 'demo';
  // Current path is verified again by the login page/server. Never include hash/key.
  const returnQuery=new URLSearchParams();
  const currentQuery=new URLSearchParams(location.search);
  for(const key of ['source','station','category','view','business','announcement','notice','scenario','id','impacts','hoarding','detour','pedestrian','tab','section']){const value=currentQuery.get(key);if(value&&value.length<=120)returnQuery.set(key,value);}
  const query = new URLSearchParams({source, returnTo:location.pathname + (returnQuery.size?'?'+returnQuery:'')});
  if(notice==='unavailable')delete link.dataset.accountDestination;
  else link.dataset.accountDestination='login';
  link.onclick=notice==='unavailable'?event=>{event.preventDefault();monitor.check();}:null;
  link.href = notice==='unavailable'?location.href:'/login?' + query; link.textContent = a(notice==='unavailable'?'retrySession':'login');
}
if (isBrowser) {
  window.addEventListener('mutialine:context',renderNotice);
  try { channel = new BroadcastChannel('mutialine-session-events'); } catch { /* Optional tab coordination. */ }
  monitor = createSessionMonitor({
    async request(path, body) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
      try {
        const result = await fetch(path, {method:body ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store', keepalive:!!body, signal:controller.signal,
          headers:{Accept:'application/json', ...(body ? {'Content-Type':'application/json','X-MutiaLine-Request':'1'} : {})}, ...(body ? {body:JSON.stringify(body)} : {})});
        const data = await result.json();
        if (!result.ok || data?.ok === false) throw {status:result.status, error:data.error};
        return data;
      } finally { clearTimeout(timer); }
    },
    emit(type, detail) {
      if (type === 'ended') notice = detail.reason;
      else if (detail.authenticated) notice = '';
      else if (notice==='unavailable')notice=detail.sessionExpired?'expired':'logout';
      window.dispatchEvent(new CustomEvent('mutialine:session-' + type, {detail}));
      renderNotice();
    },
    broadcast(reason) { channel?.postMessage(reason || 'recheck'); },
  });
  for (const type of ['pointerdown','keydown','input','wheel','touchstart']) document.addEventListener(type, event => {
    monitor.activity({trusted:event.isTrusted, visible:document.visibilityState === 'visible'});
  }, {capture:true, passive:true});
  channel?.addEventListener('message', event => monitor.check(event.data));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) monitor.check(); });
  window.addEventListener('offline', () => monitor.check());
  window.addEventListener('pageshow', event => { if (event.persisted) monitor.check(); });
  onLocaleChange(renderNotice);
}
export const sessionRevision = () => monitor?.revision();
export const observeSession = (data, revision) => monitor?.observe(data, revision);
export const checkActiveSession = () => monitor?.check();
export const endActiveSession = (reason = 'expired') => monitor?.end(reason, true);
