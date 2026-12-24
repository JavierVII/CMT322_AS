import {businessDirectoryLink} from './navigation-context.js';
import {testLabel} from './portal-context.js';
import {demoAsOf} from './demo-impact-data.js';
import {communityScenarios,scenarioReferences,scenarioReferenceForStation} from './scenario-data.js';
import {businessesForStation,communityBusinessesAvailable,businessStationEmptyText} from './business-data.js';
import {impactOverlay,scenarioForStation} from './impact-overlay.js';
import {content,esc,t,formatDate,locale} from './common.js';
import {courseWords} from './source-controls.js';

export function localScenarioSketch(stationId,layers,selectedBusiness=null){
  const collection=impactOverlay({stationId,layers,language:locale()});
  if(!collection.features.length)return '';
  const shops=businessesForStation(stationId);
  const rank=f=>f.properties.businessId===selectedBusiness?3:f.properties.businessId?(testLabel(shops.find(i=>i.id===f.properties.businessId)||{},locale())?1:2):0;
  // One focus target per entrance. The preview lists all shops at that point.
  const entrances=new Map();
  for(const feature of collection.features){
    if(feature.geometry.type!=='Point')continue;
    const key=feature.geometry.coordinates.join(',');
    if(!entrances.has(key)||rank(feature)>rank(entrances.get(key)))entrances.set(key,feature);
  }
  const visible=collection.features.filter(f=>f.geometry.type!=='Point').concat([...entrances.values()]);
  const points=[];const collect=a=>typeof a[0]==='number'?points.push(a):a.forEach(collect);
  collection.features.forEach(f=>collect(f.geometry.coordinates));
  // Preserve the full scenario extent even when a layer is switched off.
  const scene=scenarioReferenceForStation(stationId);Object.values(scene.geometry).forEach(g=>collect(g.coordinates));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxY=Math.max(...ys);
  const dx=Math.max(...xs)-minX,dy=maxY-Math.min(...ys),scale=Math.min(520/dx,260/dy);
  const project=p=>[65+(p[0]-minX)*scale,65+(maxY-p[1])*scale];
  const path=coords=>coords.map((p,i)=>`${i?'L':'M'}${project(p).join(' ')}`).join(' ');
  const r=courseWords();
  const context=scene.roadNetwork.localContext.features;
  const background=context.filter(f=>f.geometry.type==='Polygon').map(f=>`<path d="${path(f.geometry.coordinates[0])}Z" class="sketch-building"/>`).join('')+context.filter(f=>f.geometry.type==='LineString').map(f=>`<path d="${path(f.geometry.coordinates)}" class="sketch-road"/>`).join('');
  const endpoints=layers.detour?[scene.geometry.detour.coordinates[0],scene.geometry.detour.coordinates.at(-1)].map((p,i)=>{const [x,y]=project(p);return `<circle cx="${x}" cy="${y}" r="10" class="sketch-endpoint"/><text x="${x}" y="${y+4}" class="sketch-endpoint-label">${i?'B':'A'}</text>`;}).join(''):'';
  return `<figure class="scenario-sketch"><figcaption>${esc(r.offline)}</figcaption><svg viewBox="0 0 650 390" role="group" aria-label="${esc(r.offline)}"><defs><marker id="demo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#ac6400"/></marker></defs>${background}${endpoints}${visible.map(f=>{
    const type=f.properties.type,g=f.geometry;
    if(g.type==='Polygon')return `<path d="${path(g.coordinates[0])}Z" class="sketch-hoarding"/>`;
    if(g.type==='LineString')return `<path d="${path(g.coordinates)}" class="sketch-${type}" ${type==='detour'?'marker-end="url(#demo-arrow)"':''}/>`;
    if(g.type==='Point'){const [x,y]=project(g.coordinates),isSelected=f.properties.businessId===selectedBusiness;return `<a href="${esc(businessDirectoryLink('demo',f.properties.businessId,stationId))}" id="sketch-business-${esc(f.properties.businessId)}" data-business-preview="${esc(f.properties.businessId)}" role="button" aria-haspopup="dialog" class="${isSelected?'is-selected':''}" aria-label="${esc((isSelected?r.selectedBusiness+': ':'')+r.entrance+': '+f.properties.name)}"><path d="M${x} ${y}h0.1" stroke="transparent" stroke-width="44" stroke-linecap="square" vector-effect="non-scaling-stroke" pointer-events="stroke" aria-hidden="true"/>${isSelected?`<circle cx="${x}" cy="${y}" r="16" class="sketch-entrance-selection"/>`:''}<circle cx="${x}" cy="${y}" r="${isSelected?11:9}" class="sketch-entrance"/><text x="${x+19}" y="${y+5}">${esc(f.properties.label)}</text></a>`;}return '';
  }).join('')}</svg><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a></figure>`;
}

