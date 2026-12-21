"""Independent read-only route audit: raw OSM XML + exported selection, no generator imports."""
from pathlib import Path
import hashlib
import json
import math
import sys
import xml.etree.ElementTree as ET

from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, shape
from shapely.ops import polygonize, transform, unary_union

ROOT = Path(__file__).resolve().parent
ROUTES = json.loads((ROOT / 'selected-routes.json').read_text(encoding='utf-8'))
PROJECT = Transformer.from_crs('EPSG:4326', 'EPSG:32647', always_xy=True).transform


def tags(element):
    return {tag.get('k'): tag.get('v') for tag in element.findall('tag')}


def raw_osm(path):
    root = ET.parse(path).getroot()
    nodes = {n.get('id'): {'coordinates': [float(n.get('lon')), float(n.get('lat'))], 'tags': tags(n)} for n in root.findall('node')}
    ways = {w.get('id'): {'nodes': [n.get('ref') for n in w.findall('nd')], 'tags': tags(w)} for w in root.findall('way')}
    relations = {r.get('id'): {'members': [dict(m.attrib) for m in r.findall('member')], 'tags': tags(r)} for r in root.findall('relation')}
    return nodes, ways, relations


def obstacle_type(t):
    if t.get('building', 'no') != 'no' or t.get('building:part', 'no') != 'no':
        return 'building'
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank':
        return 'water'
    return None


def obstacles(nodes, ways, relations):
    result, incomplete, invalid = [], [], []
    for wid, way in ways.items():
        kind = obstacle_type(way['tags'])
        if not kind:
            continue
        refs = way['nodes']
        if len(refs) < 4 or refs[0] != refs[-1] or any(ref not in nodes for ref in refs):
            incomplete.append('way/' + wid)
            continue
        poly = transform(PROJECT, Polygon([nodes[ref]['coordinates'] for ref in refs]))
        if not poly.is_valid:
            invalid.append('way/' + wid)
            poly = poly.buffer(0)
        if not poly.is_empty:
            result.append({'id': 'way/' + wid, 'kind': kind, 'geometry': poly, 'tags': way['tags']})
    for rid, relation in relations.items():
        kind = obstacle_type(relation['tags'])
        if not kind or relation['tags'].get('type') != 'multipolygon':
            continue
        outer, inner, missing = [], [], False
        for member in relation['members']:
            if member['type'] != 'way':
                continue
            way = ways.get(member['ref'])
            if not way or any(ref not in nodes for ref in way['nodes']):
                missing = True
                continue
            line = transform(PROJECT, LineString([nodes[ref]['coordinates'] for ref in way['nodes']]))
            (inner if member['role'] == 'inner' else outer).append(line)
        # Incomplete relation members are explicitly disclosed, never silently closed.
        if missing or not outer:
            incomplete.append('relation/' + rid)
            continue
        outer_polygons = list(polygonize(unary_union(outer)))
        if not outer_polygons:
            incomplete.append('relation/' + rid)
            continue
        poly = unary_union(outer_polygons)
        if inner:
            poly = poly.difference(unary_union(list(polygonize(unary_union(inner)))))
        if not poly.is_valid:
            invalid.append('relation/' + rid)
            poly = poly.buffer(0)
        result.append({'id': 'relation/' + rid, 'kind': kind, 'geometry': poly, 'tags': relation['tags']})
    return result, incomplete, invalid


def is_forward(way, a, b):
    pairs = list(zip(way['nodes'], way['nodes'][1:]))
    if (a, b) in pairs:
        return 1
    if (b, a) in pairs:
        return -1
    return 0


def access_value(t, mode):
    order = ['motorcar', 'motor_vehicle', 'vehicle', 'access'] if mode == 'detour' else ['foot', 'access']
    return next(((key, t[key]) for key in order if key in t), (None, None))


