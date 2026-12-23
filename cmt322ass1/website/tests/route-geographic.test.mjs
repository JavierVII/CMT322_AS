import { demoBusinesses as bundledBusinesses } from '../assets/js/demo-impact-data.js';
const impactOverlay = options => activeImpactOverlay({businesses:bundledBusinesses,...options});
import test from 'node:test';
import assert from 'node:assert/strict';
import { mountGeographic } from '../assets/js/route-geographic.js';
import { routeStrings } from '../assets/js/route-strings.js';
import { impactOverlay as activeImpactOverlay } from '../assets/js/impact-overlay.js';
import { geographicStations } from '../assets/js/route-geography.js';

// Exercise our lifecycle callbacks, not MapLibre rendering or external tile services.
function fixture(t, { deferLibrary = false, observeResize = false, hover = true, view = 'streets', source = 'demo', selected = 'S19', focusSelectedOnLoad = false, savedCamera = {}, overlay = { type: 'FeatureCollection', features: [] } } = {}) {
  let now = 0, nextTimer = 0;
  const timers = new Map(), instances = [], scripts = [], statuses = [], featureSelections = [], stationSelections = [], resizeObservers = [];
  const businessPreviews=[],businessLeaves=[],businessMoves=[],capabilities={hover};
  const clock = {
    advance(milliseconds) {
      const target = now + milliseconds;
      while (true) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        const [id, timer] = due;
        now = timer.at;
        timers.delete(id);
        timer.callback(...timer.args);
      }
      now = target;
    }
  };
  t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    const id = ++nextTimer;
    timers.set(id, { at: now + delay, callback, args });
    return id;
  });
  t.mock.method(globalThis, 'clearTimeout', id => timers.delete(id));

  function globalValue(name, value) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    });
  }

  class FakeMap {
    constructor(options) {
      this.options = options;
      this.position = { center: options.center, zoom: options.zoom, bearing: options.bearing, pitch: options.pitch };
      this.events = new Map();
      this.layers = [];
      this.sources = [];
      this.sourceDataUpdates = [];
      this.filterUpdates = [];
      this.flights = [];
      this.fits = [];
      this.resizeCalls = 0;
      this.canvasWrites = [];
      this.canvas = { style: {}, setAttribute: (...args) => this.canvasWrites.push(args) };
      this.renderedFeatures=[];this.featureQueries=[];this.projectCalls=[];
      this.projection=coordinates=>({x:coordinates[0],y:coordinates[1]});
      instances.push(this);
    }
    on(event, layerOrListener, listener) {
      const callbacks = this.events.get(event) ?? [];
      callbacks.push({ layer: listener ? layerOrListener : null, callback: listener ?? layerOrListener });
      this.events.set(event, callbacks);
    }
    emit(event, payload = {}, layer = null) {
      for (const entry of this.events.get(event) ?? []) if (entry.layer === layer) entry.callback(payload);
    }
    getCanvas() { return this.canvas; }
    queryRenderedFeatures(point,options){this.featureQueries.push({point,options});return this.renderedFeatures.filter(feature=>!feature.layer||options.layers.includes(feature.layer.id));}
    project(coordinates){this.projectCalls.push([...coordinates]);return this.projection(coordinates);}
    addControl() {}
    addSource(id, source) {
      const runtime = { setData: data => { source.data = data; this.sourceDataUpdates.push({ id, data }); } };
      this.sources.push({ id, source, runtime });
    }
    getSource(id) { return this.sources.find(source => source.id === id)?.runtime; }
    addLayer(layer) { this.layers.push(layer); }
    setFilter(id, filter) {
      this.filterUpdates.push({ id, filter });
      this.layers.find(layer => layer.id === id).filter = filter;
    }
    easeTo(options) {
      this.flights.push(options);
      for (const key of ['center', 'zoom', 'bearing', 'pitch']) if (key in options) this.position[key] = options[key];
    }
    fitBounds(bounds, options) { this.fits.push({ bounds, options }); }
    getCenter() { return { toArray: () => this.position.center }; }
    getZoom() { return this.position.zoom; }
    getBearing() { return this.position.bearing; }
    getPitch() { return this.position.pitch; }
    resize() { this.resizeCalls += 1; this.emit('resize'); }
    // Retain callbacks to simulate work already queued before map removal.
    remove() { this.removed = true; }
  }
  class FakeBounds {
    points = [];
    extend(point) { this.points.push(point); return this; }
  }
  const library = {
    Map: FakeMap, LngLatBounds: FakeBounds,
    NavigationControl: class {}, AttributionControl: class {}, ScaleControl: class {}
  };
  const fakeWindow = { maplibregl: deferLibrary ? undefined : library };
  globalValue('ResizeObserver', observeResize ? class {
    constructor(callback) { this.callback = callback; this.targets = []; this.disconnected = false; resizeObservers.push(this); }
    observe(target) { this.targets.push(target); }
    disconnect() { this.disconnected = true; }
    emit() { this.callback([]); }
  } : undefined);
  globalValue('window', fakeWindow);
  globalValue('document', {
    createElement(tag) {
      assert.equal(tag, 'script');
      return { remove() { this.removed = true; } };
    },
    head: { append(script) { scripts.push(script); } }
  });
  globalValue('matchMedia', query => ({ matches: query==='(hover: hover)'?capabilities.hover:true }));

  const camera = structuredClone(savedCamera), container = {rect:{left:30,top:70},getBoundingClientRect(){return this.rect;}};
  const mount = (options = {}) => {
    const controller = mountGeographic({
      container, view, source, selected, focusSelectedOnLoad, strings: routeStrings.en, overlay,
      camera, onSelect: id => stationSelections.push(id), onStatus: status => statuses.push(status),
      onFeature: properties => featureSelections.push(properties),
      onBusinessPreview:(id,options)=>businessPreviews.push({id,...options}),onBusinessLeave:()=>businessLeaves.push(true),onBusinessMove:()=>businessMoves.push(true),...options
    });
    t.after(() => controller.dispose());
    return controller;
  };
  const controller = mount();
  return { controller, mount, clock, timers, instances, scripts, statuses, camera, library, fakeWindow, featureSelections, stationSelections, resizeObservers, container, businessPreviews, businessLeaves, businessMoves, capabilities };
}

