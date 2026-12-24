import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// Execute the real page controllers against a small DOM and deterministic API.
// This checks state transitions, not browser rendering or external authentication.
const user=(id,complete=false)=>({id,displayName:`Name ${id}`,email:`${id}@example.test`,stakeholders:[],profileComplete:complete,role:'user'});
const session=(value)=>({configured:true,providers:{email:true,google:true},authenticated:!!value,user:value,recoveryRequired:false});
class Element {
  constructor(id=''){this.id=id;this.hidden=false;this.disabled=false;this.textContent='';this.innerHTML='';this.value='';this.checked=false;this.type='text';this.name='';this.dataset={};this.attributes={id};this.children=[];this.elements={};this.classList={toggle(){}};}
  setAttribute(key,value){this.attributes[key]=value;}
  getAttribute(key){return this.attributes[key];}
  removeAttribute(key){delete this.attributes[key];}
  focus(){this.focused=true;}
  scrollIntoView(){this.revealed=true;}
  closest(){return null;}
  after(node){node.afterField=this;}
  before(node){node.afterField=null;}
  checkValidity(){return true;}
  reset(){for(const input of this.children){if(input.type!=='checkbox')input.value='';input.checked=false;}}
  querySelectorAll(selector){if(selector.includes('stakeholder'))return this.children.filter(el=>el.name==='stakeholder'&&(!selector.includes(':checked')||el.checked));return this.children;}
}
async function controller(page,{initial=user('A',page==='account')}={}){
  const ids=new Map();const get=id=>{if(!ids.has(id))ids.set(id,new Element(id));return ids.get(id);};
  const formIds=page==='auth'?['login-form','register-form','verify-form','forgot-form','reset-form','profile-form']:['account-profile-form','claim-form'];
  const forms=formIds.map(get);
  const addInput=(form,name,value='',type='text')=>{const input=new Element();Object.assign(input,{name,value,type});form.children.push(input);form.elements[name]??=input;return input;};
  for(const form of forms){
    if(form.id.includes('profile')){addInput(form,'displayName');for(const value of ['resident','commuter'])addInput(form,'stakeholder',value,'checkbox');}
    else if(form.id==='claim-form'){addInput(form,'id');addInput(form,'queryToken','','password');}
    else if(form.id==='verify-form')addInput(form,'code');
    else if(form.id==='reset-form'){addInput(form,'password','','password');addInput(form,'confirmPassword','','password');}
    else{addInput(form,'email');if(form.id!=='forgot-form')addInput(form,'password','','password');}
  }
  const screens=['login','register','verify','profile','forgot','reset'].map(name=>get(`screen-${name}`));
  const inputs=()=>forms.flatMap(form=>form.children);
  const documentListeners=new Map(),windowListeners=new Map(),localeListeners=[];
  const document={documentElement:{},visibilityState:'visible',getElementById:get,
    addEventListener:(name,callback)=>documentListeners.set(name,callback),
    querySelector:selector=>selector.includes('resend')?get('resend'):get('heading'),
    querySelectorAll:selector=>{
      if(selector==='.auth-screen form'||selector==='form')return forms;
      if(selector==='.auth-screen')return screens;
      if(selector.startsWith('input[name="password"]'))return inputs().filter(el=>['password','confirmPassword','code'].includes(el.name));
      if(selector==='input[name="email"]')return inputs().filter(el=>el.name==='email');
      if(selector==='#account-workspace form input')return inputs();
      return [];
    }};
  const navigations=[];const location={origin:'https://example.test',href:`https://example.test/${page==='auth'?'login':'account'}?source=official`,search:'?source=official',pathname:`/${page==='auth'?'login':'account'}`,assign:value=>navigations.push(['assign',value]),replace:value=>navigations.push(['replace',value]),reload:()=>navigations.push(['reload'])};
  let current=session(initial),language='en',override=null;
  const calls=[],writes=[];
  const authRequest=async(path,payload)=>{
    calls.push({path,payload});
    if(override){const result=await override(path,payload);if(result!==undefined)return result;}
    if(path==='/api/auth/session')return structuredClone(current);
    if(path==='/api/account/profile'||path==='/api/account/feedback/claim'){
      if(!current.authenticated)throw {status:401,error:'unauthenticated'};
      if(payload.expectedUserId!==current.user.id)throw {status:409,error:'sessionChanged'};
      writes.push({path,payload});return {user:{...current.user,displayName:payload.displayName||current.user.displayName,profileComplete:true}};
    }
    if(path.startsWith('/api/account/feedback'))return {records:[],total:0,page:1,pageSize:20};
    throw Error(`Unhandled API ${path}`);
  };
  const context=vm.createContext({document,location,history:{replaceState(_state,_title,url){location.href=String(url);}},window:{addEventListener:(name,callback)=>windowListeners.set(name,callback)},URL,URLSearchParams,Date,Object,console,
    FormData:class{constructor(form){this.entries=form.children.filter(el=>el.type!=='checkbox'||el.checked).map(el=>[el.name,el.value]);} [Symbol.iterator](){return this.entries[Symbol.iterator]();}},
    setInterval:()=>1,clearInterval(){},locale:()=>language,setLocale:value=>{language=value;localeListeners.forEach(fn=>fn());},onLocaleChange:fn=>localeListeners.push(fn),localeSaveFailed:()=>false,languageNames:{},a:key=>`${language}:${key}`,content:value=>value?.en||'',formatDate:value=>String(value),authRequest,authErrorKey:error=>['unauthenticated','forbidden'].includes(error.error)?'errorExpired':'errorGeneric',safeReturnTo:(value,fallback)=>value||fallback,isRecoverySession:value=>value?.recoveryRequired===true,loginURL:()=>'/login',recoveryURL:()=>'/login?step=password',e:value=>String(value??'')});
  const source=(await readFile(new URL(`../assets/js/${page}.js`,import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  const exposed=page==='auth'?'state,submit,checkSession':'state,save,verifyVisibleSession,loadSession';
  const api=await vm.runInContext(`(async()=>{${source}\nreturn {${exposed}};})()`,context);
  return {...api,get,calls,writes,navigations,location,setSession:value=>{current=value;},setOverride:value=>{override=value;},setLanguage:value=>context.setLocale(value),emitDocument:(name,event={})=>documentListeners.get(name)?.(event),emitWindow:(name,event={})=>windowListeners.get(name)?.(event)};
}

test('onboarding keeps same-account drafts across all four locales and visibility checks',async()=>{
  const app=await controller('auth');const form=app.get('profile-form');form.elements.displayName.value='Unsaved A';form.children[1].checked=true;
  for(const locale of ['en','ms','zh-Hans','zh-Hant']){app.setLanguage(locale);await app.checkSession();assert.equal(form.elements.displayName.value,'Unsaved A');assert.equal(form.children[1].checked,true);assert.equal(app.state.screen,'profile');}
});
test('signed-in recovery verification survives mailbox returns and all four locale changes',async()=>{
  const app=await controller('auth',{initial:user('A',true)});app.navigations.length=0;
  app.state.screen='forgot';app.get('forgot-form').elements.email.value='A@example.test';
  app.setOverride(path=>path==='/api/auth/recovery'?{ok:true,retryAfter:60}:undefined);
  await app.submit(app.get('forgot-form'));
  const retryAt=app.state.retryAt;app.get('verify-form').elements.code.value='123456';
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    app.setLanguage(language);await app.checkSession();
    assert.equal(app.state.screen,'verify');assert.equal(app.state.verifyType,'recovery');
    assert.equal(app.state.email,'A@example.test');assert.equal(app.state.retryAt,retryAt);
    assert.equal(app.get('verify-form').elements.code.value,'123456');
    assert.equal(app.navigations.length,0,'Rechecking the same session must not leave the recovery code step');
  }
  assert.equal(app.calls.filter(call=>call.path==='/api/auth/recovery').length,1);
});
test('signed-in recovery drafts are cleared when the account changes or session is rejected',async()=>{
  for(const outcome of ['changed','anonymous',401,403]){
    const app=await controller('auth',{initial:user('A',true)});app.navigations.length=0;
    app.state.screen='forgot';app.get('forgot-form').elements.email.value='A@example.test';
    app.setOverride(path=>path==='/api/auth/recovery'?{ok:true,retryAfter:60}:undefined);
    await app.submit(app.get('forgot-form'));app.get('verify-form').elements.code.value='123456';
    if(outcome==='changed')app.setSession(session(user('B',true)));
    else if(outcome==='anonymous')app.setSession(session(null));
    else app.setOverride(path=>{if(path==='/api/auth/session')throw {status:outcome,error:outcome===401?'unauthenticated':'forbidden'};});
    await app.checkSession();
    assert.equal(app.state.email,'',String(outcome));assert.equal(app.state.retryAt,0,String(outcome));
    assert.equal(app.get('verify-form').elements.code.value,'',String(outcome));
    assert.equal(app.get('forgot-form').elements.email.value,'',String(outcome));
  }
});
test('onboarding rejects a draft from A when another tab changes the cookie to B, then reloads B',async()=>{
  const app=await controller('auth');const form=app.get('profile-form');form.elements.displayName.value='Private draft A';form.children[1].checked=true;app.setSession(session(user('B')));
  await app.submit(form);
  const attempt=app.calls.find(call=>call.path==='/api/account/profile');assert.equal(attempt.payload.expectedUserId,'A');assert.equal(app.writes.length,0);assert.equal(app.state.session.user.id,'B');assert.equal(form.elements.displayName.value,'Name B');assert.equal(form.children[1].checked,false);assert.equal(app.state.message,'errorSessionChanged');
});
test('onboarding clears old profile and secrets on anonymous visibility, 401 and 403',async()=>{
  for(const status of [0,401,403]){
    const app=await controller('auth');const form=app.get('profile-form');form.elements.displayName.value='Private A';form.children[1].checked=true;app.get('login-form').elements.password.value='not-a-real-secret';
    if(!status){app.setSession(session(null));await app.checkSession();}else{app.setOverride((path)=>{if(path==='/api/account/profile')throw {status,error:status===401?'unauthenticated':'forbidden'};});await app.submit(form);}
    assert.equal(app.state.screen,'login');assert.equal(form.elements.displayName.value,'');assert.equal(form.children[1].checked,false);assert.equal(form.elements.displayName.disabled,true);assert.equal(app.get('login-form').elements.password.value,'');
  }
});
test('account preserves drafts and claim inputs for same identity across four locales and session checks',async()=>{
  const app=await controller('account');const form=app.get('account-profile-form'),claim=app.get('claim-form');form.elements.displayName.value='Unsaved A';form.children[1].checked=true;claim.elements.queryToken.value='a'.repeat(64);
  for(const locale of ['en','ms','zh-Hans','zh-Hant']){app.setLanguage(locale);await app.verifyVisibleSession();assert.equal(form.elements.displayName.value,'Unsaved A');assert.equal(form.children[1].checked,true);assert.equal(claim.elements.queryToken.value,'a'.repeat(64));}
});
test('account profile and claim writes bind to draft owner, reject cross-tab B and clear A inputs',async()=>{
  for(const formId of ['account-profile-form','claim-form']){
    const app=await controller('account');const profile=app.get('account-profile-form'),claim=app.get('claim-form');profile.elements.displayName.value='Private draft A';profile.children[1].checked=true;claim.elements.id.value='FB-20261023-00000000';claim.elements.queryToken.value='a'.repeat(64);app.setSession(session(user('B',true)));
    await app.save(app.get(formId));
    const attempt=app.calls.find(call=>call.payload);assert.equal(attempt.payload.expectedUserId,'A');assert.equal(app.writes.length,0);assert.equal(app.state.session.user.id,'B');assert.equal(profile.elements.displayName.value,'Name B');assert.equal(profile.children[1].checked,false);assert.equal(claim.elements.queryToken.value,'');assert.equal(app.state.message,'errorSessionChanged');
  }
});
test('account purges private DOM and forms on 401/403 without displaying a saved result',async()=>{
  for(const status of [401,403]){
    const app=await controller('account');const form=app.get('account-profile-form');form.elements.displayName.value='Private draft';app.get('account-record-detail').textContent='Private feedback';app.get('claim-form').elements.queryToken.value='a'.repeat(64);app.setOverride(path=>{if(path==='/api/account/profile')throw {status,error:'forbidden'};});await app.save(form);
    assert.equal(app.state.session,null);assert.equal(app.get('account-workspace').hidden,true);assert.equal(app.get('account-gate').hidden,false);assert.equal(form.elements.displayName.value,'');assert.equal(app.get('claim-form').elements.queryToken.value,'');assert.equal(app.get('account-record-detail').textContent,'');assert.equal(app.state.message,'errorExpired');
  }
});
test('visible-session check disables account mutation until identity is known',async()=>{
  const app=await controller('account');let resolve;app.setOverride(path=>path==='/api/auth/session'?new Promise(done=>{resolve=done;}):undefined);
  const checking=app.verifyVisibleSession();await app.save(app.get('account-profile-form'));assert.equal(app.calls.filter(call=>call.payload).length,0);resolve(session(user('A',true)));await checking;assert.equal(app.state.busy,false);
});
test('late profile response cannot restore old private UI after pagehide',async()=>{
  for(const page of ['auth','account']){
    const app=await controller(page);let resolve;app.setOverride(path=>path==='/api/account/profile'?new Promise(done=>{resolve=done;}):undefined);const pending=page==='auth'?app.submit(app.get('profile-form')):app.save(app.get('account-profile-form'));app.emitWindow('pagehide');resolve({user:user('A',true)});await pending;assert.equal(app.state.session,null);assert.equal(app.navigations.length,0);assert.equal(app.get(page==='auth'?'profile-form':'account-profile-form').elements.displayName.value,'');
  }
});
test('same-account saves and claims still work, sending the internally bound user ID',async()=>{
  const onboarding=await controller('auth');onboarding.get('profile-form').elements.displayName.value='Updated A';await onboarding.submit(onboarding.get('profile-form'));assert.equal(onboarding.writes[0].payload.expectedUserId,'A');assert.equal(onboarding.navigations[0][0],'assign');
  const account=await controller('account');account.get('account-profile-form').elements.displayName.value='Updated A';await account.save(account.get('account-profile-form'));assert.equal(account.state.message,'saved');assert.equal(account.state.session.user.displayName,'Updated A');account.get('claim-form').elements.id.value='FB-20261023-00000000';account.get('claim-form').elements.queryToken.value='a'.repeat(64);await account.save(account.get('claim-form'));assert.equal(account.state.message,'claimed');assert.equal(account.writes.length,2);assert.equal(account.writes[1].payload.expectedUserId,'A');assert.equal(account.get('claim-form').elements.queryToken.value,'');
});

test('claim submits when the feedback ID control shadows HTMLFormElement.id',async()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const app=await controller('account');const form=app.get('claim-form');app.setLanguage(language);
    // Native forms expose named controls ahead of DOM properties (observed in the live page).
    form.id=form.elements.id;
    form.elements.id.value=' FB-20261023-00000000 ';
    form.elements.queryToken.value='A'.repeat(64);
    const before=app.calls.filter(call=>call.path.startsWith('/api/account/feedback?page=')).length;
    await app.save(form);
    assert.equal(app.writes.length,1,language);
    assert.equal(app.writes[0].path,'/api/account/feedback/claim');
    assert.equal(app.writes[0].payload.expectedUserId,'A');
    assert.equal(app.writes[0].payload.id,'FB-20261023-00000000');
    assert.equal(app.writes[0].payload.queryToken,'a'.repeat(64));
    assert.equal(app.calls.filter(call=>call.path.startsWith('/api/account/feedback?page=')).length,before+1);
    assert.equal(app.state.message,'claimed');assert.equal(app.state.busy,false);
    assert.equal(form.elements.id.value,'');assert.equal(form.elements.queryToken.value,'');
    assert.equal(new URL(app.location.href).searchParams.get('source'),'official');
  }
});
test('shared same-account role changes update the account shortcut without clearing normal drafts or records in four languages',async()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const admin={...user('A',true),role:'admin'};
    const app=await controller('account',{initial:admin});app.setLanguage(language);
    const form=app.get('account-profile-form'),claim=app.get('claim-form');
    form.elements.displayName.value='Unsaved account name';claim.elements.id.value='FB-20261023-00000000';claim.elements.queryToken.value='a'.repeat(64);
    const records=app.state.records;
    assert.equal(app.get('account-admin').hidden,false);
    app.emitWindow('mutialine:session-session',{detail:{...session(user('A',true)),authorized:false}});
    assert.equal(app.get('account-admin').hidden,true,language);
    assert.equal(app.state.session.user.role,'user');assert.equal(app.state.session.authenticated,true);
    assert.equal(app.get('account-workspace').hidden,false);assert.equal(app.state.records,records);
    assert.equal(form.elements.displayName.value,'Unsaved account name');assert.equal(claim.elements.queryToken.value,'a'.repeat(64));
    app.emitWindow('mutialine:session-session',{detail:{...session(admin),authorized:true}});
    assert.equal(app.get('account-admin').hidden,false);
    assert.equal(form.elements.displayName.value,'Unsaved account name');assert.equal(claim.elements.id.value,'FB-20261023-00000000');
  }
});

