import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { roadScenarios } from '../assets/js/demo-road-network.js';

const directory = new URL('../docs/road-network-2026-10-18/', import.meta.url);
const selectedBytes = readFileSync(new URL('selected-routes.json', directory));
const selected = JSON.parse(selectedBytes);
const report = JSON.parse(readFileSync(new URL('geometry-verification.json', directory), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Small reader for the saved OSM XML subset. No exporter/parser from application
// generation is reused, and no network or Python packages are needed by this suite.
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, entity) => {
  if (entity.startsWith('#x')) return String.fromCodePoint(parseInt(entity.slice(2), 16));
  if (entity.startsWith('#')) return String.fromCodePoint(Number(entity.slice(1)));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[entity];
});
const attributes = text => Object.fromEntries([...text.matchAll(/([\w:]+)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)]));
function parseOSM(xml) {
  const nodes = new Map(), ways = new Map(), relations = new Map();
  for (const [, type, opening, body = ''] of xml.matchAll(/<(node|way|relation)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)) {
    const attrs = attributes(opening);
    const children = name => [...body.matchAll(new RegExp(`<${name}\\b([^>]*?)\\/>`, 'g'))].map(([, text]) => attributes(text));
    const tags = Object.fromEntries(children('tag').map(({ k, v }) => [k, v]));
    if (type === 'node') nodes.set(attrs.id, { coordinates: [Number(attrs.lon), Number(attrs.lat)], tags });
    if (type === 'way') ways.set(attrs.id, { nodeIds: children('nd').map(({ ref }) => ref), tags });
    if (type === 'relation') relations.set(attrs.id, { members: children('member'), tags });
  }
  return { nodes, ways, relations };
}
const raw = Object.fromEntries(Object.entries(selected).map(([id, network]) => {
  const bytes = readFileSync(new URL(network.source.snapshot, directory));
  return [id, { ...parseOSM(bytes.toString('utf8')), sha256: hash(bytes) }];
}));
const pairKey = (a, b) => [a, b].sort().join(':');
const access = (tags, mode) => (mode === 'detour' ? ['motorcar', 'motor_vehicle', 'vehicle', 'access'] : ['foot', 'access']).map(key => tags[key]).find(value => value !== undefined);
const permitted = value => ['yes', 'designated', 'permissive'].includes(value);

function routeProblems(route, data, mode) {
  const problems = [], coordinates = [];
  for (const [index, step] of route.steps.entries()) {
    const way = data.ways.get(step.wayId), start = data.nodes.get(step.fromNodeId), end = data.nodes.get(step.toNodeId);
    if (!way || !start || !end) { problems.push(`${index}:missing-object`); continue; }
    const edges = way.nodeIds.slice(1).map((id, i) => [way.nodeIds[i], id]);
    const forward = edges.some(([a, b]) => a === step.fromNodeId && b === step.toNodeId);
    const reverse = edges.some(([a, b]) => a === step.toNodeId && b === step.fromNodeId);
    if (!(step.direction === 1 ? forward : step.direction === -1 && reverse)) problems.push(`${index}:non-adjacent-or-direction`);
    if (index && route.steps[index - 1].toNodeId !== step.fromNodeId) problems.push(`${index}:disconnected-node`);
    if (!index) coordinates.push(start.coordinates);
    coordinates.push(end.coordinates);
    if (mode === 'closedSegment') continue;
    const tags = way.tags, accessValue = access(tags, mode);
    if (['no', 'private', 'agricultural', 'forestry', 'destination', 'delivery', 'customers', 'permit'].includes(accessValue)) problems.push(`${index}:restricted-access`);
    if (Object.keys(tags).some(key => key.endsWith(':conditional'))) problems.push(`${index}:conditional-needs-review`);
    if (mode === 'detour') {
      const oneWay = tags['oneway:motorcar'] ?? tags['oneway:motor_vehicle'] ?? tags.oneway ?? (tags.junction === 'roundabout' || tags.highway === 'motorway' ? 'yes' : 'no');
      if ((['yes', 'true', '1'].includes(oneWay) && !forward) || (oneWay === '-1' && !reverse)) problems.push(`${index}:wrong-oneway`);
      if (!['yes', 'true', '1', '-1', 'no', 'false', '0'].includes(oneWay)) problems.push(`${index}:oneway-needs-review`);
      if (['footway', 'pedestrian', 'path', 'steps', 'cycleway'].includes(tags.highway) && !permitted(accessValue)) problems.push(`${index}:not-motor-road`);
    } else {
      if (['motorway', 'motorway_link', 'cycleway'].includes(tags.highway) && !permitted(tags.foot)) problems.push(`${index}:foot-access-needs-review`);
      if ((tags['oneway:foot'] === 'yes' && !forward) || (tags['oneway:foot'] === '-1' && !reverse)) problems.push(`${index}:wrong-foot-direction`);
    }
    for (const node of [start, end]) {
      const value = access(node.tags, mode);
      if (['no', 'private'].includes(value)) problems.push(`${index}:restricted-node`);
      if (node.tags.barrier && !permitted(value)) problems.push(`${index}:barrier-needs-review`);
    }
  }
  if (JSON.stringify(coordinates) !== JSON.stringify(route.geometry.coordinates)) problems.push('coordinates-not-raw-node-chain');
  return problems;
}

