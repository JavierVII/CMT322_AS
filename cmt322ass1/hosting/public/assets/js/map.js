import { initLayout, t, content, esc, formatDate, onLocaleChange } from './common.js';
import { zones, businesses } from './data.js';
import { overviewSvg } from './map-diagram.js';
import { threeOverview, mountThreeOverview } from './map-three.js';

initLayout('map');
const requested = new URLSearchParams(location.search).get('zone');
let selected = zones.find(zone => zone.id === requested)?.id ?? zones[0].id;
const unknown = requested && !zones.some(zone => zone.id === requested);
const layers = { hoarding: true, detour: true, pedestrian: true };
const main = document.querySelector('#main');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let userPaused = false;
let inView = false;
let running = false;
let elapsed = 0;
let startedAt = 0;
let observer;
let viewMode = '2d';
let threeController;
const camera = {};
const selectedZone = () => zones.find(zone => zone.id === selected);
const replayIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7a8 8 0 1 1-1 9M5 3v5h5"/></svg>';
const playbackIcon = () => userPaused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';

function localMapSvg() {
  const zone = selectedZone();
  const linked = businesses.filter(business => business.zoneId === selected);
  // Preserve the PRD source geometry, including B01's exact pedestrian connection.
  const points = [zone.svg.hoarding, zone.svg.detour, zone.svg.pedestrian].flatMap(path => {
    const numbers = path.match(/-?\d+(?:\.\d+)?/g).map(Number);
    return numbers.reduce((pairs, value, index) => index % 2 ? pairs : [...pairs, [value, numbers[index + 1]]], []);
  });
  const left = Math.min(...points.map(point => point[0])) - 35;
  const top = Math.min(...points.map(point => point[1])) - 50;
  const labelX = Math.max(...points.map(point => point[0])) + 30;
  const right = labelX + 170;
  const bottom = Math.max(...points.map(point => point[1])) + 55;
  return `<svg id="impact-map" class="local-map-canvas" viewBox="${left} ${top} ${right-left} ${bottom-top}" role="img" aria-labelledby="local-map-title local-map-desc">
    <title id="local-map-title">${esc(content(zone.name))} — ${esc(t('map.layers'))}</title><desc id="local-map-desc">${esc(content(zone.vehicleAccess))} ${esc(content(zone.pedestrianAccess))}</desc>
    <defs><pattern id="hoarding-pattern" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#fff5bb"/><path d="M0 0V9" stroke="#c9a647" stroke-width="2"/></pattern><marker id="vehicle-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#0071a1"/></marker></defs>
    <g class="local-route-base" fill="none" stroke="#e2e5e6" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"><path d="${esc(zone.svg.detour)}"/><path d="${esc(zone.svg.pedestrian)}"/></g>
    <g id="layer-hoarding" ${layers.hoarding?'':'hidden'}><polygon points="${esc(zone.svg.hoarding)}" fill="url(#hoarding-pattern)" stroke="#9a7c26" stroke-width="1.5"/></g>
    <g id="layer-detour" ${layers.detour?'':'hidden'}><path d="${esc(zone.svg.detour)}" fill="none" stroke="#0071a1" stroke-width="5" stroke-dasharray="10 6" stroke-linejoin="round" marker-end="url(#vehicle-arrow)"/></g>
    <g id="layer-pedestrian" ${layers.pedestrian?'':'hidden'}><path d="${esc(zone.svg.pedestrian)}" fill="none" stroke="#0f6e56" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round" stroke-linejoin="round"/>
      ${linked.map(business=>`<g class="local-entrance" data-business="${esc(business.id)}"><path d="M${business.entrance.x+12} ${business.entrance.y-16}H${labelX-10}" fill="none" stroke="#596167" stroke-width="1" stroke-dasharray="3 4"/><path d="M0 0C-3-5-9-10-9-16a9 9 0 1 1 18 0C9-10 3-5 0 0Z" transform="translate(${business.entrance.x} ${business.entrance.y})" fill="#e92d1f"/><circle cx="${business.entrance.x}" cy="${business.entrance.y-16}" r="3" fill="white"/><foreignObject x="${labelX}" y="${business.entrance.y-31}" width="150" height="78"><div xmlns="http://www.w3.org/1999/xhtml" class="local-business-label"><strong>${esc(business.name)}</strong><span>${esc(business.id)}</span></div></foreignObject></g>`).join('')}
    </g>
    <g transform="translate(${zone.svg.x} ${zone.svg.y})"><circle r="25" fill="white" stroke="#ffe45d" stroke-width="6"/><text class="local-zone-code" text-anchor="middle" y="6">${zone.id}</text></g>
  </svg>`;
}

