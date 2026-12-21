"""Build review candidates from downloaded OSM nodes; never invent routing vertices.
Run with the workspace road-qa dependency directory on PYTHONPATH.
"""
import json, math, heapq
import xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import polygonize, unary_union

ROOT=Path(__file__).parent
IDS=['S07','S08','S09','S19','S20']
CAR={'residential','unclassified','living_street','tertiary','secondary','primary','service','tertiary_link','secondary_link','primary_link'}
FOOT=CAR|{'footway','pedestrian','path','steps','cycleway'}
DENY={'no','private','agricultural','forestry','delivery','customers','destination'}

class Network:
 def __init__(self,id):
  self.id=id;self.raw=json.loads((ROOT/'sources'/f'{id}-network.json').read_text('utf-8'))
  self.nodes=self.raw['nodes'];self.ways={w['id']:w for w in self.raw['ways']}
  # The JSON catalogue filters by tags. Pull untagged multipolygon member ways
  # from the original XML as well, so building/water checks do not omit them.
  for el in ET.parse(ROOT/'sources'/f'{id}.osm').getroot().findall('way'):
   if el.attrib['id'] not in self.ways:
    ns=[n.attrib['ref'] for n in el.findall('nd')]
    if all(n in self.nodes for n in ns):self.ways[el.attrib['id']]={'id':el.attrib['id'],'nodeIds':ns,'coordinates':[self.nodes[n]['coordinates'] for n in ns],'tags':{t.attrib['k']:t.attrib['v'] for t in el.findall('tag')}}
  self.bbox=self.raw['bbox'];self.center=[(self.bbox[0]+self.bbox[2])/2,(self.bbox[1]+self.bbox[3])/2]
  self.cos=math.cos(math.radians(self.center[1]));self.xy={n:self.project(v['coordinates']) for n,v in self.nodes.items()}
  buildings=[]
  for w in self.ways.values():
   if (w['tags'].get('building') not in [None,'no'] or w['tags'].get('building:part') not in [None,'no'] or w['tags'].get('natural')=='water') and w['nodeIds'][0]==w['nodeIds'][-1]:
    p=Polygon([self.xy[n] for n in w['nodeIds']]);
    if p.is_valid:buildings.append(p)
  for rel in self.raw['relations']:
   if rel['tags'].get('building') not in [None,'no'] or rel['tags'].get('natural')=='water':
    outer=[LineString([self.xy[n] for n in self.ways[m['ref']]['nodeIds']]) for m in rel['members'] if m['type']=='way' and m['role']=='outer' and m['ref'] in self.ways]
    if outer:buildings.extend(polygonize(unary_union(outer)))
  self.buildings=buildings;self.obstacles=unary_union(buildings).buffer(-.25)
  self.restrictions=[];self.excluded=set()
  for rel in self.raw['relations']:
   if rel['tags'].get('type')!='restriction':continue
   if any(m['type']=='way' and m['role']=='via' for m in rel['members']) or any('conditional' in k for k in rel['tags']):
    self.excluded.update(m['ref'] for m in rel['members'] if m['type']=='way');continue
   d={m['role']:m['ref'] for m in rel['members']};d['kind']=rel['tags'].get('restriction','');d['except']=rel['tags'].get('except','');self.restrictions.append(d)
  self.graphs={mode:self.graph(mode) for mode in ['vehicle','pedestrian']}
 def project(self,p):return ((p[0]-self.center[0])*111320*self.cos,(p[1]-self.center[1])*111320)
 def unproject(self,p):return [round(self.center[0]+p[0]/(111320*self.cos),7),round(self.center[1]+p[1]/111320,7)]
 def inside(self,n):
  x,y=self.nodes[n]['coordinates'];a,b,c,d=self.bbox;return a+.0001<x<c-.0001 and b+.0001<y<d-.0001
 def allowed(self,w,mode):
  t=w['tags'];h=t.get('highway');key='motorcar' if mode=='vehicle' else 'foot'
  if h not in (CAR if mode=='vehicle' else FOOT) or t.get('area')=='yes' or t.get('indoor')=='yes' or t.get('golf'):return False
  if w['id'] in self.excluded or t.get('construction') or t.get('proposed'):return False
  if any('conditional' in k for k in t):return False
  # Avoid grade separation in the five teaching examples rather than inventing transitions.
  if t.get('layer','0')!='0' or t.get('bridge') not in [None,'no'] or t.get('tunnel') not in [None,'no']:return False
  levels=[key,'motor_vehicle','vehicle','access'] if mode=='vehicle' else ['foot','access']
  access=next((t[k] for k in levels if k in t),None)
  if access in DENY:return False
  if mode=='vehicle' and t.get('service') in ['driveway','parking_aisle','emergency_access']:return False
  if mode=='pedestrian' and h=='cycleway' and t.get('foot') not in ['yes','designated','permissive']:return False
  return True
 def graph(self,mode):
  graph=defaultdict(list)
  for w in self.ways.values():
   if not self.allowed(w,mode):continue
   t=w['tags'];one=t.get('oneway', 'yes' if t.get('junction')=='roundabout' else 'no') if mode=='vehicle' else t.get('oneway:foot','no')
   for a,b in zip(w['nodeIds'],w['nodeIds'][1:]):
    if not self.inside(a) or not self.inside(b) or a==b:continue
    # Gate/bollard/fence nodes are not treated as known open connections.
    if any(self.nodes[n]['tags'].get('barrier') not in [None,'kerb'] or self.nodes[n]['tags'].get('access') in DENY for n in [a,b]):continue
    line=LineString([self.xy[a],self.xy[b]]);length=line.length
    if length<.1 or line.intersects(self.obstacles):continue
    for u,v,forward in [(a,b,True),(b,a,False)]:
     if one in ['yes','1','true'] and not forward:continue
     if one=='-1' and forward:continue
     graph[u].append({'wayId':w['id'],'fromNodeId':u,'toNodeId':v,'direction':1 if forward else -1,'length':length})
  return graph
 def turn_allowed(self,previous,edge,mode):
  if not previous:return True
  if previous['fromNodeId']==edge['toNodeId']:return False
  if mode=='pedestrian':return True
  for r in self.restrictions:
   if r.get('from')!=previous['wayId'] or r.get('via')!=edge['fromNodeId']:continue
   if 'motorcar' in r['except'] or 'motor_vehicle' in r['except']:continue
   if r['kind'].startswith('only_') and edge['wayId']!=r.get('to'):return False
   if r['kind'].startswith('no_') and edge['wayId']==r.get('to'):
    if r['kind']=='no_u_turn' and r.get('from')==r.get('to'):
     if edge['toNodeId']==previous['fromNodeId']:return False
    else:return False
  return True
 def route(self,start,end,mode,blocked):
  # State retains the incoming edge, so turns are checked, not just graph connectivity.
  queue=[(0,0,start,None,[])];seen={};serial=0
  while queue:
   cost,_,at,previous,steps=heapq.heappop(queue)
   key=(at,previous['wayId'] if previous else None,previous['fromNodeId'] if previous else None)
   if key in seen:continue
   seen[key]=cost
   if at==end:return steps
   if cost>1800:continue
   for edge in self.graphs[mode].get(at,[]):
    if frozenset([edge['fromNodeId'],edge['toNodeId']]) in blocked or not self.turn_allowed(previous,edge,mode):continue
    h=self.ways[edge['wayId']]['tags']['highway'];weight=.65 if mode=='pedestrian' and h in ['footway','pedestrian','path'] else 1
    serial+=1;heapq.heappush(queue,(cost+edge['length']*weight,serial,edge['toNodeId'],edge,steps+[edge]))
  return None
 def line(self,steps):return [self.nodes[steps[0]['fromNodeId']]['coordinates']]+[self.nodes[e['toNodeId']]['coordinates'] for e in steps]
 def path_data(self,steps):
  return {'geometry':{'type':'LineString','coordinates':self.line(steps)},'steps':[{k:v for k,v in e.items() if k!='length'} for e in steps],'lengthMetres':round(sum(e['length'] for e in steps),1),'wayNames':list(dict.fromkeys(self.ways[e['wayId']]['tags'].get('name','OSM '+self.ways[e['wayId']]['tags']['highway']) for e in steps))}
 def candidates(self):
  neighbours=defaultdict(set)
  for edges in self.graphs['vehicle'].values():
   for e in edges:neighbours[e['fromNodeId']].add(e['toNodeId']);neighbours[e['toNodeId']].add(e['fromNodeId'])
  candidates=[]
  for w in self.ways.values():
   if not self.allowed(w,'vehicle') or w['tags'].get('highway') not in ['residential','unclassified','tertiary','service']:continue
   # Whole road stretch between mapped intersections, preserving every curve vertex.
   ns=w['nodeIds'];breaks=sorted(set([0,len(ns)-1]+[i for i,n in enumerate(ns) if len(neighbours[n])>=3]))
   for first,last in zip(breaks,breaks[1:]):
    for segment in [ns[first:last+1],list(reversed(ns[first:last+1]))]:
     closed=[]
     for a,b in zip(segment,segment[1:]):
      e=next((e for e in self.graphs['vehicle'].get(a,[]) if e['toNodeId']==b and e['wayId']==w['id']),None)
      if not e:closed=[];break
      closed.append(e)
     if not closed:continue
     closeLine=LineString([self.xy[n] for n in segment]);distance=closeLine.distance(Point(0,0))
     if not 30<closeLine.length<200 or distance>340:continue
     blocked={frozenset([e['fromNodeId'],e['toNodeId']]) for e in closed}
     drive=self.route(segment[0],segment[-1],'vehicle',blocked);walk=self.route(segment[0],segment[-1],'pedestrian',blocked)
     if not drive or not walk:continue
     dl=sum(e['length'] for e in drive);pl=sum(e['length'] for e in walk)
     if not 160<dl<1300 or not 80<pl<1000:continue
     # Simulated 4m-wide central enclosure, inset from junctions; not a measured lane width.
     from shapely.ops import substring
     polygon=substring(closeLine, .22, .78, normalized=True).buffer(2,cap_style='flat',join_style='mitre')
     if polygon.intersects(self.obstacles):continue
     if any(LineString([self.xy[e['fromNodeId']],self.xy[e['toNodeId']]]).intersects(polygon) for e in drive+walk):continue
     dedicated=sum(e['length'] for e in walk if self.ways[e['wayId']]['tags']['highway'] in ['footway','pedestrian','path'])
     score=distance+.15*dl-.7*dedicated
     candidates.append({'stationId':self.id,'score':round(score,1),'distanceFromReference':round(distance,1),'closedWayName':w['tags'].get('name','unnamed service road'),'closedSegment':self.path_data(closed),'detour':self.path_data(drive),'pedestrian':self.path_data(walk),'dedicatedFootMetres':round(dedicated,1),'hoarding':{'type':'Polygon','coordinates':[[self.unproject(p) for p in polygon.exterior.coords]]}})
  return sorted(candidates,key=lambda c:c['score'])[:12]

