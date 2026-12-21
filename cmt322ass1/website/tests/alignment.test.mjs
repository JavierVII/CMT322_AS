import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { geographicRoute, geographicStations } from '../assets/js/route-geography.js';

const evidence = new URL('../docs/alignment-verification-2026-10-18/', import.meta.url);
const json = async name => JSON.parse(await readFile(new URL(name, evidence), 'utf8'));

test('the published cross-sea line exactly preserves the reviewed digitization and provenance', async () => {
  const traced = await json('eia-segment2-digitized-reference.geojson');
  const shipped = geographicRoute.features.find(feature => feature.id === 'mainland');
  assert.deepEqual(shipped.geometry, traced.geometry, 'do not smooth, snap or infer additional vertices');
  for (const key of ['source', 'sourcePdfPage', 'sourcePrintedPage', 'mapRevisionDate', 'sourceCRS', 'accuracy', 'geometryMethod']) {
    assert.equal(shipped.properties[key], traced.properties[key], key);
  }
  assert.equal(geographicStations.find(station => station.id === 'S17').coordinates, null);
  for (const [longitude, latitude] of shipped.geometry.coordinates) {
    assert.ok(longitude > 100.33 && longitude < 100.38 && latitude > 5.38 && latitude < 5.42);
  }
  assert.notDeepEqual(shipped.geometry.coordinates.at(-1), geographicStations.find(station => station.id === 'S31').coordinates, 'a terminal track endpoint is not a station position');
});

test('the calibration retains separate fit and check ticks and does not claim survey accuracy', async () => {
  const calibration = await json('eia-segment2-georeferencing.json');
  for (const axis of ['longitude', 'latitude']) {
    const training = calibration.trainingTickIndices[axis];
    const holdout = calibration.holdoutTickIndices[axis];
    assert.ok(training.length >= 3 && holdout.length >= 2);
    assert.ok(holdout.every(index => !training.includes(index)), 'check ticks must not be used for fitting');
  }
  assert.ok(calibration.maxAbsHoldoutConstraintResidualMetres < 8, 'internal registration consistency only');
  assert.match(calibration.sourceStrokeUncertainty, /not.*(?:total error|survey accuracy)/i);
  for (const station of Object.values(calibration.stationHoldouts)) {
    assert.match(station.interpretation, /NOT an independently measured positional error/);
  }
  assert.equal(geographicRoute.features.find(feature => feature.id === 'mainland').properties.horizontalAccuracyMetres, null);
});
