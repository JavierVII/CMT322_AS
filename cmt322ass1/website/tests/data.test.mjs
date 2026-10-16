import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {zones,announcements,businesses,sampleFeedback,historyStrings} from '../assets/js/data.js';
const codes=['en','ms','zh-Hans','zh-Hant'];
const multilingual=value=>codes.every(code=>typeof value?.[code]==='string'&&value[code].trim().length>0);
test('shared dataset has five areas, six announcements, eight businesses and four specified records',()=>{
  assert.equal(zones.length,5);assert.ok(announcements.length>=6);assert.ok(businesses.length>=8);assert.equal(sampleFeedback.length,4);
  assert.deepEqual(sampleFeedback.map(item=>item.id),['FB-20261012-A1B2C3D4','FB-20261012-B2C3D4E5','FB-20261012-C3D4E5F6','FB-20261012-D4E5F6A7']);
  for(const dataset of [zones,announcements,businesses,sampleFeedback])assert.equal(new Set(dataset.map(item=>item.id)).size,dataset.length);
});
test('every shared reference resolves to an existing area',()=>{
  const ids=new Set(zones.map(item=>item.id));
  for(const item of announcements)for(const id of item.zoneIds)assert.ok(ids.has(id));
  for(const item of [...businesses,...sampleFeedback])assert.ok(ids.has(item.zoneId));
});
test('all preset narrative and guidance fields have all four language values',()=>{
  for(const zone of zones)for(const key of ['name','description','vehicleAccess','pedestrianAccess'])assert.ok(multilingual(zone[key]),zone.id+':'+key);
  for(const item of announcements)for(const key of ['title','summary','body','roadAccess','pedestrianAccess','businessAccess'])assert.ok(multilingual(item[key]),item.id+':'+key);
  for(const item of businesses)for(const key of ['openingHours','locationDescription','accessNote'])assert.ok(multilingual(item[key]),item.id+':'+key);
  for(const item of sampleFeedback){assert.ok(multilingual(item.titleTranslations));assert.ok(multilingual(item.descriptionTranslations));for(const entry of item.history)for(const code of codes)assert.ok(historyStrings[code][entry.noteKey]);}
});
test('category coverage and stable operating/construction enums are complete',()=>{
  for(const category of ['roadClosure','progressUpdate','officialStatement'])assert.ok(announcements.filter(item=>item.category===category).length>=2);
  for(const category of ['food','retail','service'])assert.ok(businesses.some(item=>item.category===category));
  for(const status of ['operatingDuringWorks','temporarilyClosed'])assert.ok(businesses.some(item=>item.operatingStatus===status));
  for(const zone of zones)assert.ok(['planned','inProgress','completed'].includes(zone.status));
});
test('impact dates are complete and ordered, map data is present, and B01 connects to its pedestrian path',()=>{
  for(const item of [...zones,...announcements]){assert.ok(Number.isFinite(Date.parse(item.impactStartAt)));assert.ok(Date.parse(item.impactEndAt)>=Date.parse(item.impactStartAt));}
  for(const zone of zones){assert.ok(Number.isFinite(Date.parse(zone.expectedCompletionAt)));assert.ok(Number.isFinite(zone.svg.x)&&Number.isFinite(zone.svg.y));for(const key of ['hoarding','detour','pedestrian'])assert.ok(zone.svg[key].length>0);}
  const business=businesses.find(item=>item.id==='B01');const zone=zones.find(item=>item.id===business.zoneId);assert.deepEqual(business.entrance,{x:75,y:210});assert.match(zone.svg.pedestrian,/75[, ]+210/);
});
test('primary text, actions, notices and muted text meet the 4.5:1 contrast target',()=>{
  function luminance(hex){const values=hex.match(/[a-f\d]{2}/gi).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2];}
  const css=readFileSync(new URL('../assets/css/styles.css',import.meta.url),'utf8');
  const token=name=>{const hex=css.match(new RegExp('--'+name+':\\s*#([a-f0-9]+)'))[1];return hex.length===3?[...hex].map(c=>c+c).join(''):hex;};
  const pairs=[['ink','paper'],['muted','paper'],['muted','surface'],['paper','green'],['green','green-soft'],['amber','amber-soft'],['error','paper']].map(pair=>pair.map(token));
  for(const [foreground,background] of pairs){const values=[luminance(foreground),luminance(background)].sort((a,b)=>b-a);const ratio=(values[0]+.05)/(values[1]+.05);assert.ok(ratio>=4.5,foreground+'/'+background+': '+ratio);}
});