// loadLibrary resolves in a promise; settle that turn without a real timer.
const settleLibrary = async () => { await Promise.resolve(); await Promise.resolve(); };

for(const selected of ['S03','S05','S13','S20','S31']) {
  test(`place deep link starts at ${selected} and is not replaced by whole-line or overlay fitting`, async t => {
    const state=fixture(t,{selected,focusSelectedOnLoad:true,overlay:impactOverlay({source:'demo',stationId:'S20',visible:true,layers:{hoarding:true,detour:true,pedestrian:true}})});
    await settleLibrary();
    const map=state.instances[0];
    assert.deepEqual(map.options.center,geographicStations.find(station=>station.id===selected).coordinates);
    assert.equal(map.options.zoom,13);
    map.emit('load');
    assert.equal(map.fits.length,0,'load must not override the requested station with construction bounds');
    assert.deepEqual(map.layers.find(layer=>layer.id==='route-selected').filter,['==',['get','id'],selected]);
  });
}

test('a station deep link keeps an existing camera when the view is remounted', async t => {
  const camera={center:[100.3,5.4],zoom:15,bearing:12,pitch:0,stationId:'S03',source:'demo'};
  const state=fixture(t,{selected:'S03',focusSelectedOnLoad:true,savedCamera:{streets:camera}});
  await settleLibrary();
  const map=state.instances[0];
  assert.deepEqual(map.options.center,camera.center);
  assert.equal(map.options.zoom,15);
  map.emit('load');
  assert.equal(map.fits.length,0);
  assert.equal(map.flights.length,0);
});

test('returning to streets after selecting S20 in satellite fits the current overlay instead of the S07 camera', async t => {
  const state=fixture(t,{selected:'S07',overlay:overlayFor('S07')});
  await settleLibrary();
  const streets=state.instances[0];
  streets.emit('load');
  state.controller.select('S07');
  state.controller.dispose();
  assert.deepEqual(state.camera.streets.center,geographicStations.find(station=>station.id==='S07').coordinates);

  const satellite=state.mount({view:'satellite',selected:'S07'});
  await settleLibrary();
  state.instances[1].emit('load');
  satellite.select('S20');
  satellite.setOverlay(overlayFor('S20'),true);
  satellite.dispose();
  assert.equal(state.camera.satellite.stationId,'S20','cache follows the latest selection, not the mount selection');
  state.mount({view:'streets',selected:'S20',overlay:overlayFor('S20')});
  await settleLibrary();
  const returned=state.instances[2];
  returned.emit('load');
  assert.deepEqual(returned.layers.find(layer=>layer.id==='route-selected').filter,['==',['get','id'],'S20']);
  assert.equal(returned.fits.length,1,'a different selected station invalidates the old view camera');
  assert.deepEqual(returned.fits[0].bounds.points,allCoordinates(overlayFor('S20')));
  assert.notDeepEqual(returned.options.center,streets.position.center);
});

for(const [savedSource,nextSource] of [['official','demo'],['demo','official']]) {
  test(`changing ${savedSource} to ${nextSource} invalidates a same-station camera`, async t => {
    const saved={center:[100.4,5.5],zoom:16,bearing:25,pitch:0,stationId:'S20',source:savedSource};
    const currentOverlay=overlayFor('S20',{source:nextSource});
    const state=fixture(t,{selected:'S20',source:nextSource,savedCamera:{streets:saved},overlay:currentOverlay});
    await settleLibrary();
    const map=state.instances[0];
    map.emit('load');
    assert.notDeepEqual(map.options.center,saved.center);
    if(nextSource==='demo') {
      assert.equal(map.fits.length,1);
      assert.deepEqual(map.fits[0].bounds.points,allCoordinates(currentOverlay));
    } else {
      assert.deepEqual(map.options.center,geographicStations.find(station=>station.id==='S20').coordinates);
      assert.equal(map.fits.length,0,'known station stays focused when no construction overlay is present');
    }
  });
}

for(const source of ['demo','official']) {
  test(`same-station ${source} language remount preserves the user's camera`, async t => {
    const state=fixture(t,{selected:'S20',source,overlay:overlayFor('S20',{source})});
    await settleLibrary();
    const initial=state.instances[0];
    initial.emit('load');
    initial.easeTo({center:[100.335,5.415],zoom:15,bearing:22,pitch:30});
    state.controller.dispose();
    assert.equal(state.camera.streets.stationId,'S20');
    assert.equal(state.camera.streets.source,source);
    state.mount({strings:routeStrings['zh-Hans']});
    await settleLibrary();
    const translated=state.instances[1];
    translated.emit('load');
    for(const key of ['center','zoom','bearing','pitch']) assert.deepEqual(translated.options[key],initial.position[key]);
    assert.equal(translated.fits.length,0);
    assert.equal(translated.flights.length,0);
    assert.ok(!('stationId' in translated.options),'cache context is not a MapLibre constructor option');
    assert.ok(!('source' in translated.options),'data-mode context is not a MapLibre constructor option');
  });
}

