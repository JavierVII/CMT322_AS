import * as portal from '../../assets/js/portal-context.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {locations,legacyLocations} from '../../assets/js/locations.js';
import {sampleFeedback} from '../../assets/js/legacy-data.js';
import * as feedbackStore from '../../assets/js/feedback-store.js';
import * as feedbackAPI from '../../assets/js/feedback-api.js';
import {getDataSource,withDataSource} from '../../assets/js/navigation-context.js';
import {stakeholderText,sampleRoleKey} from '../../assets/js/stakeholder-content.js';
import {dictionaries} from '../../assets/js/i18n.js';
import {remoteFeedbackStrings} from '../../assets/js/remote-feedback-strings.js';
import {accountStrings} from '../../assets/js/account-strings.js';

// A small form/DOM boundary for the real page controllers. This checks state and
// generated public links; browser layout, real storage policies and network are
// deliberately outside this fixture.
export const memoryStorage=()=>{
 const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
};
const decode=value=>String(value??'').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export async function feedbackController(page,query,{storage=memoryStorage(),submit,lookup,session={authenticated:false},sessionRead}={}){
 let elements=[],language='en',markup='',submitCalls=[],lookupCalls=[];
 let accountSession=session;const sessionRequests=[];
 const localeListeners=[],windowListeners=new Map(),sourceEvents=[];
 const document={activeElement:null,querySelector:selector=>selector==='#main'?main:elements.find(el=>matches(el,selector))??null,querySelectorAll:selector=>elements.filter(el=>matches(el,selector)),getElementById:id=>elements.find(el=>el.id===id)??null,dispatchEvent:event=>sourceEvents.push(event.type)};
 const matches=(el,selector)=>selector.startsWith('#')?el.id===selector.slice(1):selector.startsWith('.')?el.classes.includes(selector.slice(1)):selector.startsWith('[')?Object.hasOwn(el.attributes,selector.slice(1,-1)):false;
 class Element{
  constructor(tag,attributes={}){this.tag=tag;this.attributes=attributes;this.id=attributes.id??'';this.name=attributes.name??'';this.type=attributes.type??'text';this.value=decode(attributes.value??'');this.checked=Object.hasOwn(attributes,'checked');this.disabled=Object.hasOwn(attributes,'disabled');this.open=Object.hasOwn(attributes,'open');this.classes=(attributes.class??'').split(/\s+/);this.dataset=Object.fromEntries(Object.entries(attributes).filter(([key])=>key.startsWith('data-')).map(([key,value])=>[key.slice(5).replace(/-([a-z])/g,(_m,char)=>char.toUpperCase()),value]));this.listeners=new Map();this.textContent='';}
  addEventListener(name,fn){this.listeners.set(name,fn);}
  setAttribute(key,value){this.attributes[key]=value;}
  getAttribute(key){return this.attributes[key]??null;}
  removeAttribute(key){delete this.attributes[key];}
  remove(){elements=elements.filter(element=>element!==this);}
  focus(){document.activeElement=this;}
  select(){this.selectionStart=0;this.selectionEnd=this.value.length;}
  setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;}
  get elements(){return Object.fromEntries(elements.filter(el=>el.name).map(el=>[el.name,el]));}
 }
 const attributes=source=>Object.fromEntries([...source.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(match=>[match[1],decode(match[2]??'')]));
 const main={get innerHTML(){return markup;},set innerHTML(value){
  markup=value;elements=[];
  for(const match of value.matchAll(/<(\w+)\b([^>]*)>/g)){
   const el=new Element(match[1],attributes(match[2]));
   if(el.tag==='textarea'||el.tag==='select'){
    const start=match.index+match[0].length,end=value.indexOf(`</${el.tag}>`,start),body=value.slice(start,end);
    if(el.tag==='textarea')el.value=decode(body);
    else{const options=[...body.matchAll(/<option\b([^>]*)>/g)].map(item=>attributes(item[1]));el.value=(options.find(item=>Object.hasOwn(item,'selected'))??options[0])?.value??'';}
   }
   elements.push(el);
  }
 }};
 const base=`https://example.test/${page}.html?${query}`,location={href:base,search:new URL(base).search,pathname:new URL(base).pathname,assigned:null,assign(value){this.assigned=String(value);}};
 const history={replaceState(_state,_title,value){const url=new URL(value,location.href);location.href=url.href;location.search=url.search;location.pathname=url.pathname;}};
 const words=(key,vars={})=>{let value=remoteFeedbackStrings[language]?.[key]??dictionaries[language]?.[key]??key;for(const [name,item]of Object.entries(vars))value=value.replaceAll(`{${name}}`,String(item));return value;};
 const context=vm.createContext({localStorage:storage, RECEIPT_PREFIX:feedbackAPI.RECEIPT_PREFIX, ...portal, portalWords:portal.words, TextEncoder, Event, window:{dispatchEvent(){}}, detailURL(key,id){portal.detailURL(key,id,context);},
  ...feedbackStore,...feedbackAPI,locations,legacyLocations,sampleFeedback,getDataSource,withDataSource,stakeholderText,sampleRoleKey,
  initLayout(){},revealReference(){},content:value=>typeof value==='string'?value:value?.[language]??value?.en??'',esc:escape,formatDate:value=>String(value),locale:()=>language,onLocaleChange:fn=>localeListeners.push(fn),t:words,remoteError:error=>words(error),
  a:key=>accountStrings[key]?.[['en','ms','zh-Hans','zh-Hant'].indexOf(language)]??key,
  readAccountSession:async options=>{sessionRequests.push(options);return sessionRead?await sessionRead(options):accountSession;},
  loginURL:()=>'/login?'+new URLSearchParams({source:new URL(location.href).searchParams.get('source')||'demo',returnTo:location.pathname+location.search}),
  createFeedbackStore:options=>feedbackStore.createFeedbackStore({...options,storage}),createSubmission:(values,source,lang)=>feedbackAPI.createSubmission(values,source,lang,webcrypto),saveReceipt:(id,key,source)=>feedbackAPI.saveReceipt(id,key,source,storage),readReceipt:id=>feedbackAPI.readReceipt(id,storage),
  submitFeedback:async payload=>{submitCalls.push(payload);return submit?.(payload)??{ok:false,error:'unavailable',ambiguous:true};},lookupFeedback:async(id,key)=>{lookupCalls.push({id,key});return lookup?.(id,key)??{ok:false,error:'notFound'};},
  document,window:{location,history,confirm:()=>true,alert(){},addEventListener:(event,callback)=>windowListeners.set(event,callback)},navigator:{clipboard:{writeText:async()=>{}}},CustomEvent:class{constructor(type){this.type=type;}},URL,URLSearchParams,Date,console,
 });
 const source=(await readFile(new URL(`../../assets/js/${page}.js`,import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
 const api=vm.runInContext(`${source}\n({state,render${page==='track'?',runQuery':''}})`,context);
 const get=id=>document.getElementById(id);
 const sendSession=data=>windowListeners.get('mutialine:session-session')?.({detail:data});
 if(accountSession.authenticated)sendSession(accountSession);
 return {...api,location,storage,submitCalls,lookupCalls,sourceEvents,sessionRequests,get,markup:()=>markup,
  session(value,{notify=true}={}){accountSession=value;if(notify)sendSession(value);},
  sessionEnded(reason='expired'){accountSession={authenticated:false};windowListeners.get('mutialine:session-ended')?.({detail:{reason}});},
  language(value){language=value;localeListeners.forEach(fn=>fn());},
  fill(id,value){const el=get(id);if(!el)throw Error('Missing form field '+id);if(el.type==='checkbox')el.checked=value;else el.value=value;el.listeners.get('input')?.({target:el});},
  submit(){return get(page==='track'?'track-form':'feedback-form').listeners.get('submit')({preventDefault(){}});},
  query(id,key,{remember}={}){
   const input=get('feedback-id');input.value=id;input.listeners.get('input')({target:input});
   if(remember!==undefined){
    const box=get('remember-key');box.checked=remember;box.onchange({target:box});
   }
   const token=get('query-token');token.value=key;token.listeners.get('input')({target:token});
   return api.runQuery(id);
  },
 };
}
