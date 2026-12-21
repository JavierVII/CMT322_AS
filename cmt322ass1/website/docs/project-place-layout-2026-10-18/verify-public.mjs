import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = 'https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/';
const root = new URL('../../', import.meta.url);
const version = Number(process.argv[2]);
if (!Number.isInteger(version) || version < 1) throw new Error('Pass the actual saved version number.');
const paths = ['project', 'project-content', 'project-explore', 'project-explore-content', 'route-data', 'route-diagram'].map(name => `assets/js/${name}.js`).concat(['assets/css/project.css'], ['project-airport.jpg','project-fiz.jpg','project-usm-campus.png','project-george-town.jpg','project-penang-sentral.jpg'].map(name=>`assets/images/${name}`));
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
const result = { checkedAt: new Date().toISOString(), version, origin, assets, pages,
  passed: assets.every(x => x.status === 200 && x.matchesLocal) && pages.every(x => x.status === 200) };
await writeFile(new URL('public-check.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;
