import {testLabel} from './portal-context.js';
import {snapshot} from './portal-context.js';
import { initLayout, content, esc, locale, onLocaleChange, setFooterContent, t } from './common.js';
import { stations } from './route-data.js';
import { routeStrings } from './route-strings.js';
import { routeDiagram } from './route-diagram.js';
import { mountGeographic } from './route-geographic.js';
import { geographicStations, geographicSources } from './route-geography.js';
import { impacts } from './data.js';
import { impactStrings } from './impact-strings.js';
import { mountConstructionImpact, filterImpacts } from './construction-impact.js';
import { communityScenarios, scenarioReferences, scenarioReferenceForStation, loadCommunityScenarios, onCommunityScenarios, scenarioLoadMessage } from './scenario-data.js';
import { communityBusinesses, loadCommunityBusinesses, onCommunityBusinesses, businessLoadMessage, businessUnavailableText, businessStore } from './business-data.js';
import { communityAnnouncements, communityAnnouncementsAvailable, announcementsForStation, loadCommunityAnnouncements, onCommunityAnnouncements, announcementLoadMessage, announcementUnavailableText, announcementStore } from './announcement-data.js';
import { impactOverlay } from './impact-overlay.js';
import { coursePanel, courseRoadBasis, scenarioChoices } from './course-panel.js';
import { courseWords, initialSource, setSourceURL } from './source-controls.js';
import { createBusinessPreview } from './business-preview.js';

initLayout('map');
const main=document.querySelector('#main'), params=new URLSearchParams(location.search);
const legacyLink=params.has('zone');
const impactState={visible:params.get('impacts')!=='0',type:'all',onlySelected:false,expanded:new Set(impacts.some(i=>i.id===params.get('notice'))?[params.get('notice')]:[])};
let source=initialSource(impacts.some(i=>i.id===params.get('notice'))?'official':'demo');
let announcementLocationPending=source==='demo'?params.get('notice'):null;
let linkedAnnouncementId=announcementLocationPending;
let announcementUnavailable=false;
let detachedAnnouncement=false;
const supportedViews=['schematic','streets'];
let view=supportedViews.includes(params.get('view'))?params.get('view'):'streets';
let linkedBusinessId=source==='demo'?params.get('business'):null;
let businessLocationPending=linkedBusinessId;
let businessUnavailable=false;
let selectedEntranceId=null;
let selected=stations.find(s=>s.id===params.get('station'))?.id??communityBusinesses().find(b=>b.id===params.get('business'))?.stationId??scenarioReferences.find(s=>s.id===params.get('scenario'))?.stationId??'S19';
let selectedBusiness=communityBusinesses().find(b=>b.id===params.get('business')&&b.stationId===selected)?.id??null;
const layers={hoarding:params.get('hoarding')!=='0',detour:params.get('detour')!=='0',pedestrian:params.get('pedestrian')!=='0'};
let mapStatus='loading';
let fitOnMapReady=false;
const disclosureOpen={guide:false};
let showPlaces=true, userPaused=false, visible=true, construction, geographic, observer;
const camera={}, motion=matchMedia('(prefers-reduced-motion: reduce)');
let pendingBusinessPreview=null;
const businessPreview=createBusinessPreview({getRecords:communityBusinesses,getLanguage:locale,getSource:()=>source,getFallbackFocus:()=>main.querySelector('#geographic-map canvas')||main.querySelector('#station-select')});
const focusSelectedOnLoad = params.has('station') && !params.has('business') && !params.has('scenario');
const str=()=>routeStrings[locale()]??routeStrings.en;
const info=()=>impactStrings[locale()]??impactStrings.en;
const impactVisible=()=>impactState.visible&&(source!=='demo'||!linkedAnnouncementId||communityAnnouncements().some(item=>item.id===linkedAnnouncementId));
const informationIds=()=>impactVisible()?(source==='demo'?scenarioReferences.map(s=>s.stationId):[...new Set(filterImpacts({...impactState,stationId:selected}).flatMap(item=>item.stationIds))]):[];
const overlay=()=>{const collection=impactOverlay({source,stationId:selected,visible:impactVisible(),layers,businesses:communityBusinesses(),scenarios:communityScenarios(),language:locale()});return {...collection,features:collection.features.map(feature=>({...feature,properties:{...feature.properties,selected:feature.properties.businessId===selectedBusiness,testRecord:!!testLabel(communityBusinesses().find(item=>item.id===feature.properties.businessId)||{},locale())}}))};};
const announcementStatus=()=>source==='demo'?announcementLoadMessage(locale())+(announcementUnavailable?`<p class="notice notice-warning" role="status">${esc(announcementUnavailableText(locale()))}</p>`:''):'';
const businessStatus=()=>source==='demo'?businessLoadMessage(locale())+(businessUnavailable?`<p class="notice notice-warning" role="status">${esc(businessUnavailableText(locale()))}</p>`:''):'';
const pin='<svg viewBox="0 0 20 25" aria-hidden="true"><path d="M10 24C7 20 1 13 1 9a9 9 0 1 1 18 0c0 4-6 11-9 15Z" fill="currentColor"/><circle cx="10" cy="9" r="3" fill="white"/></svg>';
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';

