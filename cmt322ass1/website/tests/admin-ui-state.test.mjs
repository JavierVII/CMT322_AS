import * as portal from '../assets/js/portal-context.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {BUSINESS_CATEGORIES,BUSINESS_STATUSES,BUSINESS_TEXT_LIMITS,businessEntranceChoices} from '../assets/js/business-contract.js';
import {SCENARIO_IDS,SCENARIO_STATUSES,SCENARIO_TEXT_LIMITS,scenarioChoices,scenarioSeedValues} from '../assets/js/scenario-contract.js';
import {createSessionMonitor} from '../assets/js/session-monitor.js';

// The actual controllers run against a deterministic API and a small DOM.
// These are state/security regressions, not visual or hosted-authentication tests.
const locales=['en','ms','zh-Hans','zh-Hant'];
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const map=text=>Object.fromEntries(locales.map(lang=>[lang,`${text} ${lang}`]));
const values=()=>({category:'roadClosure',stationId:'S07',currentStatus:'inProgress',publishAt:'2026-10-18',impactStartAt:'2026-10-19',impactEndAt:'2026-11-08',dailyStart:'08:00',dailyEnd:'18:00',title:map('Title'),summary:map('Summary'),body:map('Body'),roadAccess:map('Road'),pedestrianAccess:map('Walk'),businessAccess:map('Business')});
const detail=(version=0)=>({record:{id:'DA01',stationId:'S07',category:'roadClosure',title:map('Title'),version},values:values(),history:[]});
function environment(){
  const nodes=new Map(),listeners={},windowListeners={},localeListeners=[];
  const get=id=>{if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,disabled:false,dataset:{},focus(){},remove(){this.removed=true;nodes.delete(id);},removeAttribute(){},setSelectionRange(){}});return nodes.get(id);};
  let language='en';
  const location={origin:'https://site.example.test',href:'https://site.example.test/admin?source=demo&section=announcements&announcement=DA01',search:'?source=demo&section=announcements&announcement=DA01',replace(){}};
  const context=vm.createContext({ ...portal, portalWords:portal.words, TextEncoder, Event, window:{dispatchEvent(){}}, detailURL(key,id){portal.detailURL(key,id,context);}, URL,URLSearchParams,Date,Object,console,AbortController,setTimeout,clearTimeout,crypto:{randomUUID:()=>`action-${++context.uuid}`},uuid:0,
    document:{documentElement:{},activeElement:null,hidden:false,getElementById:get,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(name,fn)=>listeners[name]=fn},
    window:{confirm:()=>true,scrollY:0,scrollTo(){},addEventListener:(name,fn)=>windowListeners[name]=fn,top:{location:{}}},location,
    history:{replaceState(_state,_title,url){location.href=String(url);}},locale:()=>language,setLocale:value=>{language=value;localeListeners.forEach(fn=>fn());},onLocaleChange:fn=>localeListeners.push(fn),locales,languageNames:Object.fromEntries(locales.map(lang=>[lang,lang])),content:value=>value?.[language]||value?.en||'',formatDate:value=>String(value),t:key=>key,localeSaveFailed:()=>false,stations:[{id:'S07',name:'Jalan Tengah'}],authRequest:async()=>({}),isRecoverySession:()=>false,recoveryURL:()=>'/login?mode=reset',
    // Timer/transport semantics are exercised by session-monitor.test.mjs. Here
    // the real admin controller receives explicit session lifecycle events.
    accountText:key=>key,observeSession(){},sessionRevision:()=>0});
  return {context,get,setLanguage:value=>context.setLocale(value),listeners,windowListeners};
}
async function installManager(context){
  const strings=(await readFile(new URL('../assets/js/admin-announcement-strings.js',import.meta.url),'utf8')).replace('export const ','const ');
  context.announcementAdminStrings=vm.runInContext(`(()=>{${strings};return announcementAdminStrings;})()`,context);
  const source=(await readFile(new URL('../assets/js/admin-announcements.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ');
  const exports=vm.runInContext(`(()=>{${source};return {createAnnouncementManager,announcementText};})()`,context);Object.assign(context,{createAnnouncementManager:exports.createAnnouncementManager,n:exports.announcementText});
  return exports;
}
async function installBusinessManager(context){
  if(!context.announcementAdminStrings)await installManager(context);
  const strings=(await readFile(new URL('../assets/js/admin-business-strings.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace('export const ','const ');
  context.businessAdminStrings=vm.runInContext(`(()=>{${strings};return businessAdminStrings;})()`,context);
  Object.assign(context,{categories:BUSINESS_CATEGORIES,worksStatuses:BUSINESS_STATUSES,limits:BUSINESS_TEXT_LIMITS,businessEntranceChoices});
  const source=(await readFile(new URL('../assets/js/admin-businesses.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ');
  const exports=vm.runInContext(`(()=>{${source};return {createBusinessManager,businessText};})()`,context);Object.assign(context,{createBusinessManager:exports.createBusinessManager,b:exports.businessText});
  return exports;
}
async function installScenarioManager(context){
  if(!context.announcementAdminStrings)await installManager(context);
  const strings=(await readFile(new URL('../assets/js/admin-scenario-strings.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace('export const ','const ');
  context.scenarioAdminStrings=vm.runInContext(`(()=>{${strings};return scenarioAdminStrings;})()`,context);
  Object.assign(context,{SCENARIO_IDS,SCENARIO_STATUSES,SCENARIO_TEXT_LIMITS,scenarioChoices});
  const source=(await readFile(new URL('../assets/js/admin-scenarios.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ');
  const exports=vm.runInContext(`(()=>{${source};return {createScenarioManager,scenarioText};})()`,context);Object.assign(context,{createScenarioManager:exports.createScenarioManager,sc:exports.scenarioText});
  return exports;
}
async function manager(){
  const env=environment(),{createAnnouncementManager}=await installManager(env.context);let session={authorized:true,user:{id:'admin-A'}},reply=detail(),override=null,readOverride=null,records=null;const writes=[],paths=[];
  const app=createAnnouncementManager({api:async(path,options={})=>{
    if(options.body){const payload=JSON.parse(options.body);writes.push(payload);paths.push(path);if(override)return override(path,payload);return {...detail(1),values:payload.values};}
    if(readOverride){const result=await readOverride(path);if(result)return result;}
    return path==='/api/admin/announcements'?{records:records||[reply.record]}:reply;
  },render(){},getSession:()=>session,announce(){},common:key=>key,captureResultFocus:()=>()=>true});
  await app.enter();
  return {...env,app,writes,paths,setOverride:fn=>override=fn,setReadOverride:fn=>readOverride=fn,setDetail:value=>reply=value,setRecords:value=>records=value,setSession:value=>session=value,input:(path,value)=>app.input({target:{id:'notice-'+path,dataset:{noticeField:path},value,removeAttribute(){}}})};
}
test('announcement editor keeps all content languages and independent editing language',async()=>{
  const h=await manager();h.input('title.en','Edited English');h.app.click({dataset:{noticeLanguage:'ms'},id:'notice-content-ms'});h.input('title.ms','Bahasa draft');
  for(const lang of locales){h.setLanguage(lang);h.app.html();assert.equal(h.app.state.contentLanguage,'ms');assert.equal(h.app.state.draft.title.en,'Edited English');assert.equal(h.app.state.draft.title.ms,'Bahasa draft');}
  assert.equal(h.app.dirty(),true);await h.app.save();assert.equal(h.writes[0].expectedUserId,'admin-A');assert.equal(h.app.state.message,'saved');assert.equal(h.app.dirty(),false);
});
test('unchanged announcements do not create a request',async()=>{const h=await manager();await h.app.save();assert.equal(h.writes.length,0);assert.match(h.app.html(),/id="notice-save"[^>]+disabled/);});
test('ambiguous save freezes the exact request through a later rate limit and retry',async()=>{
  const h=await manager();h.input('title.en','Uncertain change');let attempt=0;h.setOverride((_path,payload)=>{attempt++;if(attempt===1)throw {status:503,code:'unavailable'};if(attempt===2)throw {status:429,code:'rate'};return {...detail(1),values:payload.values};});
  await h.app.save();assert.equal(h.app.pending(),true);const first=JSON.stringify(h.writes[0]);h.input('title.en','Must not mutate');assert.equal(h.app.state.draft.title.en,'Uncertain change');
  await h.app.save();assert.equal(h.app.pending(),true);await h.app.save();assert.equal(h.app.pending(),false);assert.equal(h.writes.length,3);assert.ok(h.writes.every(value=>JSON.stringify(value)===first));
});
test('version conflict preserves draft and loading latest binds the next save to that version',async()=>{
  const h=await manager();h.input('title.en','My draft');h.setOverride(()=>{throw {status:409,code:'versionConflict'};});await h.app.save();assert.equal(h.app.state.conflict,true);assert.equal(h.app.state.draft.title.en,'My draft');
  const latest=detail(4);latest.values.title.en='Other administrator';h.setDetail(latest);h.app.click({dataset:{noticeAction:'reload'}});await flush();
  assert.equal(h.app.state.record.version,4);assert.equal(h.app.state.base.title.en,'Other administrator');assert.equal(h.app.state.draft.title.en,'My draft');assert.equal(h.app.state.compare,true);h.setOverride((_path,payload)=>({...detail(5),values:payload.values}));await h.app.save();assert.equal(h.writes[1].expectedVersion,4);
});
test('server field errors point at the relevant content-language field',async()=>{
  const h=await manager();h.input('title.en','Draft');h.setOverride(()=>{throw {status:400,code:'validation',errors:{'summary.zh-Hant':'tooLong'}};});await h.app.save();assert.equal(h.app.state.contentLanguage,'zh-Hant');assert.equal(h.app.state.errors['summary.zh-Hant'],'invalidValue');assert.match(h.app.html(),/id="notice-summary-zh-Hant"[^>]+aria-invalid="true"/);
});
test('cleared or changed sessions cannot restore an in-flight announcement draft',async()=>{
  const h=await manager();h.input('title.en','Private draft');let finish;h.setOverride(()=>new Promise(resolve=>finish=resolve));const saving=h.app.save();h.app.clear();h.setSession({authorized:false,user:null});finish({...detail(1),values:values()});await saving;assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);assert.equal(h.app.state.pending,null);
});
test('all announcement labels have four nonempty translations',async()=>{const h=environment();await installManager(h.context);const strings=h.context.announcementAdminStrings;for(const key of Object.keys(strings.en))for(const lang of locales)assert.ok(strings[lang][key]?.length>0,`${key}/${lang}`);});

async function admin(query='?source=demo&id=FB-20261024-12345678'){
  const env=environment();env.context.location.href='https://site.example.test/admin'+query;env.context.location.search=query;await installManager(env.context);await installBusinessManager(env.context);await installScenarioManager(env.context);
  const strings=(await readFile(new URL('../assets/js/admin-strings.js',import.meta.url),'utf8')).replace('export const ','const ');env.context.adminStrings=vm.runInContext(`(()=>{${strings};return adminStrings;})()`,env.context);
  const record={id:'FB-20261024-12345678',title:'Feedback',status:'Submitted',version:1,locationId:'S07',locationNameSnapshot:map('Station'),source:'demo',category:'access',description:'Feedback body',history:[],submittedAt:'2026-10-24T00:00:00Z'};
  let identity={authorized:true,authenticated:true,user:{id:'admin-A'}},override=null;const writes=[];
  env.context.fetch=async(path,options={})=>{
    const payload=options.body?JSON.parse(options.body):null;if(payload)writes.push(payload);
    if(override){const result=await override(path,payload);if(result)return {ok:result.status<400,status:result.status,json:async()=>result.body};}
    const body=path==='/api/admin/session'?identity:path==='/api/admin/scenarios'?{records:SCENARIO_IDS.map(id=>scenarioDetail(0,id).record)}:path.startsWith('/api/admin/scenarios/')?scenarioDetail(0,path.split('/').at(-1)):path==='/api/admin/businesses'?{records:[businessDetail().record]}:path.startsWith('/api/admin/businesses/')?businessDetail():path==='/api/admin/announcements'?{records:[detail().record]}:path.startsWith('/api/admin/announcements/')?detail():path.startsWith('/api/admin/feedback?')?{records:[record],total:1,counts:{all:1,Submitted:1},page:1,pageSize:20}:{record};return {ok:true,status:200,json:async()=>body};
  };
  const source=(await readFile(new URL('../assets/js/admin.js',import.meta.url),'utf8')).replace(/^import [^;]+;\r?\n/gm,'');
  const app=vm.runInContext(`(()=>{${source};return {state,loadSession,saveAction,updateDraft,recheckSession,clearPrivate,changeSection,businesses,notices,scenarios,loginURL,selectRecord,refresh,render};})()`,env.context);await flush();await flush();
  return {...env,app,writes,setOverride:fn=>override=fn,setSession:value=>identity=value};
}
test('feedback retries freeze payload including administrator identity',async()=>{
  const h=await admin();h.app.updateDraft('publicReply','Reply draft');h.setOverride((path)=>path.endsWith('/events')?{status:503,body:{error:'unavailable'}}:null);await h.app.saveAction();assert.equal(h.app.state.pendingRequest.expectedUserId,'admin-A');h.app.updateDraft('publicReply','Should stay frozen');assert.equal(h.app.state.draft.publicReply,'Reply draft');await h.app.saveAction();assert.deepEqual(h.writes[0],h.writes[1]);
});
test('feedback sessionChanged purges old private data instead of preserving a conflict draft',async()=>{
  const h=await admin();h.app.updateDraft('publicReply','Private A');h.setOverride(path=>path.endsWith('/events')?{status:409,body:{error:'sessionChanged'}}:null);await h.app.saveAction();assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);assert.equal(h.app.state.session.authorized,false);
});
test('same admin visibility check preserves drafts, changed identity clears them',async()=>{
  const h=await admin();h.app.updateDraft('internalNote','Private A');await h.app.recheckSession();assert.equal(h.app.state.draft.internalNote,'Private A');h.setSession({authorized:true,authenticated:true,user:{id:'admin-B'}});await h.app.recheckSession();assert.equal(h.app.state.draft,null);assert.equal(h.app.state.session.user.id,'admin-B');
});

test('a shared session-expiry event clears every administrator workspace and private search state',async()=>{
  for(const [query,moduleName,field,prefix] of [
    ['?source=demo&id=FB-20261024-12345678',null,null,null],
    ['?source=demo&section=announcements&announcement=DA01','notices','title.en','notice'],
    ['?source=demo&section=businesses&business=DB01','businesses','name.en','biz'],
    ['?source=demo&section=scenarios&scenario=DEMO-S07','scenarios','description.en','scenario'],
  ]){
    const h=await admin(query);assert.equal(h.app.state.session.authorized,true);
    h.app.state.q='Private search';h.app.state.searchDraft='Private search';
    if(moduleName)h.app[moduleName].input({target:{id:`${prefix}-${field}`,dataset:{[prefix+'Field']:field},value:'Private unsaved text',removeAttribute(){}}});
    else h.app.updateDraft('internalNote','Private unsaved text');
    h.windowListeners['mutialine:session-ended']({detail:{reason:'expired'}});
    assert.equal(h.app.state.session.authorized,false);assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);
    assert.equal(h.app.state.q,'');assert.equal(h.app.state.searchDraft,'');
    for(const manager of [h.app.notices,h.app.businesses,h.app.scenarios]){assert.equal(manager.state.record,null);assert.equal(manager.state.draft,null);}
    assert.equal(h.get('admin-main').innerHTML.includes('Private unsaved text'),false);
    assert.equal(h.get('admin-main').innerHTML.includes('Private search'),false);
  }
});

test('a same-account administrator role revocation received through shared session monitoring clears private workspaces',async()=>{
  for(const query of ['?source=demo&id=FB-20261024-12345678','?source=demo&section=announcements&announcement=DA01','?source=demo&section=businesses&business=DB01','?source=demo&section=scenarios&scenario=DEMO-S07']){
    const h=await admin(query);assert.equal(h.app.state.session.authorized,true);
    h.app.state.q='Private search';h.app.state.searchDraft='Private search';
    const monitor=createSessionMonitor({request:async()=>null,schedule:()=>1,cancel(){},emit:(type,detail)=>h.windowListeners['mutialine:session-'+type]?.({detail})});
    const serverNow=Date.now(),sessionTiming={serverNow,idleExpiresAt:serverNow+1800000,expiresAt:serverNow+86400000,idleTimeoutSeconds:1800};
    monitor.observe({authenticated:true,authorized:true,user:{id:'admin-A',role:'admin'},sessionTiming});
    monitor.observe({authenticated:true,authorized:false,user:{id:'admin-A',role:'user'},sessionTiming});
    monitor.destroy();
    assert.equal(h.app.state.session.authorized,false,query);
    assert.equal(h.app.state.session.authenticated,true,'Revoking administrator permission must not sign out the normal account');
    assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);assert.equal(h.app.state.q,'');assert.equal(h.app.state.searchDraft,'');
    for(const manager of [h.app.notices,h.app.businesses,h.app.scenarios]){assert.equal(manager.state.record,null);assert.equal(manager.state.draft,null);}
  }
});

test('late private detail responses cannot restore any workspace after a same-account role revocation',async()=>{
  for(const [section,moduleName,id,recordKey,reply] of [
    ['feedback',null,'FB-20261024-12345678','id',null],
    ['announcements','notices','DA01','announcement',detail()],
    ['businesses','businesses','DB01','business',businessDetail()],
    ['scenarios','scenarios','DEMO-S07','scenario',scenarioDetail()],
  ]){
    const h=await admin('?source=demo&section='+section+'&'+recordKey+'='+id);let finish,logoutCalls=0;
    const previous=h.app.state.record;
    h.context.authRequest=async path=>{if(path==='/api/auth/logout')logoutCalls++;return {};};
    h.setOverride(path=>path===`/api/admin/${section}/${id}`?new Promise(resolve=>finish=resolve):null);
    let pending;
    if(moduleName)pending=h.app[moduleName].refresh();
    else pending=h.app.selectRecord(id);
    await flush();assert.equal(typeof finish,'function',section);
    h.windowListeners['mutialine:session-session']({detail:{authenticated:true,authorized:false,user:{id:'admin-A',role:'user'}}});
    finish({status:200,body:reply||{record:previous}});await pending;await flush();
    assert.equal(h.app.state.session.authenticated,true);assert.equal(h.app.state.session.authorized,false);assert.equal(logoutCalls,0);
    assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);
    for(const manager of [h.app.notices,h.app.businesses,h.app.scenarios]){assert.equal(manager.state.record,null);assert.equal(manager.state.draft,null);}
  }
});

test('same-account revocation during a session reload cancels the stale authorized response in every workspace',async()=>{
  for(const query of ['?source=demo&id=FB-20261024-12345678','?source=demo&section=announcements&announcement=DA01','?source=demo&section=businesses&business=DB01','?source=demo&section=scenarios&scenario=DEMO-S07']){
    const h=await admin(query);let finishSession;const protectedReads=[];
    h.app.state.q='Private search';h.app.state.searchDraft='Private search';
    h.setOverride(path=>{
      if(path==='/api/admin/session')return new Promise(resolve=>finishSession=resolve);
      protectedReads.push(path);return {status:403,body:{error:'forbidden'}};
    });
    const pending=h.app.loadSession();await flush();
    assert.equal(h.app.state.session,null,'A full session reload temporarily hides the previous identity');
    h.windowListeners['mutialine:session-session']({detail:{authenticated:true,authorized:false,user:{id:'admin-A',role:'user'}}});
    const revokedSession=h.app.state.session;
    finishSession({status:200,body:{authenticated:true,authorized:true,user:{id:'admin-A',role:'admin'}}});
    await pending;await flush();
    assert.equal(revokedSession?.authenticated,true,'The ordinary account stays signed in');
    assert.equal(revokedSession?.authorized,false,'The revocation applies while the previous session request is pending');
    assert.equal(h.app.state.session.authorized,false,query);
    assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);
    assert.equal(h.app.state.q,'');assert.equal(h.app.state.searchDraft,'');
    for(const manager of [h.app.notices,h.app.businesses,h.app.scenarios]){assert.equal(manager.state.record,null);assert.equal(manager.state.draft,null);}
    assert.equal(protectedReads.length,0,'A stale session response must not reopen any protected workspace');
  }
});
test('editing a saved announcement clears both the success state and the visible message',async()=>{
  const h=await manager();h.input('title.en','Saved update');await h.app.save();assert.equal(h.app.state.message,'saved');assert.match(h.app.html(),/id="notice-save-success"/);
  const message=h.get('notice-save-success');h.input('summary.en','New unsaved summary');assert.equal(h.app.state.message,'');assert.equal(message.removed,true);assert.equal(h.app.dirty(),true);assert.equal(h.get('notice-save').disabled,false);
});
test('editing a saved feedback action removes its stale visible success message',async()=>{
  const h=await admin();h.app.updateDraft('publicReply','Saved reply');await h.app.saveAction();assert.equal(h.app.state.message,'saved');assert.match(h.get('admin-main').innerHTML,/id="admin-save-success"/);
  const message=h.get('admin-save-success');h.app.updateDraft('internalNote','New unsaved note');assert.equal(h.app.state.message,'');assert.equal(message.removed,true);assert.equal(h.app.state.draft.internalNote,'New unsaved note');
});

const newId='AN-a8277c51-f9bb-4545-8c87-a5aa43c17f33';
const fillNotice=h=>{for(const [field,value] of Object.entries(values()))if(typeof value==='object')for(const [lang,text] of Object.entries(value))h.input(`${field}.${lang}`,text);else h.input(field,value);};
test('new announcement starts with blank multilingual text and protects every language draft on cancel',async()=>{
  const h=await manager();h.app.click({dataset:{noticeAction:'new'}});assert.equal(h.app.state.isNew,true);assert.equal(h.app.state.draftUserId,'admin-A');
  for(const field of ['title','summary','body','roadAccess','pedestrianAccess','businessAccess'])for(const lang of locales)assert.equal(h.app.state.draft[field][lang],'');
  await h.app.save();assert.equal(h.writes.length,0);assert.equal(h.app.state.errors['title.en'],'required');
  h.input('title.zh-Hant','尚未發布的標題');for(const lang of locales){h.setLanguage(lang);h.app.html();assert.equal(h.app.state.draft.title['zh-Hant'],'尚未發布的標題');}
  h.context.window.confirm=()=>false;h.app.click({dataset:{noticeAction:'cancel-new'}});assert.equal(h.app.state.isNew,true);assert.equal(h.app.dirty(),true);
  h.context.window.confirm=()=>true;h.app.click({dataset:{noticeAction:'cancel-new'}});assert.equal(h.app.state.record,null);assert.equal(h.app.state.draft,null);
});
test('uncertain create keeps operation, path, UUID and payload through retries, then selects its server ID',async()=>{
  const h=await manager();h.app.click({dataset:{noticeAction:'new'}});fillNotice(h);let attempt=0;
  h.setOverride((_path,payload)=>{attempt++;if(attempt===1)throw {status:503,code:'unavailable'};if(attempt===2)throw {status:429,code:'rate'};return {record:{...detail(1).record,id:newId,deletedAt:null},values:payload.values,history:[]};});
  await h.app.save();assert.equal(h.app.state.pending.operation,'create');const pending=JSON.stringify(h.app.state.pending);assert.equal(h.app.pending(),true);assert.match(h.app.html(),/id="notice-retry-operation"/);h.app.click({dataset:{noticeAction:'new'}});assert.equal(JSON.stringify(h.app.state.pending),pending);
  h.input('title.en','Must not change');assert.notEqual(h.app.state.draft.title.en,'Must not change');await h.app.save();await h.app.save();
  assert.equal(h.app.state.selectedId,newId);assert.equal(h.app.state.isNew,false);assert.equal(h.app.state.filter,'published');assert.equal(h.app.state.message,'created');assert.ok(h.paths.every(path=>path==='/api/admin/announcements'));assert.ok(h.writes.every(value=>JSON.stringify(value)===JSON.stringify(h.writes[0])));assert.equal('expectedVersion' in h.writes[0],false);assert.match(h.context.location.href,new RegExp(newId));assert.equal(h.app.state.records.filter(record=>record.id===newId).length,1);
});
test('delete uses an inline confirmation and switches the saved selection to read-only Deleted',async()=>{
  const h=await manager();h.input('title.en','Unsaved title');h.context.window.confirm=()=>{throw Error('Delete must not use a browser confirmation');};
  h.setOverride(()=>({record:{...detail(1).record,deletedAt:'2026-10-25T02:00:00Z'},values:values(),history:[{operation:'delete',version:1,timestamp:'2026-10-25T02:00:00Z'}]}));
  h.app.click({dataset:{noticeAction:'delete'}});assert.equal(h.writes.length,0);assert.equal(h.app.state.confirmation.operation,'delete');assert.match(h.app.html(),/id="notice-confirm-submit"/);
  h.app.click({dataset:{noticeAction:'cancel-confirm'}});assert.equal(h.writes.length,0);assert.equal(h.app.state.draft.title.en,'Unsaved title');
  h.app.click({dataset:{noticeAction:'delete'}});h.app.click({dataset:{noticeAction:'confirm'}});await flush();assert.equal(h.paths[0],'/api/admin/announcements/DA01/delete');assert.equal(h.app.state.filter,'deleted');assert.equal(h.app.state.record.deletedAt,'2026-10-25T02:00:00Z');assert.equal(h.app.dirty(),false);
  h.input('title.en','Cannot edit archived');assert.notEqual(h.app.state.draft.title.en,'Cannot edit archived');await h.app.save();assert.equal(h.writes.length,1);assert.match(h.app.html(),/id="notice-title-en"[^>]*disabled/);assert.match(h.app.html(),/id="notice-restore"/);assert.doesNotMatch(h.app.html(),/id="notice-save"/);
});
test('restore preserves the exact frozen request and uses the returned visibility rather than the requested action',async()=>{
  const h=await manager();const deleted=detail(2);deleted.record.deletedAt='2026-10-25T02:00:00Z';h.setDetail(deleted);h.app.click({dataset:{noticeAction:'reload'}});await flush();let attempts=0;
  h.setOverride(()=>{attempts++;if(attempts===1)throw {status:0,code:'timeout'};return {record:{...detail(4).record,deletedAt:'2026-10-25T03:00:00Z'},values:values(),history:[]};});
  h.app.click({dataset:{noticeAction:'restore'}});h.app.click({dataset:{noticeAction:'confirm'}});await flush();assert.equal(h.app.state.pending.operation,'restore');assert.equal(h.app.pending(),true);assert.match(h.app.html(),/id="notice-retry-operation"/);h.app.click({dataset:{noticeAction:'retry-operation'}});await flush();
  assert.deepEqual(h.writes[0],h.writes[1]);assert.equal(h.paths[0],'/api/admin/announcements/DA01/restore');assert.equal(h.app.state.filter,'deleted');assert.equal(h.app.state.message,'confirmedLatest');assert.ok(h.app.state.record.deletedAt);
});
test('successful restore returns to Published and keeps a conflict draft for explicit later saving',async()=>{
  const h=await manager();h.input('title.en','Draft before deletion elsewhere');const deleted=detail(2);deleted.record.deletedAt='2026-10-25T02:00:00Z';h.setDetail(deleted);h.app.click({dataset:{noticeAction:'reload'}});await flush();
  h.setOverride(()=>({record:{...detail(3).record,deletedAt:null},values:values(),history:[]}));h.app.click({dataset:{noticeAction:'restore'}});h.app.click({dataset:{noticeAction:'confirm'}});await flush();assert.equal(h.app.state.filter,'published');assert.equal(h.app.state.record.deletedAt,null);assert.equal(h.app.state.draft.title.en,'Draft before deletion elsewhere');assert.equal(h.app.state.message,'restoredDraft');assert.equal(h.app.state.record.version,3);assert.equal(h.app.dirty(),true);
});
test('empty visibility filters and AN UUID deep links have valid selection behaviour',async()=>{
  const h=await manager();h.app.click({dataset:{noticeFilter:'deleted'}});assert.equal(h.app.state.record,null);assert.equal(h.app.state.filter,'deleted');assert.match(h.app.html(),/No deleted announcements/);
  const created=detail(1);created.record.id=newId;h.setDetail(created);h.setRecords([created.record]);h.app.clear();h.context.location.href='https://site.example.test/admin?section=announcements&announcement='+newId;await h.app.enter();assert.equal(h.app.state.selectedId,newId);assert.equal(h.app.state.filter,'published');
});
test('lost access clears an uncertain lifecycle request and never leaves it retryable as another user',async()=>{
  const h=await manager();h.setOverride(()=>{throw {status:503,code:'unavailable'};});h.app.click({dataset:{noticeAction:'delete'}});h.app.click({dataset:{noticeAction:'confirm'}});await flush();assert.equal(h.app.pending(),true);
  h.setOverride(()=>{throw {status:409,code:'sessionChanged'};});h.setSession({authorized:true,user:{id:'admin-B'}});h.app.click({dataset:{noticeAction:'retry-operation'}});await flush();assert.equal(h.app.state.draft,null);assert.equal(h.app.state.pending,null);assert.equal(h.app.state.confirmation,null);assert.equal(h.writes[1].expectedUserId,'admin-A');
});
test('a create action conflict loads its deterministic server ID for comparison without republishing',async()=>{
  const h=await manager();h.context.crypto.randomUUID=()=>newId.slice(3);h.app.click({dataset:{noticeAction:'new'}});fillNotice(h);h.input('title.en','My unpublished draft');h.setOverride(()=>{throw {status:409,code:'actionConflict'};});await h.app.save();
  assert.equal(h.app.state.conflictTarget,newId);assert.equal(h.app.state.draft.title.en,'My unpublished draft');assert.match(h.app.html(),/data-notice-action="reload"/);
  const existing=detail(7);existing.record.id=newId;existing.values.title.en='Existing published title';h.setDetail(existing);h.app.click({dataset:{noticeAction:'reload'}});await flush();
  assert.equal(h.app.state.selectedId,newId);assert.equal(h.app.state.record.version,7);assert.equal(h.app.state.base.title.en,'Existing published title');assert.equal(h.app.state.draft.title.en,'My unpublished draft');assert.equal(h.app.state.isNew,false);assert.equal(h.writes.length,1);
});

const businessId='BU-5cabce7a-8acc-42cc-9483-540533a247d5';
const businessValues=()=>({category:'food',operatingStatus:'operatingDuringWorks',entranceId:'DB01',name:map('Business'),openingHours:map('Hours'),accessNote:map('Access'),locationDescription:map('Location')});
const businessDetail=(version=0)=>({record:{id:'DB01',stationId:'S07',category:'food',operatingStatus:'operatingDuringWorks',entranceId:'DB01',name:map('Business'),version,deletedAt:null},values:businessValues(),history:[]});
async function businessManager(){
  const env=environment();env.context.location.href='https://site.example.test/admin?source=demo&section=businesses&business=DB01';
  const {createBusinessManager}=await installBusinessManager(env.context);let session={authorized:true,user:{id:'admin-A'}},reply=businessDetail(),override=null,readOverride=null,records=null;const writes=[],paths=[];
  const app=createBusinessManager({api:async(path,options={})=>{
    if(options.body){const payload=JSON.parse(options.body);writes.push(payload);paths.push(path);if(override)return override(path,payload);return {...businessDetail(1),values:payload.values};}
    if(readOverride){const result=await readOverride(path);if(result)return result;}
    return path==='/api/admin/businesses'?{records:records||[reply.record]}:reply;
  },render(){},getSession:()=>session,announce(){},common:key=>key,captureResultFocus:()=>()=>true});await app.enter();
  return {...env,app,writes,paths,setOverride:fn=>override=fn,setReadOverride:fn=>readOverride=fn,setDetail:value=>reply=value,setRecords:value=>records=value,setSession:value=>session=value,input:(path,value)=>app.input({target:{id:'biz-'+path,dataset:{bizField:path},value,removeAttribute(){}}})};
}
const fillBusiness=h=>{for(const [field,value] of Object.entries(businessValues()))if(typeof value==='object')for(const [lang,text] of Object.entries(value))h.input(`${field}.${lang}`,text);else h.input(field,value);};

test('business creation has blank four-language fields and keeps all drafts across both language controls',async()=>{
  const h=await businessManager();h.app.click({dataset:{bizAction:'new'}});
  for(const field of Object.keys(BUSINESS_TEXT_LIMITS))for(const lang of locales)assert.equal(h.app.state.draft[field][lang],'');
  await h.app.save();assert.equal(h.writes.length,0);assert.equal(h.app.state.errors['name.en'],'required');
  fillBusiness(h);h.app.click({dataset:{bizLanguage:'zh-Hant'},id:'biz-content-zh-Hant'});h.input('name.zh-Hant','商家繁體草稿');
  for(const lang of locales){h.setLanguage(lang);h.app.html();assert.equal(h.app.state.contentLanguage,'zh-Hant');assert.equal(h.app.state.draft.name['zh-Hant'],'商家繁體草稿');assert.equal(h.app.state.draft.openingHours.ms,'Hours ms');}
  h.context.window.confirm=()=>false;h.app.click({dataset:{bizAction:'cancel-new'}});assert.equal(h.app.state.isNew,true);assert.equal(h.app.dirty(),true);
});
test('business request contains only editable fields and saved entrance, with all four languages',async()=>{
  const h=await businessManager();await h.app.save();assert.equal(h.writes.length,0);h.app.click({dataset:{bizAction:'new'}});fillBusiness(h);h.input('entranceId','DB08');h.input('operatingStatus','temporarilyClosed');
  h.setOverride((_path,payload)=>({record:{...businessDetail(1).record,id:businessId,stationId:businessEntranceChoices.find(x=>x.id==='DB08').stationId,entranceId:'DB08'},values:payload.values,history:[]}));await h.app.save();
  const payload=h.writes[0];assert.equal(payload.expectedUserId,'admin-A');assert.equal(payload.values.entranceId,'DB08');assert.equal(payload.values.operatingStatus,'temporarilyClosed');assert.equal('expectedVersion' in payload,false);assert.equal('geometry' in payload.values,false);assert.equal('stationId' in payload.values,false);
  assert.deepEqual(Object.keys(payload.values).sort(),['publication','category','operatingStatus','entranceId',...Object.keys(BUSINESS_TEXT_LIMITS)].sort());assert.equal(h.app.state.selectedId,businessId);assert.equal(h.app.state.message,'created');assert.match(h.context.location.href,new RegExp(businessId));
  const message=h.get('biz-save-success');h.input('openingHours.en','New unsaved hours');assert.equal(message.removed,true);assert.equal(h.app.state.message,'');
});
test('ambiguous business creation freezes operation, path, payload and identity through retries',async()=>{
  const h=await businessManager();h.app.click({dataset:{bizAction:'new'}});fillBusiness(h);let attempts=0;
  h.setOverride((_path,payload)=>{if(++attempts===1)throw {status:503};if(attempts===2)throw {status:429};return {record:{...businessDetail(1).record,id:businessId},values:payload.values,history:[]};});
  await h.app.save();const pending=JSON.stringify(h.app.state.pending);assert.equal(h.app.pending(),true);h.input('name.en','Must remain unchanged');h.app.click({dataset:{bizFilter:'deleted'}});h.app.click({dataset:{bizAction:'new'}});assert.equal(JSON.stringify(h.app.state.pending),pending);
  assert.match(h.app.html(),/id="biz-retry-operation"/);await h.app.save();await h.app.save();assert.ok(h.writes.every(write=>JSON.stringify(write)===JSON.stringify(h.writes[0])));assert.ok(h.paths.every(path=>path==='/api/admin/businesses'));assert.equal(h.app.state.selectedId,businessId);
});
test('business deletion is confirmed inline, then restore returns to the current server state',async()=>{
  const h=await businessManager();h.context.window.confirm=()=>{throw Error('Lifecycle confirmation must stay inline');};let operation='delete';
  h.setOverride(()=>({record:{...businessDetail(operation==='delete'?1:2).record,deletedAt:operation==='delete'?'2026-10-25T03:00:00Z':null},values:businessValues(),history:[]}));
  h.app.click({dataset:{bizAction:'delete'}});assert.equal(h.writes.length,0);assert.match(h.app.html(),/id="biz-confirm-submit"/);h.app.click({dataset:{bizAction:'cancel-confirm'}});assert.equal(h.app.state.confirmation,null);
  h.app.click({dataset:{bizAction:'delete'}});h.app.click({dataset:{bizAction:'confirm'}});await flush();assert.equal(h.app.state.filter,'deleted');assert.match(h.app.html(),/id="biz-name-en"[^>]*disabled/);assert.doesNotMatch(h.app.html(),/id="biz-save"/);assert.equal(h.paths[0],'/api/admin/businesses/DB01/delete');assert.equal('values' in h.writes[0],false);
  operation='restore';h.app.click({dataset:{bizAction:'restore'}});h.app.click({dataset:{bizAction:'confirm'}});await flush();assert.equal(h.app.state.filter,'published');assert.equal(h.app.state.record.deletedAt,null);assert.equal(h.paths[1],'/api/admin/businesses/DB01/restore');assert.equal(h.writes[1].expectedVersion,1);
});
test('business lifecycle retry uses the latest returned visibility and keeps the original identity',async()=>{
  const h=await businessManager();let attempts=0;h.setOverride(()=>{if(++attempts===1)throw {status:0,code:'timeout'};return {...businessDetail(3),values:businessValues()};});
  h.app.click({dataset:{bizAction:'delete'}});h.app.click({dataset:{bizAction:'confirm'}});await flush();assert.equal(h.app.pending(),true);h.app.click({dataset:{bizAction:'retry-operation'}});await flush();assert.deepEqual(h.writes[0],h.writes[1]);assert.equal(h.app.state.filter,'published');assert.equal(h.app.state.message,'confirmedLatest');
});
test('business version conflict keeps all draft fields and reload uses the latest version',async()=>{
  const h=await businessManager();h.input('name.en','My edit');h.input('entranceId','DB08');h.setOverride(()=>{throw {status:409,code:'versionConflict'};});await h.app.save();assert.equal(h.app.state.conflict,true);
  const latest=businessDetail(4);latest.values.name.en='Other editor';h.setDetail(latest);h.app.click({dataset:{bizAction:'reload'}});await flush();assert.equal(h.app.state.base.name.en,'Other editor');assert.equal(h.app.state.draft.name.en,'My edit');assert.equal(h.app.state.draft.entranceId,'DB08');assert.equal(h.app.state.record.version,4);
  h.setOverride((_path,payload)=>({...businessDetail(5),values:payload.values}));await h.app.save();assert.equal(h.writes[1].expectedVersion,4);
});
test('business validation directs focus to the appropriate translation and accepts only fixed entrances',async()=>{
  const h=await businessManager();h.input('entranceId','custom-coordinate');await h.app.save();assert.equal(h.writes.length,0);assert.equal(h.app.state.errors.entranceId,'invalidValue');h.input('entranceId','DB01');h.input('name.en','Edited');
  h.setOverride(()=>{throw {status:400,errors:{'accessNote.ms':'tooLong'}};});await h.app.save();assert.equal(h.app.state.contentLanguage,'ms');assert.match(h.app.html(),/id="biz-accessNote-ms"[^>]+aria-invalid="true"/);
});
test('business session change purges pending lifecycle and old private drafts',async()=>{
  const h=await businessManager();h.setOverride(()=>{throw {status:503};});h.app.click({dataset:{bizAction:'delete'}});h.app.click({dataset:{bizAction:'confirm'}});await flush();
  h.setSession({authorized:true,user:{id:'admin-B'}});h.setOverride(()=>{throw {status:409,code:'sessionChanged'};});h.app.click({dataset:{bizAction:'retry-operation'}});await flush();assert.equal(h.writes[1].expectedUserId,'admin-A');assert.equal(h.app.state.draft,null);assert.equal(h.app.state.pending,null);
});
test('business labels and fixed entrance labels have complete four-language coverage',async()=>{
  const h=environment();await installBusinessManager(h.context);for(const [key,value] of Object.entries(h.context.businessAdminStrings.en)){assert.ok(value);for(const lang of locales)assert.ok(h.context.businessAdminStrings[lang][key],`${key}/${lang}`);}
  for(const choice of businessEntranceChoices)for(const lang of locales){assert.ok(choice.label[lang].includes(choice.id));assert.ok(choice.label[lang].includes(choice.stationId));}
});
test('admin business module keeps login context, protects new drafts and clears them on identity change',async()=>{
  const h=await admin('?source=official&section=businesses&business=DB01');assert.equal(h.app.businesses.state.selectedId,'DB01');assert.match(h.get('admin-main').innerHTML,/data-section="businesses" aria-current="page"/);
  const login=new URL(h.app.loginURL()),returnTo=new URL(login.searchParams.get('returnTo'),login.origin);assert.equal(returnTo.searchParams.get('section'),'businesses');assert.equal(returnTo.searchParams.get('business'),'DB01');assert.equal(returnTo.searchParams.get('source'),'official');
  h.app.businesses.click({dataset:{bizAction:'new'}});h.app.businesses.input({target:{id:'biz-name-en',dataset:{bizField:'name.en'},value:'Unsaved private name',removeAttribute(){}}});h.context.window.confirm=()=>false;await h.app.changeSection('feedback');assert.match(h.context.location.href,/section=businesses/);assert.equal(h.app.businesses.state.draft.name.en,'Unsaved private name');
  h.setSession({authorized:true,authenticated:true,user:{id:'admin-B'}});await h.app.recheckSession();assert.notEqual(h.app.businesses.state.draft?.name.en,'Unsaved private name');assert.equal(h.app.state.session.user.id,'admin-B');
});
test('switching away invalidates in-flight detail GETs for both content modules',async()=>{
  for(const type of ['businesses','announcements']){
    const h=await admin(),isBusiness=type==='businesses',module=isBusiness?h.app.businesses:h.app.notices,recordId=isBusiness?'DB01':'DA01';let finish;
    h.setOverride(path=>path===`/api/admin/${type}/${recordId}`?new Promise(resolve=>finish=resolve):null);await h.app.changeSection(type);module.click({dataset:{[isBusiness?'bizRecord':'noticeRecord']:recordId}});await flush();
    assert.equal(module.state.detailLoading,true);await h.app.changeSection('feedback');const url=h.context.location.href;finish({status:200,body:isBusiness?businessDetail():detail()});await flush();assert.equal(h.context.location.href,url);assert.equal(module.state.record,null);assert.equal(module.state.detailLoading,false);
    h.setOverride(()=>null);await h.app.changeSection(type);assert.equal(module.state.record.id,recordId);
  }
});
test('older lists cannot overwrite confirmed mutations or newly typed drafts in either content module',async()=>{
  for(const type of ['businesses','announcements']){
    const isBusiness=type==='businesses',h=isBusiness?await businessManager():await manager(),prefix=isBusiness?'biz':'notice',id=isBusiness?businessId:newId,base=isBusiness?businessDetail:detail;let resolveOldList,calls=0;
    h.setReadOverride(path=>path===`/api/admin/${type}`&&++calls===1?new Promise(resolve=>resolveOldList=resolve):null);
    const refreshing=h.app.refresh();await flush();h.app.click({dataset:{[prefix+'Action']:'new'}});(isBusiness?fillBusiness:fillNotice)(h);const created={...base(1).record,id};h.setOverride((_path,payload)=>({record:created,values:payload.values,history:[]}));h.setRecords([base().record,created]);await h.app.save();await flush();
    h.input(isBusiness?'name.en':'title.en','New draft after publishing');resolveOldList({records:[base().record]});await refreshing;assert.ok(h.app.state.records.some(record=>record.id===id));assert.equal(h.app.state.record.id,id);assert.equal(h.app.state.draft[isBusiness?'name':'title'].en,'New draft after publishing');
  }
});
test('unknown content operations cannot hide their retry by returning to the mobile list',async()=>{
  for(const isBusiness of [true,false]){
    const h=isBusiness?await businessManager():await manager(),prefix=isBusiness?'biz':'notice';h.setOverride(()=>{throw {status:503};});h.app.click({dataset:{[prefix+'Action']:'delete'}});h.app.click({dataset:{[prefix+'Action']:'confirm'}});await flush();h.app.click({dataset:{[prefix+'Action']:'back'}});
    assert.equal(h.app.state.mobileDetail,true);assert.match(h.app.html(),new RegExp(`data-${prefix}-action="back" disabled`));assert.match(h.app.html(),new RegExp(`id="${prefix}-retry-operation"`));
  }
});

const scenarioValues=()=>scenarioSeedValues('DEMO-S07');
const scenarioDetail=(version=0,id='DEMO-S07')=>{const values=scenarioSeedValues(id);return {record:{id,stationId:id.slice(5),title:map('Scenario'),status:values.status,impactStartAt:values.impactStartAt,impactEndAt:values.impactEndAt,version},values,history:[]};};
async function scenarioManager(){
  const env=environment();env.context.location.href='https://site.example.test/admin?source=demo&section=scenarios&scenario=DEMO-S07';
  const {createScenarioManager}=await installScenarioManager(env.context);let session={authorized:true,user:{id:'admin-A'}},reply=scenarioDetail(),override=null,readOverride=null,records=null;const writes=[],paths=[];
  const app=createScenarioManager({api:async(path,options={})=>{
    if(options.body){const payload=JSON.parse(options.body);writes.push(payload);paths.push(path);if(override)return override(path,payload);return {...scenarioDetail(1),values:payload.values};}
    if(readOverride){const result=await readOverride(path);if(result)return result;}
    return path==='/api/admin/scenarios'?{records:records||SCENARIO_IDS.map(id=>scenarioDetail(0,id).record)}:reply;
  },render(){},getSession:()=>session,announce(){},common:key=>key,captureResultFocus:()=>()=>true});await app.enter();
  return {...env,app,writes,paths,setOverride:fn=>override=fn,setReadOverride:fn=>readOverride=fn,setDetail:value=>reply=value,setRecords:value=>records=value,setSession:value=>session=value,input:(path,value)=>app.input({target:{id:'scenario-'+path,dataset:{scenarioField:path},value,removeAttribute(){}}})};
}
test('scenario editor exposes only five fixed records and editable schedule/access fields',async()=>{
  const h=await scenarioManager();assert.equal(h.app.state.records.length,5);assert.equal(h.app.state.selectedId,'DEMO-S07');await h.app.save();assert.equal(h.writes.length,0);
  assert.doesNotMatch(h.app.html(),/data-scenario-action="(?:new|delete|restore)"|data-scenario-field="(?:title|stationId|geometry)"/);
  h.input('status','planned');h.input('impactStartAt','2020-01-01');h.input('impactEndAt','2020-01-02');h.input('expectedCompletionAt','2020-01-01');await h.app.save();const request=h.writes[0];
  assert.equal(request.expectedUserId,'admin-A');assert.equal(request.expectedVersion,0);assert.equal(request.values.status,'planned');assert.deepEqual(Object.keys(request.values).sort(),['status','impactStartAt','impactEndAt','expectedCompletionAt','dailyStart','dailyEnd',...Object.keys(SCENARIO_TEXT_LIMITS)].sort());assert.equal(h.paths[0],'/api/admin/scenarios/DEMO-S07');assert.equal('geometry' in request.values,false);
});
test('scenario editing preserves every translation independently of interface language',async()=>{
  const h=await scenarioManager();for(const field of Object.keys(SCENARIO_TEXT_LIMITS))for(const lang of locales)h.input(`${field}.${lang}`,`${field} updated ${lang}`);
  h.app.click({dataset:{scenarioLanguage:'ms'},id:'scenario-content-ms'});for(const lang of locales){h.setLanguage(lang);h.app.html();assert.equal(h.app.state.contentLanguage,'ms');assert.equal(h.app.state.draft.description['zh-Hant'],'description updated zh-Hant');}
  await h.app.save();assert.equal(h.app.state.message,'saved');const message=h.get('scenario-save-success');h.input('description.en','A further draft');assert.equal(message.removed,true);assert.equal(h.app.state.message,'');assert.equal(h.get('scenario-save').disabled,false);
});
test('scenario validation rejects invalid calendar dates and reversed times without guessing state',async()=>{
  const cases=[['impactStartAt','0000-01-01','impactStartAt'],['impactStartAt','2026-02-31','impactStartAt'],['impactEndAt','2026-10-18','impactEndAt'],['expectedCompletionAt','2026-10-18','expectedCompletionAt'],['dailyStart','24:00','dailyStart'],['dailyEnd','08:00','dailyEnd'],['dailyEnd','07:59','dailyEnd'],['status','automaticallyCompleted','status'],['description.zh-Hant',' ','description.zh-Hant']];
  for(const [field,value,errorField] of cases){const h=await scenarioManager();h.input(field,value);await h.app.save();assert.equal(h.writes.length,0,field);assert.ok(h.app.state.errors[errorField],field);if(field.includes('.'))assert.equal(h.app.state.contentLanguage,'zh-Hant');}
});
test('scenario unknown results freeze the exact save through later validation/rate errors',async()=>{
  const h=await scenarioManager();h.input('description.en','Pending text');let attempts=0;h.setOverride((_path,payload)=>{if(++attempts===1)throw {status:503};if(attempts===2)throw {status:400,errors:{status:'validation'}};if(attempts===3)throw {status:429};return {...scenarioDetail(1),values:payload.values};});
  await h.app.save();const pending=JSON.stringify(h.app.state.pending);h.input('status','completed');h.app.click({dataset:{scenarioAction:'back'}});assert.equal(h.app.state.mobileDetail,true);assert.equal(JSON.stringify(h.app.state.pending),pending);assert.match(h.app.html(),/id="scenario-retry-operation"/);
  for(let i=0;i<3;i++)await h.app.save();assert.equal(h.app.pending(),false);assert.ok(h.writes.every(write=>JSON.stringify(write)===JSON.stringify(h.writes[0])));assert.equal(h.app.state.record.version,1);
});
test('scenario version conflict retains dates and translations for explicit comparison',async()=>{
  const h=await scenarioManager();h.input('description.en','My pending version');h.input('expectedCompletionAt','2026-12-01');h.setOverride(()=>{throw {status:409,code:'versionConflict'};});await h.app.save();assert.equal(h.app.state.conflict,true);
  const latest=scenarioDetail(4);latest.values.description.en='Another editor';h.setDetail(latest);h.app.click({dataset:{scenarioAction:'reload'}});await flush();assert.equal(h.app.state.base.description.en,'Another editor');assert.equal(h.app.state.draft.description.en,'My pending version');assert.equal(h.app.state.draft.expectedCompletionAt,'2026-12-01');assert.equal(h.app.state.compare,true);
  h.setOverride((_path,payload)=>({...scenarioDetail(5),values:payload.values}));await h.app.save();assert.equal(h.writes[1].expectedVersion,4);
});
test('scenario identity changes clear frozen requests and prevent late responses restoring private state',async()=>{
  const h=await scenarioManager();h.input('description.en','Private A');h.setOverride(()=>{throw {status:503};});await h.app.save();h.setSession({authorized:true,user:{id:'admin-B'}});h.setOverride(()=>{throw {status:409,code:'sessionChanged'};});await h.app.save();assert.equal(h.writes[1].expectedUserId,'admin-A');assert.equal(h.app.state.draft,null);assert.equal(h.app.state.pending,null);
  const late=await scenarioManager();late.input('description.en','Old private draft');let finish;late.setOverride(()=>new Promise(resolve=>finish=resolve));const save=late.app.save();late.app.clear();finish({...scenarioDetail(1),values:scenarioValues()});await save;assert.equal(late.app.state.record,null);assert.equal(late.app.state.draft,null);
});
test('scenario server errors select their language and all labels are translated',async()=>{
  const h=await scenarioManager();h.input('description.en','New description');h.setOverride(()=>{throw {status:400,errors:{'businessAccess.ms':'tooLong'}};});await h.app.save();assert.equal(h.app.state.contentLanguage,'ms');assert.equal(h.app.state.errors['businessAccess.ms'],'tooLong');assert.match(h.app.html(),/id="scenario-businessAccess-ms"[^>]+aria-invalid="true"/);
  for(const key of Object.keys(h.context.scenarioAdminStrings.en))for(const lang of locales)assert.ok(h.context.scenarioAdminStrings[lang][key],`${key}/${lang}`);
});
test('scenario collections reject missing or duplicate fixed records',async()=>{
  for(const records of [[],[scenarioDetail().record],SCENARIO_IDS.map(()=>scenarioDetail().record)]){const h=await scenarioManager();h.setRecords(records);await h.app.refresh();assert.equal(h.app.state.listError,'unavailable');}
});
test('scenario module preserves login context, protects drafts, and invalidates late detail loads',async()=>{
  const h=await admin('?source=official&section=scenarios&scenario=DEMO-S08');assert.equal(h.app.scenarios.state.selectedId,'DEMO-S08');assert.match(h.context.document.title,/Works scenario management/);
  const login=new URL(h.app.loginURL()),target=new URL(login.searchParams.get('returnTo'),login.origin);assert.equal(target.searchParams.get('section'),'scenarios');assert.equal(target.searchParams.get('scenario'),'DEMO-S08');assert.equal(target.searchParams.get('source'),'official');
  h.app.scenarios.input({target:{dataset:{scenarioField:'description.en'},value:'Private scenario draft',removeAttribute(){}}});h.context.window.confirm=()=>false;await h.app.changeSection('feedback');assert.match(h.context.location.href,/section=scenarios/);h.context.window.confirm=()=>true;await h.app.changeSection('feedback');
  let finish;h.setOverride(path=>path==='/api/admin/scenarios/DEMO-S07'?new Promise(resolve=>finish=resolve):null);await h.app.changeSection('scenarios');h.app.scenarios.click({dataset:{scenarioRecord:'DEMO-S07'}});await flush();await h.app.changeSection('businesses');const url=h.context.location.href;finish({status:200,body:scenarioDetail()});await flush();assert.equal(h.context.location.href,url);assert.equal(h.app.scenarios.state.record,null);
  h.app.clearPrivate();assert.equal(h.app.scenarios.state.draft,null);assert.equal(h.app.scenarios.state.pending,null);
});
test('older scenario list refreshes cannot overwrite a confirmed save or newer unsaved draft',async()=>{
  const h=await scenarioManager();let resolveOldList,calls=0;h.setReadOverride(path=>path==='/api/admin/scenarios'&&++calls===1?new Promise(resolve=>resolveOldList=resolve):null);
  const refreshing=h.app.refresh();await flush();h.input('description.en','Saved during refresh');const saved=scenarioDetail(1);h.setRecords(SCENARIO_IDS.map(id=>scenarioDetail(1,id).record));h.setOverride((_path,payload)=>({...saved,values:payload.values}));await h.app.save();await flush();h.input('description.en','More typing after save');resolveOldList({records:SCENARIO_IDS.map(id=>scenarioDetail(0,id).record)});await refreshing;assert.equal(h.app.state.record.version,1);assert.equal(h.app.state.records.find(record=>record.id==='DEMO-S07').version,1);assert.equal(h.app.state.draft.description.en,'More typing after save');
});
test('leaving feedback invalidates its pending detail and resumes the selected record only on return',async()=>{
  const h=await admin(),nextId='FB-20261024-87654321',record={...h.app.state.record,id:nextId,title:'Next feedback'};let finish; h.app.state.records.push(record);
  h.setOverride(path=>path===`/api/admin/feedback/${nextId}`?new Promise(resolve=>finish=resolve):null);
  const selecting=h.app.selectRecord(nextId);await flush();assert.equal(h.app.state.detailLoading,true);await h.app.changeSection('scenarios');const url=h.context.location.href;
  finish({status:200,body:{record}});await selecting;assert.equal(h.context.location.href,url);assert.equal(new URL(url).searchParams.has('id'),false);assert.equal(h.app.state.record,null);assert.equal(h.app.state.detailLoading,false);
  h.setOverride(path=>path===`/api/admin/feedback/${nextId}`?{status:200,body:{record}}:null);await h.app.changeSection('feedback');assert.equal(h.app.state.record.id,nextId);assert.equal(new URL(h.context.location.href).searchParams.get('id'),nextId);
});
test('a feedback refresh begun before switching modules cannot run its delayed detail reload',async()=>{
  const h=await admin();let finish,listReads=0,detailReads=0;
  h.setOverride(path=>{if(path.startsWith('/api/admin/feedback?')){listReads++;return new Promise(resolve=>finish=resolve);}if(path.startsWith('/api/admin/feedback/'))detailReads++;return null;});
  const refreshing=h.app.refresh();await flush();await h.app.changeSection('scenarios');const url=h.context.location.href;finish({status:200,body:{records:[{id:'stale'}],counts:{all:99},total:99,page:1,pageSize:20}});await refreshing;
  assert.equal(listReads,1);assert.equal(detailReads,0);assert.equal(h.context.location.href,url);assert.equal(h.app.state.records.some(record=>record.id==='stale'),false);assert.equal(h.app.state.listLoading,false);
});
test('a feedback refresh does not overwrite text entered while its list request was running',async()=>{
  const h=await admin(),record=h.app.state.record;let finish,detailReads=0;
  h.setOverride(path=>path.startsWith('/api/admin/feedback?')?new Promise(resolve=>finish=resolve):path.startsWith('/api/admin/feedback/')?(detailReads++,null):null);
  const refreshing=h.app.refresh();await flush();h.app.updateDraft('publicReply','Typing while refreshing');finish({status:200,body:{records:[record],counts:{all:1},total:1,page:1,pageSize:20}});await refreshing;assert.equal(detailReads,0);assert.equal(h.app.state.draft.publicReply,'Typing while refreshing');
});
test('an unknown feedback save keeps its mobile retry visible instead of returning to a filtered queue',async()=>{
  const h=await admin();h.app.updateDraft('publicReply','Pending reply');h.setOverride(path=>path.endsWith('/events')?{status:503,body:{error:'unavailable'}}:null);await h.app.saveAction();assert.ok(h.app.state.pendingRequest);
  const back={dataset:{action:'back'},matches:()=>false};h.listeners.click({target:{closest:()=>back}});assert.equal(h.app.state.mobileDetail,true);assert.match(h.get('admin-main').innerHTML,/id="admin-back"[^>]+disabled/);assert.match(h.get('admin-main').innerHTML,/id="admin-save"/);
});
test('clearing administrator identity also removes private feedback search text',async()=>{
  const h=await admin();h.app.state.q='person@example.test';h.app.state.searchDraft='private title fragment';h.app.state.page=4;h.app.clearPrivate();assert.equal(h.app.state.q,'');assert.equal(h.app.state.searchDraft,'');assert.equal(h.app.state.page,1);
});
test('announcement editor rejects year zero before sending any mutation',async()=>{
  for(const field of ['publishAt','impactStartAt','impactEndAt']){const h=await manager();h.input(field,'0000-01-01');await h.app.save();assert.equal(h.writes.length,0,field);assert.ok(h.app.state.errors[field],field);}
});
test('both language controls preserve content-list reading position and open history/compare sections',async()=>{
  for(const [section,key,id,prefix,managerKey] of [['announcements','announcement','DA01','notice','notices'],['businesses','business','DB01','biz','businesses'],['scenarios','scenario','DEMO-S07','scenario','scenarios']]){
    const h=await admin(`?source=demo&section=${section}&${key}=${id}`),module=h.app[managerKey],main=h.get('admin-main');let html=main.innerHTML,list={scrollTop:0},disclosures=[];
    Object.defineProperty(main,'innerHTML',{get:()=>html,set:value=>{html=value;list={scrollTop:0};disclosures=[...value.matchAll(/data-admin-disclosure="([^"]+)"/g)].map(match=>({dataset:{adminDisclosure:match[1]},open:false}));}});
    h.context.document.querySelector=selector=>selector==='.admin-record-list'?list:null;h.context.document.querySelectorAll=selector=>selector==='#admin-main details[data-admin-disclosure]'?disclosures:[];
    module.state.compare=true;h.app.render();assert.equal(disclosures.length,2);list.scrollTop=175;for(const item of disclosures)item.open=true;
    for(const lang of locales){h.setLanguage(lang);assert.equal(list.scrollTop,175);assert.ok(disclosures.every(item=>item.open));}
    module.click({dataset:{[prefix+'Language']:'ms'},id:prefix+'-content-ms'});assert.equal(list.scrollTop,175);assert.ok(disclosures.every(item=>item.open));
    await h.app.changeSection('feedback');assert.equal(list.scrollTop,0);assert.equal(disclosures.length,0);
  }
});
test('feedback length validation focuses the field that actually exceeds the limit',async()=>{
  for(const field of ['publicReply','internalNote']){const h=await admin();let focused='';h.get('admin-public-reply').focus=()=>focused='publicReply';h.get('admin-internal-note').focus=()=>focused='internalNote';h.app.updateDraft(field,'界'.repeat(2001));await h.app.saveAction();assert.equal(h.writes.length,0);assert.equal(h.app.state.saveError,'textTooLong');assert.equal(focused,field);}
});

// Model focus loss on innerHTML replacement and native disabled/nonfocusable nodes.
// A missing ID returns null, so these tests cannot pass by focusing an invented node.
function installFocusDOM(h){
  const document=h.context.document,roots=new Map(['admin-header','admin-main','admin-announcer'].map(id=>[id,h.get(id)])),nodes=new Map(),focused=[];
  document.body={tagName:'BODY',id:''};document.activeElement=document.body;
  document.getElementById=id=>nodes.get(id)||roots.get(id)||null;
  for(const [rootId,root] of roots){
    let html=root.innerHTML;
    Object.defineProperty(root,'innerHTML',{get:()=>html,set:value=>{
      html=value;
      if(document.activeElement?.rootId===rootId)document.activeElement=document.body;
      for(const [id,node] of nodes)if(node.rootId===rootId){node.isConnected=false;nodes.delete(id);}
      for(const match of value.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
        const [,tag,attrs,id]=match,node={id,rootId,tagName:tag.toUpperCase(),isConnected:true,disabled:/\sdisabled(?:\s|=|$)/.test(attrs),hidden:/\shidden(?:\s|=|$)/.test(attrs),dataset:{},attrs,
          focus(){if(this.isConnected&&!this.disabled&&!this.hidden&&(/^(button|input|textarea|select|a)$/i.test(tag)||/\btabindex=/.test(attrs))){document.activeElement=this;focused.push(id);}},
          remove(){this.isConnected=false;nodes.delete(id);if(document.activeElement===this)document.activeElement=document.body;},removeAttribute(){},setSelectionRange(){}};
        nodes.set(id,node);
      }
    }});
    root.innerHTML=html;
  }
  return {get:id=>document.getElementById(id),focused,focusAnonymous:()=>{document.activeElement={tagName:'SUMMARY',rootId:'admin-main',isConnected:true};}};
}
const focusCases=[
  {section:'feedback',prefix:'admin',query:'?source=demo&id=FB-20261024-12345678'},
  {section:'announcements',prefix:'notice',manager:'notices',query:'?source=demo&section=announcements&announcement=DA01',field:'title.en',detail},
  {section:'businesses',prefix:'biz',manager:'businesses',query:'?source=demo&section=businesses&business=DB01',field:'name.en',detail:businessDetail},
  {section:'scenarios',prefix:'scenario',manager:'scenarios',query:'?source=demo&section=scenarios&scenario=DEMO-S07',field:'description.en',detail:scenarioDetail}
];
async function focusHarness(spec){
  const h=await admin(spec.query),dom=installFocusDOM(h),module=spec.manager?h.app[spec.manager]:null;
  if(module)module.input({target:{id:spec.prefix+'-'+spec.field.replaceAll('.','-'),dataset:{[spec.prefix+'Field']:spec.field},value:'Changed draft',removeAttribute(){}}});
  else h.app.updateDraft('publicReply','Changed reply');
  h.app.render();dom.get(spec.prefix+'-save').focus();assert.equal(h.context.document.activeElement.id,spec.prefix+'-save');
  const save=()=>module?module.save():h.app.saveAction();
  const success=payload=>module?{...spec.detail(1),values:payload.values}:{record:{...h.app.state.record,version:2}};
  return {...h,dom,module,save,success};
}
function deferMutation(h){
  let finish,payload;h.setOverride((_path,body)=>{if(!body)return null;payload=body;return new Promise(resolve=>finish=resolve);});
  const saving=h.save();assert.equal(h.context.document.activeElement,h.context.document.body,'disabled submit must not retain focus');
  return {saving,resolve:(status=200,body=h.success(payload))=>finish({status,body})};
}
test('four workspace saves focus the visible success result after their disabled submit loses focus',async()=>{
  for(const spec of focusCases){const h=await focusHarness(spec),pending=deferMutation(h);pending.resolve();await pending.saving;assert.equal(h.context.document.activeElement.id,spec.prefix+'-save-success',spec.section);assert.match(h.dom.get(spec.prefix+'-save-success').attrs,/tabindex="-1"/);}
});
test('ambiguous saves focus a keyboard-usable retry and keep the exact request through retry',async()=>{
  for(const spec of focusCases){
    const h=await focusHarness(spec),pending=deferMutation(h);pending.resolve(503,{error:'unavailable'});await pending.saving;
    const retryId=spec.manager?spec.prefix+'-retry-operation':'admin-save',retry=h.dom.get(retryId);
    assert.equal(h.context.document.activeElement.id,retryId,spec.section);assert.equal(retry.disabled,false);assert.match(retry.attrs,/type="(?:button|submit)"/);
    const original=JSON.stringify(h.writes[0]);h.setOverride((_path,payload)=>payload?{status:200,body:h.success(payload)}:null);await h.save();
    assert.equal(JSON.stringify(h.writes[1]),original,spec.section);assert.equal(h.context.document.activeElement.id,spec.prefix+'-save-success');
  }
});
test('confirmed conflicts and request failures focus their visible error without changing drafts',async()=>{
  for(const spec of focusCases)for(const status of [409,429]){
    const h=await focusHarness(spec),before=JSON.stringify(h.module?.state.draft||h.app.state.draft),pending=deferMutation(h);pending.resolve(status,{error:status===409?'versionConflict':'rate'});await pending.saving;
    assert.equal(h.context.document.activeElement.id,spec.prefix+'-save-error',`${spec.section}/${status}`);assert.equal(JSON.stringify(h.module?.state.draft||h.app.state.draft),before.replace('"actionId":null','"actionId":"action-1"'));assert.match(h.dom.get(spec.prefix+'-save-error').attrs,/tabindex="-1"/);
  }
});
test('server field errors focus the relevant language field only when the user has no current control',async()=>{
  for(const spec of focusCases.filter(item=>item.manager))for(const keepLanguageFocus of [false,true]){
    const h=await focusHarness(spec),pending=deferMutation(h),field=spec.field.split('.')[0]+'.zh-Hant';
    if(keepLanguageFocus){h.module.click({dataset:{[spec.prefix+'Language']:'ms'},id:spec.prefix+'-content-ms'});assert.equal(h.context.document.activeElement.id,spec.prefix+'-content-ms');}
    pending.resolve(400,{error:'validation',errors:{[field]:'tooLong'}});await pending.saving;
    assert.equal(h.context.document.activeElement.id,keepLanguageFocus?spec.prefix+'-content-ms':spec.prefix+'-'+field.replaceAll('.','-'));
    assert.equal(h.module.state.contentLanguage,keepLanguageFocus?'ms':'zh-Hant');assert.ok(h.module.state.errors[field]);
  }
  const h=await focusHarness(focusCases[0]),pending=deferMutation(h);pending.resolve(400,{error:'replyRequired'});await pending.saving;assert.equal(h.context.document.activeElement.id,'admin-public-reply');
});
test('language and search controls retain focus across asynchronous save outcomes',async()=>{
  for(const spec of focusCases)for(const status of [200,503,400])for(const target of ['admin-locale-ms',spec.prefix+'-search']){
    const h=await focusHarness(spec),pending=deferMutation(h);h.dom.get(target).focus();if(target==='admin-locale-ms')h.setLanguage('ms');
    pending.resolve(status,status===200?undefined:{error:status===503?'unavailable':'validation',errors:{[spec.field||'publicReply']:'tooLong'}});await pending.saving;
    assert.equal(h.context.document.activeElement.id,target,`${spec.section}/${status}/${target}`);
  }
});
test('earlier list refreshes cannot turn an anonymous focused control into permission to steal focus',async()=>{
  for(const spec of focusCases){
    const h=await focusHarness(spec),pending=deferMutation(h);h.dom.focusAnonymous();if(h.module)h.module.state.listLoading=true;
    const priorCalls=h.dom.focused.length;pending.resolve();await pending.saving;await flush();
    assert.equal(h.dom.focused.length,priorCalls,spec.section);assert.equal(h.context.document.activeElement,h.context.document.body);
  }
});
test('late mutation results never focus an exited, unauthorized, changed-identity or hidden workspace',async()=>{
  for(const spec of focusCases)for(const mode of ['pagehide','unauthorized','changedUser','hidden','otherModule']){
    const h=await focusHarness(spec),pending=deferMutation(h),result=h.success(h.writes[0]);
    if(mode==='pagehide')h.windowListeners.pagehide();
    if(mode==='unauthorized')h.app.state.session={authorized:false,user:null};
    if(mode==='changedUser')h.app.state.session.user={id:'admin-B'};
    if(mode==='hidden')h.context.document.hidden=true;
    if(mode==='otherModule'){h.app.clearPrivate();await h.app.changeSection(spec.section==='feedback'?'announcements':'feedback');}
    const priorCalls=h.dom.focused.length;pending.resolve(200,result);await pending.saving;assert.equal(h.dom.focused.length,priorCalls,`${spec.section}/${mode}`);
  }
});

test('QA Q14 future date can be cancelled and is corrected only with confirmation',async()=>{
  const h=await manager();
  h.input('publishAt','2099-01-01');
  h.context.window.confirm=()=>false;
  await h.app.save(); assert.equal(h.writes.length,0);
  h.context.window.confirm=()=>true;
  await h.app.save(); assert.equal(h.writes[0].values.publishAt,new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kuala_Lumpur'}));
});
test('QA Q15 four-language supplementary characters fail before sending and remain editable',async()=>{
  for(const char of ['A','汉','𠀀']){
    const h=await manager();
    let warning='';
    h.context.window.alert=text=>{warning=text;};
    for(const [key,count] of Object.entries({title:120,summary:400,body:1500,roadAccess:800,pedestrianAccess:800,businessAccess:800}))
      for(const lang of locales)h.input(key+'.'+lang,char.repeat(count));
    await h.app.save();
    if(char==='𠀀'){
      assert.match(warning,/bytes/);assert.equal(h.writes.length,0);
      for(const lang of locales)h.input('body.'+lang,'Shorter');
      await h.app.save();
    }
    assert.equal(h.writes.length,1);
  }
});

for(const lang of ['en','ms','zh-Hans','zh-Hant']){
 test('Q01 reload, cancel discard, pending refresh and external queue change '+lang,async()=>{
  const h=await admin();h.setLanguage(lang);
  const {app}=h,id=app.state.selectedId;
  const row={...app.state.record,status:'In Review'};
  h.context.location.search='?source=demo&queue=In+Review&id='+id;
  h.context.location.href=h.context.location.origin+'/admin'+h.context.location.search;
  let resolveList;
  h.setOverride(path=>path.includes('feedback?')?{status:200,body:{records:[row]}}:path.endsWith(id)?{status:200,body:{record:row}}:null);
  app.clearPrivate();await app.loadSession();
  assert.equal(app.state.status,'In Review');
  assert.equal(app.state.record.id,id);
  app.updateDraft('internalNote','keep');h.context.window.confirm=()=>false;
  await app.refresh();assert.equal(app.state.draft.internalNote,'keep');
  h.context.window.confirm=()=>true;
  h.setOverride(path=>path.includes('feedback?')?new Promise(r=>resolveList=r):null);
  const pending=app.refresh();await flush();app.updateDraft('internalNote','stale');
  await app.saveAction();assert.equal(h.writes.length,0);
  resolveList({status:200,body:{records:[]}});await pending;
  assert.equal(app.state.record,null);assert.equal(app.state.selectedId,'');
  assert.equal(new URL(h.context.location.href).searchParams.has('id'),false);
  await app.saveAction();assert.equal(h.writes.length,0);
 });
 test('Q06 live work dates and manually selected status '+lang,async()=>{
  for(const [create,key] of [[manager,'currentStatus'],[scenarioManager,'status']]){
   const h=await create();h.setLanguage(lang);
   h.input('impactStartAt','2026-12-01');h.input(key,'completed');
   const warning=h.get('work-date-review').textContent;
   h.input(key,'planned');
   assert.ok(warning.length>h.get('work-date-review').textContent.length);
   assert.equal(h.app.state.draft[key],'planned');
  }
 });
}

test('repeated admin session failure never promises a preserved draft and can recover', async()=>{
 const h=await admin();
 h.app.updateDraft('internalNote','private');
 h.windowListeners['mutialine:session-ended']({detail:{reason:'unavailable'}});
 h.setOverride(path=>path==='/api/admin/session'?{status:503,body:{error:'unavailable'}}:null);
 await h.app.loadSession();
 assert.equal(h.app.state.sessionError,'sessionUnavailable');
 assert.equal(h.app.state.draft,null);
 assert.equal(h.app.state.record,null);
 h.setOverride(()=>null);await h.app.loadSession();
 assert.equal(h.app.state.session.authorized,true);
 assert.equal(h.app.state.sessionError,'');
});

test('N03 · current status has a separate accessible hint only when retaining it',async()=>{
 const h=await admin();
 h.app.state.record.status='In Review';
 for(const lang of locales){
  h.setLanguage(lang);
  const hint=h.context.adminStrings[lang].retainStatus;
  for(const status of ['In Review','In Progress','Resolved','In Review']){
   h.listeners.change({target:{id:'admin-next-status',value:status,dataset:{}}});
   const html=h.get('admin-main').innerHTML;
   const select=html.match(/<select id="admin-next-status"[^>]*>[\s\S]*?<\/select>/)[0];
   assert.ok(!select.includes(hint));
   assert.ok(select.includes(`value="${status}" selected`));
   assert.equal(select.includes('aria-describedby="admin-retain-status"'),status==='In Review');
   assert.equal(html.includes(`id="admin-retain-status" class="admin-help">${hint}</p>`),status==='In Review');
   assert.equal(h.app.state.record.status,'In Review');
  }
 }
 assert.equal(h.writes.length,0);
});
