import { demoBusinesses } from './demo-impact-data.js';
import { BUSINESS_LOCALES, BUSINESS_CATEGORIES, BUSINESS_STATUSES, BUSINESS_TEXT_LIMITS, businessSeedValues, trustedBusinessFields, isBusinessId } from './business-contract.js';
const bundledBusinesses = demoBusinesses.map(item => ({ ...item, ...businessSeedValues(item), ...trustedBusinessFields(item.id), version: 0 }));

const noticeCopy = {
 en: { loading: 'Loading businesses…', error: 'The business directory could not be loaded.', stale: 'The directory could not be refreshed. Previously loaded information is shown.', retry: 'Try again', empty: 'There are no businesses listed at the moment.', unavailable: 'This business is no longer listed. Browse the current directory.' },
 ms: { loading: 'Memuatkan perniagaan…', error: 'Direktori perniagaan tidak dapat dimuatkan.', stale: 'Direktori tidak dapat disegarkan. Maklumat yang dimuatkan sebelum ini dipaparkan.', retry: 'Cuba lagi', empty: 'Tiada perniagaan disenaraikan buat masa ini.', unavailable: 'Perniagaan ini tidak lagi disenaraikan. Lihat direktori semasa.' },
 'zh-Hans': { loading: '正在加载商家…', error: '暂时无法加载商家目录。', stale: '暂时无法刷新商家目录，当前显示上次成功加载的信息。', retry: '重试', empty: '目前暂无商家。', unavailable: '这家商家已不在目录中，请浏览当前商家。' },
 'zh-Hant': { loading: '正在載入商家…', error: '暫時無法載入商家目錄。', stale: '暫時無法重新整理商家目錄，目前顯示上次成功載入的資訊。', retry: '重試', empty: '目前暫無商家。', unavailable: '這家商家已不在目錄中，請瀏覽目前的商家。' }
};
const safeText = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

// Validate the public contract before replacing a successfully loaded snapshot.
// A failed or incomplete response must never silently restore bundled content.
const equivalent = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && equivalent(a[key], b[key]));
};
export function validatePublicBusinesses(payload) {
  if (payload?.ok !== true || !Array.isArray(payload.businesses)) throw new Error('Invalid business response');
  const seen = new Set();
  for (const item of payload.businesses) {
    const trusted = trustedBusinessFields(item?.entranceId);
    if (!item || !isBusinessId(item.id) || seen.has(item.id) || !trusted || !Object.keys(trusted).every(key => equivalent(item[key], trusted[key]))) throw new Error('Invalid business location');
    seen.add(item.id);
    if (!BUSINESS_CATEGORIES.includes(item.category) || !BUSINESS_STATUSES.includes(item.operatingStatus)) throw new Error('Invalid business classification');
    if (Object.entries(BUSINESS_TEXT_LIMITS).some(([field, max]) => BUSINESS_LOCALES.some(lang => typeof item[field]?.[lang] !== 'string' || !item[field][lang].trim() || [...item[field][lang]].length > max))) throw new Error('Incomplete business translation');
    if (item.version !== undefined && (!Number.isSafeInteger(item.version) || item.version < 0)) throw new Error('Invalid business version');
  }
  return payload.businesses;
}

export function createBusinessStore({ fetcher = globalThis.fetch?.bind(globalThis), staticPreview = false, timeoutMs = 10000 } = {}) {
  let records = staticPreview ? bundledBusinesses : [];
  let status = staticPreview ? 'local' : 'idle';
  let hasSnapshot = staticPreview;
  let inFlight = null;
  let refreshQueued = false;
  const listeners = new Set();
  const snapshot = () => ({ status, hasSnapshot, businesses: records });
  const emit = () => { for (const listener of listeners) listener(snapshot()); };
  function load({ retry = false } = {}) {
    if (inFlight) { if (retry) refreshQueued = true; return inFlight; }
    if (!retry && ['ready', 'local', 'error'].includes(status)) return Promise.resolve(snapshot());
    status = 'loading';
    emit();
    inFlight = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetcher('/api/businesses', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: controller.signal });
        const payload = response.ok ? await response.json() : null;
        if (!response.ok) throw new Error('Businesses unavailable');
        const received = validatePublicBusinesses(payload);
        // A change notification invalidates this request, including an empty
        // response. Do not let consumers discard deep links before the fresh
        // request can confirm whether the business exists.
        if (!refreshQueued) { records = received; hasSnapshot = true; status = 'ready'; }
      } catch {
        if (!refreshQueued) status = 'error';
      } finally {
        clearTimeout(timeout);
      }
      if (!refreshQueued) emit();
      return snapshot();
    })().then(result => {
      inFlight = null;
      // A publish notification can arrive while an older GET is in flight.
      // Coalesce notifications, then perform one fresh GET after it settles.
      if (refreshQueued) { refreshQueued = false; return load({ retry: true }); }
      return result;
    }, error => { inFlight = null; throw error; });
    return inFlight;
  }
  return { snapshot, load, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } };
}