test('an outdated station camera falls back to the full line for S17 without inventing a point', async t => {
  const camera={center:[100.28,5.32],zoom:16,bearing:0,pitch:0,stationId:'S07',source:'demo'};
  const state=fixture(t,{selected:'S17',focusSelectedOnLoad:true,savedCamera:{streets:camera}});
  await settleLibrary();
  const map=state.instances[0];
  map.emit('load');
  assert.equal(map.fits.length,1);
  assert.equal(map.flights.length,0);
  assert.ok(!map.sources.find(source=>source.id==='mutiara-stations').source.data.features.some(feature=>feature.properties.id==='S17'));
});

test('a station change while a restored camera is loading invalidates that cache on load', async t => {
  const camera={center:[100.28,5.32],zoom:16,bearing:0,pitch:0,stationId:'S07',source:'demo'};
  const state=fixture(t,{selected:'S07',savedCamera:{streets:camera},overlay:overlayFor('S07')});
  await settleLibrary();
  state.controller.select('S20');
  state.controller.setOverlay(overlayFor('S20'));
  const map=state.instances[0];
  map.emit('load');
  assert.equal(map.fits.length,1);
  assert.deepEqual(map.fits[0].bounds.points,allCoordinates(overlayFor('S20')));
});

test('an invalidated camera cannot override a known station deep link even when an overlay exists', async t => {
  const camera={center:[100.28,5.32],zoom:16,bearing:0,pitch:0,stationId:'S07',source:'demo'};
  const state=fixture(t,{selected:'S03',focusSelectedOnLoad:true,savedCamera:{streets:camera},overlay:overlayFor('S20')});
  await settleLibrary();
  const map=state.instances[0];
  map.emit('load');
  assert.deepEqual(map.options.center,geographicStations.find(station=>station.id==='S03').coordinates);
  assert.equal(map.options.zoom,13);
  assert.equal(map.fits.length,0);
});

test('cancelling before load cannot cache an old camera under a newer pending station', async t => {
  const camera={center:[100.28,5.32],zoom:16,bearing:0,pitch:0,stationId:'S07',source:'demo'};
  const state=fixture(t,{selected:'S07',savedCamera:{streets:camera},overlay:overlayFor('S07')});
  await settleLibrary();
  state.controller.select('S20');
  state.controller.setOverlay(overlayFor('S20'));
  state.controller.dispose();
  assert.deepEqual(state.camera.streets,camera,'an unready view has not positioned the new station yet');
  state.mount({selected:'S20',overlay:overlayFor('S20')});
  await settleLibrary();
  const returned=state.instances[1];
  returned.emit('load');
  assert.equal(returned.fits.length,1);
  assert.deepEqual(returned.fits[0].bounds.points,allCoordinates(overlayFor('S20')));
});

test('an unlocated station deep link keeps the full-line fallback without inventing a point', async t => {
  const state=fixture(t,{selected:'S17',focusSelectedOnLoad:true});
  await settleLibrary();
  const map=state.instances[0];
  map.emit('load');
  assert.equal(map.fits.length,1);
  assert.ok(!map.sources.find(source=>source.id==='mutiara-stations').source.data.features.some(feature=>feature.properties.id==='S17'));
});

test('a newer station choice during tile loading supersedes the deep-link camera', async t => {
  const state=fixture(t,{selected:'S03',focusSelectedOnLoad:true});
  await settleLibrary();
  state.controller.select('S31');
  const map=state.instances[0];
  map.emit('load');
  assert.deepEqual(map.flights.at(-1).center,geographicStations.find(station=>station.id==='S31').coordinates);
  assert.equal(map.fits.length,0);
});

test('a station chosen while the library or map is loading becomes the initial selected filter', async t => {
  const state = fixture(t);
  state.controller.select('S03');
  await settleLibrary();
  const map = state.instances[0];
  state.controller.select('S20');
  assert.deepEqual(map.filterUpdates, [], 'no layer access before load');
  map.emit('load');
  assert.deepEqual(map.layers.find(layer => layer.id === 'route-selected').filter, ['==', ['get', 'id'], 'S20']);
  assert.deepEqual(state.statuses, ['ready']);
  assert.equal(state.timers.size, 0);
});

test('information toggled during loading is preserved and can be cleared without moving station positions', async t => {
  const state=fixture(t);
  state.controller.setInformation(['S19','S30','S31']);
  await settleLibrary();
  const map=state.instances[0];
  assert.equal(map.filterUpdates.length,0);
  map.emit('load');
  const layer=map.layers.find(item=>item.id==='route-information');
  assert.deepEqual(layer.filter,['in',['get','id'],['literal',['S19','S30','S31']]]);
  const originalPositions=structuredClone(map.sources.find(item=>item.id==='mutiara-stations').source.data);
  state.controller.setInformation([]);
  assert.deepEqual(layer.filter,['in',['get','id'],['literal',[]]]);
  assert.deepEqual(map.sources.find(item=>item.id==='mutiara-stations').source.data,originalPositions);
});

