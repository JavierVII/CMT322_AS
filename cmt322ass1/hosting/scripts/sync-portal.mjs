import { cp, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
const source = path.resolve(process.argv[2] || '../website');
await mkdir('public/assets', { recursive: true });
await mkdir('site-pages', { recursive: true });
await cp(path.join(source, 'assets'), 'public/assets', { recursive: true });
await mkdir('assets/js', { recursive: true });
for (const name of ['locations.js', 'route-data.js', 'legacy-data.js', 'feedback-store.js', 'demo-impact-data.js', 'demo-road-network.js', 'route-geography.js', 'scenario-contract.js', 'business-contract.js']) {
  await cp(path.join(source, 'assets/js', name), path.join('assets/js', name));
}
for (const name of await readdir(source)) {
  if (/\.html$/.test(name)) await cp(path.join(source, name), path.join('site-pages', name));
}
try { await cp(path.join(source, 'server'), 'server', { recursive: true }); } catch (error) { if (error.code !== 'ENOENT') throw error; }
console.log('Portal HTML, assets and server modules synchronized.');
