// Decorative, fictional neighbourhood geometry. Only business/zone associations
// come from data.js; these world coordinates never replace the 2D access data.
export const zoneLocations = Object.freeze([
  { id: 'Z01', x: 125, y: 360, z: 70 },
  { id: 'Z02', x: 345, y: 360, z: 70 },
  { id: 'Z03', x: 560, y: 360, z: 70 },
  { id: 'Z04', x: 600, y: 128, z: 70 },
  { id: 'Z05', x: 300, y: 120, z: 70 }
]);

const SHOPS = [
  { id: 'B01', zoneId: 'Z01', x: 82, y: 299, w: 54, d: 40, h: 38, roof: 'gable', awning: 'terracotta' },
  { id: 'B02', zoneId: 'Z01', x: 152, y: 299, w: 46, d: 40, h: 48, roof: 'gable', awning: 'blue' },
  { id: 'B03', zoneId: 'Z02', x: 291, y: 300, w: 55, d: 40, h: 40, roof: 'gable', awning: 'ochre' },
  { id: 'B04', zoneId: 'Z02', x: 365, y: 300, w: 55, d: 40, h: 50, roof: 'flat', awning: 'teal' },
  { id: 'B05', zoneId: 'Z03', x: 548, y: 300, w: 70, d: 40, h: 40, roof: 'gable', awning: 'blue' },
  { id: 'B06', zoneId: 'Z04', x: 578, y: 64, w: 62, d: 40, h: 36, roof: 'gable', awning: 'terracotta' },
  { id: 'B07', zoneId: 'Z04', x: 699, y: 64, w: 58, d: 40, h: 42, roof: 'gable', awning: 'teal' },
  { id: 'B08', zoneId: 'Z05', x: 302, y: 64, w: 70, d: 40, h: 36, roof: 'gable', awning: 'ochre' }
];

// The doorway is centred on each shop's south-facing facade, under its canopy.
export const shopLocations = Object.freeze(SHOPS.map(shop => Object.freeze({
  id: shop.id, zoneId: shop.zoneId, x: shop.x, y: shop.y + shop.d / 2 + 10, z: 30
})));

const HOMES = [
  { zoneId: 'Z01', x: 82, y: 203, w: 54, d: 52, h: 50, roof: 'gable' },
  { zoneId: 'Z01', x: 156, y: 205, w: 43, d: 48, h: 72, roof: 'flat' },
  { zoneId: 'Z01', x: 82, y: 65, w: 54, d: 40, h: 56, roof: 'gable' },
  { zoneId: 'Z01', x: 156, y: 65, w: 45, d: 40, h: 45, roof: 'gable' },
  { zoneId: 'Z02', x: 292, y: 200, w: 56, d: 52, h: 68, roof: 'flat' },
  { zoneId: 'Z02', x: 365, y: 198, w: 48, d: 48, h: 52, roof: 'gable' },
  { zoneId: 'Z02', x: 434, y: 204, w: 48, d: 56, h: 84, roof: 'flat' },
  { zoneId: 'Z03', x: 532, y: 209, w: 62, d: 50, h: 56, roof: 'gable' },
  { zoneId: 'Z03', x: 589, y: 211, w: 34, d: 52, h: 74, roof: 'flat' },
  { zoneId: 'Z03', x: 546, y: 419, w: 72, d: 44, h: 48, roof: 'gable' },
  { zoneId: 'Z04', x: 701, y: 203, w: 44, d: 50, h: 57, roof: 'gable', rotation: 90 },
  { zoneId: 'Z05', x: 433, y: 64, w: 64, d: 40, h: 61, roof: 'gable' }
];

function plane(className, x, y, width, depth, z = 24, extra = '') {
  return `<i class="nh-plane ${className}" style="left:${x}px;top:${y}px;width:${width}px;height:${depth}px;transform:translateZ(${z}px)" ${extra}></i>`;
}

function cuboid(className, x, y, width, depth, height, z = 0, fronts = {}) {
  return `<div class="nh-cuboid ${className}" style="left:${x}px;top:${y}px;--nh-width:${width}px;--nh-depth:${depth}px;--nh-height:${height}px;transform:translateZ(${z}px)"><i class="nh-face nh-top"></i><div class="nh-face nh-front">${fronts.front ?? ''}</div><div class="nh-face nh-back">${fronts.back ?? ''}</div><div class="nh-face nh-left">${fronts.side ?? ''}</div><div class="nh-face nh-right">${fronts.side ?? ''}</div></div>`;
}

