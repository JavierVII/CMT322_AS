import { demoDataNotice } from './demo-impact-data.js';
import { trustedScenarioFields } from './scenario-contract.js';
import { strings } from './common-strings.js';

// Shared by runtime slides and the reproducible static poster generator.
const labels = {
  en: { map: 'Route illustration', closed: 'Closure', detour: 'Diversion', walk: 'Walking', read: 'Read announcement', hours: 'Daily' },
  ms: { map: 'Ilustrasi laluan', closed: 'Penutupan', detour: 'Lencongan', walk: 'Pejalan kaki', read: 'Baca pengumuman', hours: 'Setiap hari' },
  'zh-Hans': { map: '路线示意', closed: '封闭路段', detour: '车辆绕行', walk: '行人通道', read: '阅读公告', hours: '每日' },
  'zh-Hant': { map: '路線示意', closed: '封閉路段', detour: '車輛繞行', walk: '行人通道', read: '閱讀公告', hours: '每日' }
};
const colors = { deep: '#1b4355', blue: '#285e75', yellow: '#ffe16b', paper: '#eef3f1', road: '#ffffff', outline: '#c7d2cf', building: '#dde5e0', red: '#ba5144', amber: '#d39730', teal: '#248a8e', ink: '#244b5b' };
const escape = value => String(value).toWellFormed().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const local = (value, lang) => typeof value === 'string' ? value : value?.[lang] ?? value?.en ?? '';
const f = value => Number(value.toFixed(2));

