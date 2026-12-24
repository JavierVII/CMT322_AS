import {detailURL,filterHelp,testLabel,snapshot} from './portal-context.js';
import { initLayout, t, content, esc, formatDate, onLocaleChange, openDialog, revealReference, locale } from './common.js';
import { announcements as officialAnnouncements } from './data.js';
import { communityAnnouncements, communityAnnouncementsAvailable, loadCommunityAnnouncements, onCommunityAnnouncements, announcementLoadMessage, announcementEmptyText, announcementUnavailableText, announcementStore } from './announcement-data.js';
import { locations } from './locations.js';
import { courseWords, initialSource, setSourceURL } from './source-controls.js';
import { stakeholderText } from './stakeholder-content.js';

initLayout('announcements');
const main = document.getElementById('main');
const categories = ['all', 'roadClosure', 'progressUpdate', 'officialStatement'];
let selectedCategory = new URLSearchParams(location.search).get('category');
if(!categories.includes(selectedCategory)) selectedCategory='all';
const query = new URLSearchParams(location.search);
const requestedId = query.get('announcement');
let source = initialSource(!query.has('source') && officialAnnouncements.some(item => item.id === requestedId) ? 'official' : 'demo');
const sorted = () => [...(source === 'demo' ? communityAnnouncements() : officialAnnouncements)].sort((a, b) => (Date.parse(b.publishAt) || 0) - (Date.parse(a.publishAt) || 0) || a.id.localeCompare(b.id));
let selectedStation = locations.some(place => place.id === query.get('station')) ? query.get('station') : 'all';
const matches = item => (selectedCategory === 'all' || item.category === selectedCategory) && (selectedStation === 'all' || item.stationIds.includes(selectedStation));
let pendingRequested = requestedId;
let activeAnnouncementId = null;
const expandedSourceNotes = new Set();
if (source === 'official' && !query.has('source')) setSourceURL(source);

main.innerHTML = `<div class="container"><header class="page-heading"><h1 data-info="info.announcementsTitle"></h1><p class="lead" data-info="info.announcementsLead"></p></header><div id="announcement-load-message"></div><div id="announcement-unknown" class="notice notice-warning" role="status" hidden><p data-info="info.unknownAnnouncement"></p></div><section class="listing-section reference-announcement-section" aria-labelledby="announcement-list-title" data-reveal><div class="reference-filter-rail"><p data-info="info.filterAnnouncements"></p><div id="announcement-filters" class="filter-bar" role="group"></div></div><div class="section-heading list-heading"><h2 id="announcement-list-title" tabindex="-1" data-info="info.announcementList"></h2><p id="announcement-count" class="muted" role="status" aria-live="polite"></p></div><div id="announcement-list" class="announcement-list"></div><p class="muted time-note" data-info="info.localTime"></p></section></div>`;
const filters = document.getElementById('announcement-filters');
const list = document.getElementById('announcement-list');
const stationFilter = document.createElement('div');
stationFilter.className = 'announcement-station-filter';
stationFilter.innerHTML = '<label for="announcement-station" data-info="info.filterStation"></label><div class="announcement-select-wrap"><select id="announcement-station"></select><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m6 9 6 6 6-6"/></svg></div>';
const filterControls = document.createElement('div');
filterControls.className = 'announcement-filter-controls';
filters.parentElement.before(filterControls);
filterControls.append(filters.parentElement, stationFilter);
const stationSelect = document.getElementById('announcement-station');
filters.innerHTML = categories.map(category => `<button type="button" class="filter-button" data-category="${category}" aria-pressed="${category === selectedCategory}"></button>`).join('');
const isDemo = item => item.sourceType === 'demo';
const publicationLabel = item => isDemo(item) ? courseWords().sourceDate : t('info.published');
const startLabel = item => t(isDemo(item) ? 'info.exampleStart' : 'info.impactStart');
const endLabel = item => t(isDemo(item) ? 'info.exampleEnd' : 'info.impactEnd');
const originBadge = item => isDemo(item) ? (testLabel(item,locale()) ? `<span class="badge">${testLabel(item,locale())}</span>` : '') : `<span class="sample-tag">${esc(t('info.officialSource'))}</span>`;

function dateHtml(value) {
  return value ? `<time datetime="${esc(value)}">${esc(formatDate(value, false))}</time>` : esc(t('info.notSpecified'));
}

function evidenceNote(item) {
  if (isDemo(item)) return `${snapshot(locale())} · ${courseWords().status}: ${t(`status.${item.currentStatus}`)}`;
  if (item.planningOnly) return t('info.planningOnly');
  return item.impactEndAt && item.impactEndAt < new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }) ? t('info.archivedWindow') : t('info.sourceWindowOnly');
}

