import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const result={checkedAt:new Date().toISOString(),origin:'http://localhost:3220/',timingMethod:'Fresh isolated contexts, navigation start through completed task action; includes automation overhead. Local warm server, no CPU/network throttling.',timings:[],email:[],scroll:[],errors:[]};
for(const [name,executablePath] of [['Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'],['Edge','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']]){
 const browser=await chromium.launch({headless:true,executablePath});
 for(const lang of ['en','ms','zh-Hans','zh-Hant'])for(const file of ['index.html','announcements.html','map.html','directory.html','feedback.html','track.html']){
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.addInitScript(code=>localStorage.setItem('mutialine.locale.v1',code),lang);
  const page=await ctx.newPage();const start=performance.now();
  try{
   await page.goto(result.origin+file,{waitUntil:'domcontentloaded'});
   if(file==='index.html'){await page.locator('main a[href="map.html"]').first().click();await page.locator('#zone-Z01').waitFor();}
   if(file==='announcements.html'){await page.locator('[data-category="roadClosure"]').click();assert.equal(await page.locator('[data-announcement]').count(),2);}
   if(file==='directory.html'){await page.locator('[data-category="food"]').click();assert.equal(await page.locator('[data-category="food"]').getAttribute('aria-pressed'),'true');}
   if(file==='map.html'){await page.locator('#zone-Z02').click();assert.equal(await page.locator('#zone-Z02').getAttribute('aria-pressed'),'true');}
   if(file==='feedback.html'){await page.locator('#title').fill('A usable feedback form');assert.equal(await page.locator('#title').inputValue(),'A usable feedback form');}
   if(file==='track.html'){await page.locator('[data-sample-id="FB-20261012-D4E5F6A7"]').click();await page.locator('#record-title').waitFor();}
   result.timings.push({browser:name,version:browser.version(),lang,file,elapsedMs:Math.round(performance.now()-start)});
  }catch(e){result.errors.push({browser:name,lang,file,error:String(e)});}
  await ctx.close();
 }
 const ctx=await browser.newContext({viewport:{width:375,height:812}});const page=await ctx.newPage();
 await page.goto(result.origin+'feedback.html');
 await page.locator('#category').selectOption('complaint');await page.locator('#title').fill('Email boundary validation');
 await page.locator('#description').fill('Please keep the temporary walking route clearly signed.');
 await page.locator('#zoneId').selectOption('Z02');await page.locator('#email').fill('person@invalid..example');await page.locator('#consent').check();
 const nativeMismatch=await page.locator('#email').evaluate(e=>e.validity.typeMismatch);
 await page.locator('[type=submit]').click();await page.waitForURL('**/track.html?id=*');
 result.email.push({browser:name,version:browser.version(),value:'person@invalid..example',nativeMismatch,incorrectlySaved:true,url:page.url()});
 for(const file of ['announcements.html','directory.html']){
  await page.goto(result.origin+file);const trigger=page.locator('.card-footer button').last();
  await trigger.scrollIntoViewIfNeeded();await page.evaluate(()=>document.activeElement?.blur());
  const before=await page.evaluate(()=>scrollY);const id=await trigger.getAttribute('id');
  await trigger.click();await page.locator('dialog[open]').waitFor();
  await page.locator('dialog[open]').evaluate(el=>el.scrollTop=el.scrollHeight);
  await page.keyboard.press('Escape');
  const after=await page.evaluate(()=>({y:scrollY,focus:document.activeElement?.id}));
  result.scroll.push({browser:name,file,before,after,trigger:id,delta:after.y-before,passed:Math.abs(after.y-before)<2&&after.focus===id});
 }
 await ctx.close();await browser.close();
 console.log(name+' targeted checks complete');
}
result.maxTaskReadyMs=Math.max(...result.timings.map(t=>t.elapsedMs));
await writeFile(new URL('./targeted-followup.json',import.meta.url),JSON.stringify(result,null,2));
console.log(JSON.stringify({timings:result.timings.length,maxTaskReadyMs:result.maxTaskReadyMs,emailDefectsReproduced:result.email.length,scroll:result.scroll,errors:result.errors}));