// Conservative, deterministic widths; textLength also enforces each measured
// line's bounds if a visitor's installed fallback font has different metrics.
function units(value) {
  return [...value].reduce((sum, character) => sum + (
    /\p{Script=Han}|[，。；：、]/u.test(character) ? 1.05 :
    /[MW@%]/.test(character) ? .95 : /[ilIjtfr.,:;!'|]/.test(character) ? .34 :
    /\s/.test(character) ? .3 : /[A-Z0-9]/.test(character) ? .69 : .6
  ), 0);
}
function wrap(value, size, width) {
  const words = String(value).replace(/\s+/g, ' ').match(/[\p{Script=Han}，。；：、]|[^\p{Script=Han}\s，。；：、]+|\s+/gu) ?? [];
  const lines = [];
  let line = '';
  for (const word of words) {
    if (units(word) * size > width) {
      if (line.trim()) { lines.push(line.trim()); line = ''; }
      for (const character of word) {
        if (line && units(line + character) * size > width) { lines.push(line); line = ''; }
        line += character;
      }
      continue;
    }
    const candidate = line + word;
    if (line.trim() && units(candidate.trim()) * size > width) {
      lines.push(line.trim()); line = word.trimStart();
    } else line = candidate;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}
function fitHeading(value, width, maxLines, maximum, minimum) {
  for (let size = maximum; size >= minimum; size -= 2) {
    const lines = wrap(value, size, width);
    if (lines.length <= maxLines && lines.every(line => units(line) * size <= width)) return { size, lines, truncated: false };
  }
  // Full titles remain in the image alt/title and announcement detail. Very
  // long legal headlines use a readable excerpt instead of breaking the page.
  const lines = wrap(value, minimum, width).slice(0, maxLines);
  let last = [...(lines.at(-1) || '')];
  while (last.length && units(last.join('') + '…') * minimum > width) last.pop();
  lines[lines.length - 1] = last.join('') + '…';
  return { size: minimum, lines, truncated: true };
}
function text(value, x, y, size, fill, weight = 400, maxWidth = null, extra = '') {
  const width = units(value) * size;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${maxWidth ? ` textLength="${f(Math.min(width, maxWidth))}" lengthAdjust="spacingAndGlyphs"` : ''}${extra}>${escape(value)}</text>`;
}
function multiText(lines, x, y, size, leading, fill, width) {
  return lines.map((line, index) => text(line, x, y + index * leading, size, fill, 700, width)).join('');
}
function pathFromCoordinates(coordinates, project, close = false) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) throw new Error('Missing source coordinates');
  return coordinates.map((coordinate, index) => `${index ? 'L' : 'M'}${project(coordinate).join(' ')}`).join(' ') + (close ? ' Z' : '');
}
function pathGeometry(geometry, project) {
  if (geometry.type === 'LineString') return pathFromCoordinates(geometry.coordinates, project);
  if (geometry.type === 'MultiLineString') return geometry.coordinates.map(line => pathFromCoordinates(line, project)).join(' ');
  if (geometry.type === 'Polygon') return geometry.coordinates.map(ring => pathFromCoordinates(ring, project, true)).join(' ');
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flatMap(polygon => polygon.map(ring => pathFromCoordinates(ring, project, true))).join(' ');
  throw new Error(`Unsupported saved geometry ${geometry.type}`);
}
function mapArt(scenario, box, id) {
  const network = scenario.roadNetwork;
  const routes = [network.detour.geometry, network.pedestrian.geometry, network.closedSegment.geometry];
  const coordinates = routes.flatMap(geometry => geometry.coordinates);
  const centreLat = coordinates.reduce((sum, point) => sum + point[1], 0) / coordinates.length;
  const longitudeScale = Math.cos(centreLat * Math.PI / 180);
  const xs = coordinates.map(point => point[0] * longitudeScale), ys = coordinates.map(point => point[1]);
  const bounds = { west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) };
  const scale = Math.min(box.width * .78 / (bounds.east - bounds.west), box.height * .78 / (bounds.north - bounds.south));
  const project = ([longitude, latitude]) => [f(box.x + box.width / 2 + (longitude * longitudeScale - (bounds.west + bounds.east) / 2) * scale), f(box.y + box.height / 2 - (latitude - (bounds.north + bounds.south) / 2) * scale)];
  const features = network.localContext.features;
  const roads = features.filter(feature => ['LineString', 'MultiLineString'].includes(feature.geometry.type));
  const buildings = features.filter(feature => ['Polygon', 'MultiPolygon'].includes(feature.geometry.type));
  const base = buildings.map(feature => `<path d="${pathGeometry(feature.geometry, project)}" fill="${colors.building}" stroke="#d4ded8" stroke-width="1.3"/>`).join('');
  const roadsOutline = roads.map(feature => `<path d="${pathGeometry(feature.geometry, project)}" stroke="${colors.outline}" stroke-width="${['primary', 'secondary', 'tertiary'].includes(feature.properties.highway) ? 16 : 10}"/>`).join('');
  const roadsFill = roads.map(feature => `<path d="${pathGeometry(feature.geometry, project)}" stroke="${colors.road}" stroke-width="${['primary', 'secondary', 'tertiary'].includes(feature.properties.highway) ? 12 : 7}"/>`).join('');
  const stroke = (geometry, color, width, extras = '') => `<path d="${pathGeometry(geometry, project)}" fill="none" stroke="${color}" stroke-width="${width}" ${extras}/>`;
  return `<defs><clipPath id="map-${id}"><rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="18"/></clipPath></defs><g clip-path="url(#map-${id})"><rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${colors.paper}"/>${base}<g fill="none" stroke-linecap="round" stroke-linejoin="round">${roadsOutline}${roadsFill}${stroke(network.detour.geometry, '#fffaf0', 13)}${stroke(network.detour.geometry, colors.amber, 8)}${stroke(network.pedestrian.geometry, '#ffffff', 10)}${stroke(network.pedestrian.geometry, colors.teal, 5, 'stroke-dasharray="3 8"')}${stroke(network.closedSegment.geometry, '#fff8ef', 15)}${stroke(network.closedSegment.geometry, colors.red, 9)}</g></g>`;
}
function legend(lang, x, y, size, itemWidth) {
  const copy = labels[lang];
  return [[copy.closed, colors.red], [copy.detour, colors.amber], [copy.walk, colors.teal]].map(([label, color], index) => `<path d="M${x + itemWidth * index} ${y - 7}h23" stroke="${color}" stroke-width="5" stroke-linecap="round"/>${text(label, x + itemWidth * index + 34, y, size, colors.ink, 400, itemWidth - 35)}`).join('');
}
function arrow(x, y) {
  return `<circle cx="${x}" cy="${y}" r="25" fill="${colors.yellow}"/><path d="M${x - 10} ${y}h20m-8-8 8 8-8 8" fill="none" stroke="${colors.deep}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
}
export function renderAnnouncementPoster(notice, lang = 'en', mobile = false, index = 0, total = 3) {
  if (!labels[lang]) lang = 'en';
  // Poster dates and wording belong to the notice; only immutable map evidence
  // comes from its scenario. Editing a scenario must not rewrite an announcement.
  const reference = trustedScenarioFields(notice.scenarioId);
  const scenario = reference?.stationId === notice.stationId ? reference : null;
  if (!scenario) throw new Error(`No source scenario: ${notice.id}`);
  const copy = labels[lang], width = mobile ? 800 : 1400, height = mobile ? 1000 : 825;
  const title = local(notice.title, lang), dates = `${notice.impactStartAt} – ${notice.impactEndAt}`;
  const heading = fitHeading(title, mobile ? 680 : 625, 3, mobile ? 60 : 58, 42);
  const titleY = mobile ? 314 : 291, titleLeading = mobile ? 68 : 62;
  const titleBottom = titleY + (heading.lines.length - 1) * titleLeading;
  const category = strings[lang][`category.${notice.category}`];
  const categorySize = mobile ? 29 : 25;
  const stationText = `${notice.stationId} · ${local(notice.locationText, lang)}`;
  const clip = mobile
    ? '<rect width="800" height="1000" rx="42"/>'
    : '<path d="M48 0H1352Q1400 0 1400 48V777Q1400 825 1352 825H790Q740 825 740 775V598Q740 545 687 545H48Q0 545 0 497V48Q0 0 48 0Z"/>';
  const meta = { announcementId: notice.id, locale: lang, sourceType: notice.sourceType, publishAt: notice.publishAt, stationId: notice.stationId, scenarioId: scenario.id, width, height, source: scenario.roadNetwork.source, realWorksVerified: false, navigationSuitable: false };
  const map = mobile ? { x: 48, y: 650, width: 704, height: 180 } : { x: 792, y: 237, width: 554, height: 368 };
  let art = `<rect width="${width}" height="${height}" fill="${colors.deep}"/>`;
  if (mobile) {
    art += `<path d="M0 632H800V1000H0Z" fill="${colors.paper}"/><path d="M48 199h49" stroke="${colors.yellow}" stroke-width="5"/>`;
    art += text(category, 48, 246, categorySize, colors.yellow, 700, 650);
    art += multiText(heading.lines, 48, titleY, heading.size, titleLeading, '#ffffff', 680);
    art += text(stationText, 48, 510, 40, '#c8dbe2', 400, 680);
    art += text(dates, 48, 560, 40, '#ffffff', 700, 680);
    art += text(`${copy.hours} ${local(notice.dailyWindow, lang)}`, 48, 608, 38, '#c8dbe2', 400, 680);
    art += mapArt(scenario, map, `${notice.id}-${lang}-mobile`);
    art += legend(lang, 50, 872, 29, 234);
    art += text(copy.map, 48, 910, 23, '#5c7079', 400, 300);
    art += text('© OpenStreetMap contributors', 415, 910, 20, '#5c7079', 400, 340);
    art += `<path d="M48 930H752" stroke="#c9d8d8"/>`;
    art += text(copy.read, 48, 974, 34, colors.ink, 700, 620) + arrow(723, 963);
  } else {
    art += '<path d="M762 0H1400V825H740V598Q740 562 719 550L762 0Z" fill="#eef3f1"/>';
    art += `<path d="M60 185h49" stroke="${colors.yellow}" stroke-width="5"/>`;
    art += text(category, 60, 232, categorySize, colors.yellow, 700, 625);
    art += multiText(heading.lines, 60, titleY, heading.size, titleLeading, '#ffffff', 625);
    art += text(stationText, 60, 462, 29, '#c8dbe2', 400, 625);
    art += text(dates, 60, 506, 28, '#ffffff', 700, 625);
    art += text(local(notice.dailyWindow, lang), 506, 506, 23, '#c8dbe2', 400, 200);
    art += text(copy.map, 792, 212, 22, '#5c7079', 400, 390);
    art += text(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, 1255, 212, 23, '#5c7079', 400, 91);
    art += mapArt(scenario, map, `${notice.id}-${lang}`);
    art += legend(lang, 795, 640, 19, 184);
    art += text('© OpenStreetMap contributors', 792, 676, 18, '#5c7079', 400, 550);
    art += `<path d="M792 698H1346" stroke="#c9d8d8"/>`;
    art += text(copy.read, 792, 752, 27, colors.ink, 700, 465) + arrow(1319, 742);
  }
  const filename = `${notice.id}-${lang}${mobile ? '-mobile' : ''}.svg`;
  const metrics = { filename, width, height, headingLines: heading.lines.length, headingSize: heading.size, headingBottom: titleBottom, headingTruncated: heading.truncated, stationBaseline: mobile ? 510 : 462, dateBaseline: mobile ? 560 : 506 };
  return { filename, metrics, svg: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description" lang="${lang}"><title id="title">${escape(title)}</title><desc id="description">${escape(`${stationText}. ${local(notice.sourceWindow, lang)}. ${local(demoDataNotice, lang)}`)}</desc><metadata>${escape(JSON.stringify(meta))}</metadata><defs><clipPath id="poster">${clip}</clipPath></defs><g clip-path="url(#poster)" font-family="Arial, Microsoft YaHei, Microsoft JhengHei, sans-serif">${art}</g></svg>\n` };
}