test('errors after the 20-second deadline cannot replace the recoverable error state with loading', async t => {
  const state = fixture(t);
  await settleLibrary();
  const map = state.instances[0];
  map.emit('error');
  assert.deepEqual(state.statuses, ['loading']);
  state.clock.advance(19_999);
  assert.equal(state.statuses.at(-1), 'loading');
  state.clock.advance(1);
  assert.equal(state.statuses.at(-1), 'error');
  map.emit('error');
  map.emit('error');
  assert.deepEqual(state.statuses, ['loading', 'error', 'error', 'error']);
  map.emit('load');
  assert.equal(state.statuses.at(-1), 'partial', 'known tile errors must not be concealed by the load event');
});

test('a late successful load after timeout restores ready when no tile error was reported', async t => {
  const state = fixture(t);
  await settleLibrary();
  state.clock.advance(20_000);
  assert.deepEqual(state.statuses, ['error']);
  state.instances[0].emit('load');
  assert.deepEqual(state.statuses, ['error', 'ready']);
  state.clock.advance(40_000);
  assert.deepEqual(state.statuses, ['error', 'ready']);
  assert.equal(state.timers.size, 0);
});

test('disposing an unready map prevents queued load/error callbacks from writing the old interface', async t => {
  const state = fixture(t);
  await settleLibrary();
  const map = state.instances[0];
  const initialCanvasWrites = map.canvasWrites.length;
  state.controller.dispose();
  assert.equal(map.removed, true);
  assert.equal(state.timers.size, 0);
  map.emit('error');
  map.emit('load');
  state.clock.advance(40_000);
  assert.deepEqual(state.statuses, []);
  assert.deepEqual(map.sources, []);
  assert.deepEqual(map.layers, []);
  assert.deepEqual(map.fits, []);
  assert.equal(map.canvasWrites.length, initialCanvasWrites);
});

test('disposing before the local library finishes loading prevents map construction altogether', async t => {
  const state = fixture(t, { deferLibrary: true });
  assert.equal(state.scripts.length, 1);
  state.controller.dispose();
  state.fakeWindow.maplibregl = state.library;
  state.scripts[0].onload();
  await settleLibrary();
  state.clock.advance(40_000);
  assert.deepEqual(state.instances, []);
  assert.deepEqual(state.statuses, []);
  assert.equal(state.timers.size, 0);
});

const fullLayers = { hoarding: true, detour: true, pedestrian: true };
const overlayFor = (stationId, options = {}) => impactOverlay({ stationId, ...options });
const allCoordinates = collection => {
  const points = [];
  const visit = coordinates => typeof coordinates[0] === 'number' ? points.push(coordinates) : coordinates.forEach(visit);
  collection.features.forEach(feature => visit(feature.geometry.coordinates));
  return points;
};

test('loading adds one construction source and independently filtered polygon, path and entrance layers', async t => {
  const initial = overlayFor('S07');
  const state = fixture(t, { overlay: initial });
  await settleLibrary();
  const map = state.instances[0];
  map.emit('load');
  const overlaySource = map.sources.find(source => source.id === 'construction-overlay');
  assert.equal(overlaySource.source.type, 'geojson');
  assert.deepEqual(overlaySource.source.data, initial);
  const layers = map.layers.filter(layer => layer.source === 'construction-overlay');
  for (const id of ['impact-hoarding-fill', 'impact-hoarding-edge', 'impact-path-casing', 'impact-detour', 'impact-pedestrian', 'impact-corridor', 'impact-entrance', 'impact-entrance-label']) {
    assert.equal(layers.filter(layer => layer.id === id).length, 1, id);
  }
  assert.equal(layers.find(layer => layer.id === 'impact-hoarding-fill').type, 'fill');
  assert.deepEqual(layers.find(layer => layer.id === 'impact-hoarding-fill').filter, ['==', ['geometry-type'], 'Polygon']);
  assert.deepEqual(layers.find(layer => layer.id === 'impact-path-casing').filter, ['==', ['geometry-type'], 'LineString']);
  for (const kind of ['detour', 'pedestrian', 'corridor', 'entrance']) {
    assert.deepEqual(layers.find(layer => layer.id === `impact-${kind}`).filter, ['==', ['get', 'type'], kind]);
  }
  assert.equal(layers.find(layer => layer.id === 'impact-entrance').type, 'circle');
  assert.equal(layers.find(layer => layer.id === 'impact-entrance-label').type, 'symbol');
  assert.deepEqual(layers.find(layer => layer.id === 'impact-entrance-label').filter, ['==', ['get', 'type'], 'entrance']);
  assert.equal(map.sourceDataUpdates.length, 0);
});

test('the latest overlay chosen before load becomes the initial source and fitting target', async t => {
  const state = fixture(t, { overlay: overlayFor('S07') });
  state.controller.setOverlay(overlayFor('S08'), true);
  await settleLibrary();
  const map = state.instances[0];
  const latest = overlayFor('S09');
  state.controller.setOverlay(latest, true);
  assert.deepEqual(map.sources, []);
  assert.deepEqual(map.fits, []);
  map.emit('load');
  assert.deepEqual(map.sources.find(source => source.id === 'construction-overlay').source.data, latest);
  assert.equal(map.fits.length, 1);
  assert.deepEqual(map.fits[0].bounds.points, allCoordinates(latest));
  assert.equal(map.fits[0].options.maxZoom, 18);
});

