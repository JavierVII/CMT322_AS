import test from 'node:test';
import assert from 'node:assert/strict';
import { demoAsOf, demoDataNotice, demoScenarios, demoAnnouncements, demoBusinesses, demoGeoJSON, demoBusinessGeoJSON } from '../assets/js/demo-impact-data.js';
import { announcements, impacts, businesses } from '../assets/js/data.js';
import { stations } from '../assets/js/route-data.js';
import { geographicStations } from '../assets/js/route-geography.js';
import { roadScenarios } from '../assets/js/demo-road-network.js';
import { zones as legacyZones, announcements as legacyAnnouncements, businesses as legacyBusinesses, sampleFeedback } from '../assets/js/legacy-data.js';

const languages = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const multilingual = object => languages.every(locale => typeof object?.[locale] === 'string' && object[locale].trim());
const demoRecords = [...demoScenarios, ...demoAnnouncements, ...demoBusinesses];
const features = [...demoGeoJSON.features, ...demoBusinessGeoJSON.features];
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

test('course dataset contains five scenarios, six notices, eight businesses and explicit demo provenance', () => {
  assert.equal(demoScenarios.length, 5);
  assert.equal(demoAnnouncements.length, 6);
  assert.equal(demoBusinesses.length, 8);
  assert.equal(demoGeoJSON.features.length, 15);
  assert.equal(demoBusinessGeoJSON.features.length, 8);
  assert.ok(multilingual(demoDataNotice));
  assert.equal(new Set(demoRecords.map(record => record.id)).size, demoRecords.length);
  for (const record of demoRecords) {
    assert.equal(record.sourceType, 'demo', record.id);
    assert.equal(record.example, true, record.id);
    assert.equal(record.asOf, demoAsOf, record.id);
    assert.deepEqual(record.sources, [], record.id);
    assert.ok(stations.some(station => station.id === record.stationId), record.id);
    assert.deepEqual(record.stationIds, [record.stationId], record.id);
  }
});

test('the fixed fictional snapshot agrees with planned, in-progress and completed scenario windows', () => {
  assert.equal(demoAsOf, '2026-10-26');
  assert.ok(validDate(demoAsOf));
  for (const scenario of demoScenarios) {
    assert.ok(validDate(scenario.impactStartAt), scenario.id);
    assert.ok(validDate(scenario.impactEndAt), scenario.id);
    assert.ok(scenario.impactEndAt >= scenario.impactStartAt, scenario.id);
    assert.equal(scenario.expectedCompletionAt, scenario.impactEndAt, scenario.id);
    const expected = demoAsOf < scenario.impactStartAt ? 'planned' : demoAsOf > scenario.impactEndAt ? 'completed' : 'inProgress';
    assert.equal(scenario.status, expected, scenario.id);
  }
  assert.deepEqual(new Set(demoScenarios.map(scenario => scenario.status)), new Set(['planned', 'inProgress', 'completed']));
  for (const record of [...demoScenarios, ...demoAnnouncements]) {
    for (const locale of languages) {
      assert.equal(record.dailyWindow[locale], '08:00–18:00', record.id);
      assert.ok(record.sourceWindow[locale].includes(record.impactStartAt), record.id);
      assert.ok(record.sourceWindow[locale].includes(record.impactEndAt), record.id);
      assert.ok(record.sourceWindow[locale].includes(record.dailyWindow[locale]), record.id);
    }
  }
});

