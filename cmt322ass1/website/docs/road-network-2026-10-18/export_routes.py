"""Publish the five visually reviewed OSM-backed course routes, without runtime routing."""
import json, math
from pathlib import Path
from shapely.geometry import LineString, box, mapping
from select_routes import ROOT, Network

WEBSITE=ROOT.parent.parent
selection={'S07':0,'S08':0,'S09':0,'S19':0,'S20':1}
businesses={'S07':['DB01','DB02'],'S08':['DB03','DB04'],'S09':['DB05'],'S19':['DB06'],'S20':['DB07','DB08']}
output={};public_features=[]
for id,index in selection.items():
 net=Network(id);c=json.loads((ROOT/f'{id}-candidates.json').read_text('utf8'))[index]
 if id=='S09':c['closedWayName']='unnamed road'
 route_nodes=[c['pedestrian']['steps'][0]['fromNodeId']]+[s['toNodeId'] for s in c['pedestrian']['steps']]
 lengths=[0]
 for a,b in zip(route_nodes,route_nodes[1:]):lengths.append(lengths[-1]+math.dist(net.xy[a],net.xy[b]))
 entrances={};used=set()
 for j,business_id in enumerate(businesses[id]):
  fraction=.47 if len(businesses[id])==1 else [.38,.68][j]
  # Existing OSM vertices only; prefer a separately mapped footway where present.
  preferred=[i for i in range(1,len(route_nodes)-1) if net.ways[c['pedestrian']['steps'][i-1]['wayId']]['tags']['highway'] in ['footway','pedestrian','path']]
  pool=preferred or list(range(1,len(route_nodes)-1))
  k=min((k for k in pool if route_nodes[k] not in used),key=lambda k:abs(lengths[k]-lengths[-1]*fraction));used.add(route_nodes[k])
  step=c['pedestrian']['steps'][k-1]
  entrances[business_id]={'nodeId':route_nodes[k],'wayId':step['wayId'],'coordinates':net.nodes[route_nodes[k]]['coordinates'],'kind':'fictional-premise-network-access-point'}
 usedways=set(s['wayId'] for kind in ['closedSegment','detour','pedestrian'] for s in c[kind]['steps'])
 ways={w:{'nodeIds':net.ways[w]['nodeIds'],'tags':net.ways[w]['tags'],'url':'https://www.openstreetmap.org/way/'+w} for w in usedways}
 allnodes=set(n for w in ways.values() for n in w['nodeIds'])
 source={'provider':'OpenStreetMap contributors','url':'https://www.openstreetmap.org/copyright','license':'ODbL-1.0','retrievedOn':'2026-10-18','snapshot':f'sources/{id}.osm','sha256':net.raw['sourceSHA256'],'bbox':net.bbox}
 bounds=LineString([net.project(p) for kind in ['detour','pedestrian'] for p in c[kind]['geometry']['coordinates']]).bounds
 clip=box(bounds[0]-25,bounds[1]-25,bounds[2]+25,bounds[3]+25)
 context=[]
 for w in net.ways.values():
  if not w['tags'].get('highway'):continue
  line=LineString([net.xy[n] for n in w['nodeIds']])
  if not line.intersects(clip):continue
  context.append({'type':'Feature','geometry':{'type':'LineString','coordinates':w['coordinates']},'properties':{'kind':'road','osmWayId':w['id'],'highway':w['tags']['highway'],'name':w['tags'].get('name',''),'source':'OSM'}})
 for i,p in enumerate(net.buildings):
  if p.intersects(clip):context.append({'type':'Feature','geometry':{'type':'Polygon','coordinates':[[net.unproject(v) for v in p.exterior.coords]]},'properties':{'kind':'building-context','source':'OSM','contextIndex':i}})
 output[id]={'stationId':id,'closedWayName':c['closedWayName'],'source':source,'detour':c['detour'],'pedestrian':c['pedestrian'],'closedSegment':c['closedSegment'],'hoarding':c['hoarding'],'hoardingDesign':{'widthMetres':4,'startFraction':.22,'endFraction':.78,'measured':False},'entrances':entrances,'ways':ways,'nodes':{n:net.nodes[n]['coordinates'] for n in allnodes},'localContext':{'type':'FeatureCollection','features':context},'notes':{'fictionalClosure':True,'realTimeVerified':False,'navigationSuitable':False,'pedestrianRoadCorridorsMayNotHaveMappedSidewalks':True,'dedicatedFootMetres':c['dedicatedFootMetres']}}
 for kind in ['closedSegment','detour','pedestrian']:
  public_features.append({'type':'Feature','geometry':c[kind]['geometry'],'properties':{'stationId':id,'kind':kind,'sourceType':'demo','arrangementIsFictional':True,'source':source,'steps':c[kind]['steps']}})
 public_features+=context

(ROOT/'selected-routes.json').write_text(json.dumps(output,indent=2,ensure_ascii=False),encoding='utf8')
(WEBSITE/'assets/js/demo-road-network.js').write_text('// Generated from reviewed OSM extracts. © OpenStreetMap contributors, ODbL-1.0.\n// See docs/road-network-2026-10-18/export_routes.py; arrangements remain coursework.\nexport const roadScenarios='+json.dumps(output,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
(WEBSITE/'assets/data').mkdir(exist_ok=True)
(WEBSITE/'assets/data/course-road-network.geojson').write_text(json.dumps({'type':'FeatureCollection','attribution':'© OpenStreetMap contributors','license':'https://opendatacommons.org/licenses/odbl/1-0/','features':public_features},ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(json.dumps({id:{'vehicleVertices':len(c['detour']['geometry']['coordinates']),'pedestrianVertices':len(c['pedestrian']['geometry']['coordinates']),'entrances':c['entrances']} for id,c in output.items()},indent=2))
