import {detailURL,filterHelp,testLabel,snapshot} from './portal-context.js';
import { initLayout, t, locale, content, esc, onLocaleChange, openDialog, revealReference } from './common.js';
import { businesses as officialBusinesses } from './data.js';
import { communityScenarios, loadCommunityScenarios, onCommunityScenarios, scenarioLoadMessage } from './scenario-data.js';
import { communityBusinesses, communityBusinessesAvailable, loadCommunityBusinesses, onCommunityBusinesses, businessLoadMessage, businessEmptyText, businessUnavailableText, businessStore } from './business-data.js';
import { locations } from './locations.js';
import { courseWords, initialSource, setSourceURL } from './source-controls.js';

initLayout('directory');
const main = document.getElementById('main');
const categories = ['all', 'food', 'retail', 'service'];
let selectedCategory = new URLSearchParams(location.search).get('category');
if(!categories.includes(selectedCategory)) selectedCategory='all';
const query = new URLSearchParams(location.search);
const requestedId = query.get('business');
const requestedStation = query.get('station');
let source = initialSource(!query.has('source') && officialBusinesses.some(item => item.id === requestedId) ? 'official' : 'demo');
const businesses = () => source === 'demo' ? communityBusinesses() : officialBusinesses;
let pendingRequested=requestedId;
let activeBusinessId=null;
const expandedBusinesses = new Set([communityBusinesses()[0]?.id, officialBusinesses[0]?.id]);
const expandedSourceNotes = new Set();

let selectedStation = locations.some(place => place.id === requestedStation) ? requestedStation : 'all';
if (source === 'official' && !query.has('source')) setSourceURL(source);
const isDemo = item => item.sourceType === 'demo';
const statusLabel = item => isDemo(item) ? courseWords()[['closed', 'temporarilyClosed'].includes(item.operatingStatus) ? 'closed' : 'open'] : t('info.statusUnverified');
const itemName = item => content(item.name);

main.innerHTML = `<div class="container"><header class="page-heading"><h1 data-info="info.directoryTitle"></h1><p class="lead" data-info="info.directoryLead"></p></header><section class="listing-section reference-business-section" aria-labelledby="business-list-title" data-reveal><div class="reference-business-intro"><div><h2 id="business-list-title" tabindex="-1" data-info="info.businessList"></h2><p class="operating-note" data-info="info.operatingNote"></p></div><img src="assets/images/ref-business-illustration.png" width="1024" height="296" loading="lazy" alt=""></div><div class="directory-filters"><div class="directory-filter-controls"><div id="business-filters" class="directory-category-filters" role="group"></div><div class="directory-station-filter"><label for="directory-station" data-info="info.filterStation"></label><div class="directory-select-wrap"><select id="directory-station" aria-controls="business-list"></select><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 9 6 6 6-6"/></svg></div></div></div><div class="section-heading list-heading directory-results"><p id="business-count" role="status" aria-live="polite" aria-atomic="true"></p><span class="sample-tag" data-info="info.verifiedPlace"></span></div></div><div id="business-load-message"></div><div id="business-list" class="business-list"></div></section></div>`;
const filters = document.getElementById('business-filters');
const list = document.getElementById('business-list');
const notice = document.createElement('div');
notice.id = 'business-unknown'; notice.hidden=true; notice.className='notice notice-warning';
notice.setAttribute('role','status'); notice.innerHTML='<p data-info="info.unknownBusiness"></p>'; main.querySelector('.page-heading').after(notice);
const stationSelect = document.getElementById('directory-station');
filters.innerHTML = categories.map(category => `<button type="button" class="directory-category-button" data-category="${category}" aria-controls="business-list" aria-pressed="${category === selectedCategory}"></button>`).join('');
const matches = item => (selectedCategory === 'all' || item.category === selectedCategory) && (selectedStation === 'all' || item.stationIds.includes(selectedStation));

function stationNames(item) {
  return item.stationIds.map(id => `${id} · ${content(locations.find(place => place.id === id)?.name) || id}`).join(' / ');
}

