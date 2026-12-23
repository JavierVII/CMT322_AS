import * as portal from '../assets/js/portal-context.js';
import {mapController} from './helpers/public-map-controller.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { stations } from '../assets/js/route-data.js';
import { geographicStations, geographicSources } from '../assets/js/route-geography.js';
import { demoAnnouncements, demoScenarios, demoBusinesses } from '../assets/js/demo-impact-data.js';
import { impactOverlay, scenarioForStation } from '../assets/js/impact-overlay.js';
import { announcementsForStation } from '../assets/js/announcement-data.js';

const newId='AN-12345678-1234-4234-8234-1234567890ab';
const locales=['en','ms','zh-Hans','zh-Hant'];
const newNotice=stationId=>{
  const scene=demoScenarios.find(item=>item.stationId===stationId);
  return {...structuredClone(demoAnnouncements[0]),id:newId,stationId,stationIds:[stationId],scenarioId:scene.id,locationText:scene.locationText};
};

// Execute the real map controller with deterministic DOM/map adapters. These
// check URL and overlay decisions; they do not claim live browser rendering.

test('removed notice deep link waits for verification, clears obsolete parameters and never draws its old overlay',async()=>{
  const app=await mapController(`source=demo&view=streets&station=S08&scenario=DEMO-S07&notice=${newId}`);
  assert.equal(app.state().selected,'S08','Explicit station takes priority over a stale scenario parameter');
  assert.equal(app.state().overlay.features.length,0,'Unverified announcement cannot paint an old road closure');
  assert.equal(new URL(app.location.href).searchParams.get('notice'),newId);
  app.setSnapshot([]);
  assert.equal(app.state().selected,'S08');
  assert.equal(app.state().linkedAnnouncementId,null);
  assert.equal(app.state().announcementUnavailable,true);
  assert.equal(app.state().impactVisible,false);
  assert.equal(app.state().overlay.features.length,0);
  assert.equal(new URL(app.location.href).searchParams.has('notice'),false);
  assert.equal(new URL(app.location.href).searchParams.has('scenario'),false);
  for(const language of locales){app.language(language);assert.equal(app.state().overlay.features.length,0);assert.equal(app.state().selected,'S08');assert.ok(app.markup().includes(`${language}:unavailable`));}
  app.selectScenario('DEMO-S19');
  assert.equal(app.state().selected,'S19');
  assert.equal(app.state().impactVisible,true,'User can still explicitly explore an independent work scenario');
  assert.ok(app.state().overlay.features.length>0);
});

test('new notice deep link follows its server station, then live deletion removes its related link and overlay',async()=>{
  const app=await mapController(`source=demo&view=streets&station=S07&notice=${newId}`);
  app.setSnapshot([newNotice('S20')]);
  assert.equal(app.state().selected,'S20');
  assert.equal(app.state().linkedAnnouncementId,newId);
  assert.ok(app.state().overlay.features.length>0);
  assert.ok(app.get('#station-details').innerHTML.includes(newId));
  app.setSnapshot([]);
  assert.equal(app.state().selected,'S20');
  assert.ok(!app.get('#station-details').innerHTML.includes(newId));
  assert.equal(app.state().overlay.features.length,0);
  app.setSnapshot([newNotice('S20')]);
  assert.ok(app.get('#station-details').innerHTML.includes(newId));
  assert.equal(app.state().overlay.features.length,0,'Restoring a notice does not override the cleared link or user view');
});

test('empty announcements leave five standalone scenarios available; failure does not falsely remove a pending link',async()=>{
  const normal=await mapController('source=demo&station=S07');
  normal.setSnapshot([]);
  assert.equal(normal.state().selected,'S07');
  assert.ok(normal.state().overlay.features.length>0);
  const linked=await mapController(`source=demo&station=S08&notice=${newId}`);
  linked.setSnapshot([],'error');
  assert.equal(linked.state().linkedAnnouncementId,newId);
  assert.equal(linked.state().announcementUnavailable,false);
  assert.equal(linked.state().overlay.features.length,0);
  linked.setSnapshot([newNotice('S08')]);
  assert.equal(linked.state().selected,'S08');
  assert.ok(linked.state().overlay.features.length>0);
});

test('manual station changes discard the old notice association before a delayed response',async()=>{
  const app=await mapController(`source=demo&station=S07&notice=${newId}`);
  app.selectStation('S09');
  app.setSnapshot([newNotice('S20')]);
  assert.equal(app.state().selected,'S09');
  assert.equal(app.state().linkedAnnouncementId,null);
  assert.equal(new URL(app.location.href).searchParams.has('notice'),false);
});

test('four-language map renders retain a pending notice deep link and its verified overlay',async()=>{
  const app=await mapController(`source=demo&view=streets&station=S07&notice=${newId}&detour=0`);
  for(const language of locales){
    app.language(language);
    assert.equal(app.state().linkedAnnouncementId,newId);
    assert.equal(app.state().impactVisible,false,'Unverified notice must remain gated while loading');
  }
  app.setSnapshot([newNotice('S20')]);
  const verifiedURL=app.location.href;
  for(const language of locales){
    app.language(language);
    assert.equal(app.state().linkedAnnouncementId,newId);
    assert.equal(app.state().selected,'S20');
    assert.equal(app.state().layers.detour,false);
    assert.equal(app.state().impactVisible,true);
    assert.equal(app.location.href,verifiedURL);
    assert.equal(new URL(app.location.href).searchParams.get('source'),'demo');
  }
});

