import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../assets/js/common.js',import.meta.url),'utf8')
  .replace(/^(import .*|export \{.*)$/gm,'').replace(/^export /gm,'');

// Run the shared controller with a fresh scroll element on each DOM rebuild.
// Native close notifications are queued, so a new record can open first.
function fixture() {
  const events={};
  const window={
    innerHeight:640,scrollY:412,
    scrollTo({top}){this.scrollY=top;},
    matchMedia:()=>({addEventListener(){}})
  };
  const document={
    querySelector:selector=>selector==='#detail-dialog'?dialog:fallback,
    getElementById:id=>id===trigger.id?trigger:null
  };
  function node(id) {
    return {
      id,isConnected:true,closest:()=>null,getClientRects:()=>[{}],
      getBoundingClientRect:()=>({top:180,bottom:220}),
      focus(options){assert.equal(options.preventScroll,true);document.activeElement=this;},
      setAttribute(){},scrollIntoView(){this.revealed=true;}
    };
  }
  let trigger=node('open');
  const fallback=node('heading'),close=node('close');
  const dialog={
    open:false,addEventListener(type,fn){events[type]=fn;},
    showModal(){this.open=true;},
    set innerHTML(html) {
      assert.match(html,/class="dialog-scroll"[^>]*aria-labelledby="dialog-title"/);
      this.scroller={scrollTop:0};
      this.content={};
    },
    querySelector(s){
      return {'.dialog-scroll':this.scroller,'[data-dialog-close]':close,'#dialog-body':this.content}[s];
    }
  };
  const context=vm.createContext({
    window,document,getComputedStyle:()=>({visibility:'visible'}),
    t:x=>x,locales:['en'],languageNames:{en:'English'},locale:()=>'en',localeSaveFailed:()=>false,
    onLocaleChange:fn=>{events.locale=fn;}
  });
  const openDialog=vm.runInContext(source+'\nbindDetailDialog(); openDialog;',context);
  return {
    window,document,dialog,events,close,fallback,
    get trigger(){return trigger;},
    rebuildList(){trigger.isConnected=false;trigger=node('open');},
    open(id){openDialog({recordId:id,title:id,render:()=>id,trigger});},
    dismiss(){dialog.open=false;events.close();}
  };
}

test('locale and live refresh keep reading progress, another record starts at its title',()=>{
  const f=fixture();
  f.open('DA02');
  f.dialog.scroller.scrollTop=370;
  f.events.locale();
  assert.equal(f.dialog.scroller.scrollTop,370);
  f.open('DA02');
  assert.equal(f.dialog.scroller.scrollTop,370);
  f.open('DA03');
  assert.equal(f.dialog.content.innerHTML,'DA03');
  assert.equal(f.dialog.scroller.scrollTop,0);
  assert.equal(f.document.activeElement,f.close);
  f.dialog.scroller.scrollTop=180;
  f.dismiss();
  f.open('DA03');
  assert.equal(f.dialog.scroller.scrollTop,0);
});

test('closing restores list position and finds a replaced opener without scrolling it again',()=>{
  const f=fixture();
  f.open('DB01');
  f.window.scrollY=940;
  f.rebuildList();
  f.dismiss();
  assert.equal(f.window.scrollY,412);
  assert.equal(f.document.activeElement,f.trigger);
  assert.equal(f.trigger.revealed,undefined);
});

test('a delayed close cannot steal focus from a newer dialog, and a removed item falls back to the list',()=>{
  const f=fixture();
  f.open('DB01');
  f.dialog.open=false;
  f.open('DB02');
  f.events.close();
  assert.equal(f.document.activeElement,f.close);
  f.trigger.isConnected=false;
  f.dismiss();
  assert.equal(f.document.activeElement,f.fallback);
});

test('a deep-linked opener outside the viewport is brought back into view',()=>{
  const f=fixture();
  f.trigger.getBoundingClientRect=()=>({top:900,bottom:946});
  f.open('TA01571');
  f.dismiss();
  assert.equal(f.document.activeElement,f.trigger);
  assert.equal(f.trigger.revealed,true);
});