test('setOverlay updates only construction data for layer toggles, station changes, hidden and official states', async t => {
  const state = fixture(t, { overlay: overlayFor('S07') });
  await settleLibrary();
  const map = state.instances[0];
  map.emit('load');
  const originalRoute = structuredClone(map.sources.find(source => source.id === 'mutiara-route').source.data);
  const originalStations = structuredClone(map.sources.find(source => source.id === 'mutiara-stations').source.data);
  const originalLayers = map.layers.length;
  const originalFits = map.fits.length;
  const withoutPedestrian = overlayFor('S07', { layers: { ...fullLayers, pedestrian: false } });
  state.controller.setOverlay(withoutPedestrian);
  assert.deepEqual(map.sourceDataUpdates.filter(update => update.id === 'construction-overlay').at(-1), { id: 'construction-overlay', data: withoutPedestrian });
  assert.ok(withoutPedestrian.features.every(feature => !['pedestrian', 'entrance'].includes(feature.properties.type)));
  const nextStation = overlayFor('S20');
  state.controller.setOverlay(nextStation);
  assert.ok(map.getSource('construction-overlay'));
  assert.ok(map.sources.find(source => source.id === 'construction-overlay').source.data.features.every(feature => feature.properties.stationId === 'S20'));
  for (const empty of [overlayFor('S20', { visible: false }), overlayFor('S20', { source: 'official' }), overlayFor('S17')]) {
    state.controller.setOverlay(empty, true);
    assert.deepEqual(map.sources.find(source => source.id === 'construction-overlay').source.data.features, []);
  }
  assert.equal(map.fits.length, originalFits, 'hidden/empty data cannot cause an invalid bounds fit');
  assert.equal(map.layers.length, originalLayers);
  assert.equal(map.sources.filter(source => source.id === 'construction-overlay').length, 1);
  assert.deepEqual(map.sources.find(source => source.id === 'mutiara-route').source.data, originalRoute);
  assert.deepEqual(map.sources.find(source => source.id === 'mutiara-stations').source.data, originalStations);
});

test('A/B endpoints follow the active detour and disappear with its layer, hidden examples and official mode', async t => {
  const state = fixture(t, { overlay: overlayFor('S07') });
  await settleLibrary();
  const map = state.instances[0];
  map.emit('load');
  const endpoints = () => map.sources.find(source => source.id === 'impact-endpoints').source.data.features;
  const assertEndpoints = overlay => {
    const path = overlay.features.find(feature => feature.properties.type === 'detour');
    assert.deepEqual(endpoints().map(feature => feature.properties.label), ['A', 'B']);
    assert.deepEqual(endpoints().map(feature => feature.geometry.coordinates), [path.geometry.coordinates[0], path.geometry.coordinates.at(-1)]);
  };
  assertEndpoints(overlayFor('S07'));
  for (const id of ['impact-endpoint-dot', 'impact-endpoint-label']) {
    assert.equal(map.layers.find(layer => layer.id === id).source, 'impact-endpoints');
  }
  const arrow = map.layers.find(layer => layer.id === 'impact-direction');
  assert.deepEqual(arrow.filter, ['==', ['get', 'type'], 'detour']);
  assert.equal(arrow.layout['symbol-placement'], 'line');
  const noPedestrian = overlayFor('S07', { layers: { ...fullLayers, pedestrian: false } });
  state.controller.setOverlay(noPedestrian);
  assertEndpoints(noPedestrian);
  const noDetour = overlayFor('S07', { layers: { ...fullLayers, detour: false } });
  state.controller.setOverlay(noDetour);
  assert.deepEqual(endpoints(), []);
  assert.ok(noDetour.features.some(feature => feature.properties.type === 'entrance'), 'entrances belong to walking, not vehicle endpoints');
  for (const overlay of [overlayFor('S20'), overlayFor('S08')]) {
    state.controller.setOverlay(overlay);
    assertEndpoints(overlay);
  }
  for (const overlay of [overlayFor('S20', { visible: false }), overlayFor('S20', { source: 'official' }), overlayFor('S17')]) {
    state.controller.setOverlay(overlay);
    assert.deepEqual(endpoints(), []);
  }
  assert.equal(map.sources.filter(source => source.id === 'impact-endpoints').length, 1);
});

test('container resize reaches the map and disconnects on disposal, including queued callbacks', async t => {
  const state = fixture(t, { observeResize: true });
  await settleLibrary();
  const map = state.instances[0], observer = state.resizeObservers[0];
  assert.equal(state.resizeObservers.length, 1);
  assert.deepEqual(observer.targets, [state.container]);
  observer.emit();
  assert.equal(map.resizeCalls, 1, 'resize before map load is allowed');
  map.emit('load');
  observer.emit();
  assert.equal(map.resizeCalls, 2);
  state.controller.dispose();
  assert.equal(observer.disconnected, true);
  observer.emit();
  assert.equal(map.resizeCalls, 2, 'stale observer callback cannot resize a removed map');
});

test('street and satellite overlay fitting includes every polygon, path and entrance coordinate with view-specific pitch', async t => {
  for (const view of ['streets', 'satellite']) {
    await t.test(view, async subtest => {
      const state = fixture(subtest, { view, overlay: overlayFor('S07') });
      state.controller.fitOverlay();
      await settleLibrary();
      const map = state.instances[0];
      assert.deepEqual(map.fits, [], 'fit does not run before source initialization');
      map.emit('load');
      const next = overlayFor('S20');
      state.controller.setOverlay(next, true);
      assert.equal(map.fits.length, 2);
      const fit = map.fits.at(-1);
      assert.deepEqual(fit.bounds.points, allCoordinates(next));
      assert.equal(fit.options.padding, 70);
      assert.equal(fit.options.maxZoom, view === 'satellite' ? 16 : 18);
      assert.equal(fit.options.pitch, view === 'satellite' ? 52 : 0);
      assert.equal(fit.options.duration, 0, 'reduced-motion setting is respected');
      assert.equal(map.flights.length, 0, 'fitting overlays does not fly to a station or invent coordinates');
    });
  }
});

