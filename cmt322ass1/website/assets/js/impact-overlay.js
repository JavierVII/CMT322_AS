import {scenarioGeometryGeoJSON} from './scenario-data.js';
export {scenarioForStation} from './scenario-data.js';
import {businessEntranceGeoJSON} from './business-data.js';
import {officialImpactFeatures} from './official-impact-geometries.js';
export function impactOverlay({source='demo',stationId,visible=true,layers={hoarding:true,detour:true,pedestrian:true},noticeId=null,businesses,scenarios,language='en'}){
  if(!visible)return {type:'FeatureCollection',features:[]};
  const all=source==='demo'?{features:[...scenarioGeometryGeoJSON(scenarios).features,...businessEntranceGeoJSON(businesses,language).features]}:officialImpactFeatures;
  return {type:'FeatureCollection',features:all.features.filter(feature=>{
    const p=feature.properties;
    if(source==='demo'&&p.stationId!==stationId)return false;
    if(source==='official'&&noticeId&&p.noticeId!==noticeId)return false;
    return p.type==='entrance'?layers.pedestrian:layers[p.type]!==false;
  })};
}
