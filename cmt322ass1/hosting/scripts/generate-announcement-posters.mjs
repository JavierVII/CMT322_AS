import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { demoAnnouncements } from '../public/assets/js/demo-impact-data.js';
import { renderAnnouncementPoster } from '../public/assets/js/announcement-poster.js';

// This same renderer builds updated public posters from the server snapshot.
// Map paths always come from the saved OSM network for the linked station.
const output = fileURLToPath(new URL('../public/assets/images/announcement-posters/', import.meta.url));
const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const latest = [...demoAnnouncements].sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt) || a.id.localeCompare(b.id)).slice(0, 3);
const manifest = [];
await mkdir(output, { recursive: true });
for (const [index, notice] of latest.entries()) for (const lang of locales) for (const mobile of [false, true]) {
  const { filename, svg, metrics } = renderAnnouncementPoster(notice, lang, mobile, index, latest.length);
  await writeFile(output + '/' + filename, svg);
  manifest.push(metrics);
}
console.log(JSON.stringify({ output, generated: manifest.length, files: manifest }, null, 2));
