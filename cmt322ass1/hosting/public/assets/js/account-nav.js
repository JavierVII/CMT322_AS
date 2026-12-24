import {a} from './account-strings.js';
import {authRequest,loginURL,recoveryURL,isRecoverySession,sessionRevision,escapeHTML as e} from './auth-api.js';
let session=null,request=null;
window.addEventListener('mutialine:context',render);
window.addEventListener('mutialine:session-session',event=>{session=event.detail;render();});
window.addEventListener('mutialine:session-ended',event=>{
  session={authenticated:false,unavailable:event.detail?.reason==='unavailable'};
  render();
});
export async function readAccountSession({refresh=false}={}) {
  if (session && !refresh) return session;
  if (request) return request;
  const revision = sessionRevision();
  request = authRequest('/api/auth/session').then(result => {
    if (revision === sessionRevision()) {
      session = typeof result?.authenticated === 'boolean'
        ? result
        : {authenticated:false, unavailable:true};
    }
  }).catch(error => {
    if (revision === sessionRevision()) {
      session = {authenticated:false, configured:false, unavailable:![401,403,409].includes(error?.status)};
    }
  }).then(() => session || {authenticated:false}).finally(() => { request = null; });
  return request;
}
function destination(action){
  const source=new URLSearchParams(location.search).get('source')==='official'?'official':'demo';
  if(action==='account'||action==='admin')return `${action}.html?source=${source}`;
  if(action==='recovery')return recoveryURL();
  const url=new URL(loginURL(),location.origin);
  if(action==='register')url.searchParams.set('mode','register');
  return url.pathname+url.search;
}
function refreshDestination(event){
  const link=event.target?.closest?.('a[data-account-destination]');
  if(link)link.href=destination(link.dataset.accountDestination);
}
// Page filters use replaceState without rebuilding the header. Resolve the
// current context before activation without replacing the focused anchor.
for(const event of ['pointerover','focusin','pointerdown','click','auxclick','contextmenu'])document.addEventListener(event,refreshDestination,true);
// A pending session is neither a signed-out visitor nor a signed-in account.
function accountLinks() {
  if (!session) return `<span class="account-pending" role="status"><span class="sr-only">${e(a('busy'))}</span></span>`;
  if (session.unavailable) return `<button type="button" class="site-account-link account-retry" data-retry-account aria-label="${e(a('retrySession'))}">${e(a('navRetry'))}</button>`;
  const recovery = isRecoverySession(session);
  const authenticated = session.authenticated && !recovery;
  const action = recovery ? 'recovery' : authenticated ? 'account' : 'login';
  const label = recovery ? 'resetTitle' : authenticated ? 'account' : 'login';
  const icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>';
  const primary = `<a class="site-account-link" data-account-destination="${action}" href="${e(destination(action))}">${icon}<span>${e(a(label))}</span></a>`;
  if (authenticated || recovery) return primary;
  return `<div class="site-account-actions">${primary}<span class="site-account-separator" aria-hidden="true">/</span><a class="site-account-link" data-account-destination="register" href="${e(destination('register'))}">${e(a('register'))}</a></div>`;
}
// Comparing innerHTML strings would replace focused links when the browser
// normalizes SVG markup. Rebuild only when the intended content changes.
const displayed = new WeakMap();
function updateSlot(slot, html) {
  if (displayed.get(slot) === html) return;
  slot.innerHTML = html;
  displayed.set(slot, html);
}
function render() {
  const links = accountLinks();
  const admin = session?.authenticated && !isRecoverySession(session) && session.user?.role === 'admin'
    ? `<a data-account-destination="admin" href="${e(destination('admin'))}">${e(a('admin'))}</a>` : '';
  for (const slot of document.querySelectorAll('[data-account-navigation]')) {
    updateSlot(slot, links);
  }
  for (const slot of document.querySelectorAll('[data-admin-navigation]')) {
    updateSlot(slot, admin);
  }
}
export function initAccountNavigation() {
  render();
  readAccountSession().then(render);
}
window.addEventListener('click', async event => {
  const retry = event.target?.closest?.('[data-retry-account]');
  if (!retry || request) return;
  const slot = retry.closest('[data-account-navigation]');
  session = null;
  render();
  await readAccountSession({refresh:true});
  render();
  if (slot?.isConnected && document.activeElement === document.body) {
    slot.querySelector('button,a')?.focus({preventScroll:true});
  }
});
window.addEventListener('pageshow',event=>{if(event.persisted)readAccountSession({refresh:true}).then(render);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')readAccountSession({refresh:true}).then(render);});