export function scenarioChoices(stationId){const r=courseWords();return `<div class="scenario-choice"><h2>${esc(r.allScenarios)}</h2><div class="scenario-list" role="group" aria-label="${esc(r.choose)}">${scenarioReferences.map(item=>`<button type="button" id="scenario-choice-${item.stationId}" data-demo-scenario="${item.id}" aria-pressed="${item.stationId===stationId}"><strong>${esc(item.stationId)}</strong><span>${esc(content(item.locationText))}</span>${communityScenarios().find(record=>record.id===item.id)?`<small>${esc(t('status.'+communityScenarios().find(record=>record.id===item.id).status))}</small>`:''}</button>`).join('')}</div></div>`;}
export function coursePanel(stationId,layers,{showSketch=false,selectedBusiness=null}={}){
  const r=courseWords(),scene=scenarioForStation(stationId),reference=scenarioReferenceForStation(stationId);
  if(!reference)return `<p class="construction-empty">${esc(r.none)}</p>`;
  const businesses=businessesForStation(stationId),notes=businesses.map(item=>content(item.accessNote));
  const sharedAccess=notes.length>1&&notes[0]&&notes.every(note=>note===notes[0])?notes[0]:null;
  return `<section class="course-detail" aria-labelledby="course-detail-title"><div class="course-detail-heading"><h2 id="course-detail-title">${esc(content(reference.title))}</h2><button class="text-link" type="button" data-fit-scenario>${esc(r.zoom)}</button></div>${scene?`<p>${esc(content(scene.description))}</p><dl class="course-facts"><div><dt>${esc(r.status)}</dt><dd>${esc(t('status.'+scene.status))}</dd></div><div><dt>${esc(r.period)}</dt><dd>${esc(formatDate(scene.impactStartAt,false))} – ${esc(formatDate(scene.impactEndAt,false))}</dd></div><div><dt>${esc(r.dailyWindow)}</dt><dd>${esc(content(scene.dailyWindow))}</dd></div><div><dt>${esc(r.completion)}</dt><dd>${esc(formatDate(scene.expectedCompletionAt,false))}</dd></div></dl>`:''}
    ${showSketch?localScenarioSketch(stationId,layers,selectedBusiness):''}
    ${scene?`<div class="course-access">${[['road',scene.vehicleAccess],['walking',scene.pedestrianAccess],['business',scene.businessAccess]].map(([key,value])=>`<section><h3>${esc(r[key])}</h3><p>${esc(content(value))}</p></section>`).join('')}</div>`:''}
    <div class="course-related"><section class="course-businesses"><h3>${esc(r.businesses)}</h3>${sharedAccess?`<p class="course-shared-access">${esc(sharedAccess)}</p>`:''}<div class="course-business-list">${businesses.map(item=>`<div class="course-business${item.id===selectedBusiness?' is-selected':''}"><a href="${esc(businessDirectoryLink('demo',item.id,item.stationId))}" id="preview-business-${esc(item.id)}" data-business-preview="${esc(item.id)}" role="button" aria-haspopup="dialog">${esc(content(item.name))} ${testLabel(item,locale())}${item.id===selectedBusiness?`<small class="course-business-selection">${esc(r.selectedBusiness)}</small>`:''}</a><span>${esc(item.operatingStatus==='temporarilyClosed'?r.closed:r.open)}</span>${sharedAccess?'':`<p>${esc(content(item.accessNote))}</p>`}</div>`).join('') || (communityBusinessesAvailable()?`<p>${esc(businessStationEmptyText(locale()))}</p>`:'')}</div></section></div></section>`;
}

export function courseRoadBasis(stationId){
  const r=courseWords(),scene=scenarioReferenceForStation(stationId);
  if(!scene)return '';
  const closedRoad=scene.roadNetwork.closedWayName;
  const closedRoadLabel=closedRoad==='unnamed road'?r.unnamedRoad:closedRoad==='unnamed service road'?r.unnamedServiceRoad:closedRoad;
  return `<details class="course-road-basis" data-footer-disclosure="map-road-basis-${esc(scene.stationId)}"><summary id="course-road-basis-summary">${esc(r.roadBasis)} · ${esc(scene.stationId)}</summary><p>${esc(r.snapshot)}: ${esc(demoAsOf)}</p><p>${esc(r.sameCorridor)}</p><p>${esc(r.roadAttribution)}</p><p>${esc(r.closedRoad)}: ${esc(closedRoadLabel)}</p><ul>${Object.values(scene.roadNetwork.ways).map(way=>`<li><a href="${esc(way.url)}" target="_blank" rel="noopener">${esc(way.tags.name||r.unnamedRoad)} · OSM ${esc(way.url.split('/').at(-1))}</a></li>`).join('')}</ul><a href="assets/data/course-road-network.geojson" download>${esc(r.sourceData)} (GeoJSON · ODbL)</a></details>`;
}
