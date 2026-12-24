import test from 'node:test';
import assert from 'node:assert/strict';
import {demoScenarios,demoAnnouncements,demoBusinesses} from '../assets/js/demo-impact-data.js';
import {impacts as officialImpacts} from '../assets/js/data.js';
import {courseStrings} from '../assets/js/course-strings.js';
import {SCENARIO_IDS,scenarioSeedValues,trustedScenarioFields} from '../assets/js/scenario-contract.js';
import {createScenarioStore,validatePublicScenarios,scenarioGeometryGeoJSON,scenarioReferenceForStation,scenarioForStation,watchScenarioChanges,scenarioLoadMessage} from '../assets/js/scenario-data.js';
import {businessSeedValues,trustedBusinessFields} from '../assets/js/business-contract.js';
import {courseRenderer} from './helpers/public-course-renderer.mjs';
import {mapController} from './helpers/public-map-controller.mjs';
import {directoryController} from './helpers/public-directory-controller.mjs';
const locales=['en','ms','zh-Hans','zh-Hant'];
const records=()=>SCENARIO_IDS.map(id=>{
 const item={...trustedScenarioFields(id),...scenarioSeedValues(id),version:0,updatedAt:null};
 return derive(item);
});
function derive(item){return {...item,summary:structuredClone(item.description),roadAccess:structuredClone(item.vehicleAccess),dailyWindow:Object.fromEntries(locales.map(lang=>[lang,`${item.dailyStart}–${item.dailyEnd}`])),sourceWindow:Object.fromEntries(locales.map(lang=>[lang,`${item.impactStartAt} – ${item.impactEndAt} · ${item.dailyStart}–${item.dailyEnd}`]))};}
function updated(stationId='S07'){
 return records().map(item=>item.stationId!==stationId?item:derive({...item,status:'completed',impactStartAt:'2027-01-01',impactEndAt:'2027-01-30',expectedCompletionAt:'2027-01-25',dailyStart:'10:00',dailyEnd:'16:30',version:4,...Object.fromEntries(['description','vehicleAccess','pedestrianAccess','businessAccess'].map(field=>[field,Object.fromEntries(locales.map(lang=>[lang,`${lang}: Latest ${field} <img src=x onerror=alert(1)>`]))]))}));
}
const response=scenarios=>new Response(JSON.stringify({ok:true,scenarios}),{headers:{'Content-Type':'application/json'}});
const shop=()=>({...trustedBusinessFields('DB01'),...businessSeedValues('DB01'),id:'DB01',version:0});

test('scenario contract requires exactly five unique known scenarios and unchanged spatial evidence',()=>{
 assert.equal(validatePublicScenarios({ok:true,scenarios:records().reverse()}).map(item=>item.id).join(','),SCENARIO_IDS.join(','));
 assert.equal(validatePublicScenarios({ok:true,scenarios:updated()})[0].expectedCompletionAt,'2027-01-25','Completion can precede the end of the impact period');
 for(const mutate of [items=>items.pop(),items=>items.splice(0),items=>items[1]=items[0],items=>items[0].id='DEMO-S17',items=>items[0].geometry.detour.coordinates[0][0]+=0.001,items=>items[0].roadNetwork.source.sha256='invented',items=>items[0].title.en='changed',items=>items[0].stationId='S08',items=>delete items[0].description.ms,items=>items[0].summary.en='out of sync',items=>items[0].dailyWindow.en='wrong',items=>items[0].status='unknown',items=>items[0].impactStartAt='2027-02-30',items=>items[0].impactStartAt='0000-01-01',items=>items[0].expectedCompletionAt='2025-01-01',items=>items[0].dailyEnd='07:00']){
  const items=records();mutate(items);assert.throws(()=>validatePublicScenarios({ok:true,scenarios:items}));
 }
});

