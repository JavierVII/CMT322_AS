import { neighbourhoodGeometry, zoneLocations } from './map-neighbourhood.js';

// A schematic neighbourhood, not a geographic or engineering model.
// All geometry is local CSS; camera updates occur only on input or resize.
const WORLD = { width: 820, height: 480, perspective: 1100 };
const INITIAL = { yaw: -14, pitch: 48 };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function project(x, y, z, scale, yaw, pitch) {
  const cx = (x - WORLD.width / 2) * scale, cy = (y - WORLD.height / 2) * scale;
  const rx = cx * Math.cos(yaw) - cy * Math.sin(yaw);
  const ry = cx * Math.sin(yaw) + cy * Math.cos(yaw);
  const py = ry * Math.cos(pitch) - z * scale * Math.sin(pitch);
  const pz = ry * Math.sin(pitch) + z * scale * Math.cos(pitch);
  const perspective = WORLD.perspective / (WORLD.perspective - pz);
  return { x: rx * perspective, y: py * perspective, depth: pz };
}

// Fit the full height envelope as the camera turns, including roof signs.
// A fixed scale allowed the near edge to enter the controls at shallow angles.
const ENVELOPE = [20,800].flatMap(x=>[20,460].flatMap(y=>[6,145].map(z=>({x,y,z}))));
function fittedScale(width, height, yaw, pitch) {
  let low = 0, high = Math.min((width - (width < 768 ? 32 : 46)) / (width < 768 ? 860 : 920), 1.45);
  for (let i = 0; i < 16; i++) {
    const scale = (low + high) / 2;
    const fits = ENVELOPE.every(point=>{const p=project(point.x,point.y,point.z,scale,yaw,pitch); return Math.abs(p.x)<width/2-16 && Math.abs(p.y)<height/2-20;});
    if (fits) low = scale; else high = scale;
  }
  return low;
}

const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

export function threeOverview({ zones, businesses, selected, t, content, esc }) {
  return `<div class="map-three" id="map-three">
    <p class="map-three-intro">${esc(t('map.threeIntro'))}</p>
    <div class="map-three-stage" id="map-three-stage" tabindex="0" role="group" aria-label="${esc(t('map.threeCanvas'))}" aria-describedby="map-three-help">
      <div class="map-three-world" aria-hidden="true">${neighbourhoodGeometry({zones,businesses,selected,t,esc})}</div>
      <div class="map-three-markers">${zones.map((zone, index) => `<button type="button" class="map-three-marker" id="marker-three-${esc(zone.id)}" data-zone="${esc(zone.id)}" data-point="${index}" aria-pressed="${zone.id === selected}" aria-controls="zone-details" aria-label="${esc(t('map.select').replace('{name}', `${zone.id} · ${content(zone.name)}`))}"><span class="three-marker-code">${esc(zone.id)}</span><span class="three-marker-name">${esc(content(zone.name))}</span></button>`).join('')}</div>
    </div>
    <div class="map-three-tools"><p id="map-three-help">${esc(t('map.threeHelp'))}</p><div class="map-three-camera" role="group" aria-label="${esc(t('map.threeControls'))}">
      ${[['left', 'map.rotateLeft', 'm14 5-7 7 7 7'], ['right', 'map.rotateRight', 'm10 5 7 7-7 7'], ['up', 'map.tiltUp', 'm5 14 7-7 7 7'], ['down', 'map.tiltDown', 'm5 10 7 7 7-7']].map(([direction, label, path]) => `<button type="button" data-camera="${direction}" aria-label="${esc(t(label))}" title="${esc(t(label))}">${icon(path)}</button>`).join('')}
      <button type="button" class="three-reset" data-camera="reset">${icon('M5 7a8 8 0 1 1-1 9M5 3v5h5')}<span>${esc(t('map.resetView'))}</span></button>
    </div></div>
    <section class="three-businesses" aria-labelledby="three-businesses-title"><div class="three-businesses-heading"><h3 id="three-businesses-title">${esc(t('map.threeBusinesses'))}</h3><p>${esc(t('map.threeShopHelp'))}</p></div>
      ${zones.map(zone=>`<div class="three-business-list" data-three-shops="${esc(zone.id)}" ${zone.id===selected?'':'hidden'}>${businesses.filter(business=>business.zoneId===zone.id).map(business=>`<button type="button" id="three-business-${esc(business.id)}" class="three-business-entry" data-three-business="${esc(business.id)}" aria-controls="zone-details"><span class="three-business-code" aria-hidden="true">${esc(business.id)}</span><span class="three-business-copy"><strong>${esc(business.name)}</strong><span>${esc(t('category.'+business.category))} · <span class="${business.operatingStatus==='temporarilyClosed'?'three-business-closed':''}">${esc(t('business.'+business.operatingStatus))}</span></span></span><span class="three-business-action">${esc(t('map.threeShopAccess'))}${icon('M5 12h14m-6-6 6 6-6 6')}</span></button>`).join('')}</div>`).join('')}
    </section>
  </div>`;
}