test('course announcements retain three categories and consistent scenario references without official-source claims', () => {
  for (const category of ['roadClosure', 'progressUpdate', 'officialStatement']) {
    assert.equal(demoAnnouncements.filter(notice => notice.category === category).length, 2, category);
  }
  for (const notice of demoAnnouncements) {
    const scenario = demoScenarios.find(item => item.id === notice.scenarioId);
    assert.ok(scenario, notice.id);
    assert.ok(scenario.announcementIds.includes(notice.id), notice.id);
    assert.equal(notice.stationId, scenario.stationId, notice.id);
    assert.equal(notice.impactStartAt, scenario.impactStartAt, notice.id);
    assert.equal(notice.impactEndAt, scenario.impactEndAt, notice.id);
    assert.equal(notice.currentStatus, scenario.status, notice.id);
    assert.ok(validDate(notice.publishAt), notice.id);
    for (const key of ['title', 'summary', 'body', 'locationText', 'roadAccess', 'pedestrianAccess', 'businessAccess', 'dailyWindow', 'sourceWindow']) {
      assert.ok(multilingual(notice[key]), `${notice.id}: ${key}`);
    }
    if (notice.category === 'officialStatement') {
      // The category is a filter, not publisher authentication. Public copy now
      // identifies examples through the data-mode badge and source disclosure.
      assert.equal(notice.sourceType, 'demo');
      assert.equal(notice.example, true);
      assert.deepEqual(notice.sources, []);
      assert.equal(notice.geometryProvenance.realWorksVerified, false);
    }
  }
});

test('each scenario uses saved OSM paths and distinguishes designed closures from verified road geometry', () => {
  for (const scenario of demoScenarios) {
    for (const key of ['name', 'title', 'summary', 'description', 'vehicleAccess', 'pedestrianAccess', 'businessAccess']) {
      assert.ok(multilingual(scenario[key]), `${scenario.id}: ${key}`);
    }
    assert.equal(scenario.geometry.hoarding.type, 'Polygon');
    assert.equal(scenario.geometry.detour.type, 'LineString');
    assert.equal(scenario.geometry.pedestrian.type, 'LineString');
    const ring = scenario.geometry.hoarding.coordinates[0];
    assert.ok(ring.length >= 4);
    assert.deepEqual(ring[0], ring.at(-1));
    for (const kind of ['detour', 'pedestrian']) assert.ok(scenario.geometry[kind].coordinates.length >= 2);
    const original = geographicStations.find(station => station.id === scenario.stationId);
    const network = roadScenarios[scenario.stationId];
    assert.equal(scenario.roadNetwork, network);
    for (const mode of ['detour', 'pedestrian']) assert.deepEqual(scenario.geometry[mode], network[mode].geometry);
    assert.deepEqual(scenario.geometry.hoarding, network.hoarding);
    const provenance = scenario.geometryProvenance;
    assert.equal(provenance.kind, 'osm-network-course-scenario');
    assert.deepEqual(provenance.anchor.coordinates, original.coordinates);
    assert.equal(provenance.anchor.source, original.source);
    assert.equal(provenance.anchor.accuracy, original.accuracy);
    assert.equal(provenance.anchor.currentAlignmentVerified, false);
    assert.equal(provenance.anchor.role, 'query-area-background-only');
    for (const flag of ['realWorksVerified', 'navigationSuitable']) assert.equal(provenance[flag], false, flag);
    assert.equal(provenance.osmGeometryUsed, true);
    assert.equal(provenance.source, network.source);
    assert.equal(provenance.hoardingDesign.measured, false);
    assert.ok(multilingual(provenance.notice));
    const scenarioFeatures = demoGeoJSON.features.filter(feature => feature.properties.scenarioId === scenario.id);
    assert.equal(scenarioFeatures.length, 3);
    assert.deepEqual(new Set(scenarioFeatures.map(feature => feature.properties.type)), new Set(['hoarding', 'detour', 'pedestrian']));
    for (const feature of scenarioFeatures) assert.deepEqual(feature.geometry, scenario.geometry[feature.properties.type]);
  }
  for (const feature of features) {
    assert.equal(feature.type, 'Feature');
    assert.equal(feature.properties.sourceType, 'demo');
    assert.equal(feature.properties.example, true);
    assert.equal(feature.properties.asOf, demoAsOf);
    const visit = coordinates => {
      if (typeof coordinates[0] === 'number') {
        assert.equal(coordinates.length, 2);
        assert.ok(Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1]));
        assert.ok(coordinates[0] > 100 && coordinates[0] < 101 && coordinates[1] > 5 && coordinates[1] < 6);
      } else coordinates.forEach(visit);
    };
    visit(feature.geometry.coordinates);
  }
});

