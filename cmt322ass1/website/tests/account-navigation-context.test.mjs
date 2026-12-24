import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {safeReturnTo as serverReturnTo} from '../server/accounts-api.js';
import {createSessionMonitor} from '../assets/js/session-monitor.js';

const origin='https://mutialine.test';
const stripImports=source=>source.replace(/^import .*;\r?\n/gm,'').replace(/^export\s+\{[^}]+\}\s+from .*;\r?\n/gm,'').replace(/^export /gm,'');
const authSource=stripImports(readFileSync(new URL('../assets/js/auth-api.js',import.meta.url),'utf8'));
const navSource=stripImports(readFileSync(new URL('../assets/js/account-nav.js',import.meta.url),'utf8'));
const unescape=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');

function harness(path,language='en',initialSession={authenticated:false}){
  const listeners=new Map(),windowListeners=new Map();
  const location=new URL(path,origin);
  const slot={links:[],renders:0,set innerHTML(html){
    this.renders++;
    this.html=html;
    this.links=[...html.matchAll(/<a\b([^>]*)>[\s\S]*?<\/a>/g)].map(([,attributes])=>{
      const attrs=Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,key,value])=>[key,unescape(value)]));
      const link={href:attrs.href,dataset:{accountDestination:attrs['data-account-destination']}};
      link.closest=selector=>selector==='a[data-account-destination]'&&link.dataset.accountDestination?link:null;
      return link;
    });
  }};
  const context=vm.createContext({URL,URLSearchParams,location,a:key=>`${language}:${key}`,
    window:{addEventListener(type,callback){windowListeners.set(type,callback);}},
    document:{addEventListener(type,callback,options){listeners.set(type,{callback,options});},querySelectorAll(selector){return selector==='[data-account-navigation]'?[slot]:[];}}
  });
  vm.runInContext(authSource+'\nconst e=escapeHTML;\n'+navSource+'\nrender();',context);
  // Link activation checks below start only once a guest session is confirmed.
  if(initialSession)windowListeners.get('mutialine:session-session')({detail:initialSession});
  return {slot,location,
    replaceURL(path){location.href=new URL(path,origin).href;},
    activate(link,type='click'){
      const listener=listeners.get(type);
      assert.ok(listener,`${type} navigation listener exists`);
      assert.equal(listener.options,true,'refresh occurs before the default navigation action');
      // Real activations commonly target the nested icon or span, not the anchor.
      listener.callback({target:{closest:selector=>link.closest(selector)}});
      return new URL(link.href,origin);
    },
    emitSession(session){windowListeners.get('mutialine:session-session')({detail:session});}
  };
}

test('pending and unavailable sessions never advertise guest links or a private workspace',()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const h=harness('/map?source=demo',language,null);
    assert.equal(h.slot.links.length,0);
    assert.match(h.slot.html,/role="status"/);
    h.emitSession({authenticated:true,user:{role:'user'}});
    assert.deepEqual(h.slot.links.map(a=>a.dataset.accountDestination),['account']);
    h.emitSession({authenticated:false,unavailable:true});
    assert.match(h.slot.html,/data-retry-account/);
    assert.equal(h.slot.links.length,0);
    h.emitSession({authenticated:false});
    assert.deepEqual(h.slot.links.map(a=>a.dataset.accountDestination),['login','register']);
    assert.match(h.slot.html,/<svg [^>]*width="18"[^>]*height="18"[^>]*fill="none"[^>]*stroke="currentColor"/);
  }
});

function returnDestination(login){return new URL(serverReturnTo(login.searchParams.get('returnTo'),origin,login.searchParams.get('source')),origin);}

