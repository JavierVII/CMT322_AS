import {t,content,locale,setLocale,onLocaleChange,formatDate,languageNames,locales,localeSaveFailed} from './i18n.js';
import {getDataSource,withDataSource} from './navigation-context.js';
import {initAccountNavigation} from './account-nav.js';
export {t,content,locale,onLocaleChange,formatDate};
export const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pages={home:'index.html',announcements:'announcements.html',map:'map.html',directory:'directory.html',feedback:'feedback.html',track:'track.html'};
const pageURL=url=>withDataSource(url,getDataSource(location.search));
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
const revealTargets=new Set();
const revealObserver='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    entry.target.classList.remove('reference-reveal-pending');
    revealObserver.unobserve(entry.target);revealTargets.delete(entry.target);
  }
},{threshold:0,rootMargin:'0px 0px -32px 0px'}) : null;
// Adapt the reference's fadeInUp only to new, below-the-fold editorial sections.
// Visible content and task results never wait for animation to become usable.
export function revealReference(root=document){
  for(const node of revealTargets) if(!node.isConnected){revealObserver?.unobserve(node);revealTargets.delete(node);}
  if(motionPreference.matches||!revealObserver)return;
  for(const node of root.querySelectorAll('[data-reveal]')){
    if(node.getBoundingClientRect().top<window.innerHeight||node.contains(document.activeElement))continue;
    node.classList.add('reference-reveal','reference-reveal-pending');
    revealTargets.add(node);revealObserver.observe(node);
  }
}
motionPreference.addEventListener('change',()=>{
  if(!motionPreference.matches)return;
  for(const node of revealTargets){node.classList.remove('reference-reveal-pending');revealObserver?.unobserve(node);}
  revealTargets.clear();
});
let currentPage='home';
let menuOpen=false;
let menuOpener='menu-toggle';
let navOrigin=0;
let headerCollapsed=false;
let dialogState=null;
let footerContent=null;
const footerDisclosures=new Set();
const boundFooterDisclosures=new WeakSet();
function rememberFooterContent() {
  for(const item of document.querySelectorAll('#site-footer details[data-footer-disclosure]')) {
    if(item.open)footerDisclosures.add(item.dataset.footerDisclosure);
    else footerDisclosures.delete(item.dataset.footerDisclosure);
  }
  return document.activeElement?.closest('#site-footer')?document.activeElement.id:null;
}
function renderFooterContent(focusId=rememberFooterContent()) {
  const container=document.querySelector('#footer-page-notes');
  if(!container)return;
  container.innerHTML=footerContent?.()??'';
  for(const item of document.querySelectorAll('#site-footer details[data-footer-disclosure]')) {
    item.open=footerDisclosures.has(item.dataset.footerDisclosure);
    if(boundFooterDisclosures.has(item))continue;
    boundFooterDisclosures.add(item);
    item.addEventListener('toggle',()=>{
      if(!item.isConnected)return;
      if(item.open)footerDisclosures.add(item.dataset.footerDisclosure);
      else footerDisclosures.delete(item.dataset.footerDisclosure);
    });
  }
  if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
}
export function setFooterContent(renderer) {
  const focusId=rememberFooterContent();
  footerContent=renderer;
  renderFooterContent(focusId);
}
const languageSelect=(id)=>`<label class="locale-label" for="${id}"><span>${esc(t('common.language'))}</span><select id="${id}" data-locale aria-label="${esc(t('common.language'))}">${locales.map(code=>`<option value="${code}" ${locale()===code?'selected':''}>${languageNames[code]}</option>`).join('')}</select></label>`;
const languageShortNames={en:'EN',ms:'BM','zh-Hans':'简体','zh-Hant':'繁體'};
const languageBar=()=>`<div class="language-bar"><div class="container language-bar-inner"><div class="language-switcher" role="group" aria-label="${esc(t('common.language'))}">${locales.map(code=>`<button type="button" class="locale-button" id="top-locale-${code}" data-locale-code="${code}" lang="${code}" aria-label="${esc(languageNames[code])}" title="${esc(languageNames[code])}" aria-pressed="${locale()===code}">${languageShortNames[code]}</button>`).join('')}</div></div></div>`;
const brandMarkup=(variant='',dark=false)=>`<a class="brand ${variant}" href="${pageURL('index.html')}" aria-label="MutiaLine Hub — ${esc(t('nav.home'))}"><img class="brand-lockup" src="assets/brand-logo${dark?'':'-light'}.svg" width="236" height="68" alt="" aria-hidden="true"></a>`;
function measureHeader() {
  const header = document.querySelector('#site-header');
  // Use the actual content frame, including any space reserved for a native scrollbar.
  const frameWidth = header.querySelector('.language-bar-inner').getBoundingClientRect().width;
  header.style.setProperty('--frame-width', `${frameWidth}px`);
  navOrigin = currentPage === 'map' ? 0 : document.querySelector('#main').getBoundingClientRect().top + window.scrollY;
  header.style.setProperty('--nav-origin', `${navOrigin}px`);
}
function syncHeader() {
  const header=document.querySelector('#site-header');
  const wasCollapsed=headerCollapsed;
  const threshold = Math.max(80, navOrigin);
  // Keep form controls and compact layouts free of floating hit targets.
  const canFloat = window.innerWidth > 1024 && currentPage !== 'track' && currentPage !== 'feedback';
  if (!menuOpen) headerCollapsed = canFloat && window.scrollY > (wasCollapsed ? threshold - 16 : threshold);
  header.classList.toggle('is-scrolled',headerCollapsed);
  const collapsed=headerCollapsed&&!menuOpen;
  const masthead=header.querySelector('.masthead');
  const nav=header.querySelector('#main-nav');
  const orb=header.querySelector('#nav-orb');
  const previousFocus=document.activeElement;
  masthead.inert=collapsed||menuOpen;
  nav.inert=collapsed;
  orb.inert=!collapsed;
  orb.setAttribute('aria-hidden',String(!collapsed));
  if(collapsed&&!wasCollapsed&&(masthead.contains(previousFocus)||nav.contains(previousFocus)))orb.focus({preventScroll:true});
  if(!headerCollapsed&&previousFocus===orb)masthead.querySelector('.brand').focus({preventScroll:true});
  document.body.classList.toggle('menu-open',menuOpen);
  // Keep the underlying page out of the keyboard and accessibility focus order.
  for(const node of document.querySelectorAll('#main,#site-footer,.language-bar'))node.inert=menuOpen;
}
function setMenuOpen(open,triggerId) {
  if(open)menuOpener=triggerId||'menu-toggle';
  menuOpen=open;
  document.querySelector('#menu-toggle')?.setAttribute('aria-expanded',String(open));
  document.querySelector('#nav-orb')?.setAttribute('aria-expanded',String(open));
  document.querySelector('#main-nav')?.classList.toggle('is-open',open);
  document.querySelector('.nav-shell')?.classList.toggle('menu-is-open',open);
  syncHeader();
  if(open) {
    document.querySelector('.menu-scroll').scrollTop = 0;
    document.querySelector('[data-menu-close]')?.focus({preventScroll:true});
  }
  else {
    const target = headerCollapsed ? document.querySelector('#nav-orb')
      : document.getElementById(menuOpener === 'nav-orb' ? 'menu-toggle' : menuOpener);
    const visible=target&&!target.inert&&getComputedStyle(target).visibility!=='hidden'&&target.getClientRects().length;
    (visible?target:document.querySelector('.masthead .brand'))?.focus({preventScroll:true});
  }
}
function renderLayout() {
  const footerFocus=rememberFooterContent();
  const headerFocus=document.activeElement?.closest('#site-header')?document.activeElement:null;
  const headerFocusId=headerFocus?.id;
  document.documentElement.lang=locale();
  document.title=`${t('nav.'+currentPage)} · MutiaLine Hub`;
  document.querySelector('#site-header').innerHTML=`<a class="skip-link" href="#main">${esc(t('common.skip'))}</a>
    ${languageBar()}
    <div class="nav-shell container ${menuOpen?'menu-is-open':''}"><div class="masthead">${brandMarkup()}<button class="menu-toggle" id="menu-toggle" aria-controls="main-nav" aria-expanded="${menuOpen}" aria-label="${esc(t('common.menu'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 8h16M4 12h16M4 16h16"/></svg></button></div><nav id="main-nav" class="main-nav ${menuOpen?'is-open':''}" aria-label="${esc(t('common.portal'))}"><div class="menu-heading">${brandMarkup('',true)}<button type="button" class="menu-close" data-menu-close aria-label="${esc(t('common.closeMenu'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button></div><div class="menu-scroll"><div class="menu-language">${languageSelect('menu-locale')}</div><div class="nav-links">${Object.entries(pages).map(([key,url])=>`<a href="${pageURL(url)}" ${key===currentPage?'aria-current="page"':''}>${esc(t('nav.'+key))}</a>`).join('')}</div><div class="menu-bottom"><p>${esc(t('common.portal'))}</p><a class="text-link" href="${pageURL('feedback.html')}">${esc(t('nav.feedback'))}</a></div></div></nav></div>`;
  document.querySelector('#site-footer').innerHTML=`<div class="container footer-main"><div class="footer-intro">${brandMarkup('footer-brand')}<p>${esc(t('common.footer'))}</p><small>${esc(t('common.course'))}</small></div><nav class="footer-links" aria-label="${esc(t('common.portal'))}">${Object.entries(pages).map(([key,url])=>`<a href="${pageURL(url)}">${esc(t('nav.'+key))}</a>`).join('')}</nav><a class="back-top" href="#top" aria-label="${esc(t('common.backTop'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></a></div><div class="container footer-bottom"><span>${esc(t('common.footerNote'))}</span><span>${esc(t('common.malaysiaTime'))}</span><span class="visual-credit">${esc(t('common.visualCredit'))} <a href="https://laluanmutiara.mymrt.com.my/" target="_blank" rel="noopener noreferrer">MRT Mutiara Line</a></span></div>`;
  document.querySelector('#site-header').classList.add('orb-navigation');
  document.querySelector('.nav-shell').insertAdjacentHTML('afterbegin',`<button type="button" class="nav-orb" id="nav-orb" aria-controls="main-nav" aria-expanded="${menuOpen}" aria-label="${esc(t('common.menu'))}" title="${esc(t('common.menu'))}"><img src="assets/brand-logo-light.svg" width="236" height="68" alt="" aria-hidden="true"><span class="nav-orb-hint" aria-hidden="true"><i></i><i></i><i></i></span></button>`);
  document.querySelector('#site-header').insertAdjacentHTML('beforeend','<div class="nav-backdrop" data-menu-backdrop aria-hidden="true"></div>');
  const bottom=document.querySelector('#site-footer .footer-bottom');
  bottom.insertAdjacentHTML('beforeend','<span data-admin-navigation></span>');
  bottom.insertAdjacentHTML('beforebegin',`<section class="container footer-notes" aria-labelledby="footer-notes-title"><h2 class="sr-only" id="footer-notes-title">${esc(t('common.infoTitle'))}</h2><p class="footer-reminder">${esc(t('common.info.reminder'))}</p><details class="footer-details" data-footer-disclosure="about"><summary id="footer-info-summary">${esc(t('common.info.detailsTitle'))}</summary><div class="footer-notes-grid">${['services','maps','feedback'].map(key=>`<div><h3>${esc(t('common.info.'+key+'Title'))}</h3><p>${esc(t('common.info.'+key))}</p></div>`).join('')}</div></details><div id="footer-page-notes"></div></section>`);
  document.getElementById('footer-page-notes').insertAdjacentHTML('beforebegin',`<details class="footer-details footer-sources" data-footer-disclosure="official-sources"><summary id="footer-sources-summary">${esc(t('common.info.sourcesTitle'))}</summary><p>${esc(t('common.info.sourcesIntro'))}</p><ul class="footer-source-links"><li><a id="footer-official-notices" href="announcements.html?source=official">${esc(t('common.info.officialNotices'))}</a></li><li><a id="footer-official-map" href="map.html?source=official&amp;view=schematic">${esc(t('common.info.officialMap'))}</a></li><li><a id="footer-official-places" href="directory.html?source=official">${esc(t('common.info.officialPlaces'))}</a></li></ul></details>`);
  document.querySelector('.footer-sources').append(bottom.querySelector('.visual-credit'));
  renderFooterContent(footerFocus);
  const warning=document.querySelector('#locale-warning');
  warning.hidden=!localeSaveFailed();warning.textContent=localeSaveFailed()?t('common.localeFailure'):'';
  const languageRow=document.querySelector('.language-bar-inner');
  languageRow.insertAdjacentHTML('afterbegin','<div data-account-navigation></div>');
  document.querySelector('.menu-language').insertAdjacentHTML('afterend','<div class="menu-account-entry" data-account-navigation></div>');
  initAccountNavigation();
  measureHeader();syncHeader();
  if(menuOpen&&headerFocus){
    (headerFocusId?document.getElementById(headerFocusId):document.querySelector('[data-menu-close]'))?.focus({preventScroll:true});
  }
}
export function initLayout(page) {
  currentPage=page;
  renderLayout();
  onLocaleChange(renderLayout);
  document.addEventListener('mutialine:source',renderLayout);
  document.addEventListener('change',event=>{
    if (!event.target.matches('[data-locale]')) return;
    const {id,value}=event.target;
    setLocale(value);
    document.getElementById(id)?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const languageButton=event.target.closest('[data-locale-code]');
    if(languageButton){
      const {id,dataset}=languageButton;
      setLocale(dataset.localeCode);
      document.getElementById(id)?.focus({preventScroll:true});
    }else if(event.target.closest('#menu-toggle,#nav-orb'))setMenuOpen(!menuOpen,event.target.closest('button').id);
    else if(event.target.closest('[data-menu-close],[data-menu-backdrop]'))setMenuOpen(false);
  });
  document.addEventListener('keydown',event=>{
    if(!menuOpen||document.querySelector('dialog[open]'))return;
    if(event.key==='Escape'){setMenuOpen(false);return;}
    if(event.key!=='Tab')return;
    const targets=[...document.querySelector('#main-nav').querySelectorAll('a[href],button,select')].filter(node=>node.getClientRects().length);
    const first=targets[0],last=targets.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  window.addEventListener('scroll',syncHeader,{passive:true});
  window.addEventListener('resize',()=>{measureHeader();syncHeader();});
  bindDetailDialog();
}
function bindDetailDialog() {
  const dialog=document.querySelector('#detail-dialog');
  dialog.addEventListener('close',()=>{
    // close is queued. A rapid reopen must keep the newer record and its focus.
    if (dialog.open || !dialogState) return;
    const saved=dialogState;dialogState=null;
    const target=saved?.trigger;
    const fallback=document.querySelector('#announcement-list-title, #business-list-title, #main h1');
    const restored=target?.isConnected?target:(saved?.triggerId?document.getElementById(saved.triggerId):null);
    const visible=restored?.isConnected && !restored.closest('[inert], [hidden]') && restored.getClientRects().length && getComputedStyle(restored).visibility!=='hidden';
    if (window.scrollY !== saved.pageY) window.scrollTo({top:saved.pageY,behavior:'instant'});
    if (visible) restored.focus({preventScroll:true});
    if ((!visible || document.activeElement!==restored) && fallback) {
      fallback.setAttribute('tabindex','-1');
      fallback.focus({preventScroll:true});
    }
    // Linked details can open before their trigger is in view. In that case
    // reveal it on return, without moving an already visible list.
    const focused = document.activeElement;
    if (focused && (focused === restored || focused === fallback)) {
      const box = focused.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= window.innerHeight) {
        focused.scrollIntoView({block:'nearest',behavior:'instant'});
      }
    }
  });
  dialog.addEventListener('click',event=>{if(event.target.closest('[data-dialog-close]')) dialog.close();});
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab') return;
    const focusable=[...dialog.querySelectorAll('button,select,a[href],input,summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
    if(!focusable.length) return;
    const first=focusable[0],last=focusable.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  onLocaleChange(()=>{if(dialogState) renderDialog();});
}
function renderDialog(preservePosition = true) {
  if(!dialogState) return;
  const dialog=document.querySelector('#detail-dialog');
  const offset = preservePosition ? dialog.querySelector('.dialog-scroll')?.scrollTop ?? 0 : 0;
  const title=typeof dialogState.title==='function'?dialogState.title():dialogState.title;
  dialog.innerHTML=`<div class="dialog-toolbar">${languageSelect('dialog-locale')}<button class="dialog-close" data-dialog-close aria-label="${esc(t('common.close'))}"><span aria-hidden="true">×</span></button></div><div class="dialog-scroll" tabindex="0" role="region" aria-labelledby="dialog-title"><div class="dialog-content">${localeSaveFailed()?`<p class="notice notice-warning" role="status">${esc(t('common.localeFailure'))}</p>`:''}<h2 id="dialog-title">${esc(title)}</h2><div id="dialog-body"></div></div><div class="dialog-footer"><button class="button button-secondary" data-dialog-close>${esc(t('common.close'))}</button></div></div>`;
  const output=dialogState.render();
  const body=dialog.querySelector('#dialog-body');
  if(typeof output==='string') body.innerHTML=output;else if(output) body.append(output);
  dialog.querySelector('.dialog-scroll').scrollTop = offset;
}
export function openDialog({recordId,title,render,trigger}) {
  const dialog = document.querySelector('#detail-dialog');
  const refresh = dialog.open && dialogState?.recordId === recordId;
  const pageY = refresh ? dialogState.pageY : window.scrollY;
  const opener = refresh && dialogState.trigger?.isConnected ? dialogState.trigger : trigger;
  dialogState = {recordId,title,render,trigger:opener,triggerId:opener?.id,pageY};
  renderDialog(refresh);
  if (!dialog.open) dialog.showModal();
  if (!refresh) dialog.querySelector('.dialog-scroll').scrollTop = 0;
  dialog.querySelector('[data-dialog-close]').focus({preventScroll:true});
}