// Only the documented dependency-free preview has no application API.
// Public hosting, localhost auth servers and unknown failures are never treated
// as permission to substitute older bundled businesses.
const here = globalThis.location;
export const businessStore = createBusinessStore({ staticPreview: Boolean(here && ['localhost', '127.0.0.1', '[::1]'].includes(here.hostname) && here.port === '3220') });
export const communityBusinesses = () => businessStore.snapshot().businesses;
export const communityBusinessesAvailable = () => businessStore.snapshot().hasSnapshot;
export const loadCommunityBusinesses = options => businessStore.load(options);
export const onCommunityBusinesses = listener => businessStore.subscribe(listener);
export const businessesForStation = (stationId, records = communityBusinesses()) => records.filter(item => item.stationIds.includes(stationId));

export const businessEmptyText = lang => (noticeCopy[lang] || noticeCopy.en).empty;
export const businessStationEmptyText = lang => ({en:'No businesses are listed for this station.',ms:'Tiada perniagaan disenaraikan untuk stesen ini.','zh-Hans':'本站暂无关联商家。','zh-Hant':'本站暫無關聯商家。'}[lang] || 'No businesses are listed for this station.');
export const businessUnavailableText = lang => (noticeCopy[lang] || noticeCopy.en).unavailable;

export function businessLoadMessage(lang, { showEmpty = false } = {}) {
  const state = businessStore.snapshot(), words = noticeCopy[lang] || noticeCopy.en;
  if (!['idle', 'loading', 'error'].includes(state.status)) return showEmpty && !state.businesses.length ? `<p class="business-load-status muted" role="status">${safeText(words.empty)}</p>` : '';
  const failed = state.status === 'error';
  const message = failed ? (state.hasSnapshot ? words.stale : words.error) : words.loading;
  return `<p class="business-load-status muted" role="status" aria-live="polite">${safeText(message)}${failed ? ` <button type="button" class="text-link" data-business-retry>${safeText(words.retry)}</button>` : ''}</p>`;
}

// Existing public tabs refresh when an administrator publishes a change or the
// visitor returns from another tab. Language changes never trigger a request.
export function watchBusinessChanges(store, { document: doc, window: win, BroadcastChannel: Channel } = {}) {
  const refresh = () => { if (!['idle', 'local'].includes(store.snapshot().status)) store.load({ retry: true }); };
  const visible = () => { if (doc.visibilityState === 'visible') refresh(); };
  const restored = event => { if (event.persisted) refresh(); };
  doc?.addEventListener('visibilitychange', visible);
  win?.addEventListener('pageshow', restored);
  let channel;
  try {
    if (Channel) { channel = new Channel('mutialine-businesses'); channel.addEventListener('message', event => { if (event.data?.type === 'changed') refresh(); }); }
  } catch { /* Returning to the page remains available without this browser API. */ }
  return () => { doc?.removeEventListener('visibilitychange', visible); win?.removeEventListener('pageshow', restored); channel?.close(); };
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') watchBusinessChanges(businessStore, { document, window, BroadcastChannel: globalThis.BroadcastChannel });

// Each active business is a separate feature, even when entrances coincide.
// The short label identifies the saved entrance, never a generated UUID.
export function businessEntranceGeoJSON(records = communityBusinesses(), lang = 'en') {
  return { type: 'FeatureCollection', features: records.map(item => ({
    type: 'Feature', id: item.id, geometry: item.entrance,
    properties: { sourceType: 'demo', example: true, asOf: item.asOf, type: 'entrance', businessId: item.id,
      scenarioId: item.scenarioId, stationId: item.stationId, entranceId: item.entranceId || item.id,
      label: item.entranceId || item.id, name: typeof item.name === 'string' ? item.name : item.name[lang] || item.name.en,
      operatingStatus: item.operatingStatus, osmNodeId: item.entranceReference.nodeId, osmWayId: item.entranceReference.wayId,
      geometryProvenance: 'osm-network-course-scenario', entranceKind: item.entranceReference.kind, realEntranceVerified: false }
  })) };
}