test('all fictional business access points connect to saved walking nodes without claiming surveyed doors', () => {
  assert.deepEqual(new Set(demoBusinesses.map(business => business.category)), new Set(['food', 'retail', 'service']));
  assert.deepEqual(new Set(demoBusinesses.map(business => business.operatingStatus)), new Set(['operatingDuringWorks', 'temporarilyClosed']));
  for (const business of demoBusinesses) {
    const scenario = demoScenarios.find(item => item.id === business.scenarioId);
    assert.ok(scenario.businessIds.includes(business.id), business.id);
    assert.equal(business.stationId, scenario.stationId);
    assert.equal(business.relationship, 'fictional-course-premise');
    assert.ok(typeof business.name === 'string' && business.name.trim());
    assert.equal(business.sourceType, 'demo');
    assert.equal(business.example, true);
    for (const key of ['openingHours', 'locationText', 'locationDescription', 'accessNote']) assert.ok(multilingual(business[key]), `${business.id}: ${key}`);
    assert.equal(business.entrance.type, 'Point');
    assert.deepEqual(business.geometry, business.entrance);
    assert.ok(scenario.geometry.pedestrian.coordinates.some(coordinate => JSON.stringify(coordinate) === JSON.stringify(business.entrance.coordinates)), business.id);
    const reference = scenario.roadNetwork.entrances[business.id];
    assert.equal(business.entranceReference.nodeId, reference.nodeId);
    assert.equal(business.entranceReference.wayId, reference.wayId);
    assert.equal(business.entranceReference.source, scenario.roadNetwork.source);
    assert.deepEqual(business.entrance.coordinates, reference.coordinates);
    const marker = demoBusinessGeoJSON.features.find(feature => feature.properties.businessId === business.id);
    assert.equal(marker.properties.type, 'entrance');
    assert.equal(marker.properties.scenarioId, scenario.id);
    assert.equal(marker.properties.osmNodeId, reference.nodeId);
    assert.equal(marker.properties.osmWayId, reference.wayId);
    assert.equal(marker.properties.realEntranceVerified, false);
    assert.deepEqual(marker.geometry, business.entrance);
  }
  for (const scenario of demoScenarios) {
    assert.ok(scenario.businessIds.length > 0);
    assert.deepEqual(Object.keys(scenario.roadNetwork.entrances), scenario.businessIds);
  }
});

test('course examples remain separate from official datasets and never reuse legacy identities or change historical feedback', () => {
  const officialRecords = [...announcements, ...impacts, ...businesses];
  const legacyRecords = [...legacyZones, ...legacyAnnouncements, ...legacyBusinesses, ...sampleFeedback];
  const excludedIds = new Set([...officialRecords, ...legacyRecords].map(record => record.id));
  for (const record of demoRecords) {
    assert.equal(excludedIds.has(record.id), false, record.id);
    assert.equal(Object.hasOwn(record, 'zoneId'), false, record.id);
    assert.equal(Object.hasOwn(record, 'zoneIds'), false, record.id);
    assert.doesNotMatch(record.stationId, /^Z/);
  }
  for (const record of officialRecords) {
    assert.notEqual(record.sourceType, 'demo');
    assert.notEqual(record.example, true);
    assert.equal(record.geometry, null);
    assert.equal(demoRecords.includes(record), false);
  }
  for (const record of sampleFeedback) {
    assert.equal(record.schemaVersion, 1);
    assert.equal(record.sourceType, 'sample');
    assert.match(record.zoneId, /^Z0[1-5]$/);
    assert.equal(Object.hasOwn(record, 'locationId'), false);
    assert.equal(Object.hasOwn(record, 'scenarioId'), false);
  }
  assert.equal(geographicStations.find(station => station.id === 'S17').coordinates, null);
  assert.equal(demoScenarios.some(scenario => scenario.stationId === 'S17'), false);
});
