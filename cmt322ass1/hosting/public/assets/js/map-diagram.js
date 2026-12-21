// Area-index diagram using the reference site's line, node and nearby-place language.
// The connecting line is an index, not a road or transit alignment. Actual impact
// geometry and the three layer controls belong to the selected-area detail SVG.
const desktop = {
  width: 1280, height: 650,
  path: 'M170 490H1030C1074.183 490 1110 454.183 1110 410V290C1110 245.817 1074.183 210 1030 210H360',
  points: [
    { x: 170, y: 490, label: [50, 539, 270, 94], merchants: [100, 355, 270] },
    { x: 500, y: 490, label: [365, 539, 270, 94], merchants: [435, 355, 270] },
    { x: 925, y: 490, label: [790, 539, 270, 94], merchants: [830, 365, 280] },
    { x: 1020, y: 210, label: [885, 103, 270, 94], merchants: [950, 285, 280] },
    { x: 360, y: 210, label: [225, 103, 270, 94], merchants: [285, 295, 310] }
  ]
};

const portrait = {
  width: 369, height: 1050,
  path: 'M62 100V880',
  points: [100, 295, 490, 685, 880].map(y => ({
    x: 62, y, label: [110, y - 34, 240, 88], merchants: [130, y + 74, 215]
  }))
};

function merchantPin() {
  return '<path class="alignment-merchant-pin" d="M0-9C-4.42-9-8-5.42-8-1C-8 5 0 13 0 13S8 5 8-1C8-5.42 4.42-9 0-9Z" fill="#E92D1F"/><circle cx="0" cy="-1" r="2.8" fill="white"/>';
}

function merchantCallouts(zone, point, businesses, mobile, esc) {
  const linked = businesses.filter(business => business.zoneId === zone.id);
  if (!linked.length) return '';
  const [x, y, width] = point.merchants;
  const rowGap = mobile ? 34 : 30;
  const stemX = x - 20;
  const sourceY = point.y + (y > point.y ? 38 : -38);
  // Route outside the complete label block, never through a business name.
  const elbowY = sourceY > y ? y + (linked.length - 1) * rowGap + 24 : y - 24;
  const lead = `M${point.x} ${sourceY}V${elbowY}H${stemX}V${y}H${x - 10}`;
  return `<g class="alignment-merchants" data-merchant-zone="${esc(zone.id)}">
    <path class="alignment-merchant-leader" d="${lead}" fill="none" stroke="#323232" stroke-width="1.2" stroke-dasharray="3 5"/>
    ${linked.length > 1 ? `<path class="alignment-merchant-leader" d="M${stemX} ${y}V${y + (linked.length - 1) * rowGap}" fill="none" stroke="#323232" stroke-width="1.2" stroke-dasharray="3 5"/>` : ''}
    ${linked.map((business, index) => {
      const rowY = y + index * rowGap;
      return `<g class="alignment-merchant" data-business="${esc(business.id)}">
        ${index ? `<path class="alignment-merchant-leader" d="M${stemX} ${rowY}H${x - 10}" fill="none" stroke="#323232" stroke-width="1.2" stroke-dasharray="3 5"/>` : ''}
        <g transform="translate(${x} ${rowY})" aria-hidden="true">${merchantPin()}</g>
        <foreignObject x="${x + 15}" y="${rowY - 13}" width="${width - 15}" height="${mobile ? 44 : 38}">
          <div xmlns="http://www.w3.org/1999/xhtml" class="alignment-merchant-name" style="font-size:${mobile ? 18 : 16}px;line-height:1.3;overflow-wrap:anywhere;color:#323232;">${esc(business.name)}</div>
        </foreignObject>
      </g>`;
    }).join('')}
  </g>`;
}

export function overviewSvg({ zones, businesses, selected, t, content, esc, layers, mobile = false }) {
  // Keep the shared options contract; local layer visibility is deliberately not
  // projected onto this overview because doing so would change its index meaning.
  void layers;
  const layout = mobile ? portrait : desktop;
  const variant = mobile ? 'mobile' : 'desktop';
  const titleId = `alignment-title-${variant}`;
  const descriptionId = `alignment-description-${variant}`;
  const visibleZones = zones.slice(0, layout.points.length);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="map-canvas alignment-overview alignment-overview--${variant}" id="alignment-map-${variant}" viewBox="0 0 ${layout.width} ${layout.height}" preserveAspectRatio="xMidYMid meet" role="group" aria-labelledby="${titleId}" aria-describedby="${descriptionId}" data-diagram="area-index">
    <title id="${titleId}">${esc(t('map.canvasLabel'))}</title>
    <desc id="${descriptionId}">${esc(t('map.warning'))} ${esc(t('map.chooseHelp'))}</desc>
    <g class="alignment-lines" aria-hidden="true" fill="none" stroke-width="${mobile ? 6 : 10}">
      <path class="alignment-base" pathLength="1" d="${layout.path}" stroke="#E8E8E8"/>
      <path class="alignment-gray" pathLength="1" d="${layout.path}" stroke="#AFAFAF"/>
      <path class="alignment-blue" pathLength="1" d="${layout.path}" stroke="#0071A1"/>
    </g>
    ${visibleZones.map((zone, index) => merchantCallouts(zone, layout.points[index], businesses, mobile, esc)).join('')}
    <g class="alignment-zones">
      ${visibleZones.map((zone, index) => {
        const point = layout.points[index];
        const [labelX, labelY, labelWidth, labelHeight] = point.label;
        const active = zone.id === selected;
        const name = content(zone.name);
        return `<g class="zone-marker alignment-zone" id="marker-${variant}-${esc(zone.id)}" role="button" tabindex="0" aria-pressed="${active}" aria-label="${esc(t('map.select', { name }))}" aria-controls="zone-details" data-zone="${esc(zone.id)}" data-status="${esc(zone.status)}" data-variant="${variant}">
          <g transform="translate(${point.x} ${point.y})">
            <circle class="marker-target" r="${mobile ? 30 : 44}" fill="transparent"/>
            <circle class="marker-bg" r="${mobile ? 22 : 23}" fill="white" stroke="#AFAFAF" stroke-width="${mobile ? 4 : 6}"/>
            <circle class="marker-ring alignment-selected-ring" r="${mobile ? 27 : 31}" fill="none" stroke="#FFEA63" stroke-width="${mobile ? 7 : 10}" opacity="${active ? 1 : 0}"/>
            <text class="alignment-zone-code" y="6" text-anchor="middle" font-size="18" font-weight="600" fill="${active ? '#0071A1' : '#777777'}" pointer-events="none">${esc(zone.id)}</text>
          </g>
          <foreignObject class="alignment-zone-label" x="${labelX}" y="${labelY}" width="${labelWidth}" height="${labelHeight}">
            <div xmlns="http://www.w3.org/1999/xhtml" class="alignment-zone-label-inner" style="font-size:${mobile ? 18 : 22}px;line-height:1.3;text-align:${mobile ? 'left' : 'center'};overflow-wrap:anywhere;">
              <strong class="alignment-zone-name" style="display:block;">${esc(name)}</strong>
              <span class="alignment-zone-status" style="display:block;font-size:${mobile ? 18 : 16}px;margin-top:7px;">${esc(t('status.' + zone.status))}</span>
            </div>
          </foreignObject>
        </g>`;
      }).join('')}
    </g>
  </svg>`;
}
