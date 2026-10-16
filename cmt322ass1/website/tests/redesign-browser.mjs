import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dictionaries } from '../assets/js/i18n.js';
const {chromium}=createRequire(import.meta.url)('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=new URL('../docs/redesign-2026-10-16/',import.meta.url);
await mkdir(out,{recursive:true});
const base='http://localhost:3220/';
const report={checkedAt:new Date().toISOString(),checks:[],errors:[],timings:[],scroll:[]};
const invalidEmails=['person@invalid..example','person@.example.com','person@example.com.','person@-example.com','person@example-.com','person@exam_ple.com','person@'+'a'.repeat(64)+'.com','person name@example.com','person@example'];
for(const [name,executablePath] of [['Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'],['Edge','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']]) {
 const browser=await chromium.launch({headless:true,executablePath});
 async function check(id,run) {try{const evidence=await run();report.checks.push({browser:name,version:browser.version(),id,result:'PASS',evidence});}catch(e){report.checks.push({browser:name,id,result:'FAIL',error:String(e)});}console.log(name,id,report.checks.at(-1).result);}
 await check('F01-four-language-email-regression',async()=>{
  const evidence=[];
  for(const lang of ['en','ms','zh-Hans','zh-Hant']){
   const ctx=await browser.newContext({viewport:{width:375,height:812}});const page=await ctx.newPage();
   page.on('pageerror',e=>report.errors.push(e.message));
   await page.goto(base+'feedback.html');await page.locator('#site-locale').selectOption(lang);
   await page.locator('#category').selectOption('complaint');await page.locator('#title').fill('Preserve my original feedback');
   await page.locator('#description').fill('Please keep the temporary walking route clearly signed.');await page.locator('#zoneId').selectOption('Z02');await page.locator('#consent').check();
   for(const email of invalidEmails){
    await page.locator('#email').fill(email);await page.locator('[type=submit]').click();
    assert.equal(new URL(page.url()).pathname,'/feedback.html');
    assert.equal(await page.locator('#email-error').textContent(),dictionaries[lang]['fb.error.email']);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'email');
    assert.equal(await page.locator('#email').inputValue(),email);
    assert.equal(await page.locator('#title').inputValue(),'Preserve my original feedback');
    assert.equal(await page.locator('#consent').isChecked(),true);
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mutialine.feedback.v1.')).length),0);
   }
   await page.locator('#email').fill(lang==='en'?'':"person+updates@example.com.my");await page.locator('[type=submit]').click();await page.waitForURL('**/track.html?id=*');
   assert.equal(await page.locator('#record-title').textContent(),'Preserve my original feedback');
   assert.equal(await page.locator('.is-complete').count(),1);
   evidence.push({lang,rejected:invalidEmails.length,validSubmit:true});await ctx.close();
  }
  return evidence;
 });
 await check('locale-warning-inside-dialog',async()=>{
  const ctx=await browser.newContext();await ctx.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='mutialine.locale.v1')throw new DOMException('Test denial','SecurityError');return original.call(this,k,v);};});
  const page=await ctx.newPage();await page.goto(base+'announcements.html');await page.locator('.card-footer button').first().click();
  for(const lang of ['ms','zh-Hans','zh-Hant','en']){
   await page.locator('#dialog-locale').selectOption(lang);
   assert.equal(await page.locator('#detail-dialog .dialog-content [role=status]').textContent(),dictionaries[lang]['common.localeFailure']);
   assert.equal(await page.locator('#detail-dialog .dialog-content [role=status]').isVisible(),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'dialog-locale');
  }
  await ctx.close();return {languages:4,warningVisibleInsideModal:true};
 });
 await check('demo-disclosure-preserves-language-and-scope',async()=>{
  const ctx=await browser.newContext();const page=await ctx.newPage();await page.goto(base);
  assert.equal(await page.locator('.demo-disclosure').evaluate(e=>e.open),false);await page.locator('.demo-disclosure summary').click();
  for(const lang of ['en','ms','zh-Hans','zh-Hant']) {await page.locator('#site-locale').selectOption(lang);assert.equal(await page.locator('.demo-disclosure').evaluate(e=>e.open),true);assert.equal(await page.locator('.demo-disclosure p').textContent(),dictionaries[lang]['common.demoText']);}
  await page.locator('.demo-disclosure summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.demo-disclosure').evaluate(e=>e.open),false);
  await ctx.close();return {languages:4,nativeKeyboardToggle:true};
 });
 await check('mobile-dialog-scroll-return',async()=>{
  const ctx=await browser.newContext({viewport:{width:375,height:812}});const page=await ctx.newPage();
  for(const file of ['announcements.html','directory.html']){
   await page.goto(base+file);const trigger=page.locator('.card-footer button').last();await trigger.scrollIntoViewIfNeeded();await page.evaluate(()=>document.activeElement?.blur());
   const before=await page.evaluate(()=>scrollY),id=await trigger.getAttribute('id');await trigger.click();await page.locator('dialog[open]').evaluate(el=>el.scrollTop=el.scrollHeight);await page.keyboard.press('Escape');
   await page.waitForFunction(id=>!document.querySelector('dialog').open&&document.activeElement.id===id,id);
   const after=await page.evaluate(()=>({y:scrollY,focus:document.activeElement.id}));assert.ok(Math.abs(after.y-before)<2);report.scroll.push({browser:name,file,before,after});
  }
  await ctx.close();return {pages:2,scrollAndFocusRestored:true};
 });
 await check('task-ready-timings',async()=>{
  for(const lang of ['en','ms','zh-Hans','zh-Hant']) for(const file of ['index.html','announcements.html','map.html','directory.html','feedback.html','track.html']) {
   const ctx=await browser.newContext({viewport:{width:1280,height:900}});await ctx.addInitScript(lang=>localStorage.setItem('mutialine.locale.v1',lang),lang);const page=await ctx.newPage();const start=performance.now();
   await page.goto(base+file,{waitUntil:'domcontentloaded'});
   if(file==='index.html'){await page.locator('main a[href="map.html"]').first().click();await page.locator('#zone-Z01').waitFor();}
   if(file==='announcements.html'){await page.locator('[data-category="roadClosure"]').click();assert.equal(await page.locator('[data-announcement]').count(),2);}
   if(file==='directory.html'){await page.locator('[data-category="food"]').click();assert.equal(await page.locator('[data-category="food"]').getAttribute('aria-pressed'),'true');}
   if(file==='map.html'){await page.locator('#zone-Z02').click();assert.equal(await page.locator('#zone-Z02').getAttribute('aria-pressed'),'true');}
   if(file==='feedback.html'){await page.locator('#title').fill('A usable feedback form');assert.equal(await page.locator('#title').inputValue(),'A usable feedback form');}
   if(file==='track.html'){await page.locator('[data-sample-id]').last().click();await page.locator('#record-title').waitFor();}
   report.timings.push({browser:name,lang,file,elapsedMs:Math.round(performance.now()-start)});await ctx.close();
  }
  return {contexts:24,method:'Navigation to completed task action, warm local server, automation overhead included, no throttling.'};
 });
 await browser.close();
}
report.maxTaskReadyMs=Math.max(...report.timings.map(t=>t.elapsedMs));report.passed=report.checks.filter(c=>c.result==='PASS').length;report.failed=report.checks.length-report.passed;
await writeFile(new URL('redesign-browser-results.json',out),JSON.stringify(report,null,2));
console.log(JSON.stringify({passed:report.passed,failed:report.failed,maxTaskReadyMs:report.maxTaskReadyMs,errors:report.errors}));
process.exitCode=report.failed||report.errors.length?1:0;
