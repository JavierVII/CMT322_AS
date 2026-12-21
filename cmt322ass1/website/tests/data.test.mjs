import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { announcements, impacts, businesses } from '../assets/js/data.js';
import { locations, legacyLocations } from '../assets/js/locations.js';
import { stations } from '../assets/js/route-data.js';
import { zones as historicalZones, sampleFeedback, historyStrings } from '../assets/js/legacy-data.js';
const codes=['en','ms','zh-Hans','zh-Hant'];
const multilingual=value=>codes.every(code=>typeof value?.[code]==='string'&&value[code].trim().length>0);
const officialHosts = new Set(['www.mymrt.com.my', 'laluanmutiara.mymrt.com.my']);
const dateOnly = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const officialSource = source => {
  const url = new URL(source.url);
  return url.protocol === 'https:' && officialHosts.has(url.hostname);
};

test('active catalogue contains 22 official station references, seven sourced notices and eight real places', () => {
  assert.equal(locations.length, 22);
  assert.deepEqual(locations.map(item => item.id), stations.map(item => item.id));
  assert.equal(announcements.length, 7);
  assert.equal(impacts.length, announcements.length);
  assert.ok(businesses.length >= 8);
  for (const dataset of [locations, announcements, impacts, businesses]) {
    assert.equal(new Set(dataset.map(item => item.id)).size, dataset.length);
  }
  for (const location of locations) {
    assert.equal(location.kind, 'planned-station');
    assert.ok(multilingual(location.name), location.id);
    assert.ok(officialSource({url: location.source}), location.id);
    assert.equal(location.provisional, stations.find(station => station.id === location.id).provisional);
  }
});

test('every active association resolves to a real station, with no legacy Z area or fabricated station match', () => {
  const ids = new Set(locations.map(item => item.id));
  for (const item of [...announcements, ...impacts, ...businesses]) {
    assert.ok(Array.isArray(item.stationIds), item.id);
    assert.equal(new Set(item.stationIds).size, item.stationIds.length, item.id);
    for (const id of item.stationIds) {
      assert.ok(ids.has(id), `${item.id}: ${id}`);
      assert.doesNotMatch(id, /^Z/);
    }
    for (const retiredField of ['zoneId', 'zoneIds', 'svg', 'entrance']) {
      assert.equal(Object.hasOwn(item, retiredField), false, `${item.id}: ${retiredField}`);
    }
  }
  // Road notices name corridors, but do not identify a station-level match in their source.
  for (const notice of announcements.filter(item => !item.planningOnly)) {
    assert.deepEqual(notice.stationIds, [], notice.id);
    assert.ok(multilingual(notice.locationText), notice.id);
  }
  for (const place of businesses) assert.ok(place.stationIds.length > 0, place.id);
});

test('official notice citations and real-place citations are explicit, dated for verification and distinct from samples', () => {
  for (const notice of announcements) {
    assert.equal(notice.sourceType, 'official', notice.id);
    assert.ok(dateOnly(notice.checkedOn), notice.id);
    assert.ok(notice.sources.length > 0, notice.id);
    for (const source of notice.sources) {
      assert.ok(typeof source.title === 'string' && source.title.trim(), notice.id);
      assert.ok(officialSource(source), notice.id);
      assert.match(new URL(source.url).pathname, /\.pdf$/i, notice.id);
    }
  }
  for (const place of businesses) {
    assert.equal(place.sourceType, 'verified-place', place.id);
    assert.equal(place.relationship, 'official-nearby-place', place.id);
    assert.ok(typeof place.name === 'string' && place.name.trim(), place.id);
    assert.ok(dateOnly(place.checkedOn), place.id);
    assert.ok(place.sources.some(officialSource), place.id);
    for (const source of place.sources) {
      assert.equal(new URL(source.url).protocol, 'https:', place.id);
      assert.ok(typeof source.title === 'string' && source.title.trim(), place.id);
    }
  }
});

test('current source batch keeps unknown geometry, entrances and live operating conditions unverified', () => {
  for (const item of [...announcements, ...impacts, ...businesses]) {
    assert.equal(item.geometry, null, item.id);
    for (const field of ['coordinates', 'detour', 'pedestrianPath', 'hoarding', 'expectedCompletionAt']) {
      assert.equal(Object.hasOwn(item, field), false, `${item.id}: ${field}`);
    }
  }
  for (const notice of announcements) {
    assert.equal(notice.currentStatus, 'unverified', notice.id);
    assert.equal(notice.pedestrianAccess, null, notice.id);
    assert.equal(notice.businessAccess, null, notice.id);
  }
  for (const place of businesses) {
    assert.equal(place.operatingStatus, 'unverified', place.id);
    assert.equal(place.openingHours, null, place.id);
    assert.equal(place.accessNote, null, place.id);
  }
  // A named nearby venue does not provide a missing station coordinate.
  assert.ok(businesses.some(place => place.stationIds.includes('S17')));
  assert.equal(stations.find(station => station.id === 'S17').coordinates, null);
});