function renderDetails() {
  const zone = selectedZone();
  const linked = businesses.filter(business => business.zoneId === zone.id);
  document.querySelector('#map-selected-name').textContent = `${zone.id} · ${content(zone.name)}`;
  document.querySelector('#zone-details').innerHTML = `<div class="zone-detail-heading"><span class="zone-large-code" aria-hidden="true">${esc(zone.id)}</span><div><h2>${esc(content(zone.name))}</h2><span class="badge status-${esc(zone.status)}">${esc(t('status.'+zone.status))}</span></div></div>
    <div class="zone-detail-layout"><section class="local-map-section" aria-labelledby="local-layers-title"><div class="map-toolbar"><h3 id="local-layers-title">${esc(t('map.layers'))}</h3><div class="map-layer-controls">${[['hoarding','map.hoarding'],['detour','map.detour'],['pedestrian','map.walk']].map(([key,label])=>`<label><input type="checkbox" id="toggle-${key}" data-layer="${key}" ${layers[key]?'checked':''}><i class="layer-swatch ${key}" aria-hidden="true"></i><span>${esc(t(label))}</span></label>`).join('')}</div></div>${localMapSvg()}<p class="local-map-caption">${esc(t('map.localHelp'))}</p></section>
    <div class="zone-access"><p class="zone-description">${esc(content(zone.description))}</p><dl class="info-dl"><div class="zone-dates"><div><dt>${esc(t('common.impactPeriod'))}</dt><dd>${esc(formatDate(zone.impactStartAt))}<br>— ${esc(formatDate(zone.impactEndAt))}</dd></div><div><dt>${esc(t('map.completion'))}</dt><dd>${esc(formatDate(zone.expectedCompletionAt))}</dd></div></div><div><dt>${esc(t('common.vehicle'))}</dt><dd>${esc(content(zone.vehicleAccess))}</dd></div><div><dt>${esc(t('common.pedestrian'))}</dt><dd>${esc(content(zone.pedestrianAccess))}</dd></div><div><dt>${esc(t('map.businesses'))}</dt><dd>${linked.map(business=>`<p id="access-${esc(business.id)}" tabindex="-1"><strong>${esc(business.name)} (${esc(business.id)})</strong><br>${esc(content(business.accessNote))}</p>`).join('')}</dd></div></dl><a class="text-link" href="directory.html">${esc(t('map.directory'))}</a></div></div>`;
}