function summaryBody(item) {
  return `<span class="business-identity"><span class="business-title-line"><span id="business-title-${item.id}" class="card-title" role="heading" aria-level="3">${esc(itemName(item))}</span><span class="badge ${isDemo(item) ? `status-${esc(item.operatingStatus)}` : ''}">${esc(statusLabel(item))}</span></span><span class="business-meta-line"><span class="business-category">${esc(t(`category.${item.category}`))} ${testLabel(item,locale())}</span><span class="business-zone">${esc(stationNames(item))}</span></span></span><span class="reference-disclosure-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="16" cy="16" r="14"/><path d="m10 13 6 6 6-6"/></svg></span>`;
}

function cardBody(item, compact = false) {
  const hours = `<div class="business-hours"><dt>${esc(isDemo(item) ? courseWords().hours : t('info.openingHours'))}</dt><dd>${esc(item.openingHours ? content(item.openingHours) : t('info.hoursUnverified'))}</dd></div>`;
  const accessAction = compact ? `<div class="card-footer"><button type="button" id="business-open-${item.id}" class="text-link card-detail-button" data-open-business="${item.id}"></button></div>` : '';
  const access = `<div class="business-access"><dt>${esc(t('info.temporaryAccess'))}</dt><dd>${esc(item.accessNote ? content(item.accessNote) : t('info.entranceUnverified'))}${accessAction}</dd></div>`;
  const location = `<div class="business-location"><dt>${esc(t('info.location'))}</dt><dd>${esc(content(item.locationDescription))}</dd></div>`;
  return `<dl class="business-card-info">${compact ? access + hours + location : hours + access + location}</dl>`;
}

function accessBody(item) {
  const scenario = isDemo(item) ? communityScenarios().find(record => record.id === item.scenarioId) : null;
  if(isDemo(item)&&!scenario)return `<div class="business-detail-routes">${scenarioLoadMessage(locale())}</div>`;
  return `${isDemo(item)?scenarioLoadMessage(locale()):''}<div class="business-detail-routes"><section><h3>${esc(t('info.roadAccess'))}</h3><p>${esc(scenario?.vehicleAccess ? content(scenario.vehicleAccess) : t('info.accessUnverified'))}</p></section><section><h3>${esc(t('info.pedestrianAccess'))}</h3><p>${esc(scenario?.pedestrianAccess ? content(scenario.pedestrianAccess) : t('info.accessUnverified'))}</p></section></div>`;
}

