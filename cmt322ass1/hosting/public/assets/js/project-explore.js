import {content, esc, locale} from './common.js';
import {stations} from './route-data.js';
import {routeDiagram} from './route-diagram.js';
import {routeStrings} from './route-strings.js';
import {withDataSource} from './navigation-context.js';
import {projectExploreContent, projectPlaces} from './project-explore-content.js';

const images = {
  S03: 'project-airport.jpg', S05: 'project-fiz.jpg', S13: 'project-usm-campus.png',
  S20: 'project-george-town.jpg', S31: 'project-penang-sentral.jpg'
};
const words = () => projectExploreContent[locale()] || projectExploreContent.en;
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const mapLink = (source, station, view = 'schematic') => withDataSource('map.html', source, {view,station});

function stationSummary(source, selected) {
  const w = words(), station = stations.find(item => item.id === selected);
  const place = projectPlaces.find(item => item.stationId === selected);
  return `<div class="project-selected-name"><span class="project-station-code">${esc(station.id)}</span><div><h3>${esc(station.name)}</h3><p>${esc(station.provisional ? w.legend.provisional : w.stationContext)}</p></div></div>
    <div class="project-selected-nearby"><h4>${esc(w.nearbyPlaces)}</h4><p>${station.nearby.length ? station.nearby.map(esc).join(' · ') : esc(w.nearbyUnavailable)}</p></div>
    <div class="project-selected-actions"><a id="project-selected-map" class="text-link" href="${mapLink(source,selected)}">${esc(w.stationMapAction)}${arrow}</a>${place ? `<a class="text-link" id="project-selected-place" href="#project-place-${selected}" data-place-target="${selected}">${esc(w.viewPlaces)}${arrow}</a>` : ''}</div>`;
}

export function projectRouteOverview({source, state}) {
  const w = words(), r = routeStrings[locale()] || routeStrings.en;
  return `<section class="project-line" aria-labelledby="project-line-title">
    <div class="project-module-heading"><h2 id="project-line-title">${esc(w.overviewTitle)}</h2><p>${esc(w.introduction)}</p></div>
    <div class="project-line-toolbar"><p class="project-route-count">${esc(w.routeCount)}</p><label for="project-station-select">${esc(w.selectStation)}<select id="project-station-select">${stations.map(station => `<option value="${station.id}" ${station.id===state.selected?'selected':''}>${station.id} · ${esc(station.name)}${station.provisional?' *':''}</option>`).join('')}</select></label></div>
    <div class="project-route-legend">${Object.entries(w.legend).map(([key,label]) => `<span><i class="project-key project-key-${key}" aria-hidden="true"></i>${esc(label)}</span>`).join('')}</div>
    <div class="project-line-canvas">${routeDiagram({selected:state.selected,strings:r,showPlaces:true})}${routeDiagram({selected:state.selected,strings:r,mobile:true,showPlaces:false})}</div>
    <div class="project-line-bottom"><p>${esc(w.routeNote)}</p><button type="button" id="project-route-replay">${esc(w.replay)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 7M19 3v5h-5"/></svg></button></div>
    <div class="project-station-summary" id="project-station-summary" aria-live="polite">${stationSummary(source,state.selected)}</div>
  </section>`;
}

export function projectPlacesOverview({source}) {
  const w = words();
  return `<section class="project-places" aria-labelledby="project-places-title"><div class="project-module-heading"><h2 id="project-places-title">${esc(w.placesTitle)}</h2><p>${esc(w.placesIntro)}</p></div><div class="project-place-list">${projectPlaces.map(place => `<article class="project-place" id="project-place-${place.stationId}" data-place-article="${place.stationId}" aria-labelledby="project-place-title-${place.stationId}" tabindex="-1">
    <figure><img src="assets/images/${images[place.stationId]}" width="1024" height="768" alt="${esc(content(place.caption))}" loading="lazy" decoding="async"><figcaption>${esc(content(place.caption))}</figcaption></figure>
    <div class="project-place-copy"><h3 id="project-place-title-${place.stationId}">${esc(content(place.title))}</h3><p>${esc(content(place.description))}</p><a id="project-place-map-${place.stationId}" class="text-link" href="${mapLink(source,place.stationId,'streets')}">${esc(w.placeMapAction)}${arrow}</a></div>
  </article>`).join('')}</div></section>`;
}

