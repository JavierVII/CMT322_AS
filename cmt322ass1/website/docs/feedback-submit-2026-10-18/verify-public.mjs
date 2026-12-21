import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = 'https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/';
const root = new URL('../../', import.meta.url);
const version = Number(process.argv[2]);
if (!Number.isInteger(version) || version < 1) throw new Error('Pass the actual saved version number.');
const paths = ['assets/js/feedback.js','assets/js/feedback-strings.js','assets/js/feedback-store.js','assets/js/track.js','assets/css/feedback-submit.css','assets/css/feedback.css'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const assets = await Promise.all(paths.map(async path => {
  const [response, local] = await Promise.all([fetch(new URL(path, origin)), readFile(new URL(path, root))]);
  const remote = Buffer.from(await response.arrayBuffer());
  return { path, status: response.status, sha256: sha(remote), matchesLocal: sha(local) === sha(remote) };
}));
const pages = await Promise.all(['', 'project', 'announcements', 'map', 'directory', 'feedback', 'track'].map(async path => {
  const response = await fetch(new URL(path, origin));
  return { path: path || '/', status: response.status };
}));
const htmlResponse=await fetch(new URL('feedback.html',origin));
const html=await htmlResponse.text(), localHtml=await readFile(new URL('feedback.html',root),'utf8');
const close=localHtml.indexOf('</body>'), before=localHtml.slice(0,close), after=localHtml.slice(close);
const appended=html.startsWith(before)&&html.endsWith(after)?html.slice(before.length,html.length-after.length):null;
const feedbackHtml={status:htmlResponse.status,appSourceMatches:appended!==null&&(appended===''||(appended.startsWith('<script>(function(){function c()')&&appended.includes('/cdn-cgi/challenge-platform/')&&appended.endsWith('</script>'))),cdnScriptAppended:!!appended};
const result = { checkedAt: new Date().toISOString(), version, origin, assets, pages,
  feedbackHtml, passed: assets.every(x => x.status === 200 && x.matchesLocal) && pages.every(x => x.status === 200) && feedbackHtml.status===200 && feedbackHtml.appSourceMatches };
await writeFile(new URL('public-check.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;