function sourceLinks(item) {
  const words = stakeholderText(locale());
  return `<p>${esc(words.sourceNote)}</p><p>${esc(t('info.sourceSummary'))}</p><p>${esc(item.stationIds.length ? t('info.stationRelationOnly') : t('info.stationUnassigned'))}</p><ul>${item.sources.map(source => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)} ↗</a></li>`).join('')}</ul>`;
}

function sourceNotes(item) {
  if (isDemo(item)) return '';
  return `<details class="detail-source-note announcement-source" data-announcement-source="${esc(item.id)}" ${expandedSourceNotes.has(item.id) ? 'open' : ''}><summary>${esc(t('info.sources'))}</summary>${sourceLinks(item)}</details>`;
}

function rolesGuide() {
  const words = stakeholderText(locale());
  return `<section class="detail-section announcement-role-guide" aria-labelledby="announcement-role-title"><h3 id="announcement-role-title">${esc(words.rolesTitle)}</h3><dl class="info-dl">${['admin', 'team', 'contractor'].map(role => `<div><dt>${esc(words[role])}</dt><dd>${esc(words[`${role}Duty`])}</dd></div>`).join('')}</dl></section>`;
}

function detailActions(item) {
  const ids = isDemo(item) ? [item.stationId] : item.stationIds.length ? item.stationIds : [null];
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  return ids.map(id => {
    const station = id ? `${id} · ${content(locations.find(place => place.id === id)?.name) || id}` : '';
    const mapHref = isDemo(item)
      ? `map.html?source=demo&station=${encodeURIComponent(id)}&scenario=${encodeURIComponent(item.scenarioId)}&notice=${encodeURIComponent(item.id)}`
      : `map.html?source=official${id ? `&station=${encodeURIComponent(id)}` : ''}&impacts=1&notice=${encodeURIComponent(item.id)}#construction-content`;
    const mapLabel = isDemo(item) ? `${courseWords().zoom}: ${content(item.locationText)}` : id ? `${t('info.viewStation')}: ${station}` : t('info.viewImpactRecord');
    const feedbackLabel = t(isDemo(item) ? 'info.feedbackAccess' : 'info.submitFeedback');
    const feedbackHref = `feedback.html?source=${source}${id ? `&station=${encodeURIComponent(id)}` : ''}`;
    return `<div class="announcement-action-row" role="group" aria-label="${esc(station || t('info.viewImpactRecord'))}"><a class="button announcement-detail-map" href="${esc(mapHref)}"><span>${esc(mapLabel)}</span>${arrow}</a><a class="button button-secondary" href="${esc(feedbackHref)}" aria-label="${esc(`${feedbackLabel}${station ? ` · ${station}` : ''}`)}">${esc(feedbackLabel)}${ids.length > 1 ? ` · ${esc(id)}` : ''}</a></div>`;
  }).join('');
}

function summaryText(item) {
  if(!isDemo(item)||content(item.body)!==content(item.summary))return content(item.summary);
  return content(item.category==='officialStatement'?item.businessAccess:
    item.category==='roadClosure'?item.roadAccess:item.pedestrianAccess);
}
function leadWithAccess(item) {
  return isDemo(item) && item.category==='officialStatement' &&
    content(item.body)===content(item.summary) && Boolean(content(item.businessAccess));
}
function detailBody(item) {
  // Preserve authored wording while making shop access the first section.
  const lead = leadWithAccess(item)
    ? '<h4>'+esc(t('info.businessAccess'))+'</h4>'+paragraphs(item.businessAccess)
    : '';
  return lead+paragraphs(item.body);
}
function cardBody(item) {
  return `<div class="announcement-copy"><div class="announcement-row-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span>${originBadge(item)}${isDemo(item) ? `<span class="badge status-${esc(item.currentStatus)}">${esc(evidenceNote(item))}</span>` : ''}<span class="announcement-row-publication">${esc(publicationLabel(item))}: ${dateHtml(item.publishAt)}</span></div><h3 id="announcement-title-${item.id}" class="card-title">${esc(content(item.title))}</h3><p class="announcement-row-place"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg><span><span class="sr-only">${esc(t(isDemo(item) ? 'info.location' : 'info.affectedAreas'))}: </span>${esc(content(item.locationText))}</span></p><p class="reference-notice-summary">${esc(summaryText(item))}</p>${isDemo(item) ? '' : `<p class="announcement-row-evidence">${esc(evidenceNote(item))}</p>`}</div><section class="announcement-row-schedule" aria-labelledby="announcement-period-${esc(item.id)}"><h4 id="announcement-period-${esc(item.id)}">${esc(isDemo(item) ? courseWords().period : t('info.impactPeriod'))}</h4><dl class="announcement-row-dates"><div><dt>${esc(startLabel(item))}</dt><dd>${dateHtml(item.impactStartAt)}</dd></div><div><dt>${esc(endLabel(item))}</dt><dd>${dateHtml(item.impactEndAt)}</dd></div><div class="announcement-row-daily"><dt>${esc(isDemo(item) ? courseWords().dailyWindow : t('info.dailyWindow'))}</dt><dd>${esc(item.dailyWindow ? content(item.dailyWindow) : t('info.notSpecified'))}</dd></div></dl></section>`;
}