def check_restrictions(steps, relations):
    violations, relevant, uncertain = [], [], []
    groups = []
    for step in steps:
        if groups and groups[-1]['wayId'] == step['wayId']:
            groups[-1]['end'] = step['toNodeId']
        else:
            groups.append({'wayId': step['wayId'], 'start': step['fromNodeId'], 'end': step['toNodeId']})
    for rid, relation in relations.items():
        t = relation['tags']
        if t.get('type') != 'restriction':
            continue
        restriction = t.get('restriction:motorcar', t.get('restriction:motor_vehicle', t.get('restriction', '')))
        if not restriction:
            continue
        if set(t.get('except', '').split(';')) & {'motorcar', 'motor_vehicle', 'vehicle'}:
            continue
        froms = [m['ref'] for m in relation['members'] if m['role'] == 'from' and m['type'] == 'way']
        tos = [m['ref'] for m in relation['members'] if m['role'] == 'to' and m['type'] == 'way']
        via_nodes = [m['ref'] for m in relation['members'] if m['role'] == 'via' and m['type'] == 'node']
        via_ways = [m['ref'] for m in relation['members'] if m['role'] == 'via' and m['type'] == 'way']
        matches = []
        if via_nodes:
            for previous, following in zip(steps, steps[1:]):
                if previous['wayId'] in froms and previous['toNodeId'] in via_nodes:
                    # Same-way straight continuation is not a U turn.
                    same_way_uturn = previous['wayId'] == following['wayId'] and previous['fromNodeId'] == following['toNodeId']
                    if restriction == 'no_u_turn' and previous['wayId'] == following['wayId'] and not same_way_uturn:
                        continue
                    matches.append(following['wayId'])
        elif via_ways:
            for index, group in enumerate(groups):
                prefix = [group['wayId']] + [item['wayId'] for item in groups[index + 1:index + 1 + len(via_ways)]]
                if group['wayId'] in froms and prefix[1:] == via_ways and index + len(via_ways) + 1 < len(groups):
                    matches.append(groups[index + len(via_ways) + 1]['wayId'])
        if matches:
            relevant.append(rid)
            if any(key.endswith(':conditional') for key in t):
                uncertain.append({'relationId': rid, 'reason': 'conditional turn restriction requires a time-specific interpretation'})
            for chosen in matches:
                if (restriction.startswith('no_') and chosen in tos) or (restriction.startswith('only_') and chosen not in tos):
                    violations.append({'relationId': rid, 'restriction': restriction, 'toWayId': chosen})
    return violations, sorted(set(relevant)), uncertain


