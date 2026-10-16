import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { announcements, businesses, sampleFeedback, zones } from '../assets/js/data.js';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const edge = process.argv.includes('--edge');
const name = edge ? 'edge' : 'chrome';
const only = process.argv.find(value=>value.startsWith('--only='))?.slice(7);
const out = new URL(process.env.MUTIALINE_QA_DIR || '../docs/review-2026-10-16/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: edge ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe', ignoreDefaultArgs: ['--disable-back-forward-cache'] });
const origin = 'http://localhost:3220';
const results = [];
const browserErrors = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await ctx.addInitScript(() => {
  window.__pageShows = [];
  window.addEventListener('pageshow', event => window.__pageShows.push({ persisted: event.persisted, at: Date.now() }));
});
const page = await ctx.newPage();
page.on('pageerror', error => browserErrors.push(error.message));
page.setDefaultTimeout(7000);
async function go(path) { await page.goto(origin + '/' + path); await page.locator('#site-locale').waitFor(); }
async function locale(code, target = '#site-locale') { await page.locator(target).selectOption(code); assert.equal(await page.locator('html').getAttribute('lang'), code); }
async function fillValid(p = page, title = 'Independent review feedback') {
  await p.locator('#category').selectOption('complaint');
  await p.locator('#title').fill(title);
  await p.locator('#description').fill('A sufficiently long review description with exact original words.');
  await p.locator('#zoneId').selectOption('Z03');
  await p.locator('#email').fill('browser-review@example.test');
  await p.locator('#consent').check();
}
async function check(id, prd, title, run) {
  if (only && only !== id) return;
  const started = Date.now();
  try { const evidence = await run(); results.push({ id, prd, title, status: 'PASS', durationMs: Date.now() - started, evidence }); }
  catch (error) {
    const screenshot = `${name}-${id}-failure.png`;
    await page.screenshot({ path: fileURLToPath(new URL(screenshot, out)), fullPage: true }).catch(() => {});
    results.push({ id, prd, title, status: 'FAIL', durationMs: Date.now() - started, error: error.message, screenshot });
  }
  console.log(JSON.stringify(results.at(-1)));
}