function renderList() {
  const visible = sorted().filter(matches);
  const available=source==='official'||communityAnnouncementsAvailable();
  list.innerHTML = visible.length ? visible.map(item => `<article class="card announcement-card" data-announcement="${item.id}" aria-labelledby="announcement-title-${item.id}"><div class="card-body">${cardBody(item)}</div><div class="card-footer"><button type="button" id="announcement-open-${item.id}" class="text-link card-detail-button" data-open-announcement="${item.id}"></button></div></article>`).join('') : available ? source==='demo'&&!communityAnnouncements().length ? '<div class="empty-state panel"><p data-announcement-empty></p></div>' : '<div class="empty-state panel"><h3 data-info="info.noAnnouncements"></h3><p data-info="info.noAnnouncementsHelp"></p></div>' : '';
  refreshLanguage();
}

function refreshLanguage() {
  main.querySelectorAll('[data-info]').forEach(node => { node.textContent = t(node.dataset.info); });
  main.querySelector('.page-heading .lead').textContent = source === 'demo' ? t('info.demoAnnouncementsLead') : t('info.announcementsLead');
  document.getElementById('announcement-list-title').textContent = source === 'demo' ? courseWords().announcements : t('info.announcementList');
  stationSelect.innerHTML = `<option value="all">${esc(t('info.allStations'))}</option>${locations.map(place => `<option value="${esc(place.id)}">${esc(place.id)} · ${esc(content(place.name))}</option>`).join('')}`;
  stationSelect.value = selectedStation;
  filters.setAttribute('aria-label', t('info.filterAnnouncements'));
  filters.querySelectorAll('button').forEach(button => {
    button.textContent = button.dataset.category === 'all' ? t('common.all') : t(`category.${button.dataset.category}`);
    button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory));
  });
  list.querySelectorAll('[data-announcement]').forEach(card => {
    const item = sorted().find(record => record.id === card.dataset.announcement);
    card.querySelector('.card-body').innerHTML = cardBody(item);
    const button = card.querySelector('[data-open-announcement]');
    button.innerHTML = `${esc(t('info.viewAnnouncement'))}<span class="sr-only">: ${esc(content(item.title))}</span>`;
  });
  filterHelp(list,filters,stationSelect,locale(),()=>{
    selectedCategory='all';
    detailURL('category',null);
    stationSelect.value='all';
    stationSelect.dispatchEvent(new Event('change'));
    stationSelect.focus();
  });
  const count = sorted().filter(matches).length;
  document.getElementById('announcement-count').textContent = source==='demo'&&!communityAnnouncementsAvailable() ? '' : locale()==='en'&&count===1?'1 announcement':t('info.results', { count });
  document.getElementById('announcement-load-message').innerHTML=source==='demo'?announcementLoadMessage(locale()):'';
  main.querySelector('[data-announcement-empty]')?.replaceChildren(document.createTextNode(announcementEmptyText(locale())));
  if(source==='demo')main.querySelector('[data-info="info.unknownAnnouncement"]').textContent=announcementUnavailableText(locale());
}

function paragraphs(value) {
  const text = value ? content(value) : t('info.accessUnverified');
  return String(text ?? '').split(/\n+/).filter(Boolean).map(line => `<p>${esc(line)}</p>`).join('');
}