function restrictionProblems(steps, relations) {
  const violations = [], relevant = [];
  const groups = steps.filter((step, i) => !i || steps[i - 1].wayId !== step.wayId).map(step => step.wayId);
  for (const [id, relation] of relations) {
    const tags = relation.tags;
    if (tags.type !== 'restriction' || (tags.except ?? '').split(';').some(mode => ['motorcar', 'motor_vehicle', 'vehicle'].includes(mode))) continue;
    const rule = tags['restriction:motorcar'] ?? tags['restriction:motor_vehicle'] ?? tags.restriction;
    if (!rule) continue;
    const members = (role, type) => relation.members.filter(member => member.role === role && member.type === type).map(member => member.ref);
    const from = members('from', 'way'), to = members('to', 'way'), nodes = members('via', 'node'), ways = members('via', 'way');
    const exits = [];
    for (let i = 1; i < steps.length; i++) {
      const previous = steps[i - 1], next = steps[i];
      if (!from.includes(previous.wayId) || !nodes.includes(previous.toNodeId)) continue;
      // A no_u_turn on one way bans reversal at the via node, not continuing ahead.
      if (rule === 'no_u_turn' && previous.wayId === next.wayId && previous.fromNodeId !== next.toNodeId) continue;
      exits.push(next.wayId);
    }
    if (ways.length) for (let i = 0; i + ways.length + 1 < groups.length; i++) {
      if (from.includes(groups[i]) && ways.every((way, offset) => way === groups[i + offset + 1])) exits.push(groups[i + ways.length + 1]);
    }
    if (exits.length) relevant.push(id);
    if (exits.length && Object.keys(tags).some(key => key.endsWith(':conditional'))) violations.push(`${id}:conditional-needs-review`);
    if (exits.some(exit => (rule.startsWith('no_') && to.includes(exit)) || (rule.startsWith('only_') && !to.includes(exit)))) violations.push(`${id}:${rule}`);
  }
  return { violations, relevant: [...new Set(relevant)].sort() };
}

test('published road networks exactly match selections and the independently audited raw snapshots', () => {
  assert.deepEqual(Object.keys(roadScenarios), ['S07', 'S08', 'S09', 'S19', 'S20']);
  assert.deepEqual(roadScenarios, selected);
  assert.equal(report.routesSha256, hash(selectedBytes), 'geometry changes require a fresh independent spatial audit');
  for (const [id, network] of Object.entries(roadScenarios)) {
    assert.equal(network.source.sha256, raw[id].sha256, id);
    assert.equal(report.scenarios[id].sourceSha256, raw[id].sha256, id);
    assert.deepEqual(report.scenarios[id].rawCounts, { nodes: raw[id].nodes.size, ways: raw[id].ways.size, relations: raw[id].relations.size });
    assert.equal(network.notes.navigationSuitable, false);
    assert.equal(network.notes.realTimeVerified, false);
  }
});