def plot(net,candidate,file):
 import matplotlib;matplotlib.use('Agg')
 import matplotlib.pyplot as plt
 fig,ax=plt.subplots(figsize=(10,9));ax.set_facecolor('#f4f4f0')
 for p in net.buildings:
  x,y=p.exterior.xy;ax.fill(x,y,color='#d5d6d0',zorder=0)
 for w in net.ways.values():
  if not w['tags'].get('highway'):continue
  coords=[net.xy[n] for n in w['nodeIds']];ax.plot(*zip(*coords),color='#c0c8ca',linewidth=2,zorder=1)
 for kind,color,style in [('closedSegment','#c74f39','-'),('detour','#a96500','-'),('pedestrian','#008987','--')]:
  coords=[net.project(p) for p in candidate[kind]['geometry']['coordinates']];ax.plot(*zip(*coords),color=color,lw=3,ls=style,zorder=4,label=kind)
  for i,p in enumerate([coords[0],coords[-1]]):ax.annotate('AB'[i],p,fontsize=14,color='#193d49',fontweight='bold')
 ring=[net.project(p) for p in candidate['hoarding']['coordinates'][0]];ax.fill(*zip(*ring),color='#c74f39',alpha=.35,zorder=3)
 ax.scatter([0],[0],marker='*',s=120,color='#1b6588',zorder=4,label='legacy station reference')
 allp=[net.project(p) for kind in ['detour','pedestrian'] for p in candidate[kind]['geometry']['coordinates']];xs,ys=zip(*allp)
 ax.set_xlim(min(xs)-60,max(xs)+60);ax.set_ylim(min(ys)-60,max(ys)+60);ax.set_aspect('equal')
 ax.set_title(net.id+' | '+candidate['closedWayName']+' | '+str(candidate['detour']['lengthMetres'])+'m')
 ax.legend();ax.set_xlabel('metres east of reference');ax.set_ylabel('metres north of reference');fig.tight_layout();fig.savefig(file,dpi=125);plt.close(fig)

if __name__=='__main__':
 for id in IDS:
  net=Network(id);cs=net.candidates();(ROOT/f'{id}-candidates.json').write_text(json.dumps(cs,indent=2),encoding='utf8')
  print(id,len(cs),[(c['closedWayName'],c['detour']['lengthMetres'],c['pedestrian']['lengthMetres'],c['dedicatedFootMetres']) for c in cs[:4]],flush=True)
  for i,c in enumerate(cs[:3]):plot(net,c,ROOT/f'{id}-candidate-{i}.png')
