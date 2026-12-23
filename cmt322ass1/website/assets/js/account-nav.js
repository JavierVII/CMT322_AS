window.addEventListener('mutialine:context',()=>render());
import {a} from './account-strings.js';
import {authRequest,loginURL,recoveryURL,isRecoverySession,sessionRevision,escapeHTML as e} from './auth-api.js';
let session=null,request=null;
window.addEventListener('mutialine:session-session',event=>{session=event.detail;render();});
window.addEventListener('mutialine:session-ended',()=>{session={authenticated:false};render();});
export async function readAccountSession({refresh=false}={}){if(session&&!refresh)return session;if(request)return request;const revision=sessionRevision();request=authRequest('/api/auth/session').then(result=>{if(revision===sessionRevision())session=result;return session||{authenticated:false};}).catch(error=>{if(revision===sessionRevision())session={authenticated:false,configured:false,unavailable:![401,403,409].includes(error?.status)};return session||{authenticated:false};}).finally(()=>{request=null;});return request;}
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
function render(){
  const recovery=isRecoverySession(session);
  const authenticated=!!session?.authenticated&&!recovery;
  const action=recovery?'recovery':authenticated?'account':'login';
  const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>';
  const primary=`<a class="site-account-link" data-account-destination="${action}" href="${e(destination(action))}">${icon}<span>${e(a(recovery?'resetTitle':authenticated?'account':'login'))}</span></a>`;
  const links=authenticated||recovery?primary:`<div class="site-account-actions">${primary}<span class="site-account-separator" aria-hidden="true">/</span><a class="site-account-link" data-account-destination="register" href="${e(destination('register'))}"><span>${e(a('register'))}</span></a></div>`;
  for(const slot of document.querySelectorAll('[data-account-navigation]'))slot.innerHTML=links;
  for(const slot of document.querySelectorAll('[data-admin-navigation]'))slot.innerHTML=authenticated&&session?.user?.role==='admin'?`<a data-account-destination="admin" href="${e(destination('admin'))}">${e(a('admin'))}</a>`:'';
}
export function initAccountNavigation(){if(!document.querySelector('link[data-account-nav-style]')){const link=document.createElement('link');link.rel='stylesheet';link.href='assets/css/account-nav.css';link.dataset.accountNavStyle='';document.head.append(link);}render();readAccountSession().then(render);}
window.addEventListener('pageshow',event=>{if(event.persisted)readAccountSession({refresh:true}).then(render);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')readAccountSession({refresh:true}).then(render);});