test('scenario store shares concurrent and locale reads, rejects empty responses and keeps last good data with a stale warning',async()=>{
 let calls=0,finish;
 const store=createScenarioStore({fetcher:async(url,options)=>{assert.equal(url,'/api/scenarios');assert.equal(options.cache,'no-store');calls++;return calls===1?new Promise(resolve=>finish=resolve):response([]);}});
 const first=store.load();assert.equal(store.load(),first);assert.equal(store.snapshot().scenarios.length,0);finish(response(updated()));await first;
 for(const lang of locales){await store.load();assert.equal(store.snapshot().scenarios[0].description[lang],updated()[0].description[lang]);}
 assert.equal(calls,1);await store.load({retry:true});assert.equal(store.snapshot().status,'error');assert.equal(store.snapshot().hasSnapshot,true);assert.equal(store.snapshot().scenarios[0].version,4);
 for(const lang of locales){const warning=scenarioLoadMessage(lang,store.snapshot());assert.ok(warning.includes('data-scenario-retry'));assert.ok(!warning.includes('undefined'));assert.notEqual(warning,scenarioLoadMessage(lang,{status:'error',hasSnapshot:false}));}
 const failed=createScenarioStore({fetcher:async()=>response([])});await failed.load();assert.equal(failed.snapshot().status,'error');assert.equal(failed.snapshot().hasSnapshot,false);assert.deepEqual(failed.snapshot().scenarios,[]);
 const staticStore=createScenarioStore({staticPreview:true,fetcher:()=>{throw Error('No static API');}});await staticStore.load();assert.equal(staticStore.snapshot().status,'local');assert.equal(validatePublicScenarios({ok:true,scenarios:staticStore.snapshot().scenarios}).length,5);
});

test('fixed geometry remains available without metadata; updated or completed status never changes any saved path',()=>{
 const empty=scenarioGeometryGeoJSON([]),before=scenarioGeometryGeoJSON(records()),after=scenarioGeometryGeoJSON(updated());
 assert.equal(empty.features.length,15);assert.ok(empty.features.every(feature=>!Object.hasOwn(feature.properties,'status')));
 assert.deepEqual(after.features.map(feature=>feature.geometry),before.features.map(feature=>feature.geometry));assert.deepEqual(empty.features.map(feature=>feature.geometry),before.features.map(feature=>feature.geometry));
 assert.ok(after.features.filter(feature=>feature.properties.stationId==='S07').every(feature=>feature.properties.status==='completed'));
 assert.equal(scenarioReferenceForStation('S17'),undefined);assert.equal(scenarioForStation('S07',[]),undefined);
});

test('course details and choices use current four-language metadata, escape text and preserve independent related records',async()=>{
 let items=[],lang='en';const business=shop(),notice=structuredClone(demoAnnouncements[0]);
 const renderer=await courseRenderer({scenarios:()=>items,businesses:()=>[business],announcements:()=>[notice],language:()=>lang});
 let html=renderer.coursePanel('S07',{hoarding:true,detour:true,pedestrian:true},{showSketch:true,selectedBusiness:'DB01'});
 assert.ok(!html.includes(demoScenarios[0].impactStartAt));assert.ok(!html.includes(demoScenarios[0].description.en));assert.ok(html.includes('sketch-hoarding'));assert.ok(html.includes('directory.html?source=demo'));assert.ok(!renderer.scenarioChoices('S07').includes('status.inProgress'));
 items=updated();
 for(lang of locales){
  html=renderer.coursePanel('S07',{hoarding:true,detour:false,pedestrian:true},{selectedBusiness:'DB01'});
  for(const field of ['description','vehicleAccess','pedestrianAccess','businessAccess'])assert.ok(html.includes(`${lang}: Latest ${field} &lt;img`));
  assert.ok(!html.includes('<img src=x'));assert.ok(html.includes('2027-01-01'));assert.ok(html.includes('2027-01-25'));assert.ok(html.includes('10:00–16:30'));assert.ok(html.includes('status.completed'));
  assert.ok(!html.includes('feedback.html?'));assert.ok(!html.includes('announcements.html?'),'Related notices and feedback now belong to the always-available station details');assert.ok(html.includes(business.name[lang]));assert.ok(renderer.scenarioChoices('S07').includes('status.completed'));
 }
 assert.equal(business.operatingStatus,'operatingDuringWorks');assert.equal(notice.impactStartAt,demoAnnouncements[0].impactStartAt);
});

// Read the real render output rather than duplicating the route controller's
// link-building logic. The station section must remain outside the toggleable
// construction-content container, including when no scenario is available.
function stationSection(app){
 const html=app.markup(),start=html.indexOf('<section class="route-station-details"'),end=html.indexOf('<div id="construction-content">');
 assert.ok(start>=0&&end>start,'Station services precede the independently toggleable construction panel');
 const section=html.slice(start,end);
 assert.match(section,/id="station-details"/);assert.doesNotMatch(section.split('>')[0],/\bhidden(?:[\s=>]|$)/);
 return section;
}
const countText=(html,text)=>html.split(text).length-1;
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

