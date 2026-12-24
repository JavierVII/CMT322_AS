import test from 'node:test';
import assert from 'node:assert/strict';
import {businessPreviewMarkup,businessPreviewWords,createBusinessPreview} from '../assets/js/business-preview.js';

const languages=['en','ms','zh-Hans','zh-Hant'];
const localize=value=>Object.fromEntries(languages.map(language=>[language,`${language}: ${value}`]));
const business=(id='DB01',overrides={})=>({id,entranceId:'DB01',stationId:'S07',name:localize(id),locationText:localize('Jalan Tengah'),openingHours:localize('09:00–18:00'),accessNote:localize('Use the eastern pedestrian path.'),operatingStatus:'operatingDuringWorks',...overrides});

// A deliberately small DOM adapter: production controller listeners and markup
// run unchanged. Layout dimensions are deterministic; this is not browser QA.
function fixture(initialRecords=[business(),business('BU-second')]) {
  class Events {
    constructor(){this.listeners=new Map();}
    addEventListener(type,handler){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(handler);}
    removeEventListener(type,handler){this.listeners.get(type)?.delete(handler);}
    emit(type,detail={}){const event={target:this,preventDefault(){this.defaultPrevented=true;},...detail};for(const handler of this.listeners.get(type)||[])handler(event);return event;}
    listenerCount(){return [...this.listeners.values()].reduce((sum,handlers)=>sum+handlers.size,0);}
  }
  class Element extends Events {
    constructor(tag='div'){super();this.tagName=tag.toUpperCase();this.id='';this.children=[];this.parentElement=null;this.style={};this.attributes=new Map();this._html='';this.value='';}
    get isConnected(){return this===doc.body||Boolean(this.parentElement?.isConnected);}
    append(child){child.parentElement=this;this.children.push(child);}
    remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(child=>child!==this);this.parentElement=null;}
    contains(node){return node===this||this.children.some(child=>child.contains(node));}
    setAttribute(key,value){this.attributes.set(key,value);}
    getAttribute(key){return this.attributes.get(key);}
    set innerHTML(value){for(const child of this.children)child.parentElement=null;this.children=[];this._html=value;for(const match of value.matchAll(/<([a-z][\w-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){const child=new Element(match[1]);child.id=match[2];this.append(child);}}
    get innerHTML(){return this._html;}
    querySelector(selector){const id=selector.startsWith('#')?selector.slice(1):null;if(id===this.id)return this;for(const child of this.children){const found=child.querySelector(selector);if(found)return found;}return null;}
    closest(selector){const matches=selector.startsWith('#')?this.id===selector.slice(1):selector==='[id^="top-locale-"]'&&this.id.startsWith('top-locale-');return matches?this:this.parentElement?.closest(selector)||null;}
    focus(){doc.activeElement=this;for(let current=this;current;current=current.parentElement)current.emit('focusin',{target:this});}
    getBoundingClientRect(){return this.id==='business-preview'?{x:0,y:0,width:324,height:260}:{x:180,y:400,width:24,height:24};}
  }
  const doc=new Events();doc.documentElement={clientWidth:375};doc.body=new Element('body');doc.activeElement=doc.body;doc.createElement=tag=>new Element(tag);doc.getElementById=id=>doc.body.querySelector('#'+id);
  const win=new Events();win.innerWidth=375;win.innerHeight=720;
  const trigger=new Element('button');trigger.id='business-trigger';doc.body.append(trigger);
  const fallback=new Element('canvas');fallback.id='map-canvas';doc.body.append(fallback);
  let records=initialRecords,language='en',source='demo';
  const api=createBusinessPreview({getRecords:()=>records,getLanguage:()=>language,getSource:()=>source,getFallbackFocus:()=>fallback,doc,win});
  const anchorIds=[];let point={x:180,y:400,width:20,height:20};
  const anchor=id=>{anchorIds.push(id);return point;};
  return {api,doc,win,trigger,fallback,anchor,anchorIds,panel:()=>doc.getElementById('business-preview'),
    setRecords(value){records=value;},setLanguage(value){language=value;},setSource(value){source=value;},setPoint(value){point=value;},
    element(id){const node=new Element();node.id=id;doc.body.append(node);return node;},
    open(id='DB01',options={}){api.open(id,{anchor,trigger,...options});}};
}

test('preview uses four-language current business content and an explicit source-preserving details link',()=>{
  const item=business();
  for(const language of languages){const html=businessPreviewMarkup([item],item.id,language);const words=businessPreviewWords(language);for(const text of [item.name[language],item.openingHours[language],item.accessNote[language],words.hours,words.details,words.close])assert.ok(html.includes(text),`${language}: ${text}`);assert.ok(html.includes('directory.html?source=demo&amp;business=DB01&amp;station=S07"'));}
  assert.equal(businessPreviewMarkup([item],'missing'),null);
  assert.equal(businessPreviewMarkup([item],item.id,'en','official'),null);
  assert.equal(businessPreviewWords('unknown'),businessPreviewWords('en'));
});

test('preview escapes content and selector values, and encodes the business deep link',()=>{
  const unsafe='DB"<script>&';const item=business(unsafe,{name:'<img src=x onerror="alert(1)">',stationId:'S07" onclick="bad',accessNote:"<script>alert('x')</script> & text",openingHours:'"<>&',locationText:'<location>'});
  const html=businessPreviewMarkup([item,business('safe',{stationId:item.stationId})],unsafe);
  assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img '));assert.ok(!html.includes('<location>'));
  assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'));
  assert.ok(html.includes('DB&quot;&lt;script&gt;&amp;'));
  assert.ok(html.includes(`business=${encodeURIComponent(unsafe)}&amp;station=${encodeURIComponent(item.stationId)}`));
});

test('chooser includes only businesses at the same station and access point, with current operating status',()=>{
  const records=[business(),business('BU-second',{operatingStatus:'temporarilyClosed'}),business('other-station',{stationId:'S08'}),business('other-entrance',{entranceId:'DB02'})];
  const html=businessPreviewMarkup(records,'BU-second');
  assert.ok(html.includes('business-preview-choice'));assert.ok(html.includes('value="DB01"'));assert.ok(html.includes('value="BU-second" selected'));
  assert.ok(!html.includes('other-station'));assert.ok(!html.includes('other-entrance'));assert.ok(html.includes('Temporarily closed'));assert.ok(html.includes('is-closed'));
  assert.ok(businessPreviewMarkup(records,'DB01').includes('Open during works'));
  assert.ok(!businessPreviewMarkup([business('legacy',{entranceId:undefined})],'legacy').includes('id="business-preview-choice"'));
});

test('hover opens without taking focus, and the leave delay allows pointer movement into the card',t=>{
  t.mock.timers.enable({apis:['setTimeout']});const f=fixture();t.after(()=>f.api.dispose());f.trigger.focus();f.open();
  assert.equal(f.doc.activeElement,f.trigger);assert.deepEqual(f.api.snapshot(),{id:'DB01',pinned:false});
  f.api.scheduleClose();t.mock.timers.tick(200);f.panel().emit('pointerenter');t.mock.timers.tick(300);assert.ok(f.panel());
  f.panel().emit('pointerleave');t.mock.timers.tick(280);assert.equal(f.panel(),null);assert.equal(f.doc.activeElement,f.trigger);
});

test('click pins the preview, ignores incidental hover and survives pointer leave until an outside interaction',t=>{
  t.mock.timers.enable({apis:['setTimeout']});const f=fixture();t.after(()=>f.api.dispose());f.open('DB01',{pinned:true});
  assert.equal(f.doc.activeElement.id,'business-preview-close');f.open('BU-second');assert.equal(f.api.snapshot().id,'DB01');
  f.api.scheduleClose();t.mock.timers.tick(500);assert.ok(f.panel());
  const outside=f.element('other-control');outside.focus();f.doc.emit('pointerdown',{target:outside});assert.equal(f.api.snapshot(),null);assert.equal(f.doc.activeElement,outside,'Outside closing must not steal focus back to the map');
});

test('Escape and close control restore focus to the trigger or the map fallback',t=>{
  const f=fixture();t.after(()=>f.api.dispose());f.open('DB01',{pinned:true});
  const event=f.doc.emit('keydown',{key:'Escape'});assert.equal(event.defaultPrevented,true);assert.equal(f.panel(),null);assert.equal(f.doc.activeElement,f.trigger);
  f.open('DB01',{pinned:true});f.trigger.remove();f.panel().emit('click',{target:f.panel().querySelector('#business-preview-close')});assert.equal(f.panel(),null);assert.equal(f.doc.activeElement,f.fallback);
});

test('a pinned preview survives language-control pointerdown and refreshes all four languages without losing focused details',t=>{
  const f=fixture();t.after(()=>f.api.dispose());f.open('DB01',{pinned:true});
  for(const language of languages){const languageControl=f.element(`top-locale-${language}`);f.doc.emit('pointerdown',{target:languageControl});assert.ok(f.panel());f.panel().querySelector('#business-preview-details').focus();f.setLanguage(language);f.api.sync();assert.deepEqual(f.api.snapshot(),{id:'DB01',pinned:true});assert.ok(f.panel().innerHTML.includes(`${language}: DB01`));assert.equal(f.doc.activeElement.id,'business-preview-details');}
});

test('confirmed deletion or changing to official records closes stale content and restores focused map access',t=>{
  const f=fixture();t.after(()=>f.api.dispose());f.open('DB01',{pinned:true});f.setRecords([business('BU-second')]);f.api.sync();assert.equal(f.panel(),null);assert.equal(f.doc.activeElement,f.trigger);
  f.open('BU-second',{pinned:true});f.setSource('official');f.api.sync();assert.equal(f.panel(),null);
});

test('position clamps to the viewport, follows map movement and closes when the anchor becomes unavailable',t=>{
  const f=fixture();t.after(()=>f.api.dispose());f.setPoint({x:0,y:20,width:0,height:0});f.open();assert.equal(f.panel().style.left,'12px');assert.equal(f.panel().style.top,'34px');
  f.setPoint({x:375,y:710,width:0,height:0});f.win.emit('resize');assert.equal(f.panel().style.left,'39px');assert.equal(f.panel().style.top,'436px');
  f.setPoint({x:100,y:400,width:0,height:0});f.doc.emit('scroll',{target:f.doc});assert.equal(f.panel().style.top,'126px');
  f.setPoint(null);f.api.sync();assert.equal(f.panel(),null);
  f.setPoint({x:-100,y:400,width:0,height:0});f.open();assert.equal(f.panel(),null);
});

test('same-access-point chooser pins the selected business and requests its current anchor and details',t=>{
  const f=fixture();t.after(()=>f.api.dispose());f.open();const chooser=f.panel().querySelector('#business-preview-choice');chooser.value='BU-second';f.panel().emit('change',{target:chooser});
  assert.deepEqual(f.api.snapshot(),{id:'BU-second',pinned:true});assert.equal(f.anchorIds.at(-1),'BU-second');assert.ok(f.panel().innerHTML.includes('business=BU-second&amp;station=S07'));assert.equal(f.doc.activeElement.id,'business-preview-choice');
  f.setRecords([business(),business('BU-second',{name:localize('Updated business'),openingHours:localize('10:00–19:00')})]);f.api.sync();assert.ok(f.panel().innerHTML.includes('en: Updated business'));assert.ok(f.panel().innerHTML.includes('en: 10:00–19:00'));assert.equal(f.anchorIds.at(-1),'BU-second');
});

test('dispose removes its card and all document/window event subscriptions',()=>{
  const f=fixture();f.open();assert.equal(f.doc.listenerCount(),3);assert.equal(f.win.listenerCount(),1);f.api.dispose();assert.equal(f.panel(),null);assert.equal(f.doc.listenerCount(),0);assert.equal(f.win.listenerCount(),0);
});