def scenario_audit(sid, network):
    path = ROOT / network['source']['snapshot']
    nodes, ways, relations = raw_osm(path)
    areas, incomplete, invalid = obstacles(nodes, ways, relations)
    failures, warnings = [], []
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != network['source']['sha256']:
        failures.append({'check': 'source-hash'})
    hoarding = transform(PROJECT, shape(network['hoarding']))
    if not hoarding.is_valid:
        failures.append({'check': 'invalid-hoarding'})
    results = {}
    closed_edges = {tuple(sorted([step['fromNodeId'], step['toNodeId']])) for step in network['closedSegment']['steps']}
    for mode in ['detour', 'pedestrian', 'closedSegment']:
        route = network[mode]
        steps = route['steps']
        coords, issue = [], []
        route_warnings = []
        layer_tags, conditionals = [], []
        for index, step in enumerate(steps):
            way = ways.get(step['wayId'])
            a, b = step['fromNodeId'], step['toNodeId']
            if way is None or a not in nodes or b not in nodes:
                issue.append({'step': index, 'check': 'missing-raw-object'})
                continue
            direction = is_forward(way, a, b)
            if direction == 0 or direction != step['direction']:
                issue.append({'step': index, 'check': 'not-an-original-adjacent-edge'})
            if index and steps[index - 1]['toNodeId'] != a:
                issue.append({'step': index, 'check': 'disconnected-nodes'})
            if not coords:
                coords.append(nodes[a]['coordinates'])
            coords.append(nodes[b]['coordinates'])
            t = way['tags']
            if mode in ['detour', 'pedestrian']:
                key, value = access_value(t, mode)
                if value in ['no', 'private', 'agricultural', 'forestry']:
                    issue.append({'step': index, 'check': 'access-restricted', 'key': key, 'value': value})
                elif value in ['destination', 'customers', 'delivery', 'permit']:
                    route_warnings.append({'wayId': step['wayId'], 'check': 'limited-access', 'value': value})
                if mode == 'detour':
                    oneway = t.get('oneway', 'yes' if t.get('junction') == 'roundabout' or t.get('highway') == 'motorway' else 'no')
                    if (oneway in ['yes', '1', 'true'] and direction != 1) or (oneway == '-1' and direction != -1):
                        issue.append({'step': index, 'check': 'wrong-oneway-direction'})
                    if oneway not in ['yes', '1', 'true', 'no', '0', 'false', '-1']:
                        route_warnings.append({'wayId': step['wayId'], 'check': 'unresolved-oneway', 'value': oneway})
                    if t.get('highway') in ['footway', 'pedestrian', 'steps', 'cycleway', 'path'] and value not in ['yes', 'designated', 'permissive']:
                        issue.append({'step': index, 'check': 'not-a-motor-road'})
                else:
                    if t.get('highway') in ['motorway', 'motorway_link'] and t.get('foot') not in ['yes', 'designated', 'permissive']:
                        issue.append({'step': index, 'check': 'pedestrian-on-motorway'})
                    if t.get('highway') == 'cycleway' and t.get('foot') not in ['yes', 'designated', 'permissive']:
                        route_warnings.append({'wayId': step['wayId'], 'check': 'cycleway-foot-access-unspecified'})
                    foot_direction = t.get('oneway:foot')
                    if (foot_direction == 'yes' and direction != 1) or (foot_direction == '-1' and direction != -1):
                        issue.append({'step': index, 'check': 'wrong-foot-direction'})
                if tuple(sorted([a, b])) in closed_edges:
                    issue.append({'step': index, 'check': 'reuses-closed-edge'})
                for node_id in [a, b]:
                    nt = nodes[node_id]['tags']
                    nk, nv = access_value(nt, mode)
                    if nv in ['no', 'private']:
                        issue.append({'step': index, 'check': 'restricted-node', 'nodeId': node_id})
                    if nt.get('barrier') and nv not in ['yes', 'designated', 'permissive']:
                        route_warnings.append({'nodeId': node_id, 'check': 'barrier-needs-review', 'barrier': nt['barrier']})
            if any(key in t for key in ['bridge', 'tunnel', 'layer']):
                layer_tags.append({'wayId': step['wayId'], 'tags': {key: t[key] for key in ['bridge', 'tunnel', 'layer'] if key in t}})
            if any(key.endswith(':conditional') for key in t):
                conditionals.append(step['wayId'])
        if coords != route['geometry']['coordinates']:
            issue.append({'check': 'coordinates-differ-from-raw-node-sequence'})
        line = transform(PROJECT, LineString(coords))
        intersections = []
        if mode in ['detour', 'pedestrian']:
            if coords[0] != network['closedSegment']['geometry']['coordinates'][0] or coords[-1] != network['closedSegment']['geometry']['coordinates'][-1]:
                issue.append({'check': 'detour-endpoints-do-not-rejoin-closure-endpoints'})
            for obstacle in areas:
                interior = obstacle['geometry'].buffer(-0.02)
                amount = line.intersection(interior).length if not interior.is_empty else 0
                if amount > 0.01:
                    intersections.append({'object': obstacle['id'], 'kind': obstacle['kind'], 'interiorLengthMetres': round(amount, 3)})
            if intersections:
                issue.append({'check': 'building-or-water-interior-crossing', 'objects': intersections})
            inside_hoarding = line.intersection(hoarding.buffer(-0.02)).length
            if inside_hoarding > 0.01:
                issue.append({'check': 'hoarding-interior-crossing', 'metres': round(inside_hoarding, 3)})
        else:
            inside_hoarding = None
        restriction_violations, relevant, conditional_relations = check_restrictions(steps, relations) if mode == 'detour' else ([], [], [])
        if restriction_violations:
            issue.append({'check': 'turn-restriction', 'relations': restriction_violations})
        route_warnings.extend(conditional_relations)
        if conditionals:
            route_warnings.append({'check': 'conditional-way-access-needs-review', 'wayIds': sorted(set(conditionals))})
        # Layer-tagged edges are reported rather than conflating 2D crossings with graph junctions.
        results[mode] = {
            'stepCount': len(steps), 'coordinatesMatchRaw': coords == route['geometry']['coordinates'],
            'lengthMetresIndependentUTM': round(line.length, 2), 'exportedLengthMetres': route['lengthMetres'],
            'buildingOrWaterIntersections': intersections, 'hoardingInteriorMetres': round(inside_hoarding, 3) if inside_hoarding is not None else None,
            'levelTaggedWays': list({item['wayId']: item for item in layer_tags}.values()),
            'relevantTurnRestrictionIds': relevant, 'issues': issue,
            'warnings': list({json.dumps(item, sort_keys=True): item for item in route_warnings}.values())
        }
        failures.extend({'path': mode, **item} for item in issue)
        warnings.extend({'path': mode, **item} for item in results[mode]['warnings'])
    entry_results = {}
    walking = transform(PROJECT, shape(network['pedestrian']['geometry']))
    walking_nodes = {step[key] for step in network['pedestrian']['steps'] for key in ['fromNodeId', 'toNodeId']}
    for business_id, entry in network['entrances'].items():
        checks = {
            'rawNodeExists': entry['nodeId'] in nodes,
            'coordinatesMatchRaw': entry.get('coordinates') == nodes.get(entry['nodeId'], {}).get('coordinates'),
            'nodeIsOnReferencedWay': entry['nodeId'] in ways.get(entry['wayId'], {}).get('nodes', []),
            'nodeIsOnWalkingRoute': entry['nodeId'] in walking_nodes,
            'distanceToWalkingMetres': round(walking.distance(transform(PROJECT, Point(entry['coordinates']))), 6),
            'insideHoarding': hoarding.contains(transform(PROJECT, Point(entry['coordinates'])))
        }
        if not all(checks[key] for key in ['rawNodeExists', 'coordinatesMatchRaw', 'nodeIsOnReferencedWay', 'nodeIsOnWalkingRoute']) or checks['distanceToWalkingMetres'] > 0.01 or checks['insideHoarding']:
            failures.append({'check': 'entrance-not-connected', 'businessId': business_id, 'details': checks})
        entry_results[business_id] = checks
    for obstacle in areas:
        if hoarding.intersection(obstacle['geometry'].buffer(-0.02)).area > 0.01:
            failures.append({'check': 'hoarding-overlaps-obstacle', 'object': obstacle['id'], 'kind': obstacle['kind']})
    incomplete_review = []
    for identifier in incomplete:
        item = {'object': identifier, 'missingMembers': [], 'outerEnvelopeComplete': False, 'distanceToRoutesMetres': None}
        if identifier.startswith('relation/'):
            relation = relations[identifier.split('/')[1]]
            outer_lines = []
            incomplete_outer = False
            for member in relation['members']:
                if member['type'] != 'way':
                    continue
                way = ways.get(member['ref'])
                available = way and all(ref in nodes for ref in way['nodes'])
                if not available:
                    item['missingMembers'].append(member)
                    if member['role'] != 'inner':
                        incomplete_outer = True
                elif member['role'] != 'inner':
                    outer_lines.append(transform(PROJECT, LineString([nodes[ref]['coordinates'] for ref in way['nodes']])))
            if outer_lines and not incomplete_outer:
                envelope = unary_union(list(polygonize(unary_union(outer_lines))))
                if not envelope.is_empty:
                    item['outerEnvelopeComplete'] = True
                    item['distanceToRoutesMetres'] = {mode: round(envelope.distance(transform(PROJECT, shape(network[mode]['geometry']))), 2) for mode in ['detour', 'pedestrian']}
                    item['distanceToHoardingMetres'] = round(envelope.distance(hoarding), 2)
                    if min(item['distanceToRoutesMetres'].values()) <= 0 or item['distanceToHoardingMetres'] <= 0:
                        failures.append({'check': 'incomplete-obstacle-envelope-needs-review', 'object': identifier})
            if not item['outerEnvelopeComplete']:
                warnings.append({'check': 'incomplete-obstacle-extent-unknown', 'object': identifier})
        incomplete_review.append(item)
    return {
        'stationId': sid, 'sourceSha256': digest, 'sourceHashMatches': digest == network['source']['sha256'],
        'rawCounts': {'nodes': len(nodes), 'ways': len(ways), 'relations': len(relations)},
        'obstaclesChecked': {'building': sum(item['kind'] == 'building' for item in areas), 'water': sum(item['kind'] == 'water' for item in areas), 'multipolygonRelations': sum(item['id'].startswith('relation/') for item in areas)},
        'incompleteObstacleObjects': incomplete, 'invalidObstaclePolygonsRepairedForAudit': invalid,
        'incompleteObstacleReview': incomplete_review,
        'routes': results, 'entrances': entry_results, 'failures': failures, 'warnings': warnings,
        'status': 'pass-with-limitations' if not failures else 'failed'
    }


