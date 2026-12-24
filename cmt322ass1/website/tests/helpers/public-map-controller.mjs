import * as portal from '../../assets/js/portal-context.js';
import {courseRenderer} from './public-course-renderer.mjs';
import {scenarioReferences,scenarioReferenceForStation} from '../../assets/js/scenario-data.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {stations} from '../../assets/js/route-data.js';
import {geographicStations,geographicSources} from '../../assets/js/route-geography.js';
import {demoScenarios,demoBusinesses} from '../../assets/js/demo-impact-data.js';
import {impactOverlay,scenarioForStation} from '../../assets/js/impact-overlay.js';
import {announcementsForStation} from '../../assets/js/announcement-data.js';
import {createBusinessPreview} from '../../assets/js/business-preview.js';
export async function mapController(query,{initialBusinesses=demoBusinesses,initialBusinessStatus='local',initialScenarios=demoScenarios,initialScenarioStatus='local',officialImpacts=[]}={}){
  const nodes=new Map(),listeners=new Map();
  const get=id=>{
    if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',hidden:false,checked:false,disabled:false,open:false,value:'',dataset:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},contains(){return false;},focus(){},scrollIntoView(){},querySelector(){return null;}});
    return nodes.get(id);
  };
  const main={innerHTML:'',querySelector:get,querySelectorAll:()=>[],addEventListener:(event,fn)=>listeners.set(event,fn)};
  const location={href:`https://example.test/map?${query}`,search:`?${query}`};
  const history={replaceState(_state,_title,url){location.href=String(url);location.search=new URL(url).search;}};
  let items=[],status='idle',language='en',notify;
  let businesses=initialBusinesses,businessStatus=initialBusinessStatus,notifyBusiness;
  const businessFocus=[];
  let scenarios=initialScenarios,scenarioStatus=initialScenarioStatus,notifyScenario;
  const panels=await courseRenderer({scenarios:()=>scenarios,businesses:()=>businesses,announcements:()=>items,language:()=>language});
  const words=new Proxy({}, {get:(_target,key)=>String(key)});
  const mapCalls=[],mapMounts=[];
  const geographic={dispose(){},setInformation(){},setOverlay(value){mapCalls.push(value);},select(){},focusBusiness(id){businessFocus.push(id);},fitOverlay(){},fit(){}};
  // Existing route/data lifecycle tests do not open a preview; still construct
  // the real controller so its initialization and refresh/close calls run.
  const previewDocument={activeElement:null,addEventListener(){},removeEventListener(){}};
  const previewWindow={addEventListener(){},removeEventListener(){}};
  const viewport = new EventTarget();
  const context=vm.createContext({ ...portal, portalWords:portal.words, TextEncoder, Event, window:viewport, detailURL(key,id){portal.detailURL(key,id,context);},
    location,history,URL,URLSearchParams,stations,geographicStations,geographicSources,demoScenarios,demoBusinesses,impactOverlay,scenarioForStation,scenarioReferences,scenarioReferenceForStation,
    document:{activeElement:null,hidden:false,querySelector:selector=>selector==='#main'?main:get(selector),getElementById:get,addEventListener(){}},
    initLayout(){},locale:()=>language,onLocaleChange(){},setFooterContent(){},t:key=>key,
    createBusinessPreview:options=>createBusinessPreview({...options,doc:previewDocument,win:previewWindow}),
    content:value=>value?.[language]??value?.en??value??'',esc:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;'),
    routeStrings:{en:words,ms:words,'zh-Hans':words,'zh-Hant':words},impactStrings:{en:words,ms:words,'zh-Hans':words,'zh-Hant':words},
    routeDiagram:()=>'',mountGeographic:options=>{mapCalls.push(options.overlay);mapMounts.push(options);return geographic;},
    impacts:officialImpacts,filterImpacts:()=>officialImpacts,mountConstructionImpact:()=>({dispose(){},select(){},setVisible(){}}),
    coursePanel:panels.coursePanel,courseRoadBasis:panels.courseRoadBasis,scenarioChoices:panels.scenarioChoices,courseWords:()=>words,
    initialSource:()=>new URLSearchParams(query).get('source')||'demo',setSourceURL(){},
    communityAnnouncements:()=>items,communityAnnouncementsAvailable:()=>status==='ready'||status==='local',announcementsForStation:id=>announcementsForStation(id,items),
    loadCommunityAnnouncements(){},onCommunityAnnouncements:fn=>{notify=fn;},announcementLoadMessage:()=>status==='loading'?'loading':'',announcementUnavailableText:()=>`${language}:unavailable`,announcementStore:{snapshot:()=>({status,announcements:items})},
    communityScenarios:()=>scenarios,loadCommunityScenarios(){},onCommunityScenarios:fn=>{notifyScenario=fn;},scenarioLoadMessage:()=>scenarioStatus==='ready'||scenarioStatus==='local'?'':language+':scenario-'+scenarioStatus,
    communityBusinesses:()=>businesses,loadCommunityBusinesses(){},onCommunityBusinesses:fn=>{notifyBusiness=fn;},
    businessLoadMessage:()=>businessStatus==='loading'?'business-loading':'',businessUnavailableText:()=>language+':business-unavailable',businessStore:{snapshot:()=>({status:businessStatus,businesses})},
    matchMedia:()=>({matches:true,addEventListener(){}}),IntersectionObserver:class{observe(){}disconnect(){}}
  });
  const source=(await readFile(new URL('../../assets/js/route-page.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  const api=vm.runInContext(`${source}\n({render,selectStation,syncAnnouncements,state:()=>({selected,selectedBusiness,linkedBusinessId,businessUnavailable,layers,linkedAnnouncementId,announcementUnavailable,impactVisible:impactVisible(),overlay:overlay()})})`,context);
  return {...api,location,get,mapCalls,mapMounts,businessFocus,markup:()=>main.innerHTML,
    resize(){viewport.dispatchEvent(new Event('resize'));},
    setScenarioSnapshot(value,nextStatus='ready'){scenarios=value;scenarioStatus=nextStatus;notifyScenario();},
    setBusinessSnapshot(value,nextStatus='ready'){businesses=value;businessStatus=nextStatus;notifyBusiness();},
    setLayer(key,checked){listeners.get('change')({target:{dataset:{layer:key},checked}});},
    setImpacts(checked){listeners.get('change')({target:{id:'impact-toggle',dataset:{},checked}});},
    setSnapshot(value,nextStatus='ready'){items=value;status=nextStatus;notify();},
    language(value){language=value;api.render();},
    selectScenario(id){listeners.get('click')({target:{closest:selector=>selector==='[data-demo-scenario]'?{dataset:{demoScenario:id}}:null}});}
  };
}