test('all route vertices reconstruct from adjacent raw way nodes and honor recorded access and one-way rules', () => {
  for (const [id, network] of Object.entries(roadScenarios)) {
    for (const mode of ['detour', 'pedestrian', 'closedSegment']) {
      assert.ok(network[mode].steps.length > 0);
      assert.deepEqual(routeProblems(network[mode], raw[id], mode), [], `${id}/${mode}`);
      for (const step of network[mode].steps) {
        assert.deepEqual(network.ways[step.wayId].nodeIds, raw[id].ways.get(step.wayId).nodeIds);
        assert.deepEqual(network.ways[step.wayId].tags, raw[id].ways.get(step.wayId).tags);
        assert.deepEqual(network.nodes[step.fromNodeId], raw[id].nodes.get(step.fromNodeId).coordinates);
        assert.deepEqual(network.nodes[step.toNodeId], raw[id].nodes.get(step.toNodeId).coordinates);
      }
    }
    const result = restrictionProblems(network.detour.steps, raw[id].relations);
    assert.deepEqual(result.violations, [], id);
    assert.deepEqual(result.relevant, report.scenarios[id].routes.detour.relevantTurnRestrictionIds, id);
  }
});

test('detours and walking routes rejoin the closure endpoints without using a closed edge', () => {
  for (const [id, network] of Object.entries(roadScenarios)) {
    const closed = network.closedSegment;
    const blockedEdges = new Set(closed.steps.map(step => pairKey(step.fromNodeId, step.toNodeId)));
    for (const mode of ['detour', 'pedestrian']) {
      const route = network[mode];
      assert.equal(route.steps[0].fromNodeId, closed.steps[0].fromNodeId, `${id}/${mode}: A`);
      assert.equal(route.steps.at(-1).toNodeId, closed.steps.at(-1).toNodeId, `${id}/${mode}: B`);
      for (const step of route.steps) assert.equal(blockedEdges.has(pairKey(step.fromNodeId, step.toNodeId)), false, `${id}/${mode}: closure edge`);
    }
  }
});

test('every fictional shop access point is a raw node on both its referenced way and the walking chain', () => {
  let entrances = 0;
  for (const [id, network] of Object.entries(roadScenarios)) {
    const walkingNodes = new Set(network.pedestrian.steps.flatMap(step => [step.fromNodeId, step.toNodeId]));
    for (const [businessId, entry] of Object.entries(network.entrances)) {
      entrances++;
      assert.equal(entry.kind, 'fictional-premise-network-access-point');
      assert.deepEqual(entry.coordinates, raw[id].nodes.get(entry.nodeId).coordinates, businessId);
      assert.ok(raw[id].ways.get(entry.wayId).nodeIds.includes(entry.nodeId), businessId);
      assert.ok(walkingNodes.has(entry.nodeId), businessId);
      const checked = report.scenarios[id].entrances[businessId];
      assert.equal(checked.distanceToWalkingMetres, 0);
      assert.equal(checked.insideHoarding, false);
    }
  }
  assert.equal(entrances, 8);
});