function sourceNotes(item) {
  if (isDemo(item)) return '';
  return `<details class="detail-source-note" data-business-source="${esc(item.id)}" ${expandedSourceNotes.has(item.id) ? 'open' : ''}><summary>${esc(t('info.sources'))}</summary><p>${esc(t('info.stationRelationOnly'))}</p><ul>${item.sources.map(source => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)} ↗</a></li>`).join('')}</ul></details>`;
}

function feedbackLinks(item) {
  const places = [...new Set(item.stationIds)].map(id => locations.find(place => place.id === id)).filter(Boolean);
  return places.map(place => {
    const target = `${place.id} · ${content(place.name)}`;
    const label = t('info.feedbackAccess');
    return `<a class="button button-secondary" href="feedback.html?source=${source}&amp;station=${encodeURIComponent(place.id)}" aria-label="${esc(`${label} · ${target}`)}">${esc(label)}${places.length > 1 ? ` · ${esc(target)}` : ''}</a>`;
  }).join('');
}

function refreshLanguage() {
  main.querySelectorAll('[data-info]').forEach(node => { node.textContent = t(node.dataset.info); });
  main.querySelector('.page-heading .lead').textContent = source === 'demo' ? t('info.demoDirectoryLead') : t('info.directoryLead');
  document.getElementById('business-list-title').textContent = source === 'demo' ? courseWords().businesses : t('info.businessList');
  main.querySelector('.operating-note').textContent = source === 'demo' ? '' : t('info.operatingNote');
  main.querySelector('.operating-note').hidden = source === 'demo';
  main.querySelector('.list-heading .sample-tag').hidden = source === 'demo';
  const emptyHelp = main.querySelector('[data-info="info.noBusinessesHelp"]');
  if (emptyHelp && source === 'demo') emptyHelp.textContent = t('info.noAnnouncementsHelp');
  filters.setAttribute('aria-label', t('info.filterBusinesses'));
  stationSelect.innerHTML = `<option value="all">${esc(t('info.allStations'))}</option>${locations.map(place => `<option value="${esc(place.id)}">${esc(place.id)} · ${esc(content(place.name))}</option>`).join('')}`;
  stationSelect.value = selectedStation;
  filters.querySelectorAll('button').forEach(button => {
    button.textContent = button.dataset.category === 'all' ? t('common.all') : t(`category.${button.dataset.category}`);
    button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory));
  });
  list.querySelectorAll('[data-business]').forEach(card => {
    const item = businesses().find(record => record.id === card.dataset.business);
    card.querySelector('summary').innerHTML = summaryBody(item);
    card.querySelector('.card-body').innerHTML = cardBody(item, true);
    card.querySelector('[data-open-business]').innerHTML = `${esc(isDemo(item) ? courseWords().business : t('info.viewBusiness'))}<span class="sr-only">: ${esc(itemName(item))}</span>`;
  });
  filterHelp(list,filters,stationSelect,locale(),()=>{
    selectedCategory='all';
    detailURL('category',null);
    stationSelect.value='all';
    stationSelect.dispatchEvent(new Event('change'));
    stationSelect.focus();
  });
  const count = businesses().filter(matches).length;
  document.getElementById('business-count').textContent = source==='demo'&&!communityBusinessesAvailable()?'':locale()==='en'&&count===1?'1 place':t('info.businessResults', { count });
  document.getElementById('business-load-message').innerHTML=source==='demo'?businessLoadMessage(locale()):'';
  main.querySelector('[data-business-empty]')?.replaceChildren(document.createTextNode(businessEmptyText(locale())));
  if(source==='demo')main.querySelector('[data-info="info.unknownBusiness"]').textContent=businessUnavailableText(locale());
}

function renderList() {
  const visible = businesses().filter(matches);
  list.innerHTML = visible.length ? visible.map(item => `<article class="business-card" data-business="${item.id}" aria-labelledby="business-title-${item.id}"><details class="business-disclosure" ${expandedBusinesses.has(item.id) ? 'open' : ''}><summary id="business-summary-${item.id}">${summaryBody(item)}</summary><div class="business-disclosure-content"><div class="card-body">${cardBody(item, true)}</div></div></details></article>`).join('') : source==='demo'&&!communityBusinessesAvailable()?'':source==='demo'&&!businesses().length?'<div class="empty-state panel"><h3 data-business-empty></h3></div>':'<div class="empty-state panel"><h3 data-info="info.noBusinesses"></h3><p data-info="info.noBusinessesHelp"></p></div>';
  list.querySelectorAll('.business-disclosure').forEach(disclosure => disclosure.addEventListener('toggle', () => {
    const id = disclosure.closest('[data-business]').dataset.business;
    if (disclosure.open) expandedBusinesses.add(id);
    else expandedBusinesses.delete(id);
  }));
  refreshLanguage();
}

function showBusiness(item, trigger) {
  activeBusinessId=item.id;
  detailURL('business',item.id);
  document.getElementById('business-unknown').hidden=true;
  openDialog({
    recordId: item.id,
    title: () => itemName(item),
    trigger,
    render: () => `<div class="business-detail-meta"><span>${esc(t(`category.${item.category}`))} ${testLabel(item,locale())}</span><span class="badge ${isDemo(item) ? `status-${esc(item.operatingStatus)}` : ''}">${esc(statusLabel(item))}</span>${isDemo(item) ? '' : `<span class="sample-tag">${esc(t('info.verifiedPlace'))}</span>`}</div>
      <dl class="business-detail-facts"><div><dt>${esc(isDemo(item) ? courseWords().hours : t('info.openingHours'))}</dt><dd>${esc(item.openingHours ? content(item.openingHours) : t('info.hoursUnverified'))}</dd></div><div><dt>${esc(t(isDemo(item) ? 'info.stationContext' : 'info.nearbyStation'))}</dt><dd>${esc(stationNames(item))}</dd></div></dl>
      <section class="business-detail-entrance" aria-labelledby="business-entrance-title"><h3 id="business-entrance-title">${esc(t('info.temporaryAccess'))}</h3><p>${esc(item.accessNote ? content(item.accessNote) : t('info.entranceUnverified'))}</p><dl class="business-detail-location"><dt>${esc(t('info.location'))}</dt><dd>${esc(content(item.locationDescription))}</dd></dl>
      <div class="detail-map-links business-detail-actions">${isDemo(item) ? `<a class="button business-detail-map" href="map.html?source=demo&amp;station=${encodeURIComponent(item.stationId)}&amp;scenario=${encodeURIComponent(item.scenarioId)}&amp;business=${encodeURIComponent(item.id)}"><span>${esc(courseWords().entrance)} · ${esc(courseWords().zoom)}</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>` : item.stationIds.map(id => `<a class="button business-detail-map" href="map.html?source=official&amp;station=${encodeURIComponent(id)}&amp;impacts=1"><span>${esc(t('info.viewStation'))}: ${esc(id)}</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`).join('')}${feedbackLinks(item)}</div></section>
      ${accessBody(item)}${sourceNotes(item)}`
  });
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  selectedCategory = button.dataset.category;
  detailURL('category',selectedCategory==='all'?null:selectedCategory);
  renderList();
});
stationSelect.addEventListener('change', () => {
  selectedStation = stationSelect.value;
  const url = new URL(location.href);
  if (selectedStation === 'all') url.searchParams.delete('station');
  else url.searchParams.set('station', selectedStation);
  url.searchParams.delete('business');history.replaceState(null,'',url);window.dispatchEvent(new Event('mutialine:context'));
  renderList();
});
list.addEventListener('click', event => {
  const button = event.target.closest('[data-open-business]');
  if (!button) return;
  const item = businesses().find(record => record.id === button.dataset.openBusiness);
  if (item) showBusiness(item, button);
});
document.getElementById('detail-dialog').addEventListener('toggle', event => {
  const disclosure = event.target;
  const id = disclosure.dataset.businessSource;
  if (!id || !disclosure.isConnected) return;
  if (disclosure.open) expandedSourceNotes.add(id);
  else expandedSourceNotes.delete(id);
}, true);
renderList();
revealReference(main);
onLocaleChange(refreshLanguage);
function clearUnavailableBusinessLink(){
 const url=new URL(location.href);url.searchParams.delete('business');history.replaceState(null,'',url);window.dispatchEvent(new Event('mutialine:context'));
}
function openRequestedBusiness(){
 if(!pendingRequested||(source==='demo'&&!['ready','local'].includes(businessStore.snapshot().status)))return;
 const item=businesses().find(record=>record.id===pendingRequested);
 document.getElementById('business-unknown').hidden=Boolean(item);
 if(item){expandedBusinesses.add(item.id);showBusiness(item,document.getElementById('business-summary-'+item.id)||document.getElementById('business-list-title'));}
 else clearUnavailableBusinessLink();
 pendingRequested=null;
}
function refreshOpenBusiness(){
 if(!activeBusinessId||!document.getElementById('detail-dialog').open||!['ready','local'].includes(businessStore.snapshot().status))return;
 const item=businesses().find(record=>record.id===activeBusinessId);
 if(!item){document.getElementById('detail-dialog').close();activeBusinessId=null;document.getElementById('business-unknown').hidden=false;clearUnavailableBusinessLink();return;}
 const focus=document.activeElement?.id;
 showBusiness(item,document.getElementById('business-summary-'+item.id)||document.getElementById('business-list-title'));
 if(focus)document.getElementById(focus)?.focus({preventScroll:true});
}
document.getElementById('detail-dialog').addEventListener('close',()=>{if(!document.getElementById('detail-dialog').open){activeBusinessId=null;detailURL('business',null);}});
main.addEventListener('click',event=>{if(event.target.closest('[data-business-retry]'))loadCommunityBusinesses({retry:true});});
onCommunityBusinesses(()=>{if(source==='demo'){renderList();refreshOpenBusiness();openRequestedBusiness();}});
openRequestedBusiness();
if(source==='demo')loadCommunityBusinesses();

// Construction updates refresh only the scenario context in an open business
// detail. The business's own hours, status and entrance note remain independent.
onCommunityScenarios(()=>{
 if(source!=='demo'||!activeBusinessId||!document.getElementById('detail-dialog').open)return;
 const item=businesses().find(record=>record.id===activeBusinessId);if(!item)return;
 const focus=document.activeElement?.id;
 showBusiness(item,document.getElementById('business-summary-'+item.id)||document.getElementById('business-list-title'));
 if(focus)document.getElementById(focus)?.focus({preventScroll:true});
});
document.getElementById('detail-dialog').addEventListener('click',event=>{if(event.target.closest('[data-scenario-retry]'))loadCommunityScenarios({retry:true});});

if(source==='demo')loadCommunityScenarios();
