"""Offline quality inventory for the saved OSM extracts; no network operations."""
from pathlib import Path
import collections, json, xml.etree.ElementTree as ET

root=Path(__file__).resolve().parent/'sources'
results=[]
for path in sorted(root.glob('S*-network.json')):
    data=json.loads(path.read_text(encoding='utf-8'))
    raw=ET.parse(root/(data['stationId']+'.osm')).getroot()
    ids={kind:{element.attrib['id'] for element in raw.findall(kind)} for kind in ['node','way','relation']}
    highways=[way for way in data['ways'] if 'highway' in way['tags']]
    missing=[{'relationId':relation['id'],'member':member} for relation in data['relations'] for member in relation['members'] if member['ref'] not in ids.get(member['type'],set())]
    item={
        'stationId':data['stationId'],
        'highwayTypes':dict(collections.Counter(way['tags']['highway'] for way in highways)),
        'accessTagPresence':{key:sum(key in way['tags'] for way in highways) for key in ['oneway','access','foot','motor_vehicle','bridge','tunnel','layer','sidewalk']},
        'restrictionRelations':sum(relation['tags'].get('type')=='restriction' for relation in data['relations']),
        'buildingRelations':sum('building' in relation['tags'] or 'building:part' in relation['tags'] for relation in data['relations']),
        'missingRelationMembers':missing,
        'namedHighways':sorted({way['tags']['name'] for way in highways if 'name' in way['tags']}),
    }
    results.append(item)
(root/'data-quality.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'extracts':len(results),'qualityFile':str(root/'data-quality.json')}))
