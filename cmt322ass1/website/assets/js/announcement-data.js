import { demoAnnouncements } from './demo-impact-data.js';

const languages = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const textFields = ['title', 'summary', 'body', 'locationText', 'dailyWindow', 'sourceWindow', 'roadAccess', 'pedestrianAccess', 'businessAccess'];
const editableStations = new Set(['S07', 'S08', 'S09', 'S19', 'S20']);
const legacyIds = new Set(demoAnnouncements.map(item => item.id));
const newIdPattern = /^AN-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const noticeCopy = {
  en: { loading: 'Loading announcements…', error: 'The latest announcements could not be loaded.', stale: 'The latest announcements could not be refreshed. Previously loaded information is shown.', retry: 'Try again', empty: 'There are no community announcements at the moment.', unavailable: 'This announcement is no longer available. Browse the current announcements.' },
  ms: { loading: 'Memuatkan pengumuman…', error: 'Pengumuman terkini tidak dapat dimuatkan.', stale: 'Pengumuman terkini tidak dapat disegarkan. Maklumat yang dimuatkan sebelum ini dipaparkan.', retry: 'Cuba lagi', empty: 'Tiada pengumuman komuniti buat masa ini.', unavailable: 'Pengumuman ini tidak lagi tersedia. Lihat pengumuman semasa.' },
  'zh-Hans': { loading: '正在加载公告…', error: '暂时无法加载最新公告。', stale: '暂时无法刷新公告，当前显示上次成功加载的信息。', retry: '重试', empty: '目前暂无社区公告。', unavailable: '这条公告已不可用，请浏览当前公告。' },
  'zh-Hant': { loading: '正在載入公告…', error: '暫時無法載入最新公告。', stale: '暫時無法重新整理公告，目前顯示上次成功載入的資訊。', retry: '重試', empty: '目前暫無社區公告。', unavailable: '這則公告已無法查看，請瀏覽目前的公告。' }
};
const safeText = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

// Validate the public contract before replacing a successfully loaded snapshot.
// A failed or incomplete response must never silently restore bundled content.
export function validatePublicAnnouncements(payload) {
  if (payload?.ok !== true || !Array.isArray(payload.announcements)) throw new Error('Invalid announcement response');
  const seen = new Set();
  for (const item of payload.announcements) {
    if (!item || (!legacyIds.has(item.id) && !newIdPattern.test(item.id)) || seen.has(item.id) || item.sourceType !== 'demo' || !editableStations.has(item.stationId) || item.scenarioId !== `DEMO-${item.stationId}` || !Array.isArray(item.stationIds) || item.stationIds.length !== 1 || item.stationIds[0] !== item.stationId) throw new Error('Invalid announcement identity');
    seen.add(item.id);
    if (!['roadClosure', 'progressUpdate', 'officialStatement'].includes(item.category) || !['planned', 'inProgress', 'completed'].includes(item.currentStatus)) throw new Error('Invalid announcement classification');
    if (textFields.some(field => languages.some(lang => typeof item[field]?.[lang] !== 'string' || !item[field][lang].trim()))) throw new Error('Incomplete announcement translation');
    if (['publishAt', 'impactStartAt', 'impactEndAt'].some(field => !/^\d{4}-\d{2}-\d{2}$/.test(item[field]) || !Number.isFinite(Date.parse(item[field]))) || item.impactStartAt > item.impactEndAt) throw new Error('Invalid announcement dates');
    if (item.version !== undefined && (!Number.isSafeInteger(item.version) || item.version < 0)) throw new Error('Invalid announcement version');
  }
  return payload.announcements;
}

export function createAnnouncementStore({ fetcher = globalThis.fetch?.bind(globalThis), staticPreview = false, timeoutMs = 10000 } = {}) {
  let records = staticPreview ? demoAnnouncements : [];
  let status = staticPreview ? 'local' : 'idle';
  let hasSnapshot = staticPreview;
  let inFlight = null;
  let refreshQueued = false;
  const listeners = new Set();
  const snapshot = () => ({ status, hasSnapshot, announcements: records });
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
        const response = await fetcher('/api/announcements', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: controller.signal });
        const payload = response.ok ? await response.json() : null;
        if (!response.ok) throw new Error('Announcements unavailable');
        const received = validatePublicAnnouncements(payload);
        // A change notification invalidates this request, including an empty
        // response. Do not let consumers discard deep links before the fresh
        // request can confirm whether the announcement exists.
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
// as permission to substitute older bundled announcements.
const here = globalThis.location;
export const announcementStore = createAnnouncementStore({ staticPreview: Boolean(here && ['localhost', '127.0.0.1', '[::1]'].includes(here.hostname) && here.port === '3220') });
export const communityAnnouncements = () => announcementStore.snapshot().announcements;
export const communityAnnouncementsAvailable = () => announcementStore.snapshot().hasSnapshot;
export const loadCommunityAnnouncements = options => announcementStore.load(options);
export const onCommunityAnnouncements = listener => announcementStore.subscribe(listener);
export const announcementsForStation = (stationId, records = communityAnnouncements()) => records.filter(item => item.stationIds.includes(stationId)).sort((a,b)=>Date.parse(b.publishAt)-Date.parse(a.publishAt)||a.id.localeCompare(b.id));

export const announcementEmptyText = lang => (noticeCopy[lang] || noticeCopy.en).empty;
export const announcementUnavailableText = lang => (noticeCopy[lang] || noticeCopy.en).unavailable;

export function announcementLoadMessage(lang, { showEmpty = false } = {}) {
  const state = announcementStore.snapshot(), words = noticeCopy[lang] || noticeCopy.en;
  if (!['idle', 'loading', 'error'].includes(state.status)) return showEmpty && !state.announcements.length ? `<p class="announcement-load-status muted" role="status">${safeText(words.empty)}</p>` : '';
  const failed = state.status === 'error';
  const message = failed ? (state.hasSnapshot ? words.stale : words.error) : words.loading;
  return `<p class="announcement-load-status muted" role="status" aria-live="polite">${safeText(message)}${failed ? ` <button type="button" class="text-link" data-announcement-retry>${safeText(words.retry)}</button>` : ''}</p>`;
}

// Existing public tabs refresh when an administrator publishes a change or the
// visitor returns from another tab. Language changes never trigger a request.
export function watchAnnouncementChanges(store, { document: doc, window: win, BroadcastChannel: Channel } = {}) {
  const refresh = () => { if (!['idle', 'local'].includes(store.snapshot().status)) store.load({ retry: true }); };
  const visible = () => { if (doc.visibilityState === 'visible') refresh(); };
  const restored = event => { if (event.persisted) refresh(); };
  doc?.addEventListener('visibilitychange', visible);
  win?.addEventListener('pageshow', restored);
  let channel;
  try {
    if (Channel) { channel = new Channel('mutialine-announcements'); channel.addEventListener('message', event => { if (event.data?.type === 'changed') refresh(); }); }
  } catch { /* Returning to the page remains available without this browser API. */ }
  return () => { doc?.removeEventListener('visibilitychange', visible); win?.removeEventListener('pageshow', restored); channel?.close(); };
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') watchAnnouncementChanges(announcementStore, { document, window, BroadcastChannel: globalThis.BroadcastChannel });