report = {
    'date': '2026-10-18',
    'method': 'Independent raw XML parse, adjacency and restriction checks, EPSG:32647 Shapely geometry audit; no selection/export function imported or executed.',
    'implementation': 'independent_verify.py',
    'interiorToleranceMetres': 0.02,
    'minimumReportedIntersectionMetres': 0.01,
    'routesSha256': hashlib.sha256((ROOT / 'selected-routes.json').read_bytes()).hexdigest(),
    'scenarios': {sid: scenario_audit(sid, network) for sid, network in ROUTES.items()},
    'limitations': [
        'Checks establish consistency with downloaded OSM data, not survey accuracy, live access or legal navigation suitability.',
        'OSM may omit buildings, barriers, sidewalks or restrictions. Incomplete obstacles are disclosed; no imaginary closure is added.',
        'Road-centreline pedestrian sections are course walking corridors, not proof of a separate sidewalk or step-free access.',
        'Two-dimensional obstacle screening is conservative. Any bridge/tunnel/layer-tagged segment requires level-aware review if an overlap is detected.',
        'The synthetic hoarding and fictional shops remain course scenarios; matching a network node does not identify a real shop entrance.'
    ]
}
report['passed'] = all(not scenario['failures'] for scenario in report['scenarios'].values())
(ROOT / 'geometry-verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'passed': report['passed'], 'scenarios': {sid: {'status': value['status'], 'failures': value['failures'], 'warningCount': len(value['warnings']), 'incompleteObstacles': len(value['incompleteObstacleObjects']), 'obstaclesChecked': value['obstaclesChecked']} for sid, value in report['scenarios'].items()}}, ensure_ascii=False, indent=2))
sys.exit(0 if report['passed'] else 1)