function windows(width, height, shop = false) {
  const columns = Math.max(1, Math.floor((width - 10) / 17));
  const rows = Math.max(1, Math.floor((height - 14) / 22));
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    if (shop && row === rows - 1) return '';
    const left = (width - columns * 10) / (columns + 1) * (column + 1) + column * 10;
    return `<i class="nh-window" style="left:${left.toFixed(2)}px;top:${9 + row * 22}px"></i>`;
  }).join('')).join('');
}

function roof(building) {
  const { w, d, h } = building;
  if (building.roof === 'flat') return cuboid('nh-flat-roof', -w / 2 - 3, -d / 2 - 3, w + 6, d + 6, 5, 28 + h) + cuboid('nh-roof-service', w / 2 - 18, -d / 2 + 7, 11, 13, 7, 33 + h);
  const rise = 14, half = d / 2 + 3;
  const slope = Math.atan2(rise, half) * 180 / Math.PI;
  const length = Math.hypot(half, rise);
  return `<div class="nh-pitched-roof" style="--roof-width:${w + 6}px;--roof-length:${length}px">
    <i class="nh-roof-plane nh-roof-north" style="left:${-w / 2 - 3}px;top:${-half}px;transform:translateZ(${28 + h}px) rotateX(${slope}deg)"></i>
    <i class="nh-roof-plane nh-roof-south" style="left:${-w / 2 - 3}px;top:${half}px;transform:translateZ(${28 + h}px) rotateX(${180 - slope}deg)"></i>
    ${[-w / 2, w / 2].map(x => `<i class="nh-roof-gable" style="left:${x}px;top:${-d / 2}px;width:${d}px;height:${rise}px;transform:translateZ(${28 + h}px) rotateY(90deg) rotateZ(90deg)"></i>`).join('')}
  </div>`;
}

function buildingGeometry(building, business, esc) {
  const { w, d, h, x, y } = building;
  const shop = Boolean(business);
  const door = `<i class="nh-door" style="left:${w / 2 - 6}px"></i>`;
  const shopfront = shop ? `<i class="nh-shop-window nh-shop-window-left"></i><i class="nh-shop-window nh-shop-window-right"></i><strong class="nh-shop-sign" style="top:${h - 36}px">${esc(business.id)}</strong>` : '';
  const front = windows(w, h, shop) + door + shopfront;
  const canopy = shop ? `<div class="nh-canopy awning-${building.awning}" style="left:${-w / 2 - 2}px;top:${d / 2}px;--canopy-width:${w + 4}px"><i class="nh-canopy-top"></i><i class="nh-canopy-edge"></i></div>${cuboid('nh-canopy-post', -w / 2, d / 2 + 11, 2, 2, 22, 28)}${cuboid('nh-canopy-post', w / 2 - 2, d / 2 + 11, 2, 2, 22, 28)}` : '';
  const roofHeight = 28 + h + (building.roof === 'flat' ? 5 : 14);
  const rooftopCode = shop ? `${cuboid('nh-sign-post', -1, -1, 2, 2, 9, roofHeight)}<strong class="nh-roof-business-code" style="transform:translateX(-50%) translateZ(${roofHeight + 30}px) rotateX(-90deg)">${esc(business.id)}</strong>` : '';
  return `<div class="nh-building ${shop ? 'nh-shop' : 'nh-home'}" style="left:${x}px;top:${y}px;transform:rotateZ(${building.rotation ?? 0}deg)" ${shop ? `data-neighbourhood-business="${esc(business.id)}" data-business-name="${esc(business.name)}"` : ''}>
    ${plane('nh-footprint', -w / 2 - 5, -d / 2 - 5, w + 10, d + (shop ? 23 : 10), 26)}
    ${cuboid('nh-building-body', -w / 2, -d / 2, w, d, h, 28, { front, back: windows(w, h), side: windows(d, h) })}${roof(building)}${canopy}${rooftopCode}
  </div>`;
}