async function announcementController(query){
  const nodes=new Map();
  class Element{
    constructor(id=''){this.id=id;this.innerHTML='';this.textContent='';this.hidden=false;this.open=false;this.value='';this.dataset={};this.listeners=new Map();this.parentElement={before(){}};}
    addEventListener(name,callback){this.listeners.set(name,callback);}
    querySelector(selector){return selector==='.empty-state' ? null : get(selector);}
    querySelectorAll(){return [];}
    setAttribute(){}after(){}append(){}focus(){}
    replaceChildren(node){this.textContent=node.textContent;}
    close(){this.open=false;this.listeners.get('close')?.();}
  }
  const get=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id);};
  const main=get('main'),dialog=get('detail-dialog');
  const location={href:`https://example.test/announcements?${query}`,search:`?${query}`};
  const history={replaceState(_state,_title,url){location.href=String(url);location.search=new URL(url).search;}};
  let items=[],status='idle',hasSnapshot=false,language='en',notify,dialogState;
  const words=new Proxy({}, {get:(_target,key)=>String(key)});
  const context=vm.createContext({ ...portal, portalWords:portal.words, TextEncoder, Event, window:{dispatchEvent(){}}, detailURL(key,id){portal.detailURL(key,id,context);},
    document:{activeElement:null,getElementById:get,createElement:()=>new Element(),createTextNode:textContent=>({textContent})},location,history,URL,URLSearchParams,
    initLayout(){},t:key=>`${language}:${key}`,content:value=>value?.[language]??value?.en??value??'',esc:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;'),formatDate:value=>value,onLocaleChange(){},revealReference(){},locale:()=>language,
    officialAnnouncements:[],locations:stations.map(item=>({id:item.id,name:item.name})),courseWords:()=>words,initialSource:()=>new URLSearchParams(query).get('source')||'demo',setSourceURL(){},stakeholderText:()=>words,
    communityAnnouncements:()=>items,communityAnnouncementsAvailable:()=>hasSnapshot,loadCommunityAnnouncements(){},onCommunityAnnouncements:fn=>{notify=fn;},announcementLoadMessage:()=>`${status}:load-message`,announcementEmptyText:()=>`${language}:empty`,announcementUnavailableText:()=>`${language}:unavailable`,announcementStore:{snapshot:()=>({status,announcements:items,hasSnapshot})},
    openDialog(value){dialogState=value;dialog.open=true;dialog.innerHTML=`${value.title()}${value.render()}`;}
  });
  const source=(await readFile(new URL('../assets/js/announcements.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  const api=vm.runInContext(`${source}\n({renderList,refreshLanguage,showAnnouncement,state:()=>({selectedCategory,selectedStation,activeAnnouncementId,pendingRequested}),filter:category=>{selectedCategory=category;renderList();}})`,context);
  return {...api,location,get,dialog,
    setSnapshot(value,nextStatus='ready'){items=value;status=nextStatus;if(status==='ready')hasSnapshot=true;notify();},
    language(value){language=value;api.refreshLanguage();if(dialog.open&&dialogState)dialog.innerHTML=`${dialogState.title()}${dialogState.render()}`;}
  };
}

test('an unavailable detail deep link clears only its announcement parameter after a confirmed empty snapshot',async()=>{
  const app=await announcementController(`source=demo&station=S08&announcement=${newId}`);
  app.setSnapshot([],'error');
  assert.equal(new URL(app.location.href).searchParams.get('announcement'),newId);
  assert.equal(app.dialog.open,false);
  app.setSnapshot([]);
  assert.equal(new URL(app.location.href).searchParams.has('announcement'),false);
  assert.equal(new URL(app.location.href).searchParams.get('source'),'demo');
  assert.equal(new URL(app.location.href).searchParams.get('station'),'S08');
  assert.equal(app.get('announcement-unknown').hidden,false);
  assert.ok(app.get('announcement-list').innerHTML.includes('data-announcement-empty'));
  assert.equal(app.get('announcement-count').textContent,'en:info.results');
  for(const language of locales){app.language(language);assert.equal(app.state().selectedStation,'S08');assert.equal(app.get('[data-info="info.unknownAnnouncement"]').textContent,`${language}:unavailable`);}
});

test('deleting an open announcement closes its stale details, preserves filters and removes public links',async()=>{
  const app=await announcementController(`source=demo&station=S07&announcement=${newId}`);
  const notice=newNotice('S07');app.setSnapshot([notice]);
  assert.equal(app.dialog.open,true);
  assert.ok(app.dialog.innerHTML.includes(newId));
  app.filter('roadClosure');
  app.setSnapshot([]);
  assert.equal(app.dialog.open,false);
  assert.equal(app.state().activeAnnouncementId,null);
  assert.equal(app.state().selectedCategory,'roadClosure');
  assert.equal(app.state().selectedStation,'S07');
  assert.ok(!app.get('announcement-list').innerHTML.includes(newId));
  assert.equal(new URL(app.location.href).searchParams.has('announcement'),false);
  app.setSnapshot([notice]);
  assert.ok(app.get('announcement-list').innerHTML.includes(newId));
  assert.equal(app.dialog.open,false,'Restoration must not unexpectedly reopen a closed dialog');
});

test('Q18 restoring the category and station with notice details',async()=>{
 const app=await announcementController('?source=demo&category=roadClosure&station=S07&announcement=DA01');
 for(const lang of locales){app.language(lang);assert.equal(app.state().selectedCategory,'roadClosure');assert.equal(app.state().selectedStation,'S07');}
});

test('Q18 login return keeps both filters and detail but excludes private keys',async()=>{
 const {safeReturnTo}=await import('../server/accounts-api.js');
 for(const path of ['/announcements?source=demo&station=S07&category=roadClosure&announcement=DA01','/directory?source=demo&station=S07&category=food&business=DB01']){
   assert.equal(safeReturnTo(path+'&queryToken=private','https://example.test'),path);
 }
});
