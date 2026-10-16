/** Read-only audit: inspect rendered pages in an isolated Chromium context. */
import {createRequire} from 'node:module';
import {writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=new URL('./',import.meta.url);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1280,height:900}});
const page=await context.newPage();
const records=[], errors=[];
page.on('pageerror',e=>errors.push(e.message));
const browserVersion=browser.version();
await context.route('**/*',r=>new URL(r.request().url()).origin==='http://localhost:3220'?r.continue():r.abort());

function inspect(){
 const nodes=[], controls=[];
 const rgb=s=>{const m=s.match(/[\d.]+/g);return m?[+m[0],+m[1],+m[2],m.length>3?+m[3]:1]:null;};
 const over=(fg,bg)=>{const a=fg[3]+bg[3]*(1-fg[3]);return [0,1,2].map(i=>(fg[i]*fg[3]+bg[i]*bg[3]*(1-fg[3]))/(a||1)).concat(a);};
 const lum=c=>c.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
 const selector=el=>{if(el.id)return '#'+el.id;let s=el.tagName.toLowerCase();if(el.classList.length)s+='.'+[...el.classList].slice(0,3).join('.');const p=el.parentElement;return p?.id?'#'+p.id+' > '+s:s;};
 const visible=el=>{const cs=getComputedStyle(el),b=el.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&b.width>1&&b.height>1&&!el.closest('[hidden],[aria-hidden="true"],.sr-only')&&b.bottom>0;};
 const background=el=>{let cur=el,bg=[0,0,0,0],images=[];while(cur){const c=getComputedStyle(cur);const v=rgb(c.backgroundColor);if(v)bg=over(bg,v);if(c.backgroundImage!=='none')images.push(c.backgroundImage);if(bg[3]===1)break;cur=cur.parentElement;}return {color:over(bg,[255,255,255,1]),images};};
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  const text=n.textContent.replace(/\s+/g,' ').trim(), el=n.parentElement;
  if(!text||!el||!visible(el)||el.closest('script,style,noscript,option,title,desc'))continue;
  const range=document.createRange();range.selectNodeContents(n);const b=range.getBoundingClientRect();if(b.width<1||b.height<1)continue;
  const c=getComputedStyle(el),svg=el instanceof SVGElement,bg=background(el),fg=rgb(svg?c.fill:c.color);
  const ratio=fg&&!svg&&!bg.images.length?(Math.max(lum(over(fg,bg.color)),lum(bg.color))+.05)/(Math.min(lum(over(fg,bg.color)),lum(bg.color))+.05):null;
  nodes.push({selector:selector(el),tag:el.tagName,text:text.slice(0,250),fontPx:parseFloat(c.fontSize),lineHeight:c.lineHeight,color:svg?c.fill:c.color,bg:bg.color,ratio:ratio&&+ratio.toFixed(3),manual:svg?'SVG':bg.images.length?'background image/gradient':null,box:{x:+b.x.toFixed(1),y:+b.y.toFixed(1),width:+b.width.toFixed(1),height:+b.height.toFixed(1)}});
 }
 for(const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]')){
  if(!visible(el))continue;let hit=el;
  if(el.matches('input[type=checkbox],input[type=radio]')){const label=el.closest('label')||(el.id&&document.querySelector('label[for="'+el.id+'"]'));if(label)hit=label;}
  const b=el.getBoundingClientRect(),h=hit.getBoundingClientRect(),c=getComputedStyle(el);
  controls.push({selector:selector(el),tag:el.tagName,type:el.getAttribute('type'),text:(el.textContent||el.getAttribute('aria-label')||el.value||'').replace(/\s+/g,' ').trim().slice(0,160),width:+b.width.toFixed(2),height:+b.height.toFixed(2),hitSelector:selector(hit),hitWidth:+h.width.toFixed(2),hitHeight:+h.height.toFixed(2),fontPx:parseFloat(c.fontSize)});
 }
 return {documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,documentHeight:document.documentElement.scrollHeight,nodes,controls};
}
async function collect(file,lang,width,state='initial'){
 const data=await page.evaluate(inspect);
 records.push({file,lang,width,state,...data});
}
for(const width of [375,768,1280]){
 await page.setViewportSize({width,height:900});
 for(const lang of ['en','ms','zh-Hans','zh-Hant']){
  for(const file of ['index.html','announcements.html','map.html','directory.html','feedback.html','track.html']){
   await page.goto('http://localhost:3220/'+file);
   await page.locator('#site-locale').selectOption(lang);
   await collect(file,lang,width);
   if(['en','ms'].includes(lang)&&[375,1280].includes(width))await page.screenshot({path:fileURLToPath(new URL(`current-${file.replace('.html','')}-${lang}-${width}.png`,out)),fullPage:true});
   if(width===375){await page.locator('#menu-toggle').click();await collect(file,lang,width,'menu-open');await page.keyboard.press('Escape');}
   if(file==='feedback.html'){await page.locator('[type=submit]').click();await collect(file,lang,width,'empty-errors');}
   if(file==='announcements.html'||file==='directory.html'){
    await page.locator('.card-footer button').first().click();await collect(file,lang,width,'detail');await page.keyboard.press('Escape');
   }
   if(file==='track.html')for(const id of ['FB-20261012-A1B2C3D4','FB-20261012-B2C3D4E5','FB-20261012-C3D4E5F6','FB-20261012-D4E5F6A7']){await page.locator(`[data-sample-id="${id}"]`).click();await collect(file,lang,width,id);}
   if(file==='map.html')for(const id of ['Z02','Z03','Z04','Z05']){await page.locator('#zone-'+id).click();await collect(file,lang,width,id);}
  }
 }
 console.log('Inspected width',width,'cases',records.length);
}
const failures=records.flatMap(r=>r.nodes.filter(n=>n.ratio!==null&&n.ratio<4.5).map(n=>({file:r.file,width:r.width,lang:r.lang,state:r.state,...n})));
const smallBody=records.flatMap(r=>r.nodes.filter(n=>n.fontPx<16&&['P','DD','LI'].includes(n.tag)).map(n=>({file:r.file,width:r.width,lang:r.lang,state:r.state,...n})));
const smallTargets=records.flatMap(r=>r.controls.filter(n=>n.hitHeight<44||n.hitWidth<44).map(n=>({file:r.file,width:r.width,lang:r.lang,state:r.state,...n})));
const summary={date:'2026-10-16',browserVersion,cases:records.length,textNodes:records.reduce((s,r)=>s+r.nodes.length,0),contrastFailures:failures.length,smallParagraphOccurrences:smallBody.length,under44HeightControls:smallTargets.length,overflow:records.filter(r=>r.documentWidth>r.viewportWidth).map(r=>({file:r.file,width:r.width,lang:r.lang,state:r.state})),errors};
await writeFile(new URL('style-audit.json',out),JSON.stringify({summary,failures,smallBody,smallTargets,records}));
await writeFile(new URL('style-audit-summary.json',out),JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary));
await browser.close();