for(const mode of [
 {name:'active demo work area',source:'demo',station:'S07',visible:true},
 {name:'demo work area with construction hidden',source:'demo',station:'S07',visible:false},
 {name:'demo station without a work scenario',source:'demo',station:'S17',visible:true},
 {name:'official reference station',source:'official',station:'S19',visible:false},
])test(`compact station services retain notices, directory and feedback in four languages: ${mode.name}`,async()=>{
 const app=await mapController(`source=${mode.source}&view=streets&station=${mode.station}&impacts=${mode.visible?'1':'0'}`,{officialImpacts});
 app.setSnapshot(demoAnnouncements);
 const related=(mode.source==='demo'?demoAnnouncements:officialImpacts).filter(item=>item.stationIds.includes(mode.station));
 for(const lang of locales){
  for(const visible of [mode.visible,!mode.visible,mode.visible]){
   app.setImpacts(visible);app.language(lang);
   const station=stationSection(app),course=app.get('#construction-content').innerHTML;
   const feedback=`feedback.html?source=${mode.source}&amp;station=${mode.station}`;
   const directory=`directory.html?source=${mode.source}&amp;station=${mode.station}`;
   assert.equal(countText(station,`href="${feedback}"`),1);assert.equal(countText(station,`href="${directory}"`),1);
   assert.equal(countText(app.markup()+course,`href="${feedback}"`),1,'There is one feedback entry for the selected station, independent of map visibility');
   for(const item of related){
    const href=`announcements.html?source=${mode.source}&amp;announcement=${encodeURIComponent(item.id)}`;
    assert.equal(countText(station,`href="${href}"`),1);assert.ok(station.includes(escapeText(item.title[lang])));
    assert.equal(countText(app.markup()+course,`href="${href}"`),1,'An announcement is not repeated in the construction panel');
   }
   if(!related.length)assert.ok(station.includes('noneRelated'),'No related notices does not remove the service entries');
   assert.equal(app.state().selected,mode.station);assert.equal(new URL(app.location.href).searchParams.get('source'),mode.source);
   assert.equal(app.state().impactVisible,visible);
   if(mode.source==='demo')assert.equal(app.get('#construction-content').hidden,!visible);
   if(mode.station==='S17'){assert.ok(station.includes('geoUnavailable'));assert.equal(app.state().overlay.features.length,0);}
  }
 }
});

test('identical current-language business access notes are shown once without losing shop links, status or selection',async()=>{
 let lang='en';const first=shop(),second={...shop(),id:'DB02'},outside={...shop(),id:'DB03',stationId:'S08'};
 for(const locale of locales){
  first.name[locale]=`${locale}: First shop`;second.name[locale]=`${locale}: Second shop`;
  first.accessNote[locale]=`${locale}: Shared access <b>use the gate</b> & path.`;
  second.accessNote[locale]=first.accessNote[locale];outside.accessNote[locale]=`${locale}: Other station access`;
 }
 second.operatingStatus='temporarilyClosed';
 const businesses=[first,second,outside],before=structuredClone(businesses);
 const renderer=await courseRenderer({scenarios:records,businesses:()=>businesses,language:()=>lang});
 for(lang of locales){
  const html=renderer.coursePanel('S07',{hoarding:true,detour:true,pedestrian:true},{selectedBusiness:'DB02'});
  assert.equal(countText(html,escapeText(first.accessNote[lang])),1);assert.equal(countText(html,'class="course-shared-access"'),1);
  assert.ok(!html.includes('<b>use the gate</b>'));assert.ok(!html.includes(escapeText(outside.accessNote[lang])));
  for(const item of [first,second]){assert.ok(html.includes(`business=${item.id}`));assert.ok(html.includes(item.name[lang]));}
  assert.match(html,/class="course-business is-selected"><a href="directory\.html\?source=demo&amp;business=DB02&amp;station=S07"/);
  assert.ok(html.includes('course-business-selection'));
  assert.ok(html.includes(courseStrings[lang].open));assert.ok(html.includes(courseStrings[lang].closed));
 }
 assert.deepEqual(businesses,before,'Presentation grouping must not rewrite independent business fields');
});

