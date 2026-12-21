import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { announcements, businesses, zones } from '../assets/js/data.js';
import { strings } from '../assets/js/info-strings.js';

// Uses the installed desktop browser and the bundled test runtime; no download or website dependency.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.MUTIALINE_PLAYWRIGHT || 'C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const edge = process.argv.includes('--edge');
const browserName = edge ? 'Edge' : 'Chrome';
const browser = await chromium.launch({ headless: true, executablePath: process.env.MUTIALINE_CHROME || (edge ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe') });
const base = 'http://localhost:3220';
const outputRoot = fileURLToPath(new URL(process.env.MUTIALINE_QA_DIR || '../docs/', import.meta.url));
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const errors = [];
const externalRequests = [];
const checks = [];
const screenshots = [];
const result = { runAt: new Date().toISOString(), timezone: 'Asia/Kuala_Lumpur', browser: `${browserName} ${browser.version()}`, os: process.platform, address: base, checks, errors, externalRequests, screenshots };
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
await context.route('**/*', route => {
  if (new URL(route.request().url()).origin === base) return route.continue();
  externalRequests.push(route.request().url());
  return route.abort();
});

async function check(id, name, run) {
  const started = Date.now();
  try {
    await run();
    checks.push({ id, name, result: 'PASS', durationMs: Date.now() - started });
  } catch (error) {
    checks.push({ id, name, result: 'FAIL', message: error.message, durationMs: Date.now() - started });
    console.error(`${id}: ${error.message}`);
  }
}

async function go(file) {
  await page.goto(`${base}/${file}`);
  await page.locator('button[data-locale-code][aria-pressed="true"]').waitFor();
}

async function language(code, inDialog = false) {
  if (inDialog) await page.selectOption('#dialog-locale', code);
  else await page.locator(`button[data-locale-code="${code}"]`).click();
  assert.equal(await page.locator('html').getAttribute('lang'), code);
  assert.equal(await page.locator('button[data-locale-code][aria-pressed="true"]').getAttribute('data-locale-code'), code);
  assert.equal(await page.evaluate(() => localStorage.getItem('mutialine.locale.v1')), code);
}

async function closeDialog(targetId) {
  await page.keyboard.press('Escape');
  // The native close event is queued; wait for the app's focus restoration.
  await page.waitForFunction(id => !document.querySelector('#detail-dialog').open && document.activeElement.id === id, targetId, { timeout: 1000 });
  assert.equal(await page.locator('#detail-dialog').evaluate(dialog => dialog.open), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), targetId);
}

try {
  await check('LNG-01', 'First visit defaults to English', async () => {
    await go('index.html');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  });

  await check('NAV-01 / ANN-01', 'Home uses the newest three shared announcements and five working feature targets', async () => {
    await go('index.html');
    const latest = [...announcements].sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt) || a.id.localeCompare(b.id)).slice(0, 3);
    const links = await page.locator('.announcement-card a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
    assert.deepEqual(links, latest.map(item => `announcements.html?announcement=${item.id}`));
    assert.deepEqual(await page.locator('.feature-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))), ['announcements.html','map.html','directory.html','feedback.html','track.html']);
    for (const link of await page.locator('#main a').evaluateAll(nodes => nodes.map(node => node.href))) {
      const response = await context.request.get(link);
      assert.equal(response.status(), 200, link);
    }
    await page.locator('.announcement-card a').first().click();
    assert.equal(new URL(page.url()).searchParams.get('announcement'), latest[0].id);
    assert.equal(await page.locator('#dialog-title').textContent(), latest[0].title.en);
    await closeDialog(`announcement-open-${latest[0].id}`);
  });

  await check('ANN-01 / LNG-03', 'All announcement categories preserve their selection during four-language changes', async () => {
    await go('announcements.html');
    for (const category of ['all', 'roadClosure', 'progressUpdate', 'officialStatement']) {
      await page.click(`#announcement-filters [data-category="${category}"]`);
      const expected = announcements.filter(item => category === 'all' || item.category === category).length;
      for (const code of ['en','ms','zh-Hans','zh-Hant']) {
        await language(code);
        assert.equal(await page.locator('[data-announcement]').count(), expected);
        assert.equal(await page.locator(`#announcement-filters [data-category="${category}"]`).getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator('#main h1').textContent(), strings[code]['info.announcementsTitle']);
      }
    }
  });

  await check('ANN-02 / UI-02 / LNG-04', 'Every announcement detail has actual impact dates and access guidance; dialog language, keyboard trap and focus work', async () => {
    await go('announcements.html');
    await language('en');
    for (const item of announcements) {
      const button = page.locator(`#announcement-open-${item.id}`);
      await button.click();
      const dialog = page.locator('#detail-dialog');
      for (const code of ['en','ms','zh-Hans','zh-Hant']) {
        await language(code, true);
        assert.equal(await page.locator('#dialog-title').textContent(), item.title[code]);
        for (const field of ['body', 'roadAccess', 'pedestrianAccess', 'businessAccess']) assert.ok((await dialog.textContent()).includes(item[field][code]), `${item.id} ${field} ${code}`);
        assert.equal(await dialog.locator(`.info-dl time[datetime="${item.impactStartAt}"]`).count(), 1);
        assert.equal(await dialog.locator(`.info-dl time[datetime="${item.impactEndAt}"]`).count(), 1);
      }
      const focusable = dialog.locator('button,select,a[href]');
      await focusable.last().focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'dialog-locale');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focusable.last().evaluate(node => node === document.activeElement), true);
      await closeDialog(`announcement-open-${item.id}`);
    }
  });

  await check('ANN-02 / NAV-02', 'All six announcement deep links select the matching record and restore the matching card focus', async () => {
    await go('index.html');
    await language('zh-Hant');
    for (const item of announcements) {
      await go(`announcements.html?announcement=${item.id}`);
      assert.equal(await page.locator('#dialog-title').textContent(), item.title['zh-Hant']);
      await closeDialog(`announcement-open-${item.id}`);
    }
    await go('announcements.html?announcement=UNKNOWN-ID');
    assert.equal(await page.locator('[data-announcement]').count(), announcements.length);
    assert.equal(await page.locator('#detail-dialog').evaluate(dialog => dialog.open), false);
    assert.ok((await page.locator('#main').textContent()).includes(strings['zh-Hant']['info.unknownAnnouncement']));
  });

  await check('ANN-01', 'Announcement empty-result state is translated (controlled no-match category fixture)', async () => {
    await go('announcements.html');
    await page.locator('#announcement-filters button').first().evaluate(button => button.dataset.category = 'test-no-matches');
    await page.locator('#announcement-filters button').first().click();
    assert.equal(await page.locator('[data-announcement]').count(), 0);
    for (const code of ['en','ms','zh-Hans','zh-Hant']) {
      await language(code);
      assert.equal(await page.locator('.empty-state h3').textContent(), strings[code]['info.noAnnouncements']);
    }
  });

  await check('BUS-01 / LNG-03', 'Eight business cards, three categories, operating status and preserved language/filter state', async () => {
    await go('directory.html');
    assert.equal(await page.locator('[data-business]').count(), businesses.length);
    for (const category of ['all','food','retail','service']) {
      await page.click(`#business-filters [data-category="${category}"]`);
      const expected = businesses.filter(item => category === 'all' || item.category === category);
      for (const code of ['en','ms','zh-Hans','zh-Hant']) {
        await language(code);
        assert.equal(await page.locator('[data-business]').count(), expected.length);
        assert.equal(await page.locator(`#business-filters [data-category="${category}"]`).getAttribute('aria-pressed'), 'true');
        for (const item of expected) {
          const card = page.locator(`[data-business="${item.id}"]`);
          assert.ok((await card.textContent()).includes(item.openingHours[code]));
          assert.ok((await card.textContent()).includes(item.accessNote[code]));
          assert.equal(await card.locator(`.status-${item.operatingStatus}`).count(), 1);
        }
      }
    }
  });

  await check('BUS-02 / DATA-01 / UI-02', 'All business dialogs preserve record through four languages, restore focus and link to existing map regions', async () => {
    await go('directory.html');
    for (const item of businesses) {
      await page.click(`#business-open-${item.id}`);
      for (const code of ['en','ms','zh-Hans','zh-Hant']) {
        await language(code, true);
        assert.equal(await page.locator('#dialog-title').textContent(), item.name);
        const detailText = await page.locator('#dialog-body').textContent();
        for (const field of ['openingHours','locationDescription','accessNote']) assert.ok(detailText.includes(item[field][code]), `${item.id} ${field} ${code}`);
      }
      const link = page.locator('#dialog-body a');
      assert.equal(await link.getAttribute('href'), `map.html?zone=${item.zoneId}`);
      assert.ok(zones.some(zone => zone.id === item.zoneId));
      await closeDialog(`business-open-${item.id}`);
    }
    await page.click('#business-open-B01');
    await page.locator('#dialog-body a').click();
    assert.equal(new URL(page.url()).searchParams.get('zone'), 'Z01');
    await page.waitForSelector('[aria-pressed="true"][data-zone]');
    assert.ok(await page.locator('[aria-pressed="true"][data-zone="Z01"]').count());
  });

  await check('BUS-01', 'Business empty-result state is translated (controlled no-match category fixture)', async () => {
    await go('directory.html');
    await page.locator('#business-filters button').first().evaluate(button => button.dataset.category = 'test-no-matches');
    await page.locator('#business-filters button').first().click();
    assert.equal(await page.locator('[data-business]').count(), 0);
    for (const code of ['en','ms','zh-Hans','zh-Hant']) {
      await language(code);
      assert.equal(await page.locator('.empty-state h3').textContent(), strings[code]['info.noBusinesses']);
    }
  });

  await check('LNG-02', 'Locale persists across page navigation and refresh', async () => {
    await go('index.html');
    for (const code of ['en','ms','zh-Hans','zh-Hant']) {
      await language(code);
      for (const file of ['announcements.html','directory.html','index.html']) {
        await go(file);
        await page.reload();
        await page.locator('button[data-locale-code][aria-pressed="true"]').waitFor();
        assert.equal(await page.locator('button[data-locale-code][aria-pressed="true"]').getAttribute('data-locale-code'), code);
        assert.equal(await page.locator('html').getAttribute('lang'), code);
      }
    }
  });

  await check('UI-01 / LNG-04', 'Three information pages at 375/768/1280 px in four languages have no page overflow or leaked translation keys', async () => {
    for (const width of [375,768,1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const file of ['index.html','announcements.html','directory.html']) {
        await go(file);
        for (const code of ['en','ms','zh-Hans','zh-Hant']) {
          await language(code);
          const metrics = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, text: document.getElementById('main').innerText }));
          assert.ok(metrics.scroll <= metrics.width, `${file} ${code} ${width}: scrollWidth ${metrics.scroll}`);
          assert.ok(!/\b(?:info|nav|common|category|business)\.[a-zA-Z]/.test(metrics.text), `${file} leaked translation key`);
          if (file !== 'index.html') {
            const open = page.locator('[data-open-announcement],[data-open-business]').first();
            await open.click();
            const bounds = await page.locator('#detail-dialog').boundingBox();
            assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1, `${file} ${code} dialog width`);
            assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 901, `${file} ${code} dialog height`);
            await page.keyboard.press('Escape');
          }
        }
      }
    }
  });

  await check('RUN-01', 'Information pages request only local assets while external requests are blocked', async () => {
    assert.deepEqual(externalRequests, []);
    assert.deepEqual(errors, []);
  });

  await mkdir(path.join(outputRoot, 'screenshots'), { recursive: true });
  for (const [file,code,width] of [['index.html','en',1280],['announcements.html','ms',375],['directory.html','zh-Hant',768]]) {
    await page.setViewportSize({ width, height: 900 });
    await go(file);
    await language(code);
    const filename = `information-${edge?'edge-':''}${file.replace('.html','')}-${code}-${width}.png`;
    await page.screenshot({ path: path.join(outputRoot, 'screenshots', filename), fullPage: true });
    screenshots.push(`screenshots/${filename}`);
  }
} finally {
  result.result = checks.every(item => item.result === 'PASS') ? 'PASS' : 'FAIL';
  await mkdir(outputRoot, { recursive: true });
  await writeFile(path.join(outputRoot, edge ? 'information-edge-results.json' : 'information-results.json'), JSON.stringify(result, null, 2));
  await browser.close();
  console.log(JSON.stringify({result:result.result,browser:result.browser,checks:checks.length,passed:checks.filter(item=>item.result==='PASS').length,failed:checks.filter(item=>item.result==='FAIL').length,errors,externalRequests},null,2));
  if (result.result !== 'PASS') process.exitCode = 1;
}
