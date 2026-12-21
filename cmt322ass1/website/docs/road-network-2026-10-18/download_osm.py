"""Fetch five small public OSM map extracts once each, retaining untouched XML.

No retries, alternate hosts, or automated traversal. This is an offline research
download, not a runtime map service. Run from any working directory.
"""
from pathlib import Path
import datetime, hashlib, json, math, urllib.request, urllib.error
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
SOURCES = ROOT / 'sources'
SOURCES.mkdir(parents=True, exist_ok=True)
STATIONS = [
    ('S07', 'Jalan Tengah', 100.2833909, 5.3203722),
    ('S08', 'SPICE', 100.2817033, 5.3279226),
    ('S09', 'Bukit Jambul', 100.2908826, 5.3326251),
    ('S19', 'Macallum', 100.3335301, 5.408674),
    ('S20', 'KOMTAR', 100.3335142, 5.4122281),
]
IMPORTANT = ['oneway','access','foot','motor_vehicle','motorcar','vehicle','bridge','tunnel','layer','junction','sidewalk','cycleway','crossing','surface','service','construction']
manifest_path = SOURCES / 'download-manifest.json'
previous = {item['stationId']:item for item in json.loads(manifest_path.read_text(encoding='utf-8'))} if manifest_path.exists() else {}
manifest = []
for station_id, name, lon, lat in STATIONS:
    # 450 m each side; rectangle is about 0.81 square kilometres.
    dy = 450 / 111320
    dx = 450 / (111320 * math.cos(math.radians(lat)))
    bbox = [round(lon-dx,7),round(lat-dy,7),round(lon+dx,7),round(lat+dy,7)]
    url = 'https://api.openstreetmap.org/api/0.6/map?bbox=' + ','.join(map(str,bbox))
    target = SOURCES / (station_id + '.osm')
    item = dict(stationId=station_id, stationName=name, anchor=[lon,lat],
                anchorAccuracy='legacy-planning-approximate; not current station site or entrance',
                bbox=bbox, url=url, retrievedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                source='OpenStreetMap contributors', license='ODbL-1.0',
                copyrightURL='https://www.openstreetmap.org/copyright',
                licenseURL='https://opendatacommons.org/licenses/odbl/1-0/')
    try:
        if target.exists():
            data = target.read_bytes()
            if station_id in previous:
                item = dict(previous[station_id])  # Retain original retrieval time and HTTP metadata.
                if hashlib.sha256(data).hexdigest() != item.get('sha256'):
                    raise ValueError('Local raw XML no longer matches recorded SHA-256')
            else:
                item.update(downloadStatus='local-original-without-download-record',retrievedAt=None)
        else:
            request = urllib.request.Request(url, headers={
                'User-Agent':'MutiaLineHub-CMT322-Coursework/1.0 (bounded offline OSM research)',
                'Accept':'application/xml'})
            with urllib.request.urlopen(request, timeout=45) as response:
                data=response.read()
                item['downloadStatus']=response.status
                item['responseHeaders']={key:response.headers.get(key) for key in ['Content-Type','Last-Modified','ETag','Date']}
            ET.fromstring(data)  # Never retain an HTML error as an OSM extract.
            target.write_bytes(data)
        root=ET.fromstring(data)
        if root.tag != 'osm': raise ValueError('Response is not an OSM XML document')
        item.update(file=str(target.relative_to(ROOT)), bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
                    generator=root.attrib.get('generator'),osmMetadata=root.find('meta').attrib if root.find('meta') is not None else None)
        nodes={n.attrib['id']:{'id':n.attrib['id'],'coordinates':[float(n.attrib['lon']),float(n.attrib['lat'])],
                               'tags':{t.attrib['k']:t.attrib['v'] for t in n.findall('tag')},
                               'version':n.attrib.get('version'),'timestamp':n.attrib.get('timestamp')} for n in root.findall('node')}
        ways=[]
        for way in root.findall('way'):
            tags={t.attrib['k']:t.attrib['v'] for t in way.findall('tag')}
            if not ('highway' in tags or 'building' in tags or 'building:part' in tags): continue
            refs=[n.attrib['ref'] for n in way.findall('nd')]
            ways.append({'id':way.attrib['id'],'nodeIds':refs,'coordinates':[nodes[r]['coordinates'] if r in nodes else None for r in refs],
                         'tags':tags,'accessTags':{key:tags.get(key) for key in IMPORTANT},
                         'version':way.attrib.get('version'),'timestamp':way.attrib.get('timestamp'),
                         'sourceURL':'https://www.openstreetmap.org/way/'+way.attrib['id']})
        relations=[]
        for relation in root.findall('relation'):
            tags={t.attrib['k']:t.attrib['v'] for t in relation.findall('tag')}
            if 'building' in tags or 'building:part' in tags or tags.get('type')=='restriction':
                relations.append({'id':relation.attrib['id'],'tags':tags,'members':[m.attrib for m in relation.findall('member')],
                                  'version':relation.attrib.get('version'),'timestamp':relation.attrib.get('timestamp')})
        inventory=dict(stationId=station_id,bbox=bbox,sourceFile=item['file'],sourceSHA256=item['sha256'],
                       attribution='© OpenStreetMap contributors',license='ODbL-1.0',
                       notes=['null access tags mean not supplied, not permission','Raw XML retains all elements and relations; derived inventory selects highway/building ways and building/restriction relations'],
                       nodes=nodes,ways=ways,relations=relations)
        (SOURCES/(station_id+'-network.json')).write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
        item['counts']={'nodes':len(nodes),'ways':len(root.findall('way')),'relations':len(root.findall('relation')),
                        'highwayWays':sum('highway' in w['tags'] for w in ways),
                        'buildingWays':sum('building' in w['tags'] or 'building:part' in w['tags'] for w in ways),
                        'buildingOrRestrictionRelations':len(relations),'missingWayNodes':sum(p is None for w in ways for p in w['coordinates'])}
    except urllib.error.HTTPError as exc:
        item.update(downloadStatus=exc.code,error=str(exc))
    except Exception as exc:
        item.update(downloadStatus='failed',error=type(exc).__name__+': '+str(exc))
    manifest.append(item)
    (SOURCES/'download-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({key:item[key] for key in ['stationId','downloadStatus','counts','error'] if key in item}),flush=True)
