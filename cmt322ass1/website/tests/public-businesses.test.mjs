import {directoryController} from './helpers/public-directory-controller.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {stations} from '../assets/js/route-data.js';
import {demoBusinesses,demoScenarios,demoGeoJSON} from '../assets/js/demo-impact-data.js';
import {businessSeedValues,trustedBusinessFields} from '../assets/js/business-contract.js';
import {createBusinessStore,validatePublicBusinesses,businessEntranceGeoJSON,businessesForStation,watchBusinessChanges,businessEmptyText,businessUnavailableText} from '../assets/js/business-data.js';
import {impactOverlay} from '../assets/js/impact-overlay.js';
import {mapController} from './helpers/public-map-controller.mjs';
const locales=['en','ms','zh-Hans','zh-Hant'];
const newId='BU-12345678-1234-4234-8234-1234567890ab';
const business=(id='DB01',entranceId='DB01')=>({...businessSeedValues('DB01'),...trustedBusinessFields(entranceId),id,version:1,name:Object.fromEntries(locales.map(lang=>[lang,lang+': Shop']))});
const records=()=>demoBusinesses.map(item=>({...item,...businessSeedValues(item),...trustedBusinessFields(item.id),version:0}));
const response=businesses=>new Response(JSON.stringify({ok:true,businesses}),{headers:{'Content-Type':'application/json'}});

test('business contract accepts active zero/new records and rejects invented locations or incomplete translations',()=>{
 for(const items of [[],records(),[business(newId,'DB08')]])assert.equal(validatePublicBusinesses({ok:true,businesses:items}).length,items.length);
 for(const mutate of [item=>item.entrance.coordinates[0]+=0.01,item=>item.stationIds=['S08'],item=>item.entranceId='DB99',item=>delete item.name.ms,item=>item.operatingStatus='unknown',item=>item.id='BU-invalid',item=>item.version=-1]){
  const item=business();mutate(item);assert.throws(()=>validatePublicBusinesses({ok:true,businesses:[item]}));
 }
 assert.throws(()=>validatePublicBusinesses({ok:true,businesses:[business(),business()]}));
});

test('business store shares requests, preserves updated snapshots on failure, and distinguishes a confirmed empty list',async()=>{
 let calls=0,finish,items=[business(newId)];
 const store=createBusinessStore({fetcher:async(url,options)=>{assert.equal(url,'/api/businesses');assert.equal(options.cache,'no-store');calls++;return calls===1?new Promise(resolve=>finish=resolve):calls===2?new Response('',{status:503}):response(items);}});
 const first=store.load();assert.equal(store.load(),first);assert.equal(store.snapshot().businesses.length,0);
 finish(response(items));await first;
 for(const lang of locales){await store.load();assert.equal(store.snapshot().businesses[0].name[lang],lang+': Shop');}
 assert.equal(calls,1);
 await store.load({retry:true});assert.equal(store.snapshot().status,'error');assert.equal(store.snapshot().businesses[0].id,newId);
 items=[];await store.load({retry:true});assert.equal(store.snapshot().status,'ready');assert.equal(store.snapshot().hasSnapshot,true);assert.deepEqual(store.snapshot().businesses,[]);
});

test('failed first fetch cannot revive bundled shops; static preview alone serves original eight',async()=>{
 const store=createBusinessStore({fetcher:async()=>new Response('',{status:503})});await store.load();assert.equal(store.snapshot().status,'error');assert.equal(store.snapshot().hasSnapshot,false);assert.deepEqual(store.snapshot().businesses,[]);
 const preview=createBusinessStore({staticPreview:true,fetcher:()=>{throw Error('No API in static preview');}});await preview.load();assert.equal(preview.snapshot().status,'local');assert.equal(preview.snapshot().businesses.length,8);assert.equal(validatePublicBusinesses({ok:true,businesses:preview.snapshot().businesses}).length,8);
 for(const lang of locales){assert.ok(businessEmptyText(lang).length>5);assert.ok(businessUnavailableText(lang).length>5);}
});