test('login and registration retain the latest map selection and layers after URL-only updates in every language',()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const h=harness('/map?source=demo&station=S07&view=streets&scenario=DEMO-S07&impacts=1&hoarding=1&detour=0&pedestrian=1',language);
    const [login,register]=h.slot.links;
    const initialRenders=h.slot.renders;
    h.replaceURL('/map?source=demo&station=S19&view=schematic&scenario=DEMO-S19&impacts=0&hoarding=0&detour=1&pedestrian=0&business=DB06&notice=DA04&queryToken=private&access_token=secret#private-key');
    for(const [link,mode] of [[login,null],[register,'register']]){
      const target=h.activate(link),destination=returnDestination(target);
      assert.equal(target.pathname,'/login');
      assert.equal(target.searchParams.get('mode'),mode);
      assert.equal(destination.pathname,'/map');
      for(const [key,value] of Object.entries({source:'demo',station:'S19',view:'schematic',scenario:'DEMO-S19',impacts:'0',hoarding:'0',detour:'1',pedestrian:'0',business:'DB06',notice:'DA04'}))assert.equal(destination.searchParams.get(key),value,`${language} ${key}`);
      assert.equal(destination.searchParams.has('queryToken'),false);
      assert.equal(destination.searchParams.has('access_token'),false);
      assert.equal(destination.hash,'');
    }
    assert.equal(h.slot.renders,initialRenders,'refreshing links must not replace the activated anchor or disrupt focus');
  }
});

test('keyboard, pointer and new-tab actions refresh the existing anchor before navigation',()=>{
  for(const event of ['focusin','pointerover','pointerdown','click','auxclick','contextmenu']){
    const h=harness('/directory?source=demo&station=S07&business=DB01');
    const login=h.slot.links[0];
    h.replaceURL('/directory?source=official&station=S20&business=B08');
    const target=h.activate(login,event),destination=returnDestination(target);
    assert.equal(target.searchParams.get('source'),'official',event);
    assert.equal(destination.searchParams.get('station'),'S20',event);
    assert.equal(destination.searchParams.get('business'),'B08',event);
  }
});

test('closing an announcement removes the obsolete detail from the later registration return path',()=>{
  const h=harness('/announcements?source=demo&station=S07&announcement=DA01');
  const register=h.slot.links[1];
  h.replaceURL('/announcements?source=demo&station=S08');
  const target=h.activate(register),destination=returnDestination(target);
  assert.equal(target.searchParams.get('mode'),'register');
  assert.equal(destination.searchParams.get('station'),'S08');
  assert.equal(destination.searchParams.has('announcement'),false);
});

test('refreshed recovery and signed-in account links retain their respective purpose and current source',()=>{
  const h=harness('/map?source=demo&station=S07&detour=0');
  h.emitSession({authenticated:false,recoveryRequired:true});
  const recovery=h.slot.links[0];
  h.replaceURL('/map?source=official&station=S20&detour=1');
  const target=h.activate(recovery);
  assert.equal(target.searchParams.get('step'),'password');
  assert.equal(returnDestination(target).searchParams.get('detour'),'1');
  assert.equal(h.slot.links.length,1);
  h.emitSession({authenticated:true,user:{id:'account-a',role:'user'}});
  const account=h.slot.links[0];
  h.replaceURL('/map?source=demo&station=S19');
  const accountURL=h.activate(account);
  assert.equal(accountURL.pathname,'/account.html');
  assert.equal(accountURL.searchParams.get('source'),'demo');
  assert.equal(h.slot.links.length,1);
});

function expiryBanner(location,language='en'){
  const source=stripImports(readFileSync(new URL('../assets/js/session-activity.js',import.meta.url),'utf8'));
  let banner;
  const createElement=()=>({dataset:{},children:[],setAttribute(){},append(...nodes){this.children.push(...nodes);},
    querySelector(selector){return this.children.find(node=>selector==='[data-session-login]'?'sessionLogin' in node.dataset:'sessionMessage' in node.dataset);},
    closest(selector){return selector==='a[data-account-destination]'&&this.dataset.accountDestination?this:null;},
    remove(){banner=undefined;}
  });
  const context=vm.createContext({URL,URLSearchParams,createSessionMonitor,location,
    a:key=>`${language}:${key}`,onLocaleChange(){},
    CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},
    window:{addEventListener(){},dispatchEvent(){}},
    document:{body:{append(node){banner=node;}},createElement,getElementById:()=>banner,addEventListener(){}}
  });
  vm.runInContext(source+'\nendActiveSession("expired");',context);
  return banner.querySelector('[data-session-login]');
}

