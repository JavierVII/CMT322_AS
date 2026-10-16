import { initLayout, t, content, esc, formatDate, onLocaleChange, openDialog } from './common.js';
import { announcements, zones } from './data.js';

initLayout('announcements');
const main = document.getElementById('main');
const categories = ['all', 'roadClosure', 'progressUpdate', 'officialStatement'];
const sorted = [...announcements].sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt) || a.id.localeCompare(b.id));
let selectedCategory = 'all';
const requestedId = new URLSearchParams(location.search).get('announcement');
const requested = sorted.find(item => item.id === requestedId);
const unknownRequested = requestedId !== null && !requested;

main.innerHTML = `<div class="container"><header class="page-heading"><h1 data-info="info.announcementsTitle"></h1><p class="lead" data-info="info.announcementsLead"></p></header>${unknownRequested ? '<div class="notice notice-warning" role="status"><p data-info="info.unknownAnnouncement"></p></div>' : ''}<section class="listing-section" aria-labelledby="announcement-list-title"><div id="announcement-filters" class="filter-bar" role="group"></div><div class="section-heading list-heading"><h2 id="announcement-list-title" tabindex="-1" data-info="info.announcementList"></h2><p id="announcement-count" class="muted" role="status" aria-live="polite"></p></div><div id="announcement-list" class="announcement-list"></div><p class="muted time-note" data-info="info.localTime"></p></section></div>`;
const filters = document.getElementById('announcement-filters');
const list = document.getElementById('announcement-list');
filters.innerHTML = categories.map(category => `<button type="button" class="filter-button" data-category="${category}" aria-pressed="${category === selectedCategory}"></button>`).join('');

function zoneNames(item) {
  return item.zoneIds.map(id => content(zones.find(zone => zone.id === id)?.name) || id).join(' · ');
}

function cardBody(item) {
  return `<div class="card-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span><time datetime="${esc(item.publishAt)}">${esc(t('info.published'))} ${esc(formatDate(item.publishAt, false))}</time></div><h3 id="announcement-title-${item.id}" class="card-title">${esc(content(item.title))}</h3><p>${esc(content(item.summary))}</p><p class="card-place">${esc(zoneNames(item))}</p><p class="announcement-period">${esc(t('info.impactPeriod'))}: <time datetime="${esc(item.impactStartAt)}">${esc(formatDate(item.impactStartAt))}</time> – <time datetime="${esc(item.impactEndAt)}">${esc(formatDate(item.impactEndAt))}</time></p>`;
}

function renderList() {
  const visible = sorted.filter(item => selectedCategory === 'all' || item.category === selectedCategory);
  list.innerHTML = visible.length ? visible.map(item => `<article class="card announcement-card" data-announcement="${item.id}" aria-labelledby="announcement-title-${item.id}"><div class="card-body">${cardBody(item)}</div><div class="card-footer"><button type="button" id="announcement-open-${item.id}" class="text-link card-detail-button" data-open-announcement="${item.id}"></button></div></article>`).join('') : '<div class="empty-state panel"><h3 data-info="info.noAnnouncements"></h3><p data-info="info.noAnnouncementsHelp"></p></div>';
  refreshLanguage();
}

function refreshLanguage() {
  main.querySelectorAll('[data-info]').forEach(node => { node.textContent = t(node.dataset.info); });
  filters.setAttribute('aria-label', t('info.filterAnnouncements'));
  filters.querySelectorAll('button').forEach(button => {
    button.textContent = button.dataset.category === 'all' ? t('common.all') : t(`category.${button.dataset.category}`);
    button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory));
  });
  list.querySelectorAll('[data-announcement]').forEach(card => {
    const item = sorted.find(record => record.id === card.dataset.announcement);
    card.querySelector('.card-body').innerHTML = cardBody(item);
    const button = card.querySelector('button');
    button.innerHTML = `${esc(t('info.viewAnnouncement'))}<span class="sr-only">: ${esc(content(item.title))}</span>`;
  });
  const count = sorted.filter(item => selectedCategory === 'all' || item.category === selectedCategory).length;
  document.getElementById('announcement-count').textContent = t('info.results', { count });
}

function paragraphs(value) {
  const text = content(value);
  return String(text ?? '').split(/\n+/).filter(Boolean).map(line => `<p>${esc(line)}</p>`).join('');
}

function showAnnouncement(item, trigger) {
  openDialog({
    title: () => content(item.title),
    trigger,
    render: () => `<div class="card-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span></div><p class="muted">${esc(t('info.published'))}: <time datetime="${esc(item.publishAt)}">${esc(formatDate(item.publishAt))}</time></p><div class="notice notice-warning"><p>${esc(t('info.sampleDetail'))}</p></div><div class="detail-body">${paragraphs(item.body)}</div><section class="detail-section"><h3>${esc(t('info.impactPeriod'))}</h3><dl class="info-dl"><div><dt>${esc(t('info.impactStart'))}</dt><dd><time datetime="${esc(item.impactStartAt)}">${esc(formatDate(item.impactStartAt))}</time></dd></div><div><dt>${esc(t('info.impactEnd'))}</dt><dd><time datetime="${esc(item.impactEndAt)}">${esc(formatDate(item.impactEndAt))}</time></dd></div><div><dt>${esc(t('info.affectedAreas'))}</dt><dd>${esc(zoneNames(item))}</dd></div></dl><p class="muted">${esc(t('info.localTime'))}</p></section><section class="detail-section"><h3>${esc(t('info.roadAccess'))}</h3>${paragraphs(item.roadAccess)}<h3>${esc(t('info.pedestrianAccess'))}</h3>${paragraphs(item.pedestrianAccess)}<h3>${esc(t('info.businessAccess'))}</h3>${paragraphs(item.businessAccess)}</section><div class="detail-map-links">${item.zoneIds.map(id => `<a class="button button-secondary" href="map.html?zone=${encodeURIComponent(id)}">${esc(t('info.viewZone'))}: ${esc(content(zones.find(zone => zone.id === id)?.name) || id)}</a>`).join('')}</div>`
  });
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  selectedCategory = button.dataset.category;
  renderList();
});
list.addEventListener('click', event => {
  const button = event.target.closest('[data-open-announcement]');
  if (!button) return;
  const item = sorted.find(record => record.id === button.dataset.openAnnouncement);
  if (item) showAnnouncement(item, button);
});
renderList();
onLocaleChange(refreshLanguage);
if (requested) showAnnouncement(requested, document.getElementById(`announcement-open-${requested.id}`) || document.getElementById('announcement-list-title'));
