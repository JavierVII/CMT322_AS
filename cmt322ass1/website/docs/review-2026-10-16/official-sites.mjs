import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out = new URL('./', import.meta.url);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const sites = [
 ['myds', 'https://design.digital.gov.my/en/docs/design'],
 ['digital', 'https://digital.gov.my/'],
 ['data', 'https://data.gov.my/'],
 ['mbpp', 'https://www.mbpp.gov.my/ms/'],
 ['mrt-traffic', 'https://laluanmutiara.mymrt.com.my/traffic-annoucement/'],
 ['malaysia', 'https://www.malaysia.gov.my/']
];
const results = [];
for (const [name, url] of sites) {
 const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
 const page = await context.newPage();
 const item = { name, url, capturedAt: new Date().toISOString(), browser: browser.version() };
 try {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForTimeout(2000);
  item.status = response?.status(); item.finalUrl = page.url(); item.title = await page.title();
  item.headings = await page.locator('h1,h2,h3').allTextContents();
  item.textSample = (await page.locator('body').innerText()).slice(0, 6000);
  item.fonts = await page.evaluate(() => [...new Set([...document.querySelectorAll('h1,h2,p,a,button')].map(e => getComputedStyle(e).fontFamily))].slice(0, 10));
  await page.screenshot({ path: fileURLToPath(new URL(`official-${name}-1280.png`, out)), fullPage: false });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: fileURLToPath(new URL(`official-${name}-375.png`, out)), fullPage: false });
 } catch (error) { item.error = String(error); }
 results.push(item); console.log(JSON.stringify({name, status:item.status, title:item.title, error:item.error}));
 await fs.writeFile(new URL('official-sites.json', out), JSON.stringify(results, null, 2));
 await context.close();
}
await browser.close();
