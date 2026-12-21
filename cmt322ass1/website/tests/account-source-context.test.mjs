import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// Run the real account controller with deterministic DOM/API boundaries.
// These assertions cover navigation state, not browser layout or real authentication.
class Element {
  constructor(id=''){Object.assign(this,{id,hidden:false,disabled:false,textContent:'',innerHTML:'',value:'',checked:false,name:'',type:'text',dataset:{},attributes:{id},children:[],elements:{},classList:{toggle(){}}});}
  setAttribute(key,value){this.attributes[key]=value;}
  getAttribute(key){return this.attributes[key];}
  removeAttribute(key){delete this.attributes[key];}
  focus(){}
  checkValidity(){return true;}
  reset(){for(const input of this.children){if(input.type!=='checkbox')input.value='';input.checked=false;}}
  querySelectorAll(selector){return this.children.filter(el=>!selector.includes('stakeholder')||(el.name==='stakeholder'&&(!selector.includes(':checked')||el.checked)));}
}
const fixture=(id,source)=>({id,source,schemaVersion:3,sourceType:'remote',title:'Private title',description:'Private description',locationId:'S07',locationNameSnapshot:{en:'Jalan Tengah'},submittedAt:'2026-10-24T02:00:00Z',status:'Submitted',history:[{status:'Submitted',timestamp:'2026-10-24T02:00:00Z'}]});
async function controller(initialSource='demo'){
  const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
  const forms=['account-profile-form','claim-form'].map(get);
  for(const form of forms){for(const name of form.id==='claim-form'?['id','queryToken']:['displayName','stakeholder']){const input=new Element();Object.assign(input,{name,type:name==='stakeholder'?'checkbox':'text',value:name==='stakeholder'?'resident':''});form.children.push(input);form.elements[name]=input;}}
  const navigation=['brand','return','footer'].map(get),tabs=['feedback','profile','security'].map(value=>{const el=get('tab-'+value);el.dataset.tab=value;return el;});
  const listeners=new Map(),localeListeners=[];let language='en',override;
  const document={documentElement:{},visibilityState:'visible',getElementById:get,addEventListener:(name,fn)=>listeners.set(name,fn),querySelectorAll:selector=>{
    if(selector==='.account-brand,.return-site,.account-footer>a')return navigation;
    if(selector==='[data-tab]')return tabs;
    if(selector==='form')return forms;
    if(selector==='#account-workspace form input')return forms.flatMap(form=>form.children);
    return [];
  }};
  const location={origin:'https://example.test',href:`https://example.test/account?source=${initialSource}&tab=feedback`,search:`?source=${initialSource}&tab=feedback`,assign(){},replace(){}};
  const user={id:'owner-A',displayName:'A',email:'a@example.test',stakeholders:[],profileComplete:true,role:'admin'};
  const session={configured:true,authenticated:true,user};
  const authRequest=async(path,payload)=>{
    const result=await override?.(path,payload);if(result!==undefined)return result;
    if(path==='/api/auth/session')return structuredClone(session);
    if(path.startsWith('/api/account/feedback?page='))return {records:[],page:1,pageSize:20,total:0};
    if(path==='/api/account/profile')return {user:{...user,displayName:payload.displayName}};
    if(path.startsWith('/api/account/feedback/'))return {record:fixture(path.split('/').at(-1),initialSource==='demo'?'official':'demo')};
    throw Error(`Unexpected request ${path}`);
  };
  const context=vm.createContext({document,location,history:{replaceState(_state,_title,value){location.href=String(value);location.search=new URL(value).search;}},window:{addEventListener(){}},URL,URLSearchParams,Date,Object,console,
    FormData:class{constructor(form){this.entries=form.children.filter(el=>el.type!=='checkbox'||el.checked).map(el=>[el.name,el.value]);}[Symbol.iterator](){return this.entries[Symbol.iterator]();}},
    locale:()=>language,setLocale:value=>{language=value;localeListeners.forEach(fn=>fn());},onLocaleChange:fn=>localeListeners.push(fn),localeSaveFailed:()=>false,languageNames:{},a:key=>`${language}:${key}`,content:value=>value?.en||'',formatDate:value=>String(value),authRequest,authErrorKey:()=> 'errorGeneric',safeReturnTo:(value,fallback)=>value||fallback,isRecoverySession:value=>value?.recoveryRequired===true,loginURL:returnTo=>'/login?'+new URLSearchParams({returnTo}),recoveryURL:()=>'/login?step=password',e:value=>String(value??'')});
  const source=(await readFile(new URL('../assets/js/account.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  const api=await vm.runInContext(`(async()=>{${source}\nreturn {state,loadDetail,changeTab,save,verifyVisibleSession};})()`,context);
  return {...api,get,navigation,location,setLanguage:language=>context.setLocale(language),setOverride:value=>{override=value;},back:()=>listeners.get('click')({target:{closest:()=>({dataset:{action:'back-list'},matches:()=>false})}})};
}
const url=value=>new URL(value,'https://example.test');
function assertContext(app,expected){
  assert.equal(url(app.location.href).searchParams.get('source'),expected,'current URL');
  for(const link of [...app.navigation,app.get('account-new-feedback'),app.get('account-admin')])assert.equal(url(link.href).searchParams.get('source'),expected,link.id);
  const password=url(app.get('account-password').href);assert.equal(password.searchParams.get('source'),expected);assert.equal(url(password.searchParams.get('returnTo')).searchParams.get('source'),expected);
  assert.equal(url(url(app.get('account-login').href).searchParams.get('returnTo')).searchParams.get('source'),expected);
}

test('opening a feedback record restores its source across URL, map, feedback and account navigation in both directions',async()=>{
  for(const initial of ['demo','official']){
    const app=await controller(initial),expected=initial==='demo'?'official':'demo';assertContext(app,initial);
    await app.loadDetail('FB-20261024-00000001');assertContext(app,expected);
    const map=app.get('account-record-detail').innerHTML.match(/href="(map\.html[^\"]*)"/)[1];assert.equal(url(map).searchParams.get('source'),expected);assert.equal(url(map).searchParams.get('station'),'S07');assert.equal(url(map).searchParams.get('view'),'streets');
    assert.equal(url(app.location.href).searchParams.get('title'),null);assert.equal(url(app.location.href).searchParams.get('queryToken'),null);
  }
});
test('four languages, tab changes, profile drafts and closing detail preserve the last confirmed record context',async()=>{
  const app=await controller('demo');const profile=app.get('account-profile-form'),claim=app.get('claim-form');profile.elements.displayName.value='Unsaved profile';profile.elements.stakeholder.checked=true;claim.elements.queryToken.value='test-only-private-draft';
  await app.loadDetail('FB-20261024-00000002');
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    app.setLanguage(language);app.changeTab('profile');await app.verifyVisibleSession();assertContext(app,'official');assert.equal(profile.elements.displayName.value,'Unsaved profile');assert.equal(profile.elements.stakeholder.checked,true);assert.equal(claim.elements.queryToken.value,'test-only-private-draft');app.changeTab('feedback');
  }
  await app.back();assert.equal(app.state.record,null);assert.equal(app.get('account-record-detail').hidden,true);assertContext(app,'official');
  await app.save(profile);assertContext(app,'official');assert.equal(app.state.message,'saved');
});
test('failed or superseded detail loads cannot overwrite the context of the latest successful record',async()=>{
  const app=await controller('demo');let finishOld;
  app.setOverride(path=>{
    if(path.endsWith('/old'))return new Promise(resolve=>{finishOld=resolve;});
    if(path.endsWith('/failed'))throw {status:500,error:'network'};
    if(path.endsWith('/latest'))return {record:fixture('latest','official')};
  });
  const older=app.loadDetail('old');await app.loadDetail('latest');assertContext(app,'official');finishOld({record:fixture('old','demo')});await older;assertContext(app,'official');assert.equal(app.state.record.id,'latest');
  await app.loadDetail('failed');assertContext(app,'official');assert.equal(app.state.record.id,'latest');
});