function showAnnouncement(item, trigger) {
  activeAnnouncementId=item.id;
  detailURL('announcement',item.id);
  document.getElementById('announcement-unknown').hidden=true;
  openDialog({
    recordId: item.id,
    title: () => content(item.title),
    trigger,
    render: () => `<div class="announcement-detail-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span>${originBadge(item)}${isDemo(item) ? `<span class="badge status-${esc(item.currentStatus)}">${esc(evidenceNote(item))}</span>` : ''}<span class="announcement-publication">${esc(publicationLabel(item))}: ${dateHtml(item.publishAt)}</span></div>${isDemo(item) ? '' : `<p class="announcement-evidence">${esc(evidenceNote(item))}</p>`}
      <section class="announcement-detail-period" aria-labelledby="announcement-period-title"><h3 id="announcement-period-title">${esc(isDemo(item) ? courseWords().period : t('info.impactPeriod'))}</h3><dl class="announcement-detail-dates"><div><dt>${esc(startLabel(item))}</dt><dd>${dateHtml(item.impactStartAt)}</dd></div><div><dt>${esc(endLabel(item))}</dt><dd>${dateHtml(item.impactEndAt)}</dd></div><div><dt>${esc(isDemo(item) ? courseWords().dailyWindow : t('info.dailyWindow'))}</dt><dd>${esc(item.dailyWindow ? content(item.dailyWindow) : t('info.notSpecified'))}</dd></div></dl><p class="announcement-timezone">${esc(t('info.localTime'))}</p></section>
      <section class="announcement-detail-impact" aria-labelledby="announcement-impact-title"><h3 id="announcement-impact-title">${esc(t(isDemo(item) ? 'info.noticeArea' : 'info.affectedAreas'))}</h3><p class="announcement-impact-place">${esc(content(item.locationText))}</p><div class="announcement-impact-body">${detailBody(item)}</div><div class="detail-map-links announcement-detail-actions">${detailActions(item)}</div></section>
      <div class="announcement-detail-access"><section><h3>${esc(t('info.roadAccess'))}</h3>${paragraphs(item.roadAccess)}</section><section><h3>${esc(t('info.pedestrianAccess'))}</h3>${paragraphs(item.pedestrianAccess)}</section>${leadWithAccess(item)?'':'<section><h3>'+esc(t('info.businessAccess'))+'</h3>'+paragraphs(item.businessAccess)+'</section>'}</div>${rolesGuide()}${sourceNotes(item)}`
  });
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  selectedCategory = button.dataset.category;
  detailURL('category',selectedCategory==='all'?null:selectedCategory);
  renderList();
});
list.addEventListener('click', event => {
  const button = event.target.closest('[data-open-announcement]');
  if (!button) return;
  const item = sorted().find(record => record.id === button.dataset.openAnnouncement);
  if (item) showAnnouncement(item, button);
});
stationSelect.addEventListener('change', () => {
  selectedStation = stationSelect.value;
  const url = new URL(location.href);
  if (selectedStation === 'all') url.searchParams.delete('station');
  else url.searchParams.set('station', selectedStation);
  url.searchParams.delete('announcement');history.replaceState(null,'',url);window.dispatchEvent(new Event('mutialine:context'));
  renderList();
});
document.getElementById('detail-dialog').addEventListener('toggle', event => {
  const disclosure = event.target;
  const id = disclosure.dataset.announcementSource;
  if (!id || !disclosure.isConnected) return;
  if (disclosure.open) expandedSourceNotes.add(id);
  else expandedSourceNotes.delete(id);
}, true);
document.getElementById('detail-dialog').addEventListener('close',()=>{if(!document.getElementById('detail-dialog').open){activeAnnouncementId=null;detailURL('announcement',null);}});
renderList();
revealReference(main);
onLocaleChange(refreshLanguage);
function openRequestedAnnouncement(){
  if(!pendingRequested || (source==='demo'&&!['ready','local'].includes(announcementStore.snapshot().status)))return;
  const requested=sorted().find(item=>item.id===pendingRequested);
  document.getElementById('announcement-unknown').hidden=Boolean(requested);
  if(requested)showAnnouncement(requested,document.getElementById(`announcement-open-${requested.id}`)||document.getElementById('announcement-list-title'));
  else clearUnavailableAnnouncementLink();
  pendingRequested=null;
}
function clearUnavailableAnnouncementLink(){
  const url=new URL(location.href);url.searchParams.delete('announcement');history.replaceState(null,'',url);window.dispatchEvent(new Event('mutialine:context'));
}
function refreshOpenAnnouncement(){
  if(!activeAnnouncementId||!document.getElementById('detail-dialog').open||!['ready','local'].includes(announcementStore.snapshot().status))return;
  const item=sorted().find(record=>record.id===activeAnnouncementId);
  if(!item){
    document.getElementById('detail-dialog').close();
    activeAnnouncementId=null;
    document.getElementById('announcement-unknown').hidden=false;
    clearUnavailableAnnouncementLink();
    return;
  }
  const focus=document.activeElement?.id;
  showAnnouncement(item,document.getElementById(`announcement-open-${item.id}`)||document.getElementById('announcement-list-title'));
  if(focus)document.getElementById(focus)?.focus({preventScroll:true});
}
main.addEventListener('click',event=>{if(event.target.closest('[data-announcement-retry]'))loadCommunityAnnouncements({retry:true});});
onCommunityAnnouncements(()=>{if(source==='demo'){renderList();refreshOpenAnnouncement();openRequestedAnnouncement();}});
openRequestedAnnouncement();
if(source==='demo')loadCommunityAnnouncements();