function streetGeometry() {
  let result = '';
  for (const y of [120, 360]) result += plane('nh-pavement', 30, y - 29, 708, 58, 25) + plane('nh-road', 30, y - 18, 708, 36, 25.5);
  for (const x of [220, 640]) result += plane('nh-pavement', x - 29, 30, 58, 420, 25) + plane('nh-road', x - 18, 30, 36, 420, 25.5);
  // Intersection road surfaces cover the overlapping sidewalk strips.
  for (const x of [220, 640]) for (const y of [120, 360]) result += plane('nh-road', x - 29, y - 18, 58, 36, 25.6) + plane('nh-road', x - 18, y - 29, 36, 58, 25.7);
  for (const y of [120, 360]) for (let x = 48; x < 720; x += 29) if (Math.abs(x - 220) > 34 && Math.abs(x - 640) > 34) result += plane('nh-lane-dash', x, y - .8, 12, 1.6, 26);
  for (const x of [220, 640]) for (let y = 47; y < 440; y += 29) if (Math.abs(y - 120) > 36 && Math.abs(y - 360) > 36) result += plane('nh-lane-dash', x - .8, y, 1.6, 12, 26);
  for (const x of [178, 248, 598, 670]) for (const y of [120, 360]) for (let stripe = 0; stripe < 6; stripe++) result += plane('nh-crossing-stripe', x, y - 16 + stripe * 6, 13, 3, 26.2);
  for (const x of [220, 640]) for (const y of [159, 316]) for (let stripe = 0; stripe < 6; stripe++) result += plane('nh-crossing-stripe', x - 16 + stripe * 6, y, 3, 13, 26.2);
  return result;
}

function tree(x, y, size = 22) {
  return `<div class="nh-tree" style="left:${x}px;top:${y}px">${cuboid('nh-tree-trunk', -2, -2, 4, 4, 17, 26)}${cuboid('nh-tree-crown nh-tree-crown-lower', -size / 2, -size / 2, size, size, 15, 38)}${cuboid('nh-tree-crown nh-tree-crown-upper', -size * .35, -size * .35, size * .7, size * .7, 12, 53)}</div>`;
}

function landscapeGeometry() {
  const trees = [[62, 416, 22], [114, 418, 26], [164, 414, 21], [473, 281, 25], [501, 299, 20], [687, 287, 23], [714, 313, 20], [724, 155, 18], [724, 243, 19], [724, 412, 23], [55, 252, 20], [181, 259, 18], [483, 68, 17]];
  return `${plane('nh-water', 748, 20, 52, 440, 23)}${plane('nh-quay', 733, 20, 15, 440, 25)}
    ${[52, 91, 148, 194, 242, 291, 340, 393, 433].map((y, index) => plane('nh-water-ripple', 759 + index % 3 * 4, y, 18 + index % 2 * 9, 1.5, 23.2)).join('')}
    ${plane('nh-green', 45, 398, 145, 45, 25)}${plane('nh-green', 457, 264, 62, 66, 25)}${plane('nh-green', 679, 270, 48, 62, 25)}
    ${plane('nh-garden-path', 457, 287, 62, 7, 25.5)}${plane('nh-garden-path', 83, 398, 7, 45, 25.5)}
    ${cuboid('nh-pier', 733, 247, 57, 15, 4, 25)}${cuboid('nh-pier-post', 783, 246, 3, 3, 18, 23)}${cuboid('nh-pier-post', 783, 260, 3, 3, 18, 23)}
    ${trees.map(([x, y, size]) => tree(x, y, size)).join('')}
    ${cuboid('nh-bench', 463, 315, 21, 7, 5, 29)}${cuboid('nh-bench', 708, 397, 7, 21, 5, 29)}
  `;
}

export function neighbourhoodGeometry({ zones, businesses, selected, esc, t }) {
  // Labels are supplied by the accessible camera/selection UI, not these faces.
  void t;
  return `<div class="map-neighbourhood" aria-hidden="true">
    ${cuboid('nh-foundation', 20, 20, 780, 440, 16, 6)}${streetGeometry()}${landscapeGeometry()}
    ${zones.map(zone => `<div class="neighbourhood-zone ${zone.id === selected ? 'is-selected' : ''}" data-neighbourhood-zone="${esc(zone.id)}">
      ${HOMES.filter(building => building.zoneId === zone.id).map(building => buildingGeometry(building, null, esc)).join('')}
      ${businesses.filter(business => business.zoneId === zone.id).map(business => { const building = SHOPS.find(shop => shop.id === business.id && shop.zoneId === business.zoneId); return building ? buildingGeometry(building, business, esc) : ''; }).join('')}
    </div>`).join('')}
  </div>`;
}
