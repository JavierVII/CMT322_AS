import * as portal from '../../assets/js/portal-context.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {stations} from '../../assets/js/route-data.js';
import {demoScenarios} from '../../assets/js/demo-impact-data.js';
export async function directoryController(query,{initialScenarios=demoScenarios,initialScenarioStatus='local'}={}){
  const nodes=new Map();
  class Element{
    constructor(id=''){this.id=id;this.innerHTML='';this.textContent='';this.hidden=false;this.open=false;this.value='';this.dataset={};this.listeners=new Map();this.parentElement={before(){}};}
    addEventListener(name,callback){this.listeners.set(name,callback);}
    querySelector(selector){return selector==='.empty-state' ? null : get(selector);}
    querySelectorAll(){return [];}
    setAttribute(){}after(){}append(){}focus(){}
    replaceChildren(node){this.textContent=node.textContent;}
    close(){this.open=false;this.listeners.get('close')?.();}
  }
  const get=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id);};
  const main=get('main'),dialog=get('detail-dialog');
  const location={href:`https://example.test/directory?${query}`,search:`?${query}`};
  const history={replaceState(_state,_title,url){location.href=String(url);location.search=new URL(url).search;}};
  let scenarioItems=initialScenarios,scenarioStatus=initialScenarioStatus,notifyScenario,scenarioLoads=0;
  let items=[],status='idle',hasSnapshot=false,language='en',notify,dialogState;
  const words=new Proxy({}, {get:(_target,key)=>String(key)});
  const context=vm.createContext({ ...portal, portalWords:portal.words, TextEncoder, Event, window:{dispatchEvent(){}}, detailURL(key,id){portal.detailURL(key,id,context);},
    document:{activeElement:null,getElementById:get,createElement:()=>new Element(),createTextNode:textContent=>({textContent})},location,history,URL,URLSearchParams,
    initLayout(){},t:key=>`${language}:${key}`,content:value=>value?.[language]??value?.en??value??'',esc:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;'),formatDate:value=>value,onLocaleChange(){},revealReference(){},locale:()=>language,
    officialBusinesses:[],demoScenarios,locations:stations.map(item=>({id:item.id,name:item.name})),courseWords:()=>words,initialSource:()=>new URLSearchParams(query).get('source')||'demo',setSourceURL(){},stakeholderText:()=>words,
    communityScenarios:()=>scenarioItems,loadCommunityScenarios(){scenarioLoads++;},onCommunityScenarios:fn=>{notifyScenario=fn;},scenarioLoadMessage:()=>scenarioStatus==='ready'||scenarioStatus==='local'?'':language+':scenario-'+scenarioStatus,
    communityBusinesses:()=>items,communityBusinessesAvailable:()=>hasSnapshot,loadCommunityBusinesses(){},onCommunityBusinesses:fn=>{notify=fn;},businessLoadMessage:()=>`${status}:load-message`,businessEmptyText:()=>`${language}:empty`,businessUnavailableText:()=>`${language}:unavailable`,businessStore:{snapshot:()=>({status,businesses:items,hasSnapshot})},
    openDialog(value){dialogState=value;dialog.open=true;dialog.innerHTML=`${value.title()}${value.render()}`;}
  });
  const source=(await readFile(new URL('../../assets/js/directory.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  const api=vm.runInContext(`${source}\n({renderList,refreshLanguage,showBusiness,state:()=>({selectedCategory,selectedStation,activeBusinessId,pendingRequested}),filter:category=>{selectedCategory=category;renderList();}})`,context);
  return {...api,location,get,dialog,
    scenarioLoads:()=>scenarioLoads,
    setScenarioSnapshot(value,nextStatus='ready'){scenarioItems=value;scenarioStatus=nextStatus;notifyScenario();},
    setSnapshot(value,nextStatus='ready'){items=value;status=nextStatus;if(status==='ready')hasSnapshot=true;notify();},
    language(value){language=value;api.refreshLanguage();if(dialog.open&&dialogState)dialog.innerHTML=`${dialogState.title()}${dialogState.render()}`;}
  };
}