test('bound independent spatial audit finds no downloaded building/water or designed-hoarding crossings', () => {
  assert.equal(report.passed, true);
  for (const [id, checked] of Object.entries(report.scenarios)) {
    assert.deepEqual(checked.failures, [], id);
    assert.deepEqual(checked.warnings, [], id);
    assert.equal(checked.status, 'pass-with-limitations');
    assert.ok(checked.obstaclesChecked.building > 100);
    for (const mode of ['detour', 'pedestrian']) {
      assert.deepEqual(checked.routes[mode].buildingOrWaterIntersections, [], `${id}/${mode}`);
      assert.equal(checked.routes[mode].hoardingInteriorMetres, 0, `${id}/${mode}`);
      assert.deepEqual(checked.routes[mode].levelTaggedWays, [], 'changed grade tags require a new review');
    }
    assert.equal(checked.incompleteObstacleObjects.length, checked.incompleteObstacleReview.length);
    for (const obstacle of checked.incompleteObstacleReview) {
      assert.ok(obstacle.missingMembers.length > 0);
      assert.ok(obstacle.missingMembers.every(member => member.role === 'inner'));
      assert.equal(obstacle.outerEnvelopeComplete, true);
      assert.ok(Object.values(obstacle.distanceToRoutesMetres).every(distance => distance > 400));
      assert.ok(obstacle.distanceToHoardingMetres > 400);
    }
  }
});

test('raw topology checks reject synthetic jumps, reversed one-way travel and private access', () => {
  const data = parseOSM('<osm><node id="1" lon="100" lat="5"/><node id="2" lon="100.01" lat="5"/><node id="3" lon="100.02" lat="5"/><way id="a"><nd ref="1"/><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/><tag k="oneway" v="yes"/></way></osm>');
  const route = { steps: [{ wayId: 'a', fromNodeId: '1', toNodeId: '2', direction: 1 }], geometry: { type: 'LineString', coordinates: [[100, 5], [100.01, 5]] } };
  assert.deepEqual(routeProblems(route, data, 'detour'), []);
  const reversed = { steps: [{ wayId: 'a', fromNodeId: '2', toNodeId: '1', direction: -1 }], geometry: { type: 'LineString', coordinates: [[100.01, 5], [100, 5]] } };
  assert.ok(routeProblems(reversed, data, 'detour').includes('0:wrong-oneway'));
  assert.deepEqual(routeProblems(reversed, data, 'pedestrian'), [], 'motor oneway does not prohibit walking in reverse');
  const jump = structuredClone(route);
  jump.steps[0].toNodeId = '3';
  jump.geometry.coordinates[1] = [100.02, 5];
  assert.ok(routeProblems(jump, data, 'detour').includes('0:non-adjacent-or-direction'));
  data.ways.get('a').tags.access = 'private';
  assert.ok(routeProblems(route, data, 'detour').includes('0:restricted-access'));
});

test('turn checks reject node-via and way-via forbidden turns and preserve same-way straight continuation', () => {
  const steps = [{ wayId: 'a', fromNodeId: '1', toNodeId: '2' }, { wayId: 'b', fromNodeId: '2', toNodeId: '3' }, { wayId: 'c', fromNodeId: '3', toNodeId: '4' }];
  const member = (type, ref, role) => ({ type, ref, role });
  const relation = (rule, members) => ({ tags: { type: 'restriction', restriction: rule }, members });
  const nodeRule = relation('no_left_turn', [member('way', 'a', 'from'), member('node', '2', 'via'), member('way', 'b', 'to')]);
  assert.deepEqual(restrictionProblems(steps, new Map([['r1', nodeRule]])).violations, ['r1:no_left_turn']);
  const wayRule = relation('only_straight_on', [member('way', 'a', 'from'), member('way', 'b', 'via'), member('way', 'x', 'to')]);
  assert.deepEqual(restrictionProblems(steps, new Map([['r2', wayRule]])).violations, ['r2:only_straight_on']);
  const uTurn = relation('no_u_turn', [member('way', 'a', 'from'), member('node', '2', 'via'), member('way', 'a', 'to')]);
  const straight = [steps[0], { wayId: 'a', fromNodeId: '2', toNodeId: '3' }];
  assert.deepEqual(restrictionProblems(straight, new Map([['r3', uTurn]])).violations, []);
  straight[1].toNodeId = '1';
  assert.deepEqual(restrictionProblems(straight, new Map([['r3', uTurn]])).violations, ['r3:no_u_turn']);
});