test('rendered entrance clicks preview a business while impact clicks keep their shared selection callback', async t => {
  const state = fixture(t, { overlay: overlayFor('S07') });
  await settleLibrary();
  const map = state.instances[0];
  map.emit('load');
  const entrance = overlayFor('S07').features.find(feature => feature.properties.type === 'entrance');
  map.emit('click', { features: [entrance] }, 'impact-entrance');
  assert.deepEqual(state.featureSelections, []);
  assert.equal(state.businessPreviews.at(-1).id,entrance.properties.businessId);
  assert.equal(state.businessPreviews.at(-1).pinned,true);
  const hoarding = overlayFor('S07').features.find(feature => feature.properties.type === 'hoarding');
  map.emit('click', { features: [hoarding] }, 'impact-hoarding-fill');
  assert.deepEqual(state.featureSelections, [hoarding.properties]);
  map.emit('click', { features: [] }, 'impact-detour');
  assert.equal(state.featureSelections.length, 1);
});

test('disposing a ready map makes stale controller calls and queued click/load callbacks inert', async t => {
  const initial = overlayFor('S07');
  const state = fixture(t, { overlay: initial });
  await settleLibrary();
  const map = state.instances[0];
  map.emit('load');
  state.controller.dispose();
  assert.equal(map.removed, true);
  assert.equal(state.timers.size, 0);
  const before = {
    fits: map.fits.length, flights: map.flights.length, filters: map.filterUpdates.length,
    sources: map.sources.length, layers: map.layers.length, updates: map.sourceDataUpdates.length,
    camera: structuredClone(state.camera), statuses: [...state.statuses]
  };
  state.controller.setOverlay(overlayFor('S20'), true);
  state.controller.fitOverlay();
  state.controller.setInformation(['S20']);
  state.controller.select('S20');
  state.controller.fit();
  state.controller.dispose();
  const entrance = initial.features.find(feature => feature.properties.type === 'entrance');
  map.emit('click', { features: [entrance] }, 'impact-entrance');
  map.emit('click', { features: [{ properties: { id: 'S20' } }] }, 'route-stations');
  map.emit('load');
  map.emit('error');
  state.clock.advance(40_000);
  assert.equal(map.fits.length, before.fits);
  assert.equal(map.flights.length, before.flights);
  assert.equal(map.filterUpdates.length, before.filters);
  assert.equal(map.sources.length, before.sources);
  assert.equal(map.layers.length, before.layers);
  assert.equal(map.sourceDataUpdates.length, before.updates);
  assert.deepEqual(map.sources.find(source => source.id === 'construction-overlay').source.data, initial);
  assert.deepEqual(state.featureSelections, []);
  assert.deepEqual(state.stationSelections, []);
  assert.deepEqual(state.statuses, before.statuses);
  assert.deepEqual(state.camera, before.camera);
});

test('selected business at a shared entrance is focused exactly, uses a short label and receives click priority',async t=>{
 const overlay=overlayFor('S07');
 const first=overlay.features.find(f=>f.properties.businessId==='DB01');
 const selected={...structuredClone(first),id:'BU-12345678-1234-4234-8234-1234567890ab',properties:{...first.properties,businessId:'BU-12345678-1234-4234-8234-1234567890ab',selected:true}};
 overlay.features.push(selected);
 const state=fixture(t,{selected:'S07',overlay});await settleLibrary();const map=state.instances[0];map.emit('load');
 assert.deepEqual(map.flights.at(-1).center,selected.geometry.coordinates);assert.equal(map.flights.at(-1).zoom,17);
 assert.deepEqual(map.layers.find(layer=>layer.id==='impact-entrance-label').layout['text-field'],['get','label']);
 map.emit('click',{features:[first,selected]},'impact-entrance');assert.equal(state.businessPreviews.at(-1).id,selected.properties.businessId);assert.deepEqual(state.featureSelections,[]);
 state.controller.dispose();const before=map.flights.length;state.controller.focusBusiness(selected.properties.businessId);assert.equal(map.flights.length,before);
});

test('business focus queued before tiles load uses the latest exact entrance and deletion falls back to existing scenario',async t=>{
 const state=fixture(t,{selected:'S07',overlay:overlayFor('S07')});state.controller.focusBusiness('DB01');
 const changed=overlayFor('S20');const point=changed.features.find(f=>f.properties.type==='entrance');point.properties.businessId='DB01';
 state.controller.setOverlay(changed);await settleLibrary();const map=state.instances[0];map.emit('load');assert.deepEqual(map.flights.at(-1).center,point.geometry.coordinates);
 state.controller.dispose();
 const next=state.mount({selected:'S20',overlay:changed});next.focusBusiness('DB01');next.setOverlay({...changed,features:changed.features.filter(f=>f.properties.type!=='entrance')});
 await settleLibrary();const removed=state.instances[1];removed.emit('load');assert.equal(removed.flights.length,0);assert.equal(removed.fits.length,1,'No stale entrance remains to focus, but construction is still available');
});