export function mountThreeOverview(root, camera = {}) {
  const stage = root.querySelector('.map-three-stage');
  const world = root.querySelector('.map-three-world');
  const markers = [...root.querySelectorAll('.map-three-marker')];
  camera.yaw ??= INITIAL.yaw;
  camera.pitch ??= INITIAL.pitch;
  let drag;
  const limits = () => stage.clientWidth < 330 ? { yaw: 20, pitch: 40 } : stage.clientWidth < 768 ? { yaw: 28, pitch: 48 } : { yaw: 38, pitch: 64 };
  const update = () => {
    if (document.hidden || !stage.clientWidth) return;
    const width = stage.clientWidth, height = stage.clientHeight;
    const limit = limits();
    camera.yaw = clamp(camera.yaw, -limit.yaw, limit.yaw);
    camera.pitch = clamp(camera.pitch, 28, limit.pitch);
    const yaw = camera.yaw * Math.PI / 180, pitch = camera.pitch * Math.PI / 180;
    const scale = fittedScale(width, height, yaw, pitch);
    world.style.transform = `translate(-50%,-50%) rotateX(${camera.pitch}deg) rotateZ(${camera.yaw}deg) scale(${scale})`;
    markers.forEach(marker => {
      const point = zoneLocations.find(point=>point.id===marker.dataset.zone);
      const p = project(point.x, point.y, point.z, scale, yaw, pitch);
      marker.style.left = `${width / 2 + p.x}px`;
      marker.style.top = `${height / 2 + p.y}px`;
      marker.style.zIndex = String(Math.round(p.depth + 1000));
    });
    root.querySelector('[data-camera="left"]').disabled = camera.yaw <= -limit.yaw;
    root.querySelector('[data-camera="right"]').disabled = camera.yaw >= limit.yaw;
    root.querySelector('[data-camera="up"]').disabled = camera.pitch >= limit.pitch;
    root.querySelector('[data-camera="down"]').disabled = camera.pitch <= 28;
  };
  const moveCamera = direction => {
    const limit = limits();
    if (direction === 'reset') Object.assign(camera, INITIAL);
    else if (direction === 'left') camera.yaw = clamp(camera.yaw - 8, -limit.yaw, limit.yaw);
    else if (direction === 'right') camera.yaw = clamp(camera.yaw + 8, -limit.yaw, limit.yaw);
    else if (direction === 'up') camera.pitch = clamp(camera.pitch + 6, 28, limit.pitch);
    else if (direction === 'down') camera.pitch = clamp(camera.pitch - 6, 28, 64);
    update();
  };
  const onClick = event => { const button = event.target.closest('[data-camera]'); if (button) moveCamera(button.dataset.camera); };
  const onKey = event => {
    if (event.target !== stage) return;
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Home: 'reset' }[event.key];
    if (direction) { event.preventDefault(); moveCamera(direction); }
  };
  const endDrag = () => {
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = undefined;
    stage.classList.remove('is-dragging');
  };
  const onPointerDown = event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: camera.yaw, pitch: camera.pitch, touch: event.pointerType === 'touch' };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
  };
  const onPointerMove = event => {
    if (!drag || drag.id !== event.pointerId || document.hidden) return;
    const limit = limits();
    camera.yaw = clamp(drag.yaw + (event.clientX - drag.x) * .2, -limit.yaw, limit.yaw);
    // touch-action: pan-y leaves vertical gestures to page scrolling.
    if (!drag.touch) camera.pitch = clamp(drag.pitch - (event.clientY - drag.y) * .15, 28, limit.pitch);
    update();
  };
  const onVisibility = () => { endDrag(); if (!document.hidden) update(); };
  root.addEventListener('click', onClick);
  stage.addEventListener('keydown', onKey);
  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('visibilitychange', onVisibility);
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
  resize?.observe(stage);
  window.addEventListener('resize', update);
  update();
  return {
    select(id) {
      root.querySelectorAll('[data-neighbourhood-zone]').forEach(block => block.classList.toggle('is-selected', block.dataset.neighbourhoodZone === id));
      root.querySelectorAll('[data-three-shops]').forEach(list => list.hidden = list.dataset.threeShops !== id);
    },
    dispose() {
      endDrag(); resize?.disconnect();
      root.removeEventListener('click', onClick);
      stage.removeEventListener('keydown', onKey);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', endDrag);
      stage.removeEventListener('pointercancel', endDrag);
      stage.removeEventListener('lostpointercapture', endDrag);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', update);
    }
  };
}
