import test from 'node:test';
import assert from 'node:assert/strict';
import { routeData, stations } from '../assets/js/route-data.js';
import { geographicStations, geographicRoute, geographicSources } from '../assets/js/route-geography.js';
import { routeStrings } from '../assets/js/route-strings.js';
import { mapController } from './helpers/public-map-controller.mjs';

test('old satellite map links fall back to streets without losing source, station or layer context in any language',async()=>{
  for(const source of ['demo','official']){
    const app=await mapController(`source=${source}&view=satellite&station=S20&impacts=1&detour=0&pedestrian=1`);
    for(const language of ['en','ms','zh-Hans','zh-Hant']){
      app.language(language);
      const query=new URL(app.location.href).searchParams;
      assert.equal(query.get('view'),'streets');assert.equal(query.get('source'),source);assert.equal(query.get('station'),'S20');assert.equal(query.get('detour'),'0');assert.equal(query.get('pedestrian'),'1');
      assert.equal(app.mapMounts.at(-1).view,'streets');assert.equal(app.mapMounts.at(-1).selected,'S20');assert.equal(app.mapMounts.at(-1).source,source);
      assert.deepEqual([...app.markup().matchAll(/data-view="([^"]+)"/g)].map(match=>match[1]),['schematic','streets']);
    }
  }
});

// Offline data-contract checks, not independent validation of the external sources.
const byId = new Map(stations.map(station => [station.id, station]));
const geographicById = new Map(geographicStations.map(station => [station.id, station]));
const branchLists = [routeData.topology.islandBranch, routeData.topology.mainlandBranch];
const edgeKey = (a, b) => [a, b].sort().join(':');
const edges = new Set(branchLists.flatMap(branch => branch.slice(1).map((id, index) => edgeKey(branch[index], id))));
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const httpsSource = value => {
  assert.ok(nonempty(value), 'a source URL must be present');
  const url = new URL(value);
  assert.equal(url.protocol, 'https:');
  assert.ok(url.hostname);
};
const coordinate = value => {
  assert.ok(Array.isArray(value) && value.length === 2, 'only longitude/latitude, without an invented elevation');
  assert.ok(value.every(Number.isFinite));
  assert.ok(Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90, 'valid longitude/latitude ranges');
};

test('the official catalogue lists 22 unique planned stations: 20 regular and 2 provisional', () => {
  assert.equal(stations.length, 22);
  assert.equal(byId.size, 22);
  assert.equal(stations.filter(station => !station.provisional).length, 20);
  assert.deepEqual(stations.filter(station => station.provisional).map(station => station.id).sort(), ['A01', 'S30']);
  assert.deepEqual({
    regular: routeData.authoritativeCount.regularStations,
    provisional: routeData.authoritativeCount.provisionalStations,
    total: routeData.authoritativeCount.totalListed
  }, { regular: 20, provisional: 2, total: 22 });
  httpsSource(routeData.authoritativeCount.source);
  assert.equal(routeData.geometry, null, 'the catalogue must not imply surveyed route geometry');
  for (const station of stations) {
    assert.ok(nonempty(station.name), station.id);
    assert.equal(station.status, 'planned_not_operational', station.id);
    assert.ok(station.sources.length > 0, station.id);
    station.sources.forEach(httpsSource);
  }
});

test('Macallum S19 is the three-way junction; KOMTAR does not connect directly to the mainland branch', () => {
  for (const branch of branchLists) {
    assert.equal(new Set(branch).size, branch.length, 'no duplicated station within a branch');
    branch.forEach(id => assert.ok(byId.has(id), `unknown station ${id}`));
  }
  assert.deepEqual(routeData.topology.mainlandBranch, ['S19', 'S30', 'S31']);
  assert.deepEqual(routeData.topology.islandBranch.filter(id => routeData.topology.mainlandBranch.includes(id)), ['S19']);
  for (const [a, b] of [['S18', 'S19'], ['S19', 'S20'], ['S19', 'S30'], ['S30', 'S31']]) {
    assert.ok(edges.has(edgeKey(a, b)), `${a} must connect to ${b}`);
  }
  assert.ok(!edges.has(edgeKey('S20', 'S30')));
  assert.ok(!edges.has(edgeKey('S20', 'S31')));
  const neighbours = id => [...edges].map(edge => edge.split(':')).filter(pair => pair.includes(id)).flatMap(pair => pair.filter(other => other !== id));
  assert.equal(neighbours('S19').length, 3);
  assert.equal(neighbours('S20').length, 1);
  const visited = new Set(['A01']), queue = ['A01'];
  while (queue.length) for (const id of neighbours(queue.shift())) if (!visited.has(id)) { visited.add(id); queue.push(id); }
  assert.deepEqual([...visited].sort(), [...byId.keys()].sort(), 'all catalogue stations belong to the connected network');
});

test('geographic records match the catalogue, with 21 distinct positions and S17 deliberately unlocated', () => {
  assert.equal(geographicStations.length, stations.length);
  assert.equal(geographicById.size, stations.length);
  assert.deepEqual([...geographicById.keys()].sort(), [...byId.keys()].sort());
  const located = geographicStations.filter(station => station.coordinates !== null);
  assert.equal(located.length, 21);
  assert.equal(new Set(located.map(station => JSON.stringify(station.coordinates))).size, 21);
  assert.deepEqual(geographicStations.filter(station => station.coordinates === null).map(station => station.id), ['S17']);
  const missing = geographicById.get('S17');
  assert.equal(missing.accuracy, 'unverified-no-coordinate');
  assert.equal(missing.legacy, false, 'do not substitute an unmatched legacy station for S17');
  assert.equal(byId.get('S17').coordinates, null);
  for (const station of geographicStations) {
    assert.equal(station.name, byId.get(station.id).name, station.id);
    assert.equal(station.provisional, byId.get(station.id).provisional, station.id);
    if (station.coordinates !== null) coordinate(station.coordinates);
  }
});

test('every geographic reference retains its source and uncertainty instead of claiming current survey accuracy', () => {
  Object.values(geographicSources).forEach(httpsSource);
  for (const station of geographicStations) {
    httpsSource(station.source);
    assert.ok(nonempty(station.accuracy) && nonempty(station.note), station.id);
    if (station.coordinates === null) continue;
    assert.equal(station.horizontalAccuracyMetres, null, `${station.id}: accuracy is unknown, not zero metres`);
    assert.equal(station.currentAlignmentVerified, false, station.id);
    assert.ok(nonempty(station.coordinateMethod), station.id);
    if (station.legacy) {
      assert.equal(station.source, geographicSources.island, station.id);
      assert.equal(station.accuracy, 'legacy-planning-approximate', station.id);
      assert.ok(nonempty(station.legacyName) && nonempty(station.matchMethod) && nonempty(station.matchNote), station.id);
    } else {
      assert.ok(['S30', 'S31'].includes(station.id));
      assert.equal(station.source, geographicSources.mainland);
      assert.equal(station.accuracy, 'official-planning-point-datum-unverified');
      assert.equal(station.sourceCRS, null, 'the EIA coordinate datum must remain explicitly unknown');
      assert.ok(nonempty(station.displayCRSAssumption));
    }
  }
});

test('mainland decimal positions agree with the recorded EIA DMS values without adding precision claims', () => {
  const decimal = dms => {
    const values = dms.match(/\d+(?:\.\d+)?/g).map(Number);
    assert.equal(values.length, 3);
    return (values[0] + values[1] / 60 + values[2] / 3600) * (/[SW]/.test(dms) ? -1 : 1);
  };
  for (const id of ['S30', 'S31']) {
    const catalogue = byId.get(id), geographical = geographicById.get(id), source = catalogue.coordinateSource;
    assert.deepEqual(catalogue.coordinates, geographical.coordinates);
    const recorded = [decimal(source.sourceLongitudeDMS), decimal(source.sourceLatitudeDMS)];
    recorded.forEach((value, index) => assert.ok(Math.abs(value - geographical.coordinates[index]) <= 5e-8, `${id}: DMS conversion/coordinate order`));
    assert.equal(source.sourcePdfPage, geographical.sourcePdfPage);
    assert.equal(source.sourcePrintedPage, geographical.sourcePrintedPage);
    assert.equal(source.source, geographical.source);
    assert.ok(nonempty(source.sourceDatum) && nonempty(source.accuracy));
  }
});

test('GeoJSON keeps earlier station joins separate from the dated EIA map digitization', () => {
  assert.equal(geographicRoute.type, 'FeatureCollection');
  assert.equal(geographicRoute.features.length, 2);
  assert.deepEqual(geographicRoute.features.map(feature => feature.id).sort(), ['island', 'mainland']);
  assert.equal(geographicRoute.metadata.indicative, true);
  assert.ok(nonempty(geographicRoute.metadata.warning));
  for (const feature of geographicRoute.features) {
    const properties = feature.properties;
    assert.equal(feature.type, 'Feature');
    assert.equal(feature.geometry.type, 'LineString');
    assert.equal(properties.indicative, true);
    assert.ok(nonempty(properties.geometryMethod) && nonempty(properties.note));
    const sources = properties.sources ?? [properties.source];
    assert.ok(sources.length > 0);
    sources.forEach(httpsSource);
    assert.ok(feature.geometry.coordinates.length >= 2);
    feature.geometry.coordinates.forEach(coordinate);
    if (feature.id === 'mainland') {
      assert.equal(properties.accuracy, 'EIA-map-digitized-reference');
      assert.equal(properties.currentAlignmentVerified, false);
      assert.equal(properties.horizontalAccuracyMetres, null);
      assert.equal(properties.mapRevisionDate, '2025-09-04');
      assert.equal(properties.sourcePdfPage, 78);
      assert.equal(properties.sourcePrintedPage, 76);
      assert.ok(properties.sourceCRS.includes('32647'));
      assert.equal(properties.source, geographicSources.mainland);
      assert.equal(properties.includesTerminalTrackBeyondS31, true);
      assert.ok(nonempty(properties.stationIdsMeaning));
      assert.ok(feature.geometry.coordinates.length > properties.stationIds.length);
      assert.ok(!feature.geometry.coordinates.some(point => JSON.stringify(point) === JSON.stringify(geographicById.get('S19').coordinates)), 'do not snap a dated trace to the older station reference');
      continue;
    }
    assert.equal(properties.accuracy, 'indicative-station-centre-connections');
    assert.equal(properties.stationIds.length, feature.geometry.coordinates.length);
    properties.stationIds.forEach((id, index) => {
      assert.ok(geographicById.get(id)?.coordinates, `no fabricated/unlocated vertex for ${id}`);
      coordinate(feature.geometry.coordinates[index]);
      assert.deepEqual(feature.geometry.coordinates[index], geographicById.get(id).coordinates, `${feature.id}: ${id}`);
      assert.ok(sources.includes(geographicById.get(id).source), `${id}: coordinate provenance must be included`);
    });
  }
});

test('geographic connections preserve the S19 branch and disclose the unresolved S17 gap', () => {
  for (const [featureId, topologyName] of [['island', 'islandBranch'], ['mainland', 'mainlandBranch']]) {
    const feature = geographicRoute.features.find(item => item.id === featureId);
    const topology = routeData.topology[topologyName];
    assert.deepEqual(feature.properties.stationIds, topology.filter(id => geographicById.get(id).coordinates !== null));
    assert.deepEqual(feature.properties.missingStationIds, topology.filter(id => geographicById.get(id).coordinates === null));
  }
  const island = geographicRoute.features.find(feature => feature.id === 'island');
  assert.deepEqual(island.properties.missingStationIds, ['S17']);
  const mainland = geographicRoute.features.find(feature => feature.id === 'mainland');
  assert.deepEqual(mainland.properties.stationIds, ['S19', 'S30', 'S31']);
  assert.equal(mainland.properties.stationIdsMeaning, 'Topological branch membership only; station points are not trace vertices.');
});

test('all map interface languages have the same complete nonempty keys, including offline recovery guidance', () => {
  const languages = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
  assert.deepEqual(Object.keys(routeStrings).sort(), [...languages].sort());
  const keys = Object.keys(routeStrings.en).sort();
  const required = ['schematic', 'streets', 'satellite', 'online', 'loading', 'loadError', 'partial', 'retry', 'geographicNote', 'geoUnavailable', 'satelliteNote', 'impactNote', 'eiaLine', 'alignmentDetail', 'planSource'];
  for (const language of languages) {
    assert.deepEqual(Object.keys(routeStrings[language]).sort(), keys, language);
    for (const key of required) assert.ok(Object.hasOwn(routeStrings[language], key), `${language}: ${key}`);
    for (const [key, value] of Object.entries(routeStrings[language])) assert.ok(nonempty(value), `${language}: ${key}`);
  }
});
