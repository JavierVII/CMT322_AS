import { initLayout, t, content, esc, onLocaleChange, openDialog } from './common.js';
import { businesses, zones } from './data.js';

initLayout('directory');
const main = document.getElementById('main');
const categories = ['all', 'food', 'retail', 'service'];
let selectedCategory = 'all';

main.innerHTML = `<div class="container"><header class="page-heading"><h1 data-info="info.directoryTitle"></h1><p class="lead" data-info="info.directoryLead"></p></header><p class="muted operating-note" data-info="info.operatingNote"></p><section class="listing-section" aria-labelledby="business-list-title"><div id="business-filters" class="filter-bar" role="group"></div><div class="section-heading list-heading"><h2 id="business-list-title" tabindex="-1" data-info="info.businessList"></h2><p id="business-count" class="muted" role="status" aria-live="polite"></p></div><div id="business-list" class="business-list"></div></section></div>`;
const filters = document.getElementById('business-filters');
const list = document.getElementById('business-list');
filters.innerHTML = categories.map(category => `<button type="button" class="filter-button" data-category="${category}" aria-pressed="${category === selectedCategory}"></button>`).join('');

function cardBody(item) {
  return `<div class="business-identity"><div class="card-meta"><span class="sample-tag">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span></div><h3 id="business-title-${item.id}" class="card-title">${esc(item.name)}</h3><p><span class="badge status-${esc(item.operatingStatus)}">${esc(t(`business.${item.operatingStatus}`))}</span></p><p class="muted">${esc(content(zones.find(zone => zone.id === item.zoneId)?.name) || item.zoneId)}</p></div><dl class="business-card-info"><div><dt>${esc(t('info.openingHours'))}</dt><dd>${esc(content(item.openingHours))}</dd></div><div><dt>${esc(t('info.temporaryAccess'))}</dt><dd>${esc(content(item.accessNote))}</dd></div></dl>`;
}

function refreshLanguage() {
  main.querySelectorAll('[data-info]').forEach(node => { node.textContent = t(node.dataset.info); });
  filters.setAttribute('aria-label', t('info.filterBusinesses'));
  filters.querySelectorAll('button').forEach(button => {
    button.textContent = button.dataset.category === 'all' ? t('common.all') : t(`category.${button.dataset.category}`);
    button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory));
  });
  list.querySelectorAll('[data-business]').forEach(card => {
    const item = businesses.find(record => record.id === card.dataset.business);
    card.querySelector('.card-body').innerHTML = cardBody(item);
    card.querySelector('button').innerHTML = `${esc(t('info.viewBusiness'))}<span class="sr-only">: ${esc(item.name)}</span>`;
  });
  const count = businesses.filter(item => selectedCategory === 'all' || item.category === selectedCategory).length;
  document.getElementById('business-count').textContent = t('info.businessResults', { count });
}

function renderList() {
  const visible = businesses.filter(item => selectedCategory === 'all' || item.category === selectedCategory);
  list.innerHTML = visible.length ? visible.map(item => `<article class="card business-card" data-business="${item.id}" aria-labelledby="business-title-${item.id}"><div class="card-body">${cardBody(item)}</div><div class="card-footer"><button type="button" id="business-open-${item.id}" class="text-link card-detail-button" data-open-business="${item.id}"></button></div></article>`).join('') : '<div class="empty-state panel"><h3 data-info="info.noBusinesses"></h3><p data-info="info.noBusinessesHelp"></p></div>';
  refreshLanguage();
}

function showBusiness(item, trigger) {
  const zone = zones.find(record => record.id === item.zoneId);
  openDialog({
    title: () => item.name,
    trigger,
    render: () => `<div class="card-meta"><span class="badge">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span></div><p><span class="badge status-${esc(item.operatingStatus)}">${esc(t(`business.${item.operatingStatus}`))}</span></p><p class="muted">${esc(t('info.operatingNote'))}</p><div class="notice notice-warning"><p>${esc(t('info.sampleDetail'))}</p></div><dl class="info-dl"><div><dt>${esc(t('info.openingHours'))}</dt><dd>${esc(content(item.openingHours))}</dd></div><div><dt>${esc(t('info.location'))}</dt><dd>${esc(content(item.locationDescription))}</dd></div><div><dt>${esc(t('info.constructionZone'))}</dt><dd>${esc(content(zone?.name) || item.zoneId)}</dd></div><div><dt>${esc(t('info.temporaryAccess'))}</dt><dd>${esc(content(item.accessNote))}</dd></div></dl><a class="button button-secondary" href="map.html?zone=${encodeURIComponent(item.zoneId)}">${esc(t('info.viewZone'))}</a>`
  });
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  selectedCategory = button.dataset.category;
  renderList();
});
list.addEventListener('click', event => {
  const button = event.target.closest('[data-open-business]');
  if (!button) return;
  const item = businesses.find(record => record.id === button.dataset.openBusiness);
  if (item) showBusiness(item, button);
});
renderList();
onLocaleChange(refreshLanguage);