test('manual station choice during loading cancels a previously queued business focus',async t=>{
 const state=fixture(t,{selected:'S07',focusSelectedOnLoad:true,overlay:overlayFor('S07')});state.controller.focusBusiness('DB01');state.controller.select('S07');
 await settleLibrary();const map=state.instances[0];map.emit('load');assert.equal(map.flights.length,0);assert.deepEqual(map.options.center,geographicStations.find(station=>station.id==='S07').coordinates);
});

test('circle and label hover preview only on hover-capable devices, while clicks always pin without moving the camera',async t=>{
 for(const hover of [true,false])await t.test(hover?'mouse':'touch',async subtest=>{
  const overlay=overlayFor('S07'),entrance=overlay.features.find(feature=>feature.properties.type==='entrance'),state=fixture(subtest,{hover,overlay});
  await settleLibrary();const map=state.instances[0];map.emit('load');const flights=map.flights.length,fits=map.fits.length;
  for(const layer of ['impact-entrance','impact-entrance-label']){
   const before=state.businessPreviews.length,leaves=state.businessLeaves.length;
   map.emit('mouseenter',{features:[entrance]},layer);assert.equal(state.businessPreviews.length,before+Number(hover));
   if(hover){assert.equal(state.businessPreviews.at(-1).id,entrance.properties.businessId);assert.equal(state.businessPreviews.at(-1).pinned,false);assert.equal(state.businessPreviews.at(-1).focus,false);}
   map.emit('mouseleave',{},layer);assert.equal(state.businessLeaves.length,leaves+Number(hover));
   map.emit('click',{features:[entrance]},layer);assert.equal(state.businessPreviews.at(-1).id,entrance.properties.businessId);assert.equal(state.businessPreviews.at(-1).pinned,true);assert.equal(state.businessPreviews.at(-1).focus,false);
   assert.equal(state.businessPreviews.length,before+Number(hover)+1);
  }
  assert.equal(map.flights.length,flights);assert.equal(map.fits.length,fits);assert.deepEqual(state.featureSelections,[]);assert.deepEqual(state.stationSelections,[]);
 });
});

test('one native click previews once across circle and label and gives the business priority over intersecting roads and stations',async t=>{
 const overlay=overlayFor('S07'),entrance=overlay.features.find(feature=>feature.properties.type==='entrance'),road=overlay.features.find(feature=>feature.properties.type==='pedestrian');
 const state=fixture(t,{overlay});await settleLibrary();const map=state.instances[0];map.emit('load');
 map.renderedFeatures=[{...entrance,layer:{id:'impact-entrance'}},{...entrance,layer:{id:'impact-entrance-label'}}];
 for(const order of [['impact-pedestrian','route-stations','impact-entrance-label','impact-entrance'],['impact-entrance','impact-entrance-label','route-stations','impact-pedestrian']]){
  const originalEvent={},point={x:150,y:100},before=state.businessPreviews.length;
  for(const layer of order)map.emit('click',{originalEvent,point,features:[layer==='route-stations'?{properties:{id:'S07'}}:layer==='impact-pedestrian'?road:entrance]},layer);
  assert.equal(state.businessPreviews.length,before+1);assert.equal(state.businessPreviews.at(-1).id,entrance.properties.businessId);
 }
 assert.deepEqual(state.featureSelections,[]);assert.deepEqual(state.stationSelections,[]);
 assert.ok(map.featureQueries.every(query=>query.options.layers.join(',')==='impact-entrance,impact-entrance-label,impact-hit'));
 map.renderedFeatures=[];
 map.emit('click',{point:{x:5,y:5},features:[road]},'impact-pedestrian');map.emit('click',{point:{x:10,y:10},features:[{properties:{id:'S07'}}]},'route-stations');
 assert.deepEqual(state.featureSelections,[road.properties]);assert.deepEqual(state.stationSelections,['S07']);
});

test('previewBusiness anchors use current projection, container bounds and overlay coordinates without mutating geometry or flying',async t=>{
 const original=overlayFor('S07'),before=structuredClone(original),id=original.features.find(feature=>feature.properties.type==='entrance').properties.businessId;
 const state=fixture(t,{overlay:original});assert.equal(state.controller.previewBusiness(id),false);assert.deepEqual(state.businessPreviews,[]);
 await settleLibrary();const map=state.instances[0];assert.equal(state.controller.previewBusiness(id),false);map.emit('load');
 const flights=map.flights.length,fits=map.fits.length;map.projection=coordinates=>({x:coordinates[0]*2,y:coordinates[1]*3});
 assert.equal(state.controller.previewBusiness(id,{pinned:false,focus:true}),true);const preview=state.businessPreviews.at(-1),coords=original.features.find(feature=>feature.properties.businessId===id).geometry.coordinates;
 assert.equal(preview.pinned,false);assert.equal(preview.focus,true);assert.deepEqual(preview.anchor(),{x:30+coords[0]*2,y:70+coords[1]*3,width:0,height:0});
 const initialMoves=state.businessMoves.length;
 state.container.rect={left:90,top:120};map.projection=coordinates=>({x:coordinates[0]*4,y:coordinates[1]*5});map.emit('move');map.resize();
 assert.equal(state.businessMoves.length,initialMoves+2);assert.deepEqual(preview.anchor(),{x:90+coords[0]*4,y:120+coords[1]*5,width:0,height:0});
 const moved=overlayFor('S20'),newEntrance=moved.features.find(feature=>feature.properties.type==='entrance');newEntrance.properties.businessId=id;
 state.controller.setOverlay(moved);assert.equal(state.businessMoves.length,initialMoves+3);
 assert.deepEqual(preview.anchor(),{x:90+newEntrance.geometry.coordinates[0]*4,y:120+newEntrance.geometry.coordinates[1]*5,width:0,height:0});
 assert.deepEqual(original,before);assert.equal(map.flights.length,flights);assert.equal(map.fits.length,fits);
 state.controller.setOverlay({...moved,features:moved.features.filter(feature=>feature.properties.businessId!==id)});
 assert.equal(preview.anchor(),null);assert.equal(state.controller.previewBusiness(id),false);assert.equal(state.businessMoves.length,initialMoves+4);
 map.emit('click',{features:[before.features.find(feature=>feature.properties.businessId===id)]},'impact-entrance');assert.equal(state.businessPreviews.length,1,'stale rendered feature must not revive a removed business');
});

