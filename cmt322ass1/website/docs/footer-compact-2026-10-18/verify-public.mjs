import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = 'https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/';
const root = new URL('../../', import.meta.url);
const version = Number(process.argv[2]);
if (!Number.isInteger(version) || version < 1) throw new Error('Pass the actual saved version number.');
const paths = ['common', 'source-controls', 'legacy-data', 'feedback', 'track', 'announcements', 'directory', 'home', 'home-motion', 'common-strings', 'course-strings', 'feedback-strings', 'info-strings', 'stakeholder-content', 'demo-impact-data', 'course-panel', 'route-page', 'route-geographic', 'route-strings'].map(name => `assets/js/${name}.js`).concat(['styles', 'information-reference', 'feedback', 'info', 'route-explorer'].map(name => `assets/css/${name}.css`));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const assets = await Promise.all(paths.map(async path => {
  const [response, local] = await Promise.all([fetch(new URL(path, origin)), readFile(new URL(path, root))]);
  const remote = Buffer.from(await response.arrayBuffer());
  return { path, status: response.status, sha256: sha(remote), matchesLocal: sha(local) === sha(remote) };
}));
const pages = await Promise.all(['', 'announcements', 'map', 'directory', 'feedback', 'track'].map(async path => {
  const response = await fetch(new URL(path, origin));
  return { path: path || '/', status: response.status };
}));
const result = { checkedAt: new Date().toISOString(), version, origin, assets, pages,
  passed: assets.every(x => x.status === 200 && x.matchesLocal) && pages.every(x => x.status === 200) };
await writeFile(new URL('public-check.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;