function legend() {
  const r=str();
  const items=view==='schematic'?[['line',r.line],['station',r.station],['pin',r.nearby],['interchange',r.interchange],['provisional',r.provisional]]:[['eia',r.eiaLine],['geographic',r.referenceLine],['station',r.referencePosition],['interchange',r.selected]];
  return `<div class="route-legend" aria-label="${esc(r.guide)}">${items.map(([icon,text])=>`<span><i class="route-key key-${icon}" aria-hidden="true">${icon==='pin'?pin:''}</i>${esc(text)}</span>`).join('')}<span class="construction-legend" ${impactVisible()?'':'hidden'}><i class="route-key key-information" aria-hidden="true"></i>${esc(source==='demo'?courseWords().marker:info().marker)}</span>${source==='demo'?`<span class="course-entrance-key" ${impactVisible()&&layers.pedestrian?'':'hidden'}><i class="course-key course-key-entrance" aria-hidden="true"></i>${esc(courseWords().entrance)}</span>`:''}</div>`;
}
function details() {
  const r=str(), s=stations.find(s=>s.id===selected), geo=geographicStations.find(p=>p.id===selected), related=source==='demo'?announcementsForStation(selected):impacts.filter(item=>item.stationIds.includes(selected));
  return `${source==="demo"?`<small>${snapshot(locale())}</small> `:""}<div class="route-station-summary"><div class="route-station-heading"><span class="route-station-number">${s.id}</span><div><h2>${esc(s.name)}</h2><p>${esc(s.provisional?r.provisional:r.planned)}</p>${s.id==='S19'?`<p>${esc(r.branch)}</p>`:''}${view!=='schematic'&&!geo?.coordinates?`<p>${esc(r.geoUnavailable)}</p>`:''}</div></div><div class="route-location-actions"><a href="feedback.html?source=${source}&amp;station=${selected}">${esc(info().feedback)}${arrow}</a><a href="directory.html?source=${source}&amp;station=${selected}">${esc(info().directory)}${arrow}</a></div></div>
    <section class="route-nearby" aria-labelledby="nearby-title"><h3 id="nearby-title">${pin}${esc(r.nearby)}</h3><ul>${s.nearby.length?s.nearby.map(name=>`<li><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(name+' Penang Malaysia')}" target="_blank" rel="noopener" aria-label="${esc(r.openMap+': '+name)}"><span>${esc(name)}</span>${arrow}</a></li>`).join(''):`<li>${esc(r.none)}</li>`}</ul></section>
    <section class="route-station-information"><h3>${esc(info().related)}</h3>${related.length?`<ul>${related.map(item=>`<li><a href="announcements.html?source=${source}&amp;announcement=${encodeURIComponent(item.id)}">${esc(content(item.title))} ${testLabel(item,locale())}</a>${source==='official'?`<span>${esc(item.planningOnly?info().planning:info().source)}</span>`:''}</li>`).join('')}</ul>`:source==='demo'&&!communityAnnouncementsAvailable()?'':`<p>${esc(source==='demo'?courseWords().noneRelated:info().noneRelated)}</p>`}</section>`;
}
function mapFooterContent() {
  const r=str(),geo=geographicStations.find(p=>p.id===selected);
  return `${source==='demo'?courseRoadBasis(selected):''}<details class="route-sources" data-footer-disclosure="map-sources"><summary id="route-sources-summary">${esc(r.sources)}</summary><p>${esc(r.sourceText)}</p><ul><li><a href="https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/" target="_blank" rel="noopener">MRT Corp — Mutiara Line</a></li><li><a href="https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf" target="_blank" rel="noopener">MRT Corp — 2026 public inspection</a></li></ul><h3>${esc(r.provenance)}</h3><p>${esc(r.placeNote)}</p>${geo?.coordinates?`<p>${esc(selected)} · ${esc(geo.legacy?r.geoLegacy:r.geoEia)}</p>`:''}<p>${esc(r.geographicNote)}</p><p>${esc(r.alignmentDetail)}</p><ul><li><a href="${esc(geographicSources.island)}" target="_blank" rel="noopener">${esc(r.islandSource)}</a></li><li><a href="${esc(geographicSources.mainland)}" target="_blank" rel="noopener">${esc(r.mainlandSource)}</a></li><li><a href="${esc(geographicSources.planProfile)}" target="_blank" rel="noopener">${esc(r.planSource)}</a></li></ul><p>${esc(r.mapSources)} ${esc(r.checked)}</p></details>`;
}
function updateURL() {
  const url=new URL(location.href);url.searchParams.set('view',view);
  url.searchParams.delete('zone');url.searchParams.set('station',selected);url.searchParams.set('impacts',impactState.visible?'1':'0');
  url.searchParams.set('source',source);
  if(source==='demo'&&(linkedBusinessId||selectedBusiness))url.searchParams.set('business',linkedBusinessId||selectedBusiness);else url.searchParams.delete('business');
  const scene=source==='demo'&&!detachedAnnouncement?scenarioReferenceForStation(selected):null;
  if(scene)url.searchParams.set('scenario',scene.id);else url.searchParams.delete('scenario');
  if(source==='demo'){if(linkedAnnouncementId)url.searchParams.set('notice',linkedAnnouncementId);else url.searchParams.delete('notice');}
  for(const [key,value] of Object.entries(layers))url.searchParams.set(key,value?'1':'0');
  history.replaceState(null,'',url);
}
function syncCoursePanel(){const node=main.querySelector('#construction-content');if(source==='demo'&&node){const focus=node.contains(document.activeElement)?document.activeElement.id:null;node.hidden=!impactVisible();node.innerHTML=coursePanel(selected,layers,{showSketch:view==='schematic'||mapStatus==='error',selectedBusiness});if(focus)document.getElementById(focus)?.focus({preventScroll:true});}}
function syncInformation() {
  const ids=informationIds();
  main.querySelectorAll('[data-information]').forEach(node=>node.style.display=ids.includes(node.dataset.information)?'':'none');
  const key=main.querySelector('.construction-legend');if(key)key.hidden=!impactVisible();
  const layerControls=main.querySelector('.course-layers');if(layerControls)layerControls.disabled=!impactVisible();
  const endpoints=main.querySelector('.course-route-guide');if(endpoints)endpoints.hidden=!impactVisible()||!layers.detour;
  const impactToggle=main.querySelector('#impact-toggle');if(impactToggle)impactToggle.checked=impactState.visible;
  const entranceKey=main.querySelector('.course-entrance-key');if(entranceKey)entranceKey.hidden=!impactVisible()||!layers.pedestrian;
  geographic?.setInformation(ids);
  geographic?.setOverlay(overlay());
  syncCoursePanel();
  if(!impactVisible()||!layers.pedestrian){pendingBusinessPreview=null;businessPreview.close();}else businessPreview.sync();
  setFooterContent(mapFooterContent);
}
// Move only the scenario strip, never the document or the station selector.
function revealSelectedScenario() {
  const strip = main.querySelector('.scenario-list');
  const selectedCard = strip?.querySelector('[aria-pressed="true"]');
  if (!selectedCard || strip.scrollWidth <= strip.clientWidth) return;
  const viewport = strip.getBoundingClientRect();
  const card = selectedCard.getBoundingClientRect();
  const inset = 4; // match the focus padding on both ends of the strip
  if (card.left < viewport.left + inset) {
    strip.scrollLeft += card.left - viewport.left - inset;
  } else if (card.right > viewport.right - inset) {
    strip.scrollLeft += card.right - viewport.right + inset;
  }
}
window.addEventListener('resize',revealSelectedScenario);

function selectStation(id,fly=true,{fromAnnouncement=false,fromBusiness=false}={}) {
  if(!stations.some(s=>s.id===id))return;
  pendingBusinessPreview=null;businessPreview.close();
  if(!fromAnnouncement){announcementLocationPending=null;linkedAnnouncementId=null;announcementUnavailable=false;detachedAnnouncement=false;main.querySelector('#announcement-load-message').innerHTML=announcementStatus();}
  if(!fromBusiness){businessLocationPending=null;linkedBusinessId=null;selectedBusiness=null;selectedEntranceId=null;businessUnavailable=false;main.querySelector('#business-load-message').innerHTML=businessStatus();}
  selected=id;main.querySelectorAll('[data-station]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.station===id)));
  main.querySelectorAll('[data-demo-scenario]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.demoScenario===scenarioReferenceForStation(id)?.id)));
  revealSelectedScenario();
  main.querySelector('#station-select').value=id;main.querySelector('#station-details').innerHTML=details();geographic?.select(id,fly);construction?.select(id);syncInformation();updateURL();
  if(fly&&source==='demo'&&scenarioReferenceForStation(id))geographic?.fitOverlay();
}
function syncMotion() {
  const paused=userPaused||motion.matches||document.hidden||!visible;
  main.querySelectorAll('.route-schematic').forEach(node=>node.classList.toggle('route-paused',paused));
  const button=main.querySelector('#route-play');
  if(button){button.textContent=str()[userPaused?'play':'pause'];button.disabled=motion.matches;button.setAttribute('aria-pressed',String(userPaused));}
  const replay=main.querySelector('#route-replay');if(replay)replay.disabled=motion.matches;
}
function setMapStatus(status) {
  mapStatus=status;
  if((status==='ready'||status==='partial')&&fitOnMapReady){fitOnMapReady=false;if(source==='demo')geographic?.fitOverlay();else geographic?.fit();}
  const node=main.querySelector('#geo-status');if(!node)return;
  node.hidden=status==='ready';node.dataset.state=status;
  node.innerHTML=status==='ready'?'':`<span>${esc(str()[status==='error'?'loadError':status==='partial'?'partial':'loading'])}</span>${status==='error'||status==='partial'?`<button type="button" id="geo-retry">${esc(str().retry)}</button><button type="button" data-view="schematic">${esc(str().schematic)}</button>`:''}`;
  syncCoursePanel();
  if((status==='ready'||status==='partial')&&pendingBusinessPreview){const id=pendingBusinessPreview;pendingBusinessPreview=null;geographic?.previewBusiness(id,{pinned:true,focus:false});}
  if(status==='error'&&pendingBusinessPreview){const id=pendingBusinessPreview;
    const shop=communityBusinesses().find(item=>item.id===id);
    const trigger=document.getElementById('sketch-business-'+id)??communityBusinesses()
      .filter(item=>shop?.entranceId&&item.entranceId===shop.entranceId)
      .map(item=>document.getElementById('sketch-business-'+item.id)).find(Boolean);
    pendingBusinessPreview=null;
    if(trigger)openBusinessPreview(trigger,true,false,id);}
}
function startGeographic() {
  geographic?.dispose();setMapStatus('loading');
  geographic=mountGeographic({container:main.querySelector('#geographic-map'),view,source,selected,strings:str(),onSelect:selectStation,onStatus:setMapStatus,camera,informationIds:informationIds(),overlay:overlay(),onFeature:properties=>{
    if(properties.stationId)selectStation(properties.stationId,false);
    main.querySelector('#construction-content')?.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
  },onBusinessPreview:(id,options)=>businessPreview.open(id,options),onBusinessLeave:()=>businessPreview.scheduleClose(),onBusinessMove:()=>businessPreview.sync(),focusSelectedOnLoad});
}
function render(preservePreview=false) {
  const focus=document.activeElement?.id,r=str();
  const previewState=businessPreview.snapshot();pendingBusinessPreview=preservePreview?(previewState?.pinned?previewState.id:pendingBusinessPreview):null;businessPreview.close({returnFocus:false});
  for(const key of Object.keys(disclosureOpen)){const disclosure=main.querySelector(`.route-${key}`);if(disclosure)disclosureOpen[key]=disclosure.open;}
  construction?.dispose();construction=null;geographic?.dispose();geographic=null;observer?.disconnect();
  main.innerHTML=`<div class="container route-page"><header class="route-page-heading"><h1>${esc(source==='demo'?t('nav.map'):r.title)}</h1><p>${esc(source==='demo'?snapshot(locale()):r.intro)}</p></header>
    <div id="scenario-load-message">${source==='demo'?scenarioLoadMessage(locale()):''}</div><div id="announcement-load-message">${announcementStatus()}</div><div id="business-load-message">${businessStatus()}</div>
    ${legacyLink?`<p class="route-impact-note">${esc(info().legacy)}</p>`:''}<div class="map-control-panel">
    <div class="route-toolbar"><div class="route-views" role="group" aria-label="${esc(r.views)}">${supportedViews.map(key=>`<button type="button" id="view-${key}" data-view="${key}" aria-pressed="${view===key}">${esc(r[key])}</button>`).join('')}</div>
      <label class="route-select" for="station-select"><span>${esc(r.select)}</span><select id="station-select">${stations.map(s=>`<option value="${s.id}" ${selected===s.id?'selected':''}>${s.id} · ${esc(s.name)}${s.provisional?' *':''}</option>`).join('')}</select></label></div>
    <div id="scenario-choices">${source==='demo'?scenarioChoices(selected):''}</div>
    <div class="route-information-controls"><label class="construction-toggle"><input type="checkbox" id="impact-toggle" ${impactState.visible?'checked':''}>${esc(info().toggle)}</label><details class="route-guide" ${disclosureOpen.guide?'open':''}><summary id="route-guide-summary">${esc(r.guide)}</summary><p>${esc(source==='demo'?courseWords().guideText:r.guideText)}</p><p>${esc(r.online)}</p></details></div></div>
    <section class="route-explorer" aria-label="${esc(r.full)}">${source==='demo'?`<fieldset class="course-layers" ${impactVisible()?'':'disabled'}><legend>${esc(courseWords().layers)}</legend>${['hoarding','detour','pedestrian'].map(key=>`<label><input type="checkbox" data-layer="${key}" ${layers[key]?'checked':''}><i class="course-key course-key-${key}" aria-hidden="true"></i><span>${esc(courseWords()[key])}</span></label>`).join('')}</fieldset>`:''}
      ${view==='schematic'?`<div class="route-diagram-wrap">${routeDiagram({selected,strings:r,showPlaces,paused:userPaused,informationIds:informationIds()})}${routeDiagram({selected,strings:r,mobile:true,showPlaces,paused:userPaused,informationIds:informationIds()})}</div>
      <div class="route-diagram-controls"><label><input id="route-poi" type="checkbox" ${showPlaces?'checked':''}> ${esc(r.poiToggle)}</label><div><button id="route-play" type="button">${esc(r.pause)}</button><button id="route-replay" type="button">${esc(r.replay)}</button></div></div>`:`
      <div class="geographic-wrap"><div id="geographic-map" class="geographic-map" role="region" aria-label="${esc(r.mapLabel)}"></div><div id="geo-status" class="geo-status" role="status"></div><button type="button" id="geo-fit" class="geo-fit">${esc(r.fit)}</button></div>`}
      ${legend()}${source==='demo'?`<p class="course-route-guide" ${impactVisible()&&layers.detour?'':'hidden'}><span><b>A</b> ${esc(courseWords().routeStart)}</span><span><b>B</b> ${esc(courseWords().routeEnd)}</span></p>`:''}<div class="route-caption"><strong>${esc(r.caption)}</strong><span>${esc(r.note)}</span></div>
    </section>
    <section class="route-station-details" id="station-details" aria-live="polite" aria-label="${esc(r.selected)}">${details()}</section>
    <div id="construction-content"></div>
    <div class="route-bottom-links"><a href="announcements.html?source=${source}">${esc(({en:"All announcements",ms:"Semua pengumuman","zh-Hans":"全部公告","zh-Hant":"全部公告"})[locale()])}${arrow}</a><a href="index.html?source=${source}#project-title">${esc(r.projectLink)}${arrow}</a></div></div>`;
  if(source==='official')construction=mountConstructionImpact(main.querySelector('#construction-content'),{state:impactState,stationId:selected,onChange:syncInformation});else syncCoursePanel();
  if(view!=='schematic')startGeographic();
  else {syncMotion();observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);syncMotion();},{threshold:.1});observer.observe(main.querySelector('.route-diagram-wrap'));}
  if(view==='schematic'&&pendingBusinessPreview){const trigger=document.getElementById('sketch-business-'+pendingBusinessPreview)||document.getElementById('preview-business-'+pendingBusinessPreview);pendingBusinessPreview=null;if(trigger)openBusinessPreview(trigger,true,false);}
  revealSelectedScenario();
  setFooterContent(mapFooterContent);
  if(focus)document.getElementById(focus)?.focus({preventScroll:true});
}
main.addEventListener('click',event=>{
  const business=event.target.closest('[data-business-preview]');if(business){event.preventDefault();openBusinessPreview(business,true);return;}
  if(event.target.closest('[data-scenario-retry]')){loadCommunityScenarios({retry:true});return;}
  if(event.target.closest('[data-business-retry]')){loadCommunityBusinesses({retry:true});return;}
  if(event.target.closest('[data-announcement-retry]')){loadCommunityAnnouncements({retry:true});return;}
  const scenario=event.target.closest('[data-demo-scenario]');if(scenario){const next=scenarioReferences.find(s=>s.id===scenario.dataset.demoScenario);if(detachedAnnouncement)impactState.visible=true;selectStation(next.stationId,false);geographic?.fitOverlay();return;}
  if(event.target.closest('[data-fit-scenario]')){if(view==='schematic'){view='streets';fitOnMapReady=true;updateURL();render();}else geographic?.fitOverlay();main.querySelector('.route-explorer')?.scrollIntoView({behavior:motion.matches?'instant':'smooth'});return;}
  const viewButton=event.target.closest('[data-view]');if(viewButton&&supportedViews.includes(viewButton.dataset.view)){view=viewButton.dataset.view;updateURL();render();return;}
  const station=event.target.closest('[data-station]');if(station){selectStation(station.dataset.station);return;}
  if(event.target.closest('#geo-fit'))geographic?.fit();
  if(event.target.closest('#geo-retry'))startGeographic();
  if(event.target.closest('#route-play')){userPaused=!userPaused;syncMotion();}
  if(event.target.closest('#route-replay')){userPaused=false;main.querySelectorAll('.route-schematic').forEach(el=>{el.classList.add('route-replay');void el.getBoundingClientRect();el.classList.remove('route-replay');});syncMotion();}
});
main.addEventListener('change',event=>{
  if(event.target.dataset.layer){layers[event.target.dataset.layer]=event.target.checked;syncInformation();updateURL();}
  if(event.target.id==='station-select')selectStation(event.target.value);
  if(event.target.id==='impact-toggle'){if(detachedAnnouncement){detachedAnnouncement=false;announcementUnavailable=false;main.querySelector('#announcement-load-message').innerHTML=announcementStatus();}impactState.visible=event.target.checked;construction?.setVisible(impactState.visible);syncInformation();updateURL();}
  if(event.target.id==='route-poi'){showPlaces=event.target.checked;main.querySelectorAll('.schematic-places').forEach(el=>el.style.display=showPlaces?'':'none');}
});
main.addEventListener('keydown',event=>{
  const business=event.target.closest('[data-business-preview]');if(business&&['Enter',' '].includes(event.key)){event.preventDefault();openBusinessPreview(business,true);return;}
  const target=event.target.closest('[data-station]');if(!target)return;
  if(['Enter',' '].includes(event.key)){event.preventDefault();selectStation(target.dataset.station);return;}
  const offset={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];if(offset===undefined&&!['Home','End'].includes(event.key))return;
  event.preventDefault();const index=stations.findIndex(s=>s.id===target.dataset.station);
  const next=stations[event.key==='Home'?0:event.key==='End'?stations.length-1:(index+offset+stations.length)%stations.length];
  selectStation(next.id);target.closest('svg').querySelector(`[data-station="${next.id}"]`)?.focus({preventScroll:true});
});
motion.addEventListener('change',syncMotion);document.addEventListener('visibilitychange',syncMotion);
function openBusinessPreview(trigger,pinned=false,focus=pinned,id=trigger.dataset.businessPreview){
  const prefix=trigger.id.startsWith('sketch-business-')?'sketch-business-':'preview-business-';
  businessPreview.open(id,{pinned,focus,trigger,anchor:currentId=>(document.getElementById(prefix+currentId)??trigger)?.getBoundingClientRect()??null});
}
main.addEventListener('pointerover',event=>{const trigger=event.target.closest('[data-business-preview]');if(trigger&&event.pointerType!=='touch'&&matchMedia('(hover: hover)').matches)openBusinessPreview(trigger);});
main.addEventListener('pointerout',event=>{const trigger=event.target.closest('[data-business-preview]');if(trigger&&!trigger.contains(event.relatedTarget))businessPreview.scheduleClose();});
updateURL();setSourceURL(source);render();onLocaleChange(()=>render(true));
function syncAnnouncements(){
  if(source!=='demo')return;
  const requested=communityAnnouncements().find(item=>item.id===linkedAnnouncementId);
  if(requested&&(announcementLocationPending||requested.stationId!==selected)){announcementLocationPending=null;selectStation(requested.stationId,true,{fromAnnouncement:true});}
  else if(linkedAnnouncementId&&['ready','local'].includes(announcementStore.snapshot().status)&&!requested){
    // A removed notice cannot activate its old road overlay. Retain the visitor's
    // selected station, but require an explicit scenario/layer action to resume.
    announcementLocationPending=null;linkedAnnouncementId=null;announcementUnavailable=true;detachedAnnouncement=true;impactState.visible=false;selectedBusiness=null;updateURL();
  }
  main.querySelector('#announcement-load-message').innerHTML=announcementStatus();
  main.querySelector('#station-details').innerHTML=details();syncInformation();
}
onCommunityAnnouncements(syncAnnouncements);
syncAnnouncements();
if(source==='demo')loadCommunityAnnouncements();

function syncBusinesses(){
 if(source!=='demo')return;
 const state=businessStore.snapshot();
 const requested=communityBusinesses().find(item=>item.id===linkedBusinessId);
 if(['ready','local'].includes(state.status)){
  if(requested){
   const moved=businessLocationPending||requested.stationId!==selected||requested.entranceId!==selectedEntranceId;
   businessLocationPending=null;businessUnavailable=false;selectedBusiness=requested.id;selectedEntranceId=requested.entranceId;
   if(moved){selectStation(requested.stationId,false,{fromBusiness:true});geographic?.focusBusiness(requested.id);}
  }else if(linkedBusinessId){
   // The station and construction scenario are independent of a removed shop.
   businessLocationPending=null;linkedBusinessId=null;selectedBusiness=null;selectedEntranceId=null;businessUnavailable=true;updateURL();
  }
 }
 main.querySelector('#business-load-message').innerHTML=businessStatus();
 syncInformation();
 businessPreview.sync();
}
onCommunityBusinesses(syncBusinesses);
syncBusinesses();
if(source==='demo')loadCommunityBusinesses();

function syncScenarios(){
 if(source!=='demo')return;
 main.querySelector('#scenario-load-message').innerHTML=scenarioLoadMessage(locale());
 const choices=main.querySelector('#scenario-choices');
 const focus=choices?.contains(document.activeElement)?document.activeElement.id:null;
 if(choices)choices.innerHTML=scenarioChoices(selected);
 revealSelectedScenario();
 if(focus)document.getElementById(focus)?.focus({preventScroll:true});
 syncInformation();
}
onCommunityScenarios(syncScenarios);
syncScenarios();
if(source==='demo')loadCommunityScenarios();