export function mountProjectExplore({root, source, state}) {
  const line = root.querySelector('.project-line');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = root.querySelector('#project-route-replay');
  const places = [...root.querySelectorAll('[data-place-article]')];
  const revealed = state.revealedPlaces;
  function revealPlace(article, animate = true) {
    if(!article)return;
    const id=article.dataset.placeArticle;
    if(!revealed.has(id)&&animate&&!motion.matches)article.classList.add('is-entering');
    if(!animate||motion.matches)article.classList.remove('is-entering');
    revealed.add(id);
    placeObserver?.unobserve(article);
  }
  const placeObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry=>{if(entry.isIntersecting)revealPlace(entry.target);});
  },{threshold:.12}) : null;
  places.forEach(article=>{if(!revealed.has(article.dataset.placeArticle))placeObserver?.observe(article);});
  let frame;
  function selectStation(id) {
    if(!stations.some(item => item.id === id))return;
    state.selected = id;
    root.querySelectorAll('[data-station]').forEach(node => node.setAttribute('aria-pressed',String(node.dataset.station===id)));
    root.querySelector('#project-station-select').value=id;
    root.querySelector('#project-station-summary').innerHTML=stationSummary(source,id);
  }
  function startMotion() {
    if(motion.matches)return;
    state.played=true;
    line.classList.remove('is-tracing');
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(() => { void line.offsetWidth; line.classList.add('is-tracing'); });
  }
  function syncMotion() {
    replay.disabled=motion.matches;
    if(motion.matches)line.classList.remove('is-tracing');
    if(motion.matches)places.forEach(article=>revealPlace(article,false));
    root.classList.toggle('is-motion-paused',document.hidden);
    line.classList.toggle('is-motion-paused',document.hidden);
  }
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    const entry=entries[0];
    line.classList.toggle('is-outside-view',!entry.isIntersecting);
    if(entry.isIntersecting&&!state.played)startMotion();
  },{threshold:.12}) : null;
  observer?.observe(line);
  function onClick(event) {
    const station=event.target.closest('[data-station]');
    if(station){selectStation(station.dataset.station);return;}
    const link=event.target.closest('[data-place-target]');
    if(link)revealPlace(root.querySelector(`#project-place-${link.dataset.placeTarget}`),false);
    if(event.target.closest('#project-route-replay'))startMotion();
  }
  function onKey(event) {
    const station=event.target.closest('[data-station]');
    if(station && ['Enter',' '].includes(event.key)){event.preventDefault();selectStation(station.dataset.station);}
  }
  const onChange = event => {if(event.target.id==='project-station-select')selectStation(event.target.value);};
  const onFocus = event => revealPlace(event.target.closest('[data-place-article]'),false);
  root.addEventListener('click',onClick);
  root.addEventListener('keydown',onKey);
  root.addEventListener('change',onChange);
  root.addEventListener('focusin',onFocus);
  motion.addEventListener('change',syncMotion);
  document.addEventListener('visibilitychange',syncMotion);
  syncMotion();
  return () => {
    observer?.disconnect();placeObserver?.disconnect();cancelAnimationFrame(frame);
    root.removeEventListener('click',onClick);root.removeEventListener('keydown',onKey);root.removeEventListener('change',onChange);
    root.removeEventListener('focusin',onFocus);
    motion.removeEventListener('change',syncMotion);document.removeEventListener('visibilitychange',syncMotion);
  };
}