test('the idle-expiry banner retains the selected map notice through login in all four languages without carrying credentials',()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const link=expiryBanner(new URL('/map?source=official&station=S19&notice=IM-EIA-S19&view=streets&detour=0&queryToken=private&access_token=private#private-key',origin),language);
    const login=new URL(link.href,origin),destination=returnDestination(login);
    assert.equal(login.searchParams.get('source'),'official');
    assert.equal(destination.pathname,'/map');
    assert.equal(destination.searchParams.get('notice'),'IM-EIA-S19');
    assert.equal(destination.searchParams.get('station'),'S19');
    assert.equal(destination.searchParams.get('detour'),'0');
    assert.equal(destination.searchParams.has('queryToken'),false);
    assert.equal(destination.searchParams.has('access_token'),false);
    assert.equal(destination.hash,'');
    assert.equal(link.textContent,`${language}:login`);
  }
});

test('an expired visitor can change public map filters and use the existing timeout-banner link to return to the latest context',()=>{
  for(const language of ['en','ms','zh-Hans','zh-Hant']){
    const h=harness('/map?source=demo&station=S07&notice=DA01&detour=0',language);
    const link=expiryBanner(h.location,language);
    assert.equal(returnDestination(new URL(link.href,origin)).searchParams.get('detour'),'0');
    h.replaceURL('/map?source=official&station=S19&notice=IM-EIA-S19&view=streets&impacts=1&hoarding=0&detour=1&pedestrian=0&queryToken=private#private-key');
    const login=h.activate(link),destination=returnDestination(login);
    assert.equal(login.searchParams.get('source'),'official');
    for(const [key,value] of Object.entries({source:'official',station:'S19',notice:'IM-EIA-S19',view:'streets',impacts:'1',hoarding:'0',detour:'1',pedestrian:'0'}))assert.equal(destination.searchParams.get(key),value,`${language} ${key}`);
    assert.equal(destination.searchParams.has('queryToken'),false);
    assert.equal(destination.hash,'');
    assert.equal(link.textContent,`${language}:login`);
  }
});

test('repeated session notifications keep existing navigation links focusable in place',()=>{
  const h=harness('/track?source=demo');
  const [login,register]=h.slot.links;
  h.emitSession({authenticated:false});
  assert.equal(h.slot.links[0],login);
  assert.equal(h.slot.links[1],register);
  const member={authenticated:true,user:{role:'user'}};
  h.emitSession(member);
  const [account]=h.slot.links;
  assert.equal(account.dataset.accountDestination,'account');
  h.emitSession(member);
  assert.equal(h.slot.links[0],account);
  h.emitSession({authenticated:false,unavailable:true});
  assert.equal(h.slot.links.length,0);
  assert.match(h.slot.html,/data-retry-account/);
});

test('a slow or failed session stays neutral until a successful retry resolves',async()=>{
  const listeners=new Map();
  const slot={isConnected:true},admin={};
  const requests=[];
  const context=vm.createContext({
    URL,URLSearchParams,location:new URL('/track?source=demo',origin),
    a:key=>key,e:value=>value,sessionRevision:()=>0,isRecoverySession:()=>false,
    window:{addEventListener(type,handler){listeners.set(type,handler);}},
    document:{addEventListener(){},activeElement:slot,body:{},
      querySelectorAll(selector){return selector==='[data-account-navigation]'?[slot]:[admin];}},
    authRequest:()=>new Promise((resolve,reject)=>requests.push({resolve,reject}))
  });
  const api=vm.runInContext(navSource+'\n({initAccountNavigation,readAccountSession})',context);
  api.initAccountNavigation();
  const pending=api.readAccountSession();
  assert.equal(requests.length,1);
  assert.match(slot.innerHTML,/account-pending/);
  assert.doesNotMatch(slot.innerHTML,/<a /);
  requests[0].reject({status:503});
  await pending;
  assert.match(slot.innerHTML,/data-retry-account/);
  assert.equal(admin.innerHTML,'');
  const click=listeners.get('click');
  const retry={closest:()=>slot};
  const event={target:{closest:()=>retry}};
  const retrying=click(event);
  await click(event);
  assert.equal(requests.length,2);
  assert.match(slot.innerHTML,/account-pending/);
  requests[1].resolve({authenticated:true,user:{role:'admin'}});
  await retrying;
  assert.match(slot.innerHTML,/data-account-destination="account"/);
  assert.doesNotMatch(slot.innerHTML,/data-account-destination="(login|register)"/);
  assert.match(admin.innerHTML,/data-account-destination="admin"/);
  listeners.get('mutialine:session-ended')({detail:{reason:'unavailable'}});
  assert.equal(admin.innerHTML,'');
  assert.match(slot.innerHTML,/data-retry-account/);
});