test('access-note grouping is language-specific and requires exact text; distinct and single-shop notes remain complete',async()=>{
 let lang='en';const first=shop(),second={...shop(),id:'DB02'};
 first.accessNote={en:'The same entrance.',ms:'Laluan masuk satu.', 'zh-Hans':'使用东侧入口。','zh-Hant':'使用東側入口。'};
 second.accessNote={en:'The same entrance.',ms:'Laluan masuk satu. ', 'zh-Hans':'使用东侧入口！','zh-Hant':'請使用西側入口。'};
 let businesses=[first,second];const renderer=await courseRenderer({scenarios:records,businesses:()=>businesses,language:()=>lang});
 for(lang of locales){
  const html=renderer.coursePanel('S07',{hoarding:true,detour:true,pedestrian:true});
  if(lang==='en'){assert.equal(countText(html,first.accessNote[lang]),1);assert.ok(html.includes('course-shared-access'));}
  else {
   assert.ok(!html.includes('course-shared-access'));
   for(const item of businesses)assert.ok(html.includes(`<p>${escapeText(item.accessNote[lang])}</p>`),`${lang} keeps each complete independently authored note`);
  }
 }
 const third={...shop(),id:'DB03',accessNote:Object.fromEntries(locales.map(value=>[value,`${value}: Third shop has a different gate.`]))};
 second.accessNote=structuredClone(first.accessNote);businesses=[first,second,third];
 for(lang of locales){
  const html=renderer.coursePanel('S07',{hoarding:true,detour:true,pedestrian:true});
  assert.ok(!html.includes('course-shared-access'),'Two matching shops cannot hide a third shop\'s different access note');
  assert.equal(countText(html,`<p>${escapeText(first.accessNote[lang])}</p>`),2);
  assert.equal(countText(html,`<p>${escapeText(third.accessNote[lang])}</p>`),1);
 }
 businesses=[first];
 for(lang of locales){const html=renderer.coursePanel('S07',{hoarding:true,detour:true,pedestrian:true});assert.ok(!html.includes('course-shared-access'));assert.ok(html.includes(`<p>${escapeText(first.accessNote[lang])}</p>`));}
});

test('map updates scenario metadata without clearing business/notice links, station or layer choices',async()=>{
 const app=await mapController('source=demo&view=satellite&station=S07&scenario=DEMO-S07&business=DB01&detour=0',{initialScenarios:[],initialScenarioStatus:'idle'});
 assert.equal(new URL(app.location.href).searchParams.get('view'),'streets','Retired satellite deep links use the current street map');
 const url=app.location.href;assert.equal(app.state().selectedBusiness,'DB01');assert.ok(!app.get('#construction-content').innerHTML.includes(demoScenarios[0].impactStartAt));
 app.setScenarioSnapshot(updated());assert.equal(app.location.href,url);assert.equal(app.state().layers.detour,false);assert.equal(app.state().selectedBusiness,'DB01');
 for(const lang of locales){app.language(lang);assert.ok(app.get('#construction-content').innerHTML.includes(`${lang}: Latest description`));assert.ok(app.state().overlay.features.filter(f=>f.properties.type!=='entrance').every(f=>f.properties.status==='completed'));}
 app.setScenarioSnapshot(updated(),'error');assert.equal(app.location.href,url);assert.ok(app.get('#scenario-load-message').innerHTML.includes('scenario-error'));assert.ok(app.get('#construction-content').innerHTML.includes('2027-01-25'));
 const linked=await mapController('source=demo&view=streets&notice=DA01&station=S07',{initialScenarios:[],initialScenarioStatus:'idle'});linked.setSnapshot([demoAnnouncements[0]]);const noticeURL=linked.location.href;linked.setScenarioSnapshot(updated());assert.equal(linked.location.href,noticeURL);assert.equal(linked.state().linkedAnnouncementId,'DA01');
 const official=await mapController('source=official&view=satellite&station=S07',{initialScenarios:[],initialScenarioStatus:'idle'});
 assert.equal(new URL(official.location.href).searchParams.get('view'),'streets');
 official.setScenarioSnapshot(updated('S20'));
 for(const lang of locales){official.language(lang);assert.equal(new URL(official.location.href).searchParams.get('source'),'official');assert.equal(official.state().selected,'S07');assert.equal(official.state().overlay.features.length,0);assert.ok(!official.markup().includes('Latest description'));}
});

test('open business detail refreshes scenario vehicle/walking context without rewriting shop data or closing its dialog',async()=>{
 const app=await directoryController('source=demo&business=DB01&station=S07',{initialScenarios:[],initialScenarioStatus:'idle'});
 assert.equal(app.scenarioLoads(),1);app.setSnapshot([shop()]);assert.equal(app.dialog.open,true);assert.ok(app.dialog.innerHTML.includes('scenario-idle'));assert.ok(!app.dialog.innerHTML.includes(demoScenarios[0].vehicleAccess.en));
 app.setScenarioSnapshot(updated());
 for(const lang of locales){app.language(lang);assert.ok(app.dialog.innerHTML.includes(`${lang}: Latest vehicleAccess`));assert.ok(app.dialog.innerHTML.includes(`${lang}: Latest pedestrianAccess`));assert.ok(app.dialog.innerHTML.includes(shop().openingHours[lang]));assert.ok(app.dialog.innerHTML.includes(shop().accessNote[lang]));assert.ok(app.dialog.innerHTML.includes('feedback.html?source=demo&amp;station=S07'));}
 assert.equal(app.state().selectedStation,'S07');assert.equal(app.state().activeBusinessId,'DB01');assert.equal(app.dialog.open,true);
 const official=await directoryController('source=official');assert.equal(official.scenarioLoads(),0);
});

