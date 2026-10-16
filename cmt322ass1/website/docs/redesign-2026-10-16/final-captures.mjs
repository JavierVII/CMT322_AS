import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('C:/Users/Easy0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const captures=[];
for(const [lang,width] of [['zh-Hans',1280],['zh-Hant',375],['en',1280]]) {
 const ctx=await browser.newContext({viewport:{width,height:900}});
 await ctx.addInitScript(lang=>localStorage.setItem('mutialine.locale.v1',lang),lang);const page=await ctx.newPage();
 const files=lang==='en'?['index.html','map.html']:['index.html','announcements.html','map.html','directory.html','feedback.html','track.html?id=FB-20261012-D4E5F6A7'];
 for(const file of files.filter(file=>!process.argv.includes('--map-only')||file==='map.html')){
  await page.goto('http://localhost:3220/'+file);await page.locator('h1').waitFor();
  const filename=`final-${file.split('.')[0]}-${lang}-${width}.png`;
  await page.screenshot({path:fileURLToPath(new URL(filename,import.meta.url)),fullPage:true});captures.push(filename);
  if(file==='index.html'&&lang==='en')await page.screenshot({path:fileURLToPath(new URL('preview-home.png',import.meta.url))});
  if(file==='announcements.html'){await page.locator('.card-footer button').first().click();const filename=`final-dialog-${lang}-${width}.png`;await page.screenshot({path:fileURLToPath(new URL(filename,import.meta.url))});captures.push(filename);}
  if(file==='feedback.html'){await page.locator('[type=submit]').click();const filename=`final-errors-${lang}-${width}.png`;await page.screenshot({path:fileURLToPath(new URL(filename,import.meta.url)),fullPage:true});captures.push(filename);}
 }
 await ctx.close();
}
await browser.close();if(!process.argv.includes('--map-only'))await writeFile(new URL('final-captures.json',import.meta.url),JSON.stringify(captures,null,2));console.log('Saved',captures.length,'final captures.');