test('dated road notices and undated EIA planning assessment remain different kinds of evidence', () => {
  const roadNotices = announcements.filter(item => !item.planningOnly);
  const planning = announcements.filter(item => item.planningOnly);
  assert.equal(roadNotices.length, 6);
  assert.equal(planning.length, 1);
  for (const notice of roadNotices) {
    assert.equal(notice.category, 'roadClosure', notice.id);
    for (const field of ['publishAt', 'impactStartAt', 'impactEndAt']) assert.ok(dateOnly(notice[field]), `${notice.id}: ${field}`);
    assert.ok(notice.publishAt <= notice.impactStartAt, notice.id);
    assert.ok(notice.impactEndAt >= notice.impactStartAt, notice.id);
    assert.ok(multilingual(notice.dailyWindow), notice.id);
    assert.ok(multilingual(notice.sourceWindow), notice.id);
    assert.ok(multilingual(notice.roadAccess), notice.id);
  }
  for (const notice of planning) {
    assert.equal(notice.category, 'officialStatement', notice.id);
    for (const field of ['publishAt', 'impactStartAt', 'impactEndAt', 'dailyWindow', 'sourceWindow', 'roadAccess']) {
      assert.equal(notice[field], null, `${notice.id}: ${field}`);
    }
    assert.deepEqual(notice.stationIds, ['S19', 'S30', 'S31']);
    assert.ok(notice.sources.some(source => /EIA.*SEGMENT-2/.test(source.url)), notice.id);
  }
});

test('map impacts and announcements share source facts without gaining an invented geometry or status', () => {
  for (const impact of impacts) {
    const notice = announcements.find(item => item.id === impact.announcementId);
    assert.ok(notice, impact.id);
    const { announcementId, type, ...shared } = impact;
    assert.deepEqual(shared, notice, impact.id);
    assert.equal(type, notice.planningOnly ? 'works' : 'roadClosure', impact.id);
  }
});

test('all supplied narrative fields support four languages, while unverified guidance stays null', () => {
  for (const notice of announcements) {
    for (const key of ['title', 'summary', 'body', 'locationText']) assert.ok(multilingual(notice[key]), `${notice.id}: ${key}`);
    for (const key of ['roadAccess', 'pedestrianAccess', 'businessAccess', 'dailyWindow', 'sourceWindow']) {
      assert.ok(notice[key] === null || multilingual(notice[key]), `${notice.id}: ${key}`);
    }
  }
  for (const place of businesses) {
    for (const key of ['locationText', 'locationDescription']) assert.ok(multilingual(place[key]), `${place.id}: ${key}`);
    for (const key of ['openingHours', 'accessNote']) assert.ok(place[key] === null || multilingual(place[key]), `${place.id}: ${key}`);
  }
  for (const category of ['food', 'retail', 'service']) assert.ok(businesses.some(item => item.category === category), category);
});

test('four historical feedback examples retain original Z locations and cannot be mistaken for active station records', () => {
  assert.equal(sampleFeedback.length, 4);
  assert.deepEqual(sampleFeedback.map(item => item.id), ['FB-20261012-A1B2C3D4', 'FB-20261012-B2C3D4E5', 'FB-20261012-C3D4E5F6', 'FB-20261012-D4E5F6A7']);
  assert.deepEqual(legacyLocations.map(item => item.id), historicalZones.map(item => item.id));
  const legacyIds = new Set(legacyLocations.map(item => item.id));
  const stationIds = new Set(locations.map(item => item.id));
  for (const location of legacyLocations) {
    assert.equal(location.kind, 'legacy-sample');
    assert.match(location.id, /^Z0[1-5]$/);
    assert.equal(stationIds.has(location.id), false);
    assert.deepEqual(location.name, historicalZones.find(zone => zone.id === location.id).name);
  }
  for (const record of sampleFeedback) {
    assert.equal(record.sourceType, 'sample');
    assert.equal(record.schemaVersion, 1);
    assert.ok(legacyIds.has(record.zoneId));
    assert.equal(Object.hasOwn(record, 'locationId'), false);
    assert.ok(multilingual(record.titleTranslations));
    assert.ok(multilingual(record.descriptionTranslations));
    for (const event of record.history) for (const code of codes) assert.ok(historyStrings[code][event.noteKey]);
  }
});
test('primary text, actions, notices and muted text meet the 4.5:1 contrast target',()=>{
  function luminance(hex){const values=hex.match(/[a-f\d]{2}/gi).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2];}
  const css=readFileSync(new URL('../assets/css/styles.css',import.meta.url),'utf8');
  const token=name=>{const hex=css.match(new RegExp('--'+name+':\\s*#([a-f0-9]+)'))[1];return hex.length===3?[...hex].map(c=>c+c).join(''):hex;};
  const pairs=[['ink','paper'],['muted','paper'],['muted','surface'],['paper','green'],['green','green-soft'],['amber','amber-soft'],['error','paper']].map(pair=>pair.map(token));
  for(const [foreground,background] of pairs){const values=[luminance(foreground),luminance(background)].sort((a,b)=>b-a);const ratio=(values[0]+.05)/(values[1]+.05);assert.ok(ratio>=4.5,foreground+'/'+background+': '+ratio);}
});