try {
  await check('A01', 'LNG-01 / section 5', 'Invalid persisted locale falls back to English without crashing', async () => {
    await go('index.html');
    for (const value of ['bad-locale', 'en-US', '', '<svg/onload=alert(1)>']) {
      await page.evaluate(value => localStorage.setItem('mutialine.locale.v1', value), value);
      await page.reload(); await page.locator('#site-locale').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('#site-locale').inputValue(), 'en');
    }
    await locale('en');
  });
  await check('A02', 'FB-02 / FB-03 / FB-04 / section 9.1', 'Original Unicode/HTML-looking text round-trips safely; email is absent from query UI and URL', async () => {
    await go('feedback.html'); await fillValid(page, '标题 😀 <img src=x onerror=alert(1)>');
    const description = '中文与繁體 😀 ' + '<script>window.__executed = true</script> ' + '原文保留\n第二行 & "quotes"';
    await page.locator('#description').fill(description);
    await page.locator('#feedback-form [type=submit]').click();
    await page.waitForURL(/track\.html\?id=FB-/);
    await page.locator('.feedback-record').waitFor();
    const id = new URL(page.url()).searchParams.get('id');
    assert.match(id, /^FB-\d{8}-[A-F0-9]{8}$/);
    assert.equal(new URL(page.url()).searchParams.size, 1);
    assert.equal(await page.locator('.user-description').innerText(), description);
    assert.equal(await page.locator('#record-title').innerText(), '标题 😀 <img src=x onerror=alert(1)>');
    assert.equal(await page.locator('#track-result script, #track-result img').count(), 0);
    assert.equal(await page.evaluate(() => window.__executed), undefined);
    assert.equal((await page.locator('#main').innerText()).includes('browser-review@example.test'), false);
    assert.equal(await page.locator('.is-complete').count(), 1);
    assert.equal(await page.locator('.is-pending time').count(), 0);
    for (const code of ['ms','zh-Hans','zh-Hant','en']) { await locale(code); assert.equal(await page.locator('.user-description').innerText(), description); }
    await page.reload(); await page.locator('.feedback-record').waitFor();
    assert.equal(await page.locator('.user-description').innerText(), description);
    await page.locator('#feedback-id').fill('  ' + id.toLowerCase() + '  ');
    await page.locator('#track-form button').click();
    assert.equal(await page.locator('#feedback-id').inputValue(), id);
    return { id, persisted: true, originalText: description };
  });
  await check('A03', 'F4 usability / FB-02', 'Browser Back after successful submit allows another feedback submission', async () => {
    await go('feedback.html'); await fillValid(page, 'Back navigation first feedback');
    await page.locator('#feedback-form [type=submit]').click();
    await page.waitForURL(/track\.html\?id=FB-/); await page.locator('.feedback-record').waitFor();
    const firstId = new URL(page.url()).searchParams.get('id');
    await page.goBack(); await page.locator('#feedback-form').waitFor();
    const evidence = await page.evaluate(() => ({ pageShows: window.__pageShows, buttonDisabled: document.querySelector('.feedback-submit').disabled, buttonText: document.querySelector('.feedback-submit').textContent, title: document.querySelector('#title').value, navigation: performance.getEntriesByType('navigation').map(entry => ({type: entry.type, notRestoredReasons: entry.notRestoredReasons})) }));
    await writeFile(new URL(`${name}-back-navigation.json`, out), JSON.stringify(evidence,null,2));
    assert.equal(evidence.buttonDisabled, false, 'After browser Back, the submit button must be usable; evidence: ' + JSON.stringify(evidence));
    await fillValid(page, 'Back navigation second feedback');
    await page.locator('#feedback-form [type=submit]').click();
    await page.waitForURL(/track\.html\?id=FB-/); await page.locator('.feedback-record').waitFor();
    assert.notEqual(new URL(page.url()).searchParams.get('id'), firstId);
    return evidence;
  });
  await check('A04', 'FB-06 / section 6.5', 'Unknown, invalid and empty queries remove earlier results and remain consistent on refresh', async () => {
    await go('track.html?id=' + sampleFeedback[3].id);
    await page.locator('.feedback-record').waitFor();
    const steps = [];
    for (const id of ['FB-20261016-00000000', 'FB-20260230-00000000', '']) {
      await page.locator('#feedback-id').fill(id); await page.locator('#track-form button').click();
      assert.equal(await page.locator('.feedback-record').count(), 0);
      const before = { id, url: page.url(), message: await page.locator('#track-result').innerText() };
      assert.ok(before.message.length > 0);
      await page.reload(); await page.locator('#feedback-id').waitFor();
      assert.equal(await page.locator('.feedback-record').count(), 0);
      if (id === 'FB-20261016-00000000') assert.equal(await page.locator('#feedback-id').inputValue(), id);
      steps.push({ ...before, urlAfterReload: page.url(), resultAfterReload: await page.locator('#track-result').innerText() });
    }
    return steps;
  });
  await check('A05', 'FB-01 / FB-02 / section 6.4', 'Boundary validation counts code points, preserves values and focuses the first error', async () => {
    await go('feedback.html'); await locale('en');
    await page.locator('#feedback-form [type=submit]').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'category');
    await fillValid(); await page.locator('#title').fill('😀'.repeat(101)); await page.locator('#description').fill('😀'.repeat(19));
    await page.locator('#feedback-form [type=submit]').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'title');
    assert.equal(await page.locator('#title-error').count(), 1); assert.equal(await page.locator('#description-error').count(), 1);
    await locale('zh-Hant');
    assert.equal(await page.locator('#title').inputValue(), '😀'.repeat(101));
    assert.equal(await page.locator('#description').inputValue(), '😀'.repeat(19));
    assert.ok((await page.locator('#description-error').innerText()).includes('20'));
    await page.locator('#title').fill('😀'.repeat(100)); await page.locator('#description').fill('😀'.repeat(2001));
    await page.locator('#feedback-form [type=submit]').click();
    assert.equal(await page.locator('#title-error').count(), 0); assert.equal(await page.locator('#description-error').count(), 1);
    await page.locator('#description').fill('😀'.repeat(2000));
    await page.locator('#feedback-form [type=submit]').click();
    await page.waitForURL(/track\.html\?id=FB-/); await page.locator('.feedback-record').waitFor();
    assert.equal(Array.from(await page.locator('#record-title').innerText()).length, 100);
    assert.equal(Array.from(await page.locator('.user-description').innerText()).length, 2000);
    await locale('en');
  });
  await check('A06', 'FB-08 / LNG-02 / section 5', 'A throwing localStorage property preserves form, differentiates reads, and switches current locale', async () => {
    const isolated = await browser.newContext();
    await isolated.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Deliberate test policy', 'SecurityError'); } }));
    const p = await isolated.newPage();
    try {
      await p.goto(origin + '/feedback.html'); await p.locator('#title').waitFor(); await fillValid(p);
      await p.locator('#feedback-form [type=submit]').click();
      assert.ok(p.url().endsWith('/feedback.html')); assert.equal(await p.locator('#title').inputValue(), 'Independent review feedback');
      assert.equal(await p.locator('.feedback-submit').isEnabled(), true); assert.equal(await p.locator('#submit-error').count(), 1);
      await p.locator('#site-locale').selectOption('ms'); assert.equal(await p.locator('html').getAttribute('lang'), 'ms');
      assert.equal(await p.locator('#locale-warning').isVisible(), true);
      await p.goto(origin + '/track.html?id=FB-20261016-00000000'); await p.locator('.track-error').waitFor();
      const failure = await p.locator('.track-error').innerText(); assert.match(failure, /could not read|cannot read|unable to read/i);
      await p.locator('[data-sample-id]').last().click(); assert.equal(await p.locator('.feedback-record').count(), 1);
      return { failure, sampleRecordStillAvailable: true };
    } finally { await isolated.close(); }
  });
  await check('A07', 'FB-08 / section 9.1', 'Quota-exceeded write preserves all form fields and leaves unrelated data untouched', async () => {
    const isolated = await browser.newContext();
    await isolated.addInitScript(() => {
      localStorage.setItem('review.unrelated', 'keep');
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key,value) { if (key.startsWith('mutialine.feedback.v1.')) throw new DOMException('Deliberate full storage', 'QuotaExceededError'); return set.call(this,key,value); };
    });
    const p = await isolated.newPage();
    try {
      await p.goto(origin + '/feedback.html'); await p.locator('#title').waitFor(); await fillValid(p);
      await p.locator('#feedback-form [type=submit]').click();
      assert.equal(await p.locator('#submit-error').count(), 1); assert.ok(p.url().endsWith('feedback.html'));
      for (const [id,value] of [['category','complaint'],['title','Independent review feedback'],['zoneId','Z03'],['email','browser-review@example.test']]) assert.equal(await p.locator('#'+id).inputValue(), value);
      assert.equal(await p.locator('#consent').isChecked(), true);
      assert.equal(await p.evaluate(() => localStorage.getItem('review.unrelated')), 'keep');
      assert.equal(await p.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('mutialine.feedback.v1.')).length), 0);
      return { error: await p.locator('#submit-error').innerText() };
    } finally { await isolated.close(); }
  });
  await check('A08', 'FB-08 / section 9.1', 'Corrupt stored data is not silently overwritten or shown as a sample', async () => {
    await go('track.html'); await locale('en');
    const id = 'FB-20261016-ABCDEFFF';
    for (const value of ['{broken-json', JSON.stringify({ id, schemaVersion:1, sourceType:'local' })]) {
      await page.evaluate(({id,value}) => localStorage.setItem('mutialine.feedback.v1.' + id, value), {id,value});
      await page.locator('#feedback-id').fill(id); await page.locator('#track-form button').click();
      assert.match(await page.locator('#track-result').innerText(), /damaged|unreadable|corrupt/i);
      assert.equal(await page.locator('.feedback-record').count(), 0);
      assert.equal(await page.evaluate(id => localStorage.getItem('mutialine.feedback.v1.' + id), id), value);
    }
  });
  await check('A09', 'NAV-03 / UI-02 / ANN-02 / BUS-02', 'Keyboard dialog language, focus trap and trigger return survive re-render on mobile', async () => {
    await page.setViewportSize({width:375,height:667});
    const evidence = [];
    for (const [file, trigger] of [['announcements.html','#announcement-open-' + announcements.at(-1).id],['directory.html','#business-open-' + businesses.at(-1).id]]) {
      await go(file); await locale('en');
      await page.locator(trigger).focus(); await page.keyboard.press('Enter');
      assert.equal(await page.locator('#detail-dialog').evaluate(el=>el.open), true);
      for (const code of ['ms','zh-Hans','zh-Hant','en']) {
        await locale(code, '#dialog-locale');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'dialog-locale');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await page.locator('#detail-dialog [data-dialog-close]').last().evaluate(el=>el===document.activeElement), true);
        await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.id),'dialog-locale');
        const box = await page.locator('#detail-dialog').boundingBox(); assert.ok(box.x >= 0 && box.y >= 0 && box.x+box.width<=376 && box.y+box.height<=668);
      }
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.id), trigger.slice(1));
      const bounds = await page.locator(trigger).boundingBox(); assert.ok(bounds.y >= 0 && bounds.y < 667);
      evidence.push({file,returnedTo:trigger,bounds});
    }
    await go('announcements.html?announcement=' + announcements.at(-1).id);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>document.activeElement.id), 'announcement-open-' + announcements.at(-1).id);
    await page.locator('#menu-toggle').focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.closest('#main-nav') !== null),true);
    await page.keyboard.press('Escape'); assert.equal(await page.evaluate(()=>document.activeElement.id),'menu-toggle');
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
    return evidence;
  });
  await check('A10', 'MAP-01 / MAP-02 / MAP-03 / LNG-03', 'Map keyboard markers, text choices, all layers and selected zone survive language changes', async () => {
    await go('map.html'); await locale('en');
    for (let i=0;i<zones.length;i++) {
      const zone=zones[i]; await page.locator('#marker-'+zone.id).focus(); await page.keyboard.press(i%2?'Space':'Enter');
      assert.equal(await page.locator('#zone-'+zone.id).getAttribute('aria-pressed'),'true');
      assert.ok((await page.locator('#zone-details').innerText()).includes(zone.name.en));
    }
    for (const layer of ['hoarding','detour','pedestrian']) { await page.locator('#toggle-'+layer).focus(); await page.keyboard.press('Space'); assert.equal(await page.locator('#layer-'+layer).isVisible(),false); }
    for (const code of ['ms','zh-Hans','zh-Hant']) {
      await locale(code); assert.equal(await page.locator('#marker-Z05').getAttribute('aria-pressed'),'true');
      for (const layer of ['hoarding','detour','pedestrian']) assert.equal(await page.locator('#toggle-'+layer).isChecked(),false);
      assert.equal(await page.locator('.zone-marker:visible').count(),5);
    }
    await page.locator('#zone-Z02').focus(); await page.keyboard.press('Space');
    assert.equal(await page.locator('#marker-Z02').getAttribute('aria-pressed'),'true');
    await locale('en');
  });
  await check('A11', 'UI-01 / UI-02 / NAV-01', 'Main keyboard controls are tabbable and have accessible text at all required widths', async () => {
    const records=[];
    for (const width of [375,768,1280]) {
      await page.setViewportSize({width,height:900});
      for (const file of ['index.html','announcements.html','map.html','directory.html','feedback.html','track.html']) {
        await go(file); await locale('ms');
        const metric = await page.evaluate(() => {
          const controls = [...document.querySelectorAll('button,input,select,textarea,a[href],[role=button]')].filter(el=>el.getClientRects().length);
          return { scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,controls:controls.map(el=>({tag:el.tagName,id:el.id,tabIndex:el.tabIndex,text:(el.getAttribute('aria-label') || el.innerText || [...(el.labels||[])].map(label=>label.innerText).join(' ')).trim().slice(0,100),width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})) };
        });
        assert.ok(metric.scrollWidth<=width);
        assert.equal(metric.controls.filter(el=>el.tabIndex<0).length,0);
        assert.equal(metric.controls.filter(el=>!el.text).length,0);
        if(width>=768) assert.equal(await page.locator('#main-nav').isVisible(),true);
        records.push({width,file,...metric});
      }
    }
    await writeFile(new URL(`${name}-control-metrics.json`,out),JSON.stringify(records,null,2));
    await locale('en');
    return {pageWidthCombinations:records.length};
  });
  await check('A12', 'RUN-01 / F1–F5', 'All local features work with external browser requests blocked', async () => {
    const offline = await browser.newContext();
    const external=[];
    await offline.route('**/*', route=>{const url=new URL(route.request().url());if(url.origin===origin) return route.continue();external.push(url.href);return route.abort();});
    const p=await offline.newPage();
    try {
      for(const file of ['index.html','announcements.html','map.html','directory.html','feedback.html','track.html']) {await p.goto(origin+'/'+file);await p.locator('h1').waitFor();}
      await p.goto(origin+'/feedback.html'); await p.locator('#title').waitFor(); await fillValid(p,'Offline browser route test');
      await p.locator('#feedback-form [type=submit]').click();await p.waitForURL(/track\.html\?id=FB-/);await p.locator('.feedback-record').waitFor();
      assert.equal(await p.locator('#record-title').innerText(),'Offline browser route test');assert.deepEqual(external,[]);
      return {externalRequests:external,physicalNetworkDisconnected:false};
    } finally {await offline.close();}
  });
  await check('A13', 'FB-01 / section 6.4', 'Malformed email with consecutive domain dots is rejected before save', async () => {
    await go('feedback.html'); await locale('en'); await fillValid();
    await page.locator('#email').fill('person@invalid..example');
    const before=await page.locator('#email').evaluate(el=>({value:el.value,typeMismatch:el.validity.typeMismatch,valid:el.validity.valid}));
    await page.locator('#feedback-form [type=submit]').click();
    await page.waitForTimeout(300);
    const evidence={before,url:page.url(),savedRecordVisible:await page.locator('.feedback-record').count(),emailErrorVisible:await page.locator('#email-error').count()};
    await writeFile(new URL(`${name}-email-validation-evidence.json`,out),JSON.stringify(evidence,null,2));
    assert.ok(page.url().endsWith('/feedback.html'),'Malformed email was saved and redirected: '+JSON.stringify(evidence));
    assert.equal(await page.locator('#email-error').count(),1);
    return evidence;
  });
} finally {
  const report={checkedAt:new Date().toISOString(),browser:name,browserVersion:browser.version(),origin,os:process.platform,isolatedProfile:true,bfcacheDefaultDisablingArgumentRemoved:true,results,browserErrors,passed:results.filter(x=>x.status==='PASS').length,failed:results.filter(x=>x.status==='FAIL').length};
  await writeFile(new URL(`${name}-adversarial-results${only?'-'+only:''}.json`,out),JSON.stringify(report,null,2));
  await browser.close();
  console.log(JSON.stringify({passed:report.passed,failed:report.failed,browserErrors,report:fileURLToPath(new URL(`${name}-adversarial-results.json`,out))}));
  if(report.failed)process.exitCode=1;
}