test('an exact business preview remains available at a shared entrance and selected hit priority uses the current overlay',async t=>{
 const overlay=overlayFor('S07'),first=overlay.features.find(feature=>feature.properties.businessId==='DB01');
 const second={...structuredClone(first),id:'BU-12345678-1234-4234-8234-1234567890ab',properties:{...first.properties,businessId:'BU-12345678-1234-4234-8234-1234567890ab',selected:true}};overlay.features.push(second);
 const state=fixture(t,{overlay});await settleLibrary();const map=state.instances[0];map.emit('load');
 map.renderedFeatures=[first,second];map.emit('click',{point:{x:1,y:1},features:[first]},'impact-entrance-label');assert.equal(state.businessPreviews.at(-1).id,second.properties.businessId);
 assert.equal(state.controller.previewBusiness(first.properties.businessId),true);assert.equal(state.businessPreviews.at(-1).id,first.properties.businessId);
 assert.deepEqual(state.businessPreviews.at(-1).anchor(),state.businessPreviews.at(-2).anchor());
 const updated=structuredClone(overlay);updated.features.find(feature=>feature.properties.businessId==='DB01').properties.selected=true;updated.features.find(feature=>feature.properties.businessId===second.properties.businessId).properties.selected=false;state.controller.setOverlay(updated);
 map.emit('mouseenter',{point:{x:1,y:1},features:[second]},'impact-entrance');assert.equal(state.businessPreviews.at(-1).id,'DB01','stale rendered selected metadata cannot outrank the current overlay');
});

test('an existing preview anchor follows the chosen business independently when a shared entrance changes or its original business is deleted',async t=>{
 const overlay=overlayFor('S07'),first=overlay.features.find(feature=>feature.properties.businessId==='DB01');
 const second={...structuredClone(first),id:'BU-12345678-1234-4234-8234-1234567890ab',properties:{...first.properties,businessId:'BU-12345678-1234-4234-8234-1234567890ab'}};overlay.features.push(second);
 const original=structuredClone(overlay),state=fixture(t,{overlay});await settleLibrary();const map=state.instances[0];map.emit('load');
 state.controller.previewBusiness(first.properties.businessId);const anchor=state.businessPreviews.at(-1).anchor,initial=anchor(),flights=map.flights.length;
 assert.deepEqual(anchor(second.properties.businessId),initial);
 const changed=structuredClone(overlay),moved=changed.features.find(feature=>feature.properties.businessId===second.properties.businessId);
 moved.geometry=structuredClone(changed.features.find(feature=>feature.properties.businessId==='DB02').geometry);state.controller.setOverlay(changed);
 assert.deepEqual(anchor(),initial);assert.deepEqual(anchor(second.properties.businessId),{x:30+moved.geometry.coordinates[0],y:70+moved.geometry.coordinates[1],width:0,height:0});assert.notDeepEqual(anchor(second.properties.businessId),initial);
 state.controller.setOverlay({...changed,features:changed.features.filter(feature=>feature.properties.businessId!==first.properties.businessId)});
 assert.equal(anchor(),null);assert.notEqual(anchor(second.properties.businessId),null,'deleting the original trigger business must not invalidate the chosen business');
 assert.equal(anchor('missing-business'),null);assert.deepEqual(overlay,original);assert.equal(map.flights.length,flights);
 state.controller.dispose();assert.equal(anchor(second.properties.businessId),null);
});

test('disposal invalidates old anchors, preview methods and queued enter, leave, click, move and resize callbacks',async t=>{
 const overlay=overlayFor('S07'),entrance=overlay.features.find(feature=>feature.properties.type==='entrance'),state=fixture(t,{overlay,observeResize:true});
 await settleLibrary();const map=state.instances[0];map.emit('load');state.controller.previewBusiness(entrance.properties.businessId);
 const anchor=state.businessPreviews.at(-1).anchor;assert.notEqual(anchor(),null);state.controller.dispose();
 const previews=state.businessPreviews.length,leaves=state.businessLeaves.length,moves=state.businessMoves.length,queries=map.featureQueries.length;
 assert.equal(anchor(),null);assert.equal(state.controller.previewBusiness(entrance.properties.businessId),false);state.controller.setOverlay(overlay);
 for(const layer of ['impact-entrance','impact-entrance-label'])for(const event of ['mouseenter','mouseleave','click'])map.emit(event,{point:{x:1,y:1},features:[entrance]},layer);
 map.emit('move');map.emit('resize');state.resizeObservers[0].emit();state.clock.advance(40_000);
 assert.equal(state.businessPreviews.length,previews);assert.equal(state.businessLeaves.length,leaves);assert.equal(state.businessMoves.length,moves);assert.equal(map.featureQueries.length,queries);
});
