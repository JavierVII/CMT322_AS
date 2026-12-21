import { demoBusinesses as bundledBusinesses } from '../assets/js/demo-impact-data.js';
const impactOverlay = options => activeImpactOverlay({businesses:bundledBusinesses,...options});
import test from 'node:test';
import assert from 'node:assert/strict';
import { impactOverlay as activeImpactOverlay, scenarioForStation } from '../assets/js/impact-overlay.js';
import { demoScenarios, demoGeoJSON, demoBusinessGeoJSON } from '../assets/js/demo-impact-data.js';
import { officialImpactFeatures } from '../assets/js/official-impact-geometries.js';
import { courseStrings } from '../assets/js/course-strings.js';

const fullLayers = { hoarding: true, detour: true, pedestrian: true };
const featureKinds = overlay => overlay.features.map(feature => feature.properties.type);

test('station lookup finds only the five new course scenarios and never maps retired areas or unlocated S17', () => {
  for (const scenario of demoScenarios) assert.equal(scenarioForStation(scenario.stationId,demoScenarios), scenario);
  for (const unsupported of ['S17', 'S05', 'Z01', 'Z05', '', null]) assert.equal(scenarioForStation(unsupported), undefined);
});

test('default demo overlays contain exactly one station scenario and its linked entrances', () => {
  for (const scenario of demoScenarios) {
    const overlay = impactOverlay({ stationId: scenario.stationId });
    assert.equal(overlay.type, 'FeatureCollection');
    assert.equal(overlay.features.length, 3 + scenario.businessIds.length);
    assert.deepEqual(new Set(featureKinds(overlay)), new Set(['hoarding', 'detour', 'pedestrian', 'entrance']));
    for (const feature of overlay.features) {
      assert.equal(feature.properties.stationId, scenario.stationId);
      assert.equal(feature.properties.scenarioId, scenario.id);
      assert.equal(feature.properties.sourceType, 'demo');
      assert.equal(feature.properties.example, true);
      if (feature.properties.type === 'entrance') assert.ok(scenario.businessIds.includes(feature.properties.businessId));
    }
  }
});

test('layer switches hide their geometry independently and pedestrian off also hides dependent entrances', () => {
  for (const layer of ['hoarding', 'detour', 'pedestrian']) {
    const overlay = impactOverlay({ stationId: 'S07', layers: { ...fullLayers, [layer]: false } });
    const kinds = featureKinds(overlay);
    assert.equal(kinds.includes(layer), false);
    if (layer === 'pedestrian') {
      assert.equal(kinds.includes('entrance'), false);
      assert.deepEqual(new Set(kinds), new Set(['hoarding', 'detour']));
    } else {
      assert.equal(kinds.filter(kind => kind === 'entrance').length, 2);
      assert.ok(kinds.includes('pedestrian'));
    }
  }
});

test('hidden, all-disabled and unsupported-station states return empty collections without fallback geography', () => {
  const cases = [
    { stationId: 'S07', visible: false },
    { stationId: 'S07', layers: { hoarding: false, detour: false, pedestrian: false } },
    { stationId: 'S17' }, { stationId: 'Z01' }, { stationId: 'S05' }, { stationId: undefined }
  ];
  for (const options of cases) assert.deepEqual(impactOverlay(options), { type: 'FeatureCollection', features: [] });
});

test('official mode cannot borrow demonstration geometry when no official geometry has passed review', () => {
  assert.deepEqual(officialImpactFeatures.features, []);
  assert.ok(impactOverlay({ stationId: 'S07' }).features.length > 0);
  for (const stationId of ['S07', 'S19', 'S17', undefined]) {
    for (const noticeId of [null, 'TA01571', 'TA01469', 'not-a-notice']) {
      const overlay = impactOverlay({ source: 'official', stationId, noticeId });
      assert.deepEqual(overlay, { type: 'FeatureCollection', features: [] });
    }
  }
});

test('repeated filtering leaves original demo and official feature collections unchanged', () => {
  const initial = structuredClone({ demoGeoJSON, demoBusinessGeoJSON, officialImpactFeatures });
  for (const scenario of demoScenarios) {
    impactOverlay({ stationId: scenario.stationId });
    impactOverlay({ stationId: scenario.stationId, layers: { ...fullLayers, pedestrian: false } });
    impactOverlay({ stationId: scenario.stationId, visible: false });
    impactOverlay({ source: 'official', stationId: scenario.stationId });
  }
  assert.deepEqual({ demoGeoJSON, demoBusinessGeoJSON, officialImpactFeatures }, initial);
});

test('course-mode guidance, empty state and directory wording are supplied in every supported language', () => {
  const expectedKeys = Object.keys(courseStrings.en).sort();
  for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
    assert.deepEqual(Object.keys(courseStrings[language]).sort(), expectedKeys, language);
    for (const key of ['guideText', 'noneRelated', 'directoryText']) {
      assert.ok(typeof courseStrings[language][key] === 'string' && courseStrings[language][key].trim(), `${language}: ${key}`);
    }
  }
});