test('an older account session read cannot restore its admin shortcut after a confirmed same-user downgrade',async()=>{
  for(const [method,restoring] of [['loadSession',false],['verifyVisibleSession',false],['loadSession',true]]){
    const admin={...user('A',true),role:'admin'},app=await controller('account',{initial:admin});
    if(restoring)app.emitWindow('pagehide');
    let resolve;
    app.setOverride(path=>path==='/api/auth/session'?new Promise(done=>{resolve=done;}):undefined);
    const pending=app[method]();
    app.emitWindow('mutialine:session-session',{detail:{...session(user('A',true)),authorized:false}});
    resolve({...session(admin),authorized:true});await pending;
    assert.equal(app.get('account-admin').hidden,true,method);
    assert.equal(app.state.session.authenticated,true);assert.equal(app.state.session.user.role,'user');
    assert.equal(app.state.busy,false,'the rejected permission must not leave the account forms blocked');
    assert.equal(app.get('account-workspace').hidden,false);
  }
});

test('account-change guidance is defined in all four supported languages',async()=>{
  const source=(await readFile(new URL('../assets/js/account-strings.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ');
  const strings=vm.runInNewContext(`${source}\naccountStrings`,{locale:()=> 'en'});assert.equal(strings.errorSessionChanged.length,4);assert.ok(strings.errorSessionChanged.every(value=>typeof value==='string'&&value.length>10));assert.notEqual(strings.errorSessionChanged[2],strings.errorSessionChanged[3]);
});

test('inline validation follows the invalid field and clears without submitting credentials',async()=>{
  const app=await controller('auth',{initial:null});
  const form=app.get('login-form');
  const {email,password}=form.elements;
  const status=app.get('auth-status');
  email.checkValidity=()=>false;
  password.checkValidity=()=>false;
  await app.submit(form);
  assert.equal(status.afterField,email);
  assert.equal(email.getAttribute('aria-errormessage'),'auth-status');
  assert.equal(email.getAttribute('aria-invalid'),'true');
  assert.equal(email.focused,true);
  assert.equal(status.hidden,false);
  app.setLanguage('ms');
  assert.equal(status.afterField,email);
  app.emitDocument('input',{target:email});
  assert.equal(status.afterField,null);
  assert.equal(status.hidden,true);
  assert.equal(email.getAttribute('aria-invalid'),undefined);
  email.checkValidity=()=>true;
  await app.submit(form);
  assert.equal(status.afterField,password);
  assert.equal(password.focused,true);
  assert.equal(email.getAttribute('aria-errormessage'),undefined);
  assert.equal(app.calls.some(call=>call.path==='/api/auth/login'),false);
});
