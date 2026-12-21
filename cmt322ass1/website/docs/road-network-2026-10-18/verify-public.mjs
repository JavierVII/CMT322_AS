import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const origin='https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/';
const root=new URL('../../',import.meta.url);
const paths=['assets/js/demo-impact-data.js','assets/js/demo-road-network.js','assets/js/course-strings.js','assets/js/course-panel.js','assets/js/route-page.js','assets/js/route-geographic.js','assets/css/route-explorer.css','assets/data/course-road-network.geojson'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=await Promise.all(paths.map(async path=>{
  const [response,local]=await Promise.all([fetch(new URL(path,origin)),readFile(new URL(path,root))]);
  const remote=Buffer.from(await response.arrayBuffer());
  return {path,status:response.status,sha256:sha(remote),matchesLocal:sha(local)===sha(remote)};
}));
const pages=await Promise.all(['','announcements','map','directory','feedback','track'].map(async path=>{const response=await fetch(new URL(path,origin));return {path:path||'/',status:response.status};}));
const result={checkedAt:new Date().toISOString(),version:9,origin,assets,pages,passed:assets.every(x=>x.status===200&&x.matchesLocal)&&pages.every(x=>x.status===200)};
await writeFile(new URL('public-check.json',import.meta.url),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exitCode=1;