test('change during old scenario GET publishes only the fresh revision to an open map and business detail',async()=>{
 const map=await mapController('source=demo&station=S07&scenario=DEMO-S07',{initialScenarios:[],initialScenarioStatus:'idle'});
 const directory=await directoryController('source=demo&business=DB01',{initialScenarios:[],initialScenarioStatus:'idle'});directory.setSnapshot([shop()]);
 let calls=0,finish;const published=[];
 const store=createScenarioStore({fetcher:async()=>++calls===1?new Promise(resolve=>finish=resolve):response(updated())});
 store.subscribe(snapshot=>{published.push(snapshot);map.setScenarioSnapshot(snapshot.scenarios,snapshot.status);directory.setScenarioSnapshot(snapshot.scenarios,snapshot.status);});
 const pending=store.load();store.load({retry:true});store.load({retry:true});finish(response(records()));await pending;
 assert.equal(calls,2);assert.deepEqual(published.filter(snapshot=>snapshot.status==='ready').map(snapshot=>snapshot.scenarios[0].version),[4]);assert.ok(map.get('#construction-content').innerHTML.includes('2027-01-25'));assert.ok(directory.dialog.innerHTML.includes('Latest vehicleAccess'));
});

test('scenario broadcasts and foreground restore refresh the store but never request in a static preview',()=>{
 const events=new Map(),callbacks=new Map();let calls=0,status='ready',closed=false;
 const document={visibilityState:'visible',addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
 const window={addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
 const stop=watchScenarioChanges({snapshot:()=>({status}),load:options=>{assert.equal(options.retry,true);calls++;}},{document,window,BroadcastChannel:class{constructor(name){assert.equal(name,'mutialine-scenarios');}addEventListener(key,fn){callbacks.set(key,fn);}close(){closed=true;}}});
 callbacks.get('message')({data:{type:'changed'}});events.get('visibilitychange')();events.get('pageshow')({persisted:true});assert.equal(calls,3);status='local';callbacks.get('message')({data:{type:'changed'}});assert.equal(calls,3);stop();assert.equal(events.size,0);assert.equal(closed,true);
});

test('an aborted scenario request exposes a recoverable error without inventing initial metadata',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let calls=0;
 const store=createScenarioStore({fetcher:async(_url,{signal})=>{calls++;if(calls>1)return response(updated());return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('Timed out')),{once:true}));}});
 const request=store.load();t.mock.timers.tick(10000);await request;
 assert.equal(store.snapshot().status,'error');assert.equal(store.snapshot().hasSnapshot,false);assert.deepEqual(store.snapshot().scenarios,[]);
 await store.load({retry:true});assert.equal(store.snapshot().status,'ready');assert.equal(store.snapshot().scenarios[0].version,4);
});

test('service directory loads scenario context while an independent official deep link ignores those updates',async()=>{
 const official=await directoryController('source=official',{initialScenarios:[],initialScenarioStatus:'idle'});
 assert.equal(official.scenarioLoads(),0);
 const app=await directoryController('source=demo',{initialScenarios:[],initialScenarioStatus:'idle'});
 assert.equal(app.scenarioLoads(),1);
 app.setSnapshot([shop()]);app.showBusiness(shop(),app.get('business-list-title'));assert.ok(app.dialog.innerHTML.includes('scenario-idle'));
 app.setScenarioSnapshot(updated());
 for(const lang of locales){app.language(lang);assert.ok(app.dialog.innerHTML.includes(`${lang}: Latest vehicleAccess`));assert.ok(app.dialog.innerHTML.includes(`${lang}: Latest pedestrianAccess`));assert.ok(!app.dialog.innerHTML.includes('scenario-idle'));assert.ok(app.dialog.innerHTML.includes('feedback.html?source=demo&amp;station=S07'));}
 official.setSnapshot([shop()]);official.setScenarioSnapshot(updated());
 for(const lang of locales){official.language(lang);assert.equal(new URL(official.location.href).searchParams.get('source'),'official');assert.equal(official.dialog.open,false);assert.ok(!official.get('business-list').innerHTML.includes('data-business="DB01"'));}
 assert.equal(official.scenarioLoads(),0);
});