function stopClock() {
  if (running) elapsed += performance.now() - startedAt;
  running = false;
}
function syncMotion() {
  const shouldRun = viewMode === '2d' && inView && !document.hidden && !userPaused && !reducedMotion.matches;
  if (shouldRun && !running) { startedAt = performance.now(); running = true; }
  if (!shouldRun) stopClock();
  document.querySelector('.map-overview').classList.toggle('motion-paused', !shouldRun);
  const button = document.querySelector('#map-playback');
  button.disabled = reducedMotion.matches;
  button.setAttribute('aria-pressed', String(userPaused));
  button.innerHTML = playbackIcon() + `<span>${esc(t(reducedMotion.matches?'map.motionReduced':userPaused?'map.play':'map.pause'))}</span>`;
  document.querySelector('#map-replay').disabled = reducedMotion.matches;
}
function render() {
  const activeId = document.activeElement?.id;
  stopClock();
  observer?.disconnect();
  threeController?.dispose();
  threeController = undefined;
  main.innerHTML = `<div class="container map-page"><header class="map-page-heading"><h1>${esc(t('map.title'))}</h1><p class="lead">${esc(t('map.intro'))}</p></header>${unknown?`<p class="notice" role="status">${esc(t('map.unknown'))}</p>`:''}
    <div class="map-view-switch" role="group" aria-label="${esc(t('map.viewMode'))}"><button id="map-view-2d" type="button" data-map-view="2d" aria-pressed="${viewMode==='2d'}" aria-controls="map-2d-panel">${esc(t('map.view2d'))}</button><button id="map-view-3d" type="button" data-map-view="3d" aria-pressed="${viewMode==='3d'}" aria-controls="map-3d-panel">${esc(t('map.view3d'))}</button></div>
    <section class="map-overview motion-paused" aria-label="${esc(t('map.canvasLabel'))}" style="--diagram-phase:-${elapsed%12000}ms"><div class="map-overview-top"><p>${esc(t(viewMode==='2d'?'map.overviewHelp':'map.threeOverviewHelp'))}</p><div class="diagram-legend"><span><i class="legend-area" aria-hidden="true"></i>${esc(t('map.areaLegend'))}</span><span><i class="legend-selected" aria-hidden="true"></i>${esc(t('map.selectedLegend'))}</span>${viewMode==='2d'?`<span><i class="legend-business" aria-hidden="true"></i>${esc(t('map.businessLegend'))}</span>`:''}</div></div>
      <div id="map-2d-panel" ${viewMode==='2d'?'':'hidden'}><div class="diagram-desktop">${overviewSvg({zones,businesses,selected,t,content,esc,layers,mobile:false})}</div><div class="diagram-mobile">${overviewSvg({zones,businesses,selected,t,content,esc,layers,mobile:true})}</div></div>
      <div id="map-3d-panel" ${viewMode==='3d'?'':'hidden'}>${viewMode==='3d'?threeOverview({zones,businesses,selected,t,content,esc}):''}</div>
      <div class="map-overview-bottom"><div class="map-selection" aria-live="polite"><strong id="map-selected-name"></strong><a class="text-link" id="map-details-link" href="#zone-details">${esc(t('map.viewDetails'))}</a></div><div class="map-motion-controls" ${viewMode==='2d'?'':'hidden'}><button class="motion-button" id="map-playback" type="button"></button><button class="motion-button" id="map-replay" type="button">${replayIcon}<span>${esc(t('map.replay'))}</span></button></div></div>
      <p class="map-disclaimer">${esc(t('map.warning'))} ${esc(t(viewMode==='2d'?'map.motionHelp':'map.threeAuthority'))}</p>
    </section>
    <section class="zone-navigation" aria-labelledby="zone-list-title"><h2 id="zone-list-title">${esc(t('map.choose'))}</h2><div class="zone-list">${zones.map(zone=>`<button class="zone-choice" id="zone-${zone.id}" data-zone="${zone.id}" aria-controls="zone-details" aria-pressed="${zone.id===selected}" type="button"><span>${zone.id}</span><strong>${esc(content(zone.name))}</strong></button>`).join('')}</div></section>
    <section id="zone-details" tabindex="-1" aria-label="${esc(t('map.viewDetails'))}"></section></div>`;
  renderDetails(); syncMotion();
  if (viewMode === '3d') threeController = mountThreeOverview(document.querySelector('#map-three'), camera);
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries=>{inView = entries.some(entry=>entry.isIntersecting); syncMotion();}, {threshold:0.12});
    observer.observe(document.querySelector('.map-overview'));
  } else { inView=true; syncMotion(); }
  if (activeId) document.getElementById(activeId)?.focus({preventScroll:true});
}
function selectZone(id) {
  if (!zones.some(zone=>zone.id===id)) return;
  selected=id;
  document.querySelectorAll('[data-zone]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.zone===id)));
  threeController?.select(id);
  renderDetails();
}
main.addEventListener('click', event=>{
  const viewButton = event.target.closest('[data-map-view]');
  if (viewButton) { if (viewMode !== viewButton.dataset.mapView) { viewMode = viewButton.dataset.mapView; render(); } return; }
  if (event.target.closest('#map-playback')) {userPaused=!userPaused; syncMotion(); return;}
  if (event.target.closest('#map-replay')) {
    stopClock(); elapsed=0; userPaused=false;
    const diagram=document.querySelector('.map-overview');
    diagram.classList.add('motion-reset'); diagram.style.setProperty('--diagram-phase','0ms');
    void diagram.getBoundingClientRect(); diagram.classList.remove('motion-reset'); syncMotion(); return;
  }
  if (event.target.closest('#map-details-link')) {
    event.preventDefault(); const detail=document.querySelector('#zone-details');
    detail.focus({preventScroll:true}); detail.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'start'}); return;
  }
  const shop = event.target.closest('[data-three-business]');
  if (shop) {
    const business = businesses.find(business=>business.id===shop.dataset.threeBusiness);
    if (!business) return;
    selectZone(business.zoneId);
    const note = document.getElementById('access-'+business.id);
    note.focus({preventScroll:true});
    note.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'center'});
    return;
  }
  const target=event.target.closest('[data-zone]');
  if (target) selectZone(target.dataset.zone);
});
main.addEventListener('keydown', event=>{
  const target=event.target.closest('[data-zone]');
  if (!target) return;
  if (target.matches('.zone-marker')&&['Enter',' '].includes(event.key)) {event.preventDefault(); selectZone(target.dataset.zone); return;}
  const offset={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
  if (offset===undefined&&!['Home','End'].includes(event.key)) return;
  event.preventDefault();
  const index=zones.findIndex(zone=>zone.id===target.dataset.zone);
  const next=event.key==='Home'?0:event.key==='End'?zones.length-1:(index+offset+zones.length)%zones.length;
  const nextId=zones[next].id;
  selectZone(nextId);
  const scope=target.closest('svg')??target.closest('.zone-list')??target.closest('.map-three-markers');
  scope?.querySelector(`[data-zone="${nextId}"]`)?.focus({preventScroll:true});
});
main.addEventListener('change',event=>{
  if (!event.target.matches('[data-layer]')) return;
  const key=event.target.dataset.layer;
  layers[key]=event.target.checked;
  document.querySelector('#layer-'+key).toggleAttribute('hidden',!layers[key]);
});
document.addEventListener('visibilitychange',syncMotion);
reducedMotion.addEventListener('change',syncMotion);
render();
onLocaleChange(render);
