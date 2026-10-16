import {t,content,locale,setLocale,onLocaleChange,formatDate,languageNames,locales,localeSaveFailed} from './i18n.js';
export {t,content,locale,onLocaleChange,formatDate};
export const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pages={home:'index.html',announcements:'announcements.html',map:'map.html',directory:'directory.html',feedback:'feedback.html',track:'track.html'};
let currentPage='home';
let menuOpen=false;
let dialogState=null;
const languageSelect=(id)=>`<label class="locale-label" for="${id}"><span>${esc(t('common.language'))}</span><select id="${id}" data-locale aria-label="${esc(t('common.language'))}">${locales.map(code=>`<option value="${code}" ${locale()===code?'selected':''}>${languageNames[code]}</option>`).join('')}</select></label>`;
function renderLayout() {
  document.documentElement.lang=locale();
  document.title=`${t('nav.'+currentPage)} · MutiaLine Hub`;
  document.querySelector('#site-header').innerHTML=`<a class="skip-link" href="#main">${esc(t('common.skip'))}</a><div class="masthead container"><a class="brand" href="index.html" aria-label="MutiaLine Hub — ${esc(t('nav.home'))}"><span class="brand-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M9 7h22v22H9zM14 33l4-5m8 5-4-5M13 12h14v9H13z"/><path d="M15 25h1m8 0h1"/></svg></span><span><strong>MutiaLine<span> Hub</span></strong><small>${esc(t('common.portal'))}</small></span></a><div class="header-tools">${languageSelect('site-locale')}<button class="menu-toggle" id="menu-toggle" aria-controls="main-nav" aria-expanded="${menuOpen}"><span aria-hidden="true">☰</span> ${esc(t('common.menu'))}</button></div></div><nav id="main-nav" class="main-nav ${menuOpen?'is-open':''}" aria-label="${esc(t('common.portal'))}"><div class="container nav-links">${Object.entries(pages).map(([key,url])=>`<a href="${url}" ${key===currentPage?'aria-current="page"':''}>${esc(t('nav.'+key))}</a>`).join('')}</div></nav>`;
  document.querySelector('#site-footer').innerHTML=`<div class="container footer-main"><div><a href="index.html" class="footer-brand">MutiaLine Hub</a><p>${esc(t('common.footer'))}</p><small>${esc(t('common.course'))} · 2026/2027</small></div><div class="footer-links"><a href="feedback.html">${esc(t('nav.feedback'))}</a><a href="track.html">${esc(t('nav.track'))}</a><a href="#top">${esc(t('common.backTop'))}</a></div></div><div class="container footer-bottom"><span>${esc(t('common.footerNote'))}</span><span>${esc(t('common.malaysiaTime'))}</span></div>`;
  const demo=document.querySelector('#demo-banner');
  const expanded=demo.querySelector('details')?.open;
  demo.innerHTML=`<details class="container demo-disclosure" ${expanded?'open':''}><summary>${esc(t('common.demoSummary'))}</summary><p>${esc(t('common.demoText'))}</p></details>`;
  const warning=document.querySelector('#locale-warning');
  warning.hidden=!localeSaveFailed();warning.textContent=localeSaveFailed()?t('common.localeFailure'):'';
}
export function initLayout(page) {
  currentPage=page;
  renderLayout();
  onLocaleChange(renderLayout);
  document.addEventListener('change',event=>{if(event.target.matches('[data-locale]')){const id=event.target.id;setLocale(event.target.value);document.getElementById(id)?.focus();}});
  document.addEventListener('click',event=>{if(event.target.closest('#menu-toggle')){menuOpen=!menuOpen;const button=document.querySelector('#menu-toggle');button.setAttribute('aria-expanded',String(menuOpen));document.querySelector('#main-nav').classList.toggle('is-open',menuOpen);}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menuOpen&&!document.querySelector('dialog[open]')){menuOpen=false;document.querySelector('#main-nav').classList.remove('is-open');document.querySelector('#menu-toggle').setAttribute('aria-expanded','false');document.querySelector('#menu-toggle').focus();}});
  const dialog=document.querySelector('#detail-dialog');
  dialog.addEventListener('close',()=>{
    const saved=dialogState;dialogState=null;
    const target=saved?.trigger;
    const fallback=document.querySelector('#announcement-list-title, #business-list-title, #main h1');
    const restored=target?.isConnected?target:(saved?.triggerId?document.getElementById(saved.triggerId):null);
    if(restored) restored.focus();else if(fallback){fallback.setAttribute('tabindex','-1');fallback.focus();}
  });
  dialog.addEventListener('click',event=>{if(event.target.closest('[data-dialog-close]')) dialog.close();});
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab') return;
    const focusable=[...dialog.querySelectorAll('button,select,a[href],input,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
    if(!focusable.length) return;
    const first=focusable[0],last=focusable.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  onLocaleChange(()=>{if(dialogState) renderDialog();});
}
function renderDialog() {
  if(!dialogState) return;
  const dialog=document.querySelector('#detail-dialog');
  const title=typeof dialogState.title==='function'?dialogState.title():dialogState.title;
  dialog.innerHTML=`<div class="dialog-toolbar">${languageSelect('dialog-locale')}<button class="dialog-close" data-dialog-close aria-label="${esc(t('common.close'))}"><span aria-hidden="true">×</span></button></div><div class="dialog-content">${localeSaveFailed()?`<p class="notice notice-warning" role="status">${esc(t('common.localeFailure'))}</p>`:''}<h2 id="dialog-title">${esc(title)}</h2><div id="dialog-body"></div></div><div class="dialog-footer"><button class="button button-secondary" data-dialog-close>${esc(t('common.close'))}</button></div>`;
  const output=dialogState.render();
  const body=dialog.querySelector('#dialog-body');
  if(typeof output==='string') body.innerHTML=output;else if(output) body.append(output);
}
export function openDialog({title,render,trigger}) {
  dialogState={title,render,trigger,triggerId:trigger?.id};
  renderDialog();
  const dialog=document.querySelector('#detail-dialog');
  if(!dialog.open) dialog.showModal();
  dialog.querySelector('[data-dialog-close]').focus();
}