test('coincident business entrances retain independent IDs, short labels and localized names without moving coordinates',()=>{
 const a=business('DB01'),b=business(newId);
 for(const lang of locales){
  const collection=businessEntranceGeoJSON([a,b],lang);
  assert.deepEqual(collection.features.map(f=>f.id),['DB01',newId]);
  for(const f of collection.features){assert.deepEqual(f.geometry,a.entrance);assert.equal(f.properties.label,'DB01');assert.equal(f.properties.name,lang+': Shop');}
 }
 const before=structuredClone(demoGeoJSON);
 assert.equal(impactOverlay({stationId:'S07',businesses:[]}).features.length,3,'Removing shops does not remove roads');
 assert.equal(impactOverlay({stationId:'S07',businesses:[a,b]}).features.filter(f=>f.properties.type==='entrance').length,2);
 assert.equal(impactOverlay({source:'official',stationId:'S07',businesses:[a,b]}).features.length,0);
 assert.deepEqual(demoGeoJSON,before);
 assert.equal(businessesForStation('S07',[a,b]).length,2);
 assert.equal(businessesForStation('S20',[a,b]).length,0);
});

test('business update broadcasts and foreground restoration refresh once and dispose their listeners',()=>{
 const events=new Map(),callbacks=new Map();let calls=0,closed=false,status='ready';
 const doc={visibilityState:'visible',addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 const win={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 const unwatch=watchBusinessChanges({snapshot:()=>({status}),load:options=>{assert.equal(options.retry,true);calls++;}},{document:doc,window:win,BroadcastChannel:class{constructor(name){assert.equal(name,'mutialine-businesses');}addEventListener(name,fn){callbacks.set(name,fn);}close(){closed=true;}}});
 callbacks.get('message')({data:{type:'changed'}});callbacks.get('message')({data:{type:'unrelated'}});
 events.get('visibilitychange')();events.get('pageshow')({persisted:true});assert.equal(calls,3);
 status='local';callbacks.get('message')({data:{type:'changed'}});assert.equal(calls,3);
 unwatch();assert.equal(events.size,0);assert.equal(closed,true);
});

test('directory deep link waits for API, re-renders changed entrance/details in four languages and closes on deletion',async()=>{
 const app=await directoryController(`source=demo&station=S07&business=${newId}`);
 app.filter('food');assert.equal(app.state().pendingRequested,newId);assert.equal(app.dialog.open,false);
 app.setSnapshot([],'error');assert.equal(app.state().pendingRequested,newId);assert.equal(new URL(app.location.href).searchParams.get('business'),newId);
 const current=business(newId);app.setSnapshot([current]);assert.equal(app.dialog.open,true);assert.equal(app.state().activeBusinessId,newId);
 assert.ok(app.dialog.innerHTML.includes('station=S07'));
 const moved=business(newId,'DB08');app.setSnapshot([moved]);
 for(const lang of locales){app.language(lang);assert.ok(app.dialog.innerHTML.includes(lang+': Shop'));assert.ok(app.dialog.innerHTML.includes('station=S20'));assert.ok(app.dialog.innerHTML.includes('scenario=DEMO-S20'));assert.ok(app.dialog.innerHTML.includes('feedback.html?source=demo&amp;station=S20'));}
 assert.equal(app.state().selectedCategory,'food');assert.equal(app.state().selectedStation,'S07','Filters remain under visitor control after edit');
 app.setSnapshot([]);assert.equal(app.dialog.open,false);assert.equal(app.state().activeBusinessId,null);assert.equal(new URL(app.location.href).searchParams.has('business'),false);assert.equal(app.get('business-unknown').hidden,false);
 assert.ok(app.get('business-list').innerHTML.includes('data-business-empty'));app.setSnapshot([moved]);assert.equal(app.dialog.open,false,'Restore must not reopen dismissed details');
});

test('directory deleted deep link clears only its business parameter after a confirmed empty response',async()=>{
 const app=await directoryController(`source=demo&station=S08&business=${newId}`);
 assert.equal(app.get('business-list').innerHTML,'');app.setSnapshot([]);
 const params=new URL(app.location.href).searchParams;assert.equal(params.has('business'),false);assert.equal(params.get('station'),'S08');assert.equal(params.get('source'),'demo');assert.equal(app.dialog.open,false);
});

test('map retains a pending new deep link, follows entrance changes including same-station changes, and keeps layers on deletion',async()=>{
 const app=await mapController(`source=demo&view=streets&station=S19&business=${newId}&detour=0`,{initialBusinesses:[],initialBusinessStatus:'idle'});
 assert.equal(new URL(app.location.href).searchParams.get('business'),newId);assert.equal(app.state().selectedBusiness,null);
 app.setBusinessSnapshot([business(newId)]);assert.equal(app.state().selected,'S07');assert.equal(app.state().selectedBusiness,newId);assert.equal(app.businessFocus.at(-1),newId);
 let marker=app.state().overlay.features.find(f=>f.properties.selected);assert.deepEqual(marker.geometry,business(newId).entrance);
 app.setBusinessSnapshot([business(newId,'DB02')]);assert.equal(app.state().selected,'S07');assert.equal(app.businessFocus.length,2);assert.deepEqual(app.state().overlay.features.find(f=>f.properties.selected).geometry,business(newId,'DB02').entrance);
 app.setBusinessSnapshot([business(newId,'DB08')]);assert.equal(app.state().selected,'S20');assert.equal(new URL(app.location.href).searchParams.get('scenario'),'DEMO-S20');assert.equal(new URL(app.location.href).searchParams.get('business'),newId);
 for(const lang of locales){app.language(lang);assert.equal(app.state().selectedBusiness,newId);assert.equal(app.state().overlay.features.find(f=>f.properties.selected).properties.name,lang+': Shop');}
 app.setBusinessSnapshot([]);assert.equal(app.state().selected,'S20');assert.equal(app.state().selectedBusiness,null);assert.equal(app.state().businessUnavailable,true);assert.equal(app.state().impactVisible,true);assert.equal(new URL(app.location.href).searchParams.has('business'),false);assert.equal(new URL(app.location.href).searchParams.get('scenario'),'DEMO-S20');
 assert.deepEqual([...app.state().overlay.features.map(f=>f.properties.type)].sort(),['hoarding','pedestrian']);assert.equal(app.state().layers.detour,false);
 app.setBusinessSnapshot([business(newId,'DB08')]);assert.equal(app.state().selectedBusiness,null);assert.equal(app.state().overlay.features.filter(f=>f.properties.type==='entrance').length,1);
});

test('manual station choices supersede delayed business responses and official deep links stay isolated',async()=>{
 const app=await mapController(`source=demo&station=S07&business=${newId}`,{initialBusinesses:[],initialBusinessStatus:'idle'});
 app.selectStation('S09');app.setBusinessSnapshot([business(newId,'DB08')]);assert.equal(app.state().selected,'S09');assert.equal(app.state().linkedBusinessId,null);assert.equal(new URL(app.location.href).searchParams.has('business'),false);
 const official=await mapController(`source=official&view=streets&station=S07&business=${newId}`,{initialBusinesses:[],initialBusinessStatus:'idle'});
 official.setBusinessSnapshot([business(newId,'DB08')]);
 for(const lang of locales){
  official.language(lang);
  assert.equal(new URL(official.location.href).searchParams.get('source'),'official');
  assert.equal(new URL(official.location.href).searchParams.has('business'),false);
  assert.equal(official.state().selected,'S07');assert.equal(official.state().selectedBusiness,null);assert.equal(official.state().overlay.features.length,0);
 }
});

test('four-language map renders preserve pending and selected business deep links and layer choices',async()=>{
 const app=await mapController(`source=demo&view=streets&station=S19&business=${newId}&detour=0`,{initialBusinesses:[],initialBusinessStatus:'idle'});
 for(const lang of locales){app.language(lang);assert.equal(app.state().linkedBusinessId,newId);assert.equal(app.state().selected,'S19');assert.equal(app.state().selectedBusiness,null);}
 app.setBusinessSnapshot([business(newId,'DB08')]);
 assert.equal(app.state().selected,'S20');
 const selectedURL=app.location.href;
 for(const lang of locales){
  app.language(lang);
  assert.equal(app.location.href,selectedURL);
  assert.equal(new URL(app.location.href).searchParams.get('source'),'demo');
  assert.equal(app.state().selectedBusiness,newId);
  assert.equal(app.state().layers.detour,false);
  assert.equal(app.state().overlay.features.find(item=>item.properties.selected).properties.name,lang+': Shop');
 }
});

test('superseded empty response never clears a restored business deep link in the real map and directory controllers',async()=>{
 const map=await mapController(`source=demo&station=S19&business=${newId}`,{initialBusinesses:[],initialBusinessStatus:'idle'});
 const directory=await directoryController(`source=demo&business=${newId}`);
 let calls=0,finish;
 const store=createBusinessStore({fetcher:async()=>++calls===1?new Promise(resolve=>finish=resolve):response([business(newId,'DB08')])});
 const published=[];store.subscribe(snapshot=>{published.push(snapshot.status);map.setBusinessSnapshot(snapshot.businesses,snapshot.status);directory.setSnapshot(snapshot.businesses,snapshot.status);});
 const pending=store.load();store.load({retry:true});store.load({retry:true});finish(response([]));await pending;
 assert.equal(calls,2);assert.equal(published.filter(status=>status==='ready').length,1);
 assert.equal(map.state().selected,'S20');assert.equal(map.state().selectedBusiness,newId);assert.equal(new URL(map.location.href).searchParams.get('business'),newId);
 assert.equal(directory.dialog.open,true);assert.equal(directory.state().activeBusinessId,newId);
});

for(const lang of locales)test('Q05 Q18 Q19 directory and grouped shop access '+lang,async()=>{
 const {courseRenderer}=await import('./helpers/public-course-renderer.mjs');
 const {businessPreviewMarkup}=await import('../assets/js/business-preview.js');
 const {testLabel}=await import('../assets/js/portal-context.js');
 const app=await directoryController('?source=demo&category=food&station=S07&business=DB01');
 app.language(lang);assert.equal(app.state().selectedCategory,'food');assert.equal(app.state().selectedStation,'S07');
 for(const entrance of ['DB06','DB07']){
  const stores=[business(newId,entrance),business(entrance,entrance)];
  const page=await courseRenderer({businesses:()=>stores,scenarios:()=>demoScenarios,language:()=>lang});
  const sketch=page.localScenarioSketch(stores[0].stationId,{hoarding:true,pedestrian:true,detour:true});
  assert.equal(sketch.split('data-business-preview=').length,2);
  assert.ok(sketch.includes('sketch-business-'+entrance));
  assert.ok(sketch.includes(`business=${entrance}&amp;station=${stores[0].stationId}"`));
  for(const shop of stores){
   const preview=businessPreviewMarkup(stores,shop.id,lang);
   assert.ok(preview.includes(`business=${shop.id}&amp;station=${shop.stationId}"`));
   assert.ok(preview.includes('business-preview-choice'));
   assert.ok(preview.includes(testLabel({publication:'test'},lang)));
  }
 }
});

test('N04 · closing a map preview keeps its mapped station, unfiltered directory links stay unfiltered',async()=>{
 const {businessPreviewMarkup}=await import('../assets/js/business-preview.js');
 const shops=records();
 for(const lang of locales){
  for(const id of ['DB01','DB07']){
   const shop=shops.find(item=>item.id===id);
   const html=businessPreviewMarkup(shops,id,lang);
   const query=html.match(/href="directory\.html\?([^"]+)"/)[1].replaceAll('&amp;','&');
   const app=await directoryController(query);
   app.language(lang);app.setSnapshot(shops);
   assert.equal(app.state().activeBusinessId,id);
   assert.equal(app.dialog.open,true);
   app.dialog.close();
   const params=new URL(app.location.href).searchParams;
   assert.equal(params.get('source'),'demo');
   assert.equal(params.get('station'),shop.stationId);
   assert.equal(params.has('business'),false);
   const reloaded=await directoryController(params.toString());
   reloaded.setSnapshot(shops);
   for(const view of [app,reloaded]){
    assert.equal(view.dialog.open,false);
    assert.equal(view.state().selectedStation,shop.stationId);
    const shown=[...view.get('business-list').innerHTML.matchAll(/data-business="([^"]+)"/g)].map(m=>m[1]).sort();
    assert.deepEqual(shown,shops.filter(item=>item.stationId===shop.stationId).map(item=>item.id).sort());
   }
  }
  const direct=await directoryController('source=demo&business=DB01');
  direct.language(lang);direct.setSnapshot(shops);direct.dialog.close();
  assert.equal(direct.state().selectedStation,'all');
  assert.equal(new URL(direct.location.href).searchParams.has('station'),false);
 }
});
