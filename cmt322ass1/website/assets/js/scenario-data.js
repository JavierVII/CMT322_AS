import { demoScenarios } from './demo-impact-data.js';
import { SCENARIO_LOCALES, SCENARIO_IDS, SCENARIO_STATUSES, SCENARIO_TEXT_LIMITS, scenarioSeedValues, trustedScenarioFields, isScenarioId } from './scenario-contract.js';
const bundledScenarios = demoScenarios.map(item => ({...trustedScenarioFields(item.id), ...scenarioSeedValues(item), summary: item.summary, roadAccess: item.roadAccess, dailyWindow: item.dailyWindow, sourceWindow: item.sourceWindow, version: 0}));

const noticeCopy = {
 en: { loading:'Loading construction information…', error:'Construction information could not be loaded.', stale:'Construction information could not be refreshed. Previously loaded information is shown.', retry:'Try again' },
 ms: { loading:'Memuatkan maklumat pembinaan…', error:'Maklumat pembinaan tidak dapat dimuatkan.', stale:'Maklumat pembinaan tidak dapat disegarkan. Maklumat yang dimuatkan sebelum ini dipaparkan.', retry:'Cuba lagi' },
 'zh-Hans': { loading:'正在加载施工信息…', error:'暂时无法加载施工信息。', stale:'暂时无法刷新施工信息，当前显示上次成功加载的信息。', retry:'重试' },
 'zh-Hant': { loading:'正在載入施工資訊…', error:'暫時無法載入施工資訊。', stale:'暫時無法重新整理施工資訊，目前顯示上次成功載入的資訊。', retry:'重試' }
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
const validDate = value => typeof value==='string' && !value.startsWith('0000') && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const validTime = value => typeof value==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function validatePublicScenarios(payload) {
 if(payload?.ok!==true || !Array.isArray(payload.scenarios) || payload.scenarios.length!==SCENARIO_IDS.length)throw new Error('Incomplete scenario response');
 const seen=new Set();
 for(const item of payload.scenarios){
  const trusted=trustedScenarioFields(item?.id);
  if(!item || !isScenarioId(item.id) || seen.has(item.id) || !trusted || !Object.keys(trusted).every(key=>equivalent(item[key],trusted[key])))throw new Error('Invalid scenario location or provenance');
  seen.add(item.id);
  if(!SCENARIO_STATUSES.includes(item.status))throw new Error('Invalid scenario status');
  if(Object.entries(SCENARIO_TEXT_LIMITS).some(([field,max])=>SCENARIO_LOCALES.some(lang=>typeof item[field]?.[lang]!=='string'||!item[field][lang].trim()||[...item[field][lang]].length>max)))throw new Error('Incomplete scenario translation');
  if(['impactStartAt','impactEndAt','expectedCompletionAt'].some(field=>!validDate(item[field])) || item.impactStartAt>item.impactEndAt || item.expectedCompletionAt<item.impactStartAt || !validTime(item.dailyStart) || !validTime(item.dailyEnd) || item.dailyStart>=item.dailyEnd)throw new Error('Invalid scenario dates');
  if(!equivalent(item.summary,item.description)||!equivalent(item.roadAccess,item.vehicleAccess)||SCENARIO_LOCALES.some(lang=>item.dailyWindow?.[lang]!==item.dailyStart+'–'+item.dailyEnd||item.sourceWindow?.[lang]!==item.impactStartAt+' – '+item.impactEndAt+' · '+item.dailyStart+'–'+item.dailyEnd))throw new Error('Inconsistent scenario details');
  if(item.version!==undefined&&(!Number.isSafeInteger(item.version)||item.version<0))throw new Error('Invalid scenario version');
 }
 return SCENARIO_IDS.map(id=>payload.scenarios.find(item=>item.id===id));
}

export function createScenarioStore({ fetcher = globalThis.fetch?.bind(globalThis), staticPreview = false, timeoutMs = 10000 } = {}) {
  let records = staticPreview ? bundledScenarios : [];
  let status = staticPreview ? 'local' : 'idle';
  let hasSnapshot = staticPreview;
  let inFlight = null;
  let refreshQueued = false;
  const listeners = new Set();
  const snapshot = () => ({ status, hasSnapshot, scenarios: records });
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
        const response = await fetcher('/api/scenarios', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: controller.signal });
        const payload = response.ok ? await response.json() : null;
        if (!response.ok) throw new Error('Scenarios unavailable');
        const received = validatePublicScenarios(payload);
        // A change notification invalidates this request. Publish only the
        // fresh response so old dates and status cannot briefly overwrite
        // the version the administrator has just saved.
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
// as permission to substitute older bundled scenarios.
const here = globalThis.location;
export const scenarioStore = createScenarioStore({ staticPreview: Boolean(here && ['localhost', '127.0.0.1', '[::1]'].includes(here.hostname) && here.port === '3220') });
export const communityScenarios = () => scenarioStore.snapshot().scenarios;
export const communityScenariosAvailable = () => scenarioStore.snapshot().hasSnapshot;
export const loadCommunityScenarios = options => scenarioStore.load(options);
export const onCommunityScenarios = listener => scenarioStore.subscribe(listener);
export const scenarioForStation = (stationId, records = communityScenarios()) => records.find(item => item.stationId===stationId);


export function scenarioLoadMessage(lang, state = scenarioStore.snapshot()) {
  const words = noticeCopy[lang] || noticeCopy.en;
  if (!['idle', 'loading', 'error'].includes(state.status)) return '';
  const failed = state.status === 'error';
  const message = failed ? (state.hasSnapshot ? words.stale : words.error) : words.loading;
  return `<p class="scenario-load-status muted" role="status" aria-live="polite">${safeText(message)}${failed ? ` <button type="button" class="text-link" data-scenario-retry>${safeText(words.retry)}</button>` : ''}</p>`;
}

// Existing public tabs refresh when an administrator publishes a change or the
// visitor returns from another tab. Language changes never trigger a request.
export function watchScenarioChanges(store, { document: doc, window: win, BroadcastChannel: Channel } = {}) {
  const refresh = () => { if (!['idle', 'local'].includes(store.snapshot().status)) store.load({ retry: true }); };
  const visible = () => { if (doc.visibilityState === 'visible') refresh(); };
  const restored = event => { if (event.persisted) refresh(); };
  doc?.addEventListener('visibilitychange', visible);
  win?.addEventListener('pageshow', restored);
  let channel;
  try {
    if (Channel) { channel = new Channel('mutialine-scenarios'); channel.addEventListener('message', event => { if (event.data?.type === 'changed') refresh(); }); }
  } catch { /* Returning to the page remains available without this browser API. */ }
  return () => { doc?.removeEventListener('visibilitychange', visible); win?.removeEventListener('pageshow', restored); channel?.close(); };
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') watchScenarioChanges(scenarioStore, { document, window, BroadcastChannel: globalThis.BroadcastChannel });


// The geometry and station catalogue remain available independently of editable
// metadata. A failed first request never fills current status or dates from it.
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
export const scenarioReferences=freeze(SCENARIO_IDS.map(id=>trustedScenarioFields(id)));
export const scenarioReferenceForStation=stationId=>scenarioReferences.find(item=>item.stationId===stationId);
export function scenarioGeometryGeoJSON(records=communityScenarios()){
 return {type:'FeatureCollection',features:scenarioReferences.flatMap(reference=>{
  const current=records.find(item=>item.id===reference.id);
  return Object.entries(reference.geometry).map(([type,geometry])=>({type:'Feature',id:reference.id+'-'+type,geometry,
   properties:{sourceType:'demo',example:true,asOf:reference.asOf,scenarioId:reference.id,stationId:reference.stationId,type,...(current?{status:current.status}:{}),geometryProvenance:'osm-network-course-scenario',osmGeometryUsed:true,realWorksVerified:false,navigationSuitable:false}
  }));
 })};
}
