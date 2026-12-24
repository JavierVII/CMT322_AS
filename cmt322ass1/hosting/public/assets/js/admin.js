import { a as accountText } from './account-strings.js';
import {
  locale,
  setLocale,
  onLocaleChange,
  formatDate,
  locales,
  languageNames,
  localeSaveFailed,
  t,
  content,
} from './i18n.js';
import { adminStrings } from './admin-strings.js';
import { stations } from './route-data.js';
import { authRequest, isRecoverySession, recoveryURL, observeSession, sessionRevision } from './auth-api.js';
import { createAnnouncementManager, announcementText as n } from './admin-announcements.js';
import { createBusinessManager, businessText as b } from './admin-businesses.js';
import { createScenarioManager, scenarioText as sc } from './admin-scenarios.js';

const statuses = ['Submitted', 'In Review', 'In Progress', 'Resolved'];
const statusClass = ['', 'review', 'progress', 'resolved'];
const roles = ['', 'administrator', 'project-team', 'contractor'];
const nextStatuses = {
  Submitted: ['Submitted', 'In Review'],
  'In Review': ['In Review', 'In Progress', 'Resolved'],
  'In Progress': ['In Progress', 'Resolved'],
  Resolved: [],
};
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const a = (key, vars = {}) =>
  Object.entries(vars).reduce(
    (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
    adminStrings[locale()][key] ?? adminStrings.en[key] ?? key,
  );
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${name === 'refresh' ? '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1A8 8 0 0 1 20 12M4 12a8 8 0 0 0 13.9 5.9"/>' : name === 'back' ? '<path d="m14 5-7 7 7 7M7 12h13"/>' : '<path d="M4 12h16m-6-6 6 6-6 6"/>'}</svg>`;
const params = new URLSearchParams(location.search);
const siteSource = params.get('source') === 'official' ? 'official' : 'demo';
const state = {
  session: null,
  sessionError: '',
  records: [],
  counts: null,
  total: 0,
  page: 1,
  pageSize: 20,
  status: 'Submitted',
  station: '',
  source: '',
  q: '',
  searchDraft: '',
  listLoading: false,
  listError: '',
  selectedId: '',
  record: null,
  detailLoading: false,
  detailError: '',
  draft: null,
  saveError: '',
  message: '',
  saving: false,
  conflict: false,
  mobileDetail: false,
  listScroll: 0,
  queueScrollY: 0,
};
let listSequence = 0,
  detailSequence = 0,
  sessionSequence = 0,
  privateEpoch = 0,
  focusedRenderSequence = 0;
let section = ['announcements', 'businesses', 'scenarios'].includes(params.get('section'))
  ? params.get('section')
  : 'feedback';
const byId = (id) => document.getElementById(id);
const date = (iso) => {
  try {
    return formatDate(iso);
  } catch {
    return a('notRecorded');
  }
};
const stationName = (record) =>
  content(record.locationNameSnapshot) ||
  stations.find((s) => s.id === record.locationId)?.name ||
  record.locationId ||
  a('notRecorded');
const statusLabel = (status) =>
  statuses.includes(status) ? t(`tr.stage${statuses.indexOf(status)}`) : a('notRecorded');
const badge = (status) =>
  `<span class="admin-badge admin-badge-${statusClass[statuses.indexOf(status)] || 'submitted'}">${esc(statusLabel(status))}</span>`;
const dirty = () =>
  !!state.draft &&
  !!state.record &&
  (state.draft.publicReply !== '' ||
    state.draft.internalNote !== '' ||
    state.draft.status !== state.record.status ||
    state.draft.assignedTo !== (state.record.assignedTo || ''));
const activeManager = () =>
  section === 'announcements'
    ? notices
    : section === 'businesses'
      ? businesses
      : section === 'scenarios'
        ? scenarios
        : null;
const allowDiscard = () =>
  !state.saving &&
  !notices.busy() &&
  !businesses.busy() &&
  !scenarios.busy() &&
  (activeManager()
    ? activeManager().allowDiscard()
    : (!dirty() && !state.pendingRequest) ||
      window.confirm(state.pendingRequest ? n('pendingLeave') : a('unsaved')));
const draftFor = (record) => ({
  status: record.status,
  publicReply: '',
  internalNote: '',
  assignedTo: record.assignedTo || '',
  actionId: null,
  expectedVersion: record.version,
  expectedUserId: state.session?.user?.id,
});
const safeAuthURL = (url, fallback) => {
  try {
    const u = new URL(url || fallback, location.origin);
    return u.origin === location.origin ? u.href : new URL(fallback, location.origin).href;
  } catch {
    return new URL(fallback, location.origin).href;
  }
};
const loginURL = () => {
  const query = new URLSearchParams({ source: siteSource }),
    current = new URL(location.href).searchParams;
  const key =
    section === 'scenarios'
      ? 'scenario'
      : section === 'businesses'
        ? 'business'
        : section === 'announcements'
          ? 'announcement'
          : 'id';
  const selected =
    activeManager()?.state.selectedId ||
    (state.selectedId && section === 'feedback' && state.selectedId) ||
    current.get(key);
  const valid =
    section === 'scenarios'
      ? /^DEMO-(?:S07|S08|S09|S19|S20)$/
      : section === 'businesses'
        ? /^(?:new|DB0[1-8]|BU-[0-9a-f-]{36})$/i
        : section === 'announcements'
          ? /^(?:new|DA0[1-6]|AN-[0-9a-f-]{36})$/i
          : /^FB-\d{8}-[A-F0-9]{8}$/;
  if (section !== 'feedback') query.set('section', section);
  if (selected && valid.test(selected)) query.set(key, selected);
  return safeAuthURL(
    `/login?returnTo=${encodeURIComponent('/admin?' + query)}&source=${siteSource}`,
    '/login?returnTo=%2Fadmin',
  );
};
const logoutURL = () => loginURL();
const announce = (message) => {
  byId('admin-announcer').textContent = message;
};
const notices = createAnnouncementManager({
  api,
  render,
  getSession: () => state.session,
  announce,
  common: a,
  captureResultFocus: () => captureMutationResultFocus('announcements'),
});
const businesses = createBusinessManager({
  api,
  render,
  getSession: () => state.session,
  announce,
  common: a,
  captureResultFocus: () => captureMutationResultFocus('businesses'),
});
const scenarios = createScenarioManager({
  api,
  render,
  getSession: () => state.session,
  announce,
  common: a,
  captureResultFocus: () => captureMutationResultFocus('scenarios'),
});

function clearPrivate() {
  listSequence++;
  detailSequence++;
  sessionSequence++;
  privateEpoch++;
  notices.clear();
  businesses.clear();
  scenarios.clear();
  Object.assign(state, {
    records: [],
    counts: null,
    total: 0,
    record: null,
    draft: null,
    selectedId: '',
    q: '',
    searchDraft: '',
    page: 1,
    saveError: '',
    message: '',
    conflict: false,
    saving: false,
    listLoading: false,
    detailLoading: false,
    listError: '',
    detailError: '',
    mobileDetail: false,
    pendingRequest: null,
  });
}
function loseAccess(status) {
  clearPrivate();
  state.session = { authenticated: status === 403, authorized: false };
  state.sessionError = status === 403 ? '' : 'errorSession';
  render();
}
async function parseAdminResponse(response) {
  let body;
  try {
    body = await response.json();
  } catch {
    throw { status: response.status, code: 'unavailable' };
  }
  if (body?.error === 'recoveryRequired') {
    clearPrivate();
    state.session = null;
    render();
    location.replace(recoveryURL());
    throw { status: response.status, code: 'recoveryRequired' };
  }
  if (!response.ok || body.ok === false) {
    const code = typeof body.error === 'string' ? body.error : body.error?.code || body.code || 'unavailable';
    if (code === 'sessionChanged') loseAccess(401);
    throw {
      status: response.status,
      code,
      errors: body.errors || body.error?.errors || {},
      currentVersion: body.currentVersion,
    };
  }
  return body;
}
async function api(url, options = {}) {
  const revision = sessionRevision();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let response;
  try {
    response = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json', 'X-MutiaLine-Request': '1' } : {}),
        ...options.headers,
      },
    });
    if (response.status === 401 || response.status === 403) loseAccess(response.status);
    const body = await parseAdminResponse(response);
    observeSession(body, revision);
    return body;
  } catch (error) {
    if (controller.signal.aborted) throw { status: response?.status ?? 0, code: 'timeout' };
    if (typeof error?.status === 'number') throw error;
    throw { status: response?.status ?? 0, code: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}
function errorKey(error) {
  if (error.status === 401 || error.status === 403) return 'errorSession';
  if (error.code === 'timeout') return 'errorTimeout';
  if (
    error.code === 'versionConflict' ||
    error.code === 'actionConflict' ||
    error.code === 'closed' ||
    error.status === 409
  )
    return 'conflict';
  if (error.code === 'replyRequired') return 'replyRequired';
  if (error.status === 429) return 'errorRate';
  if (error.status === 404) return 'errorMissing';
  if (error.status >= 400 && error.status < 500) return 'errorInvalid';
  return 'errorUnavailable';
}
function canFocusMutationResult(workspace) {
  const active = document.activeElement;
  return (
    state.session?.authorized &&
    section === workspace &&
    !document.hidden &&
    (!active || active === document.body || active === document.documentElement)
  );
}
function captureMutationResultFocus(workspace) {
  const sequence = focusedRenderSequence;
  return () => sequence === focusedRenderSequence && canFocusMutationResult(workspace);
}
function restoreFocus(snapshot) {
  if (!snapshot?.id) return;
  const node = byId(snapshot.id);
  if (!node) return;
  node.focus({ preventScroll: true });
  if (snapshot.start != null && node.setSelectionRange)
    try {
      node.setSelectionRange(snapshot.start, snapshot.end);
    } catch {}
}
function render() {
  const main = byId('admin-main'),
    sameSection = main.dataset.section === section;
  const active = document.activeElement;
  // A later redraw must not turn the user's chosen control into apparent idle BODY focus.
  if (active && active !== document.body && active !== document.documentElement) focusedRenderSequence++;
  const focus = { id: active?.id, start: active?.selectionStart, end: active?.selectionEnd };
  const listScroll = sameSection
    ? (document.querySelector('.admin-record-list')?.scrollTop ?? (activeManager() ? 0 : state.listScroll))
    : 0;
  const disclosures = new Map(
    [...document.querySelectorAll('#admin-main details[data-admin-disclosure]')].map((node) => [
      node.dataset.adminDisclosure,
      node.open,
    ]),
  );
  const restoreView = () => {
    const list = document.querySelector('.admin-record-list');
    if (list) list.scrollTop = listScroll;
    for (const node of document.querySelectorAll('#admin-main details[data-admin-disclosure]'))
      if (disclosures.has(node.dataset.adminDisclosure))
        node.open = disclosures.get(node.dataset.adminDisclosure);
    restoreFocus(focus);
  };
  document.documentElement.lang = locale();
  document.title = `${section === 'scenarios' ? sc('title') : section === 'businesses' ? b('title') : section === 'announcements' ? n('title') : a('title')} · MutiaLine Hub`;
  renderHeader();
  main.dataset.section = section;
  if (!state.session?.authorized) {
    main.className = '';
    renderGate(main);
    restoreFocus(focus);
    return;
  }
  main.className = `admin-main${(activeManager() ? activeManager().state.mobileDetail : state.mobileDetail) ? ' is-detail' : ''}${section === 'announcements' ? ' is-announcements' : section === 'businesses' ? ' is-businesses' : section === 'scenarios' ? ' is-scenarios' : ''}`;
  const navigation = `
    <nav class="admin-workspace-nav" aria-label="${esc(a('administration'))}">
    <button type="button" id="admin-section-feedback" data-section="feedback" aria-current="${section === 'feedback' ? 'page' : 'false'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/></svg>${esc(n('navFeedback'))}</button>
    <button type="button" id="admin-section-announcements" data-section="announcements" aria-current="${section === 'announcements' ? 'page' : 'false'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/></svg>${esc(n('navAnnouncements'))}</button>
    <button type="button" id="admin-section-businesses" data-section="businesses" aria-current="${section === 'businesses' ? 'page' : 'false'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m4 3-2 6v3a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2V9l-2-6Z"/><path d="M4 15v6h16v-6M9 21v-5h6v5M2 9h20"/></svg>${esc(b('navBusinesses'))}</button>
    <button type="button" id="admin-section-scenarios" data-section="scenarios" aria-current="${section === 'scenarios' ? 'page' : 'false'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3 7 6-3 6 3 6-3v16l-6 3-6-3-6 3ZM9 4v16M15 7v16"/></svg>${esc(sc('navScenarios'))}</button></nav>`;
  if (activeManager()) {
    main.innerHTML = navigation + activeManager().html();
    restoreView();
    return;
  }
  main.innerHTML =
    navigation +
    `<div class="admin-title-row admin-module-heading"><div class="admin-module-intro"><h1>${esc(a('title'))}</h1><p>${esc(a('intro'))}</p></div><button id="admin-refresh" class="admin-button" type="button" data-action="refresh" ${state.saving ? 'disabled' : ''} aria-label="${esc(a('refresh'))}">${icon('refresh')}<span class="admin-refresh-text">${esc(a('refresh'))}</span></button></div>
  <div class="admin-status-tabs" role="group" aria-label="${esc(t('tr.current'))}">${['', ...statuses].map((status, i) => `<button type="button" id="admin-status-${i}" data-status="${esc(status)}" aria-pressed="${state.status === status}">${esc(status ? statusLabel(status) : a('all'))}<span class="admin-count">${state.counts == null ? '—' : esc(state.counts[status || 'all'] ?? 0)}</span></button>`).join('')}</div>

    <form id="admin-filters" class="admin-filters" role="search">
    <div class="admin-field admin-search-field">
    <label for="admin-search">${esc(a('searchLabel'))}</label>
    <input id="admin-search" name="q" type="search" maxlength="100" value="${esc(state.searchDraft)}" autocomplete="off"></div>
    <div class="admin-field">
    <label for="admin-station">${esc(a('station'))}</label>
    <select id="admin-station"><option value="">${esc(a('allStations'))}</option>${stations.map((s) => `<option value="${s.id}" ${state.station === s.id ? 'selected' : ''}>${s.id} · ${esc(s.name)}</option>`).join('')}</select></div>
    <div class="admin-field">
    <label for="admin-source">${esc(a('source'))}</label>
    <select id="admin-source">${['', 'demo', 'official'].map((s) => `<option value="${s}" ${state.source === s ? 'selected' : ''}>${esc(a(s || 'allSources'))}</option>`).join('')}</select></div>
    <button class="admin-button" type="submit">${esc(a('search'))}</button></form>
  <button class="admin-button admin-mobile-back" id="admin-back" type="button" data-action="back" ${state.saving || state.pendingRequest ? 'disabled' : ''}>${icon('back')}${esc(a('back'))}</button>
  <div class="admin-workbench"><section class="admin-list-panel" aria-labelledby="admin-queue-title" aria-busy="${state.listLoading}">${renderList()}</section><section class="admin-detail" aria-labelledby="admin-detail-title" aria-busy="${state.detailLoading}">${renderDetail()}</section></div>`;
  restoreView();
}
function renderHeader() {
  const user = state.session?.user;
  byId('admin-header').innerHTML =
    `<a class="skip-link" href="#admin-main">${esc(t('common.skip'))}</a>
    <div class="admin-header">
    <div class="admin-header-inner"><a class="admin-brand" href="index.html?source=${siteSource}" data-leave><img src="assets/brand-logo-light.svg" width="236" height="68" alt="MutiaLine Hub"><span>${esc(a('administration'))}</span></a>
    <div class="admin-header-actions">
    <div class="admin-language" role="group" aria-label="${esc(t('common.language'))}">${locales.map((code, i) => `
    <button id="admin-locale-${code}" type="button" data-admin-locale="${code}" lang="${code}" aria-label="${esc(languageNames[code])}" aria-pressed="${locale() === code}">${['EN', 'BM', '简体', '繁體'][i]}</button>`).join('')}</div><a class="admin-return" href="index.html?source=${siteSource}" data-leave>${esc(a('viewSite'))} ↗</a>${state.session?.authenticated ? `
    <div class="admin-user"><span class="admin-user-name">${esc(user?.displayName || user?.name || user?.email || a('administrator'))}</span><a id="admin-signout" href="${esc(logoutURL())}" target="_top" data-action="signout">${esc(a('signOut'))}</a></div>` : ''}</div></div></div>${localeSaveFailed() ? `
    <p class="admin-locale-warning" role="status">${esc(a('localeWarning'))}</p>` : ''}`;
}
function renderGate(main) {
  const loading = state.session === null && !state.sessionError;
  const denied = state.session?.authenticated && !state.session?.authorized;
  main.innerHTML = `
    <section class="admin-gate"><span class="admin-gate-mark">MUTIALINE HUB / ${esc(a('administration'))}</span><h1>${esc(a(loading ? 'verifying' : denied ? 'deniedTitle' : 'gateTitle'))}</h1>${state.sessionError ? `
    <div class="admin-message admin-message-error" role="alert">${esc(['sessionLogout', 'sessionUnavailable', 'errorSessionChanged', 'sessionIdleExpired'].includes(state.sessionError) ? accountText(state.sessionError) : a(state.sessionError))}</div>` : ''}${!loading ? `<p>${esc(denied ? a('deniedText') : sc('gateIntro'))}</p>${denied ? `<a class="admin-button admin-button-primary" href="/account?source=${siteSource}">${esc({ en: 'My account', ms: 'Akaun saya', 'zh-Hans': '我的账户', 'zh-Hant': '我的帳戶' }[locale()])}</a>` : `<a class="admin-button admin-button-primary" id="admin-signin" href="${esc(loginURL())}" target="_top">${esc(a('signIn'))}${icon('next')}</a>`}${state.sessionError && state.sessionError !== 'errorSession' ? `
    <button type="button" class="admin-button" data-action="session">${esc(a('retry'))}</button>` : ''}
    <p class="admin-help">${esc(a('publicAccess'))}</p>` : ''}</section>`;
}
function renderList() {
  return `<div class="admin-list-heading"><h2 id="admin-queue-title">${esc(a('queue'))}</h2><span class="admin-total">${state.listLoading ? esc(a('loading')) : esc(locale() === 'en' && state.total === 1 ? '1 record' : a('count', { count: state.total }))}</span></div>
  ${state.listError ? `
    <div class="admin-empty">
    <p class="admin-message admin-message-error" role="alert">${esc(a(state.listError))}</p>
    <button type="button" class="admin-button" data-action="list-retry">${esc(a('retry'))}</button></div>` : state.listLoading ? `
    <div class="admin-empty" role="status">${esc(a('loading'))}</div>` : state.records.length ? `
    <ul class="admin-record-list">${state.records.map((record) => `
    <li>
    <button type="button" id="record-${esc(record.id)}" class="admin-record-button" data-record="${esc(record.id)}" aria-current="${state.selectedId === record.id}"><span class="admin-record-title">${esc(record.title)}</span><span class="admin-record-context admin-record-meta"><span>${esc(record.locationId)} · ${esc(stationName(record))}</span>${badge(record.status)}</span><time class="admin-record-timing" datetime="${esc(record.submittedAt)}">${esc(date(record.submittedAt))}</time><span class="admin-record-reference admin-record-id">${esc(record.id)}</span></button></li>`).join('')}</ul>` : `
    <div class="admin-empty"><h2>${esc(a('emptyTitle'))}</h2><p>${esc(a('emptyText'))}</p>
    <button type="button" class="admin-button" data-action="clear-filters">${esc(a('clearFilters'))}</button></div>`}
  ${!state.listLoading && !state.listError ? `
    <div class="admin-pagination">
    <button type="button" id="admin-prev" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''} aria-label="${esc(a('previous'))}">←</button><span>${esc(a('page', { page: state.page, pages: Math.max(1, Math.ceil(state.total / state.pageSize)) }))}</span>
    <button type="button" id="admin-next" data-page="${state.page + 1}" ${state.page * state.pageSize >= state.total ? 'disabled' : ''} aria-label="${esc(a('next'))}">→</button></div>` : ''}`;
}
function renderDetail() {
  if (state.detailLoading)
    return `<div class="admin-empty admin-detail-placeholder" role="status"><h2 id="admin-detail-title">${esc(a('loading'))}</h2></div>`;
  if (state.detailError)
    return `<div class="admin-empty"><h2 id="admin-detail-title">${esc(a('record'))}</h2><p class="admin-message admin-message-error" role="alert">${esc(a(state.detailError))}</p><button class="admin-button" type="button" data-action="detail-retry">${esc(a('retry'))}</button></div>`;
  const record = state.record;
  if (!record)
    return `<div class="admin-empty admin-detail-placeholder"><h2 id="admin-detail-title">${esc(a('selectTitle'))}</h2><p>${esc(a('selectText'))}</p></div>`;
  const source = record.source === 'official' ? 'official' : 'demo';
  return `<div class="admin-detail-head"><div class="admin-record-top"><span class="admin-record-id">${esc(record.id)}</span>${badge(record.status)}</div><h2 id="admin-detail-title" tabindex="-1">${esc(record.title)}</h2><div class="admin-detail-context"><span>${esc(a(source))}</span><span>·</span><span>${esc(record.locationId)} · ${esc(stationName(record))}</span></div></div>
  <dl class="admin-metadata"><div><dt>${esc(a('category'))}</dt><dd>${esc(t('fb.category.' + record.category))}</dd></div><div><dt>${esc(a('submitted'))}</dt><dd><time datetime="${esc(record.submittedAt)}">${esc(date(record.submittedAt))}</time></dd></div><div><dt>${esc(a('email'))}</dt><dd>${esc(record.email || a('noEmail'))}</dd></div><div><dt>${esc(a('assignment'))}</dt><dd>${esc(a(record.assignedTo || 'unassigned'))}</dd></div></dl>
  <section class="admin-detail-section"><div class="admin-section-heading"><h3>${esc(a('description'))}</h3><a href="map.html?source=${source}&view=streets&station=${encodeURIComponent(record.locationId)}" target="_blank" rel="noopener noreferrer">${esc(a('map'))} ↗</a></div><p class="admin-description">${esc(record.description)}</p></section>
  <section class="admin-detail-section admin-feedback-action"><div class="admin-section-heading"><h3>${esc(a('nextAction'))}</h3></div>${record.status === 'Resolved' && !dirty() ? renderFeedbackStatus() : ''}${record.status === 'Resolved' ? `<p class="admin-message">${esc(a('closed'))}</p>` : ''}${record.status !== 'Resolved' || dirty() ? renderActionForm(record) : ''}</section>
  <details class="notice-history admin-feedback-history" data-admin-disclosure="feedback-history-${esc(record.id)}"><summary>${esc(a('timeline'))}<span>${(record.history || []).length}</span></summary><p class="admin-time-note">${esc(a('timeZone'))}</p><ol class="admin-activity">${(record.history || []).map((event, i) => renderEvent(event, i)).join('')}</ol></details>`;
}
function renderEvent(event, index) {
  const actor = event.actor?.name || event.actor?.email || event.actorName || event.actorEmail || '';
  return `
    <li>
    <div class="admin-activity-top"><strong>${esc(statusLabel(event.status))}</strong><time datetime="${esc(event.timestamp)}">${esc(date(event.timestamp))}</time></div>${actor ? `
    <div class="admin-activity-actor">${esc(actor)}</div>` : ''}${event.assignedTo ? `
    <div class="admin-help">${esc(a('assignment'))}: ${esc(a(event.assignedTo))}</div>` : ''}${event.publicReply ? `
    <div class="admin-note"><span class="admin-note-label">${esc(a('publicReply'))} · ${esc(a('publicBadge'))}</span><p>${esc(event.publicReply)}</p></div>` : ''}${event.internalNote ? `
    <div class="admin-note admin-note-private"><span class="admin-note-label">${esc(a('internalNote'))} · ${esc(a('internalBadge'))}</span><p>${esc(event.internalNote)}</p></div>` : ''}${!event.publicReply && !event.internalNote ? `
    <p class="admin-help">${esc(a(index === 0 ? 'submittedEvent' : 'actionRecorded'))}</p>` : ''}</li>`;
}
function renderFeedbackStatus() {
  return `${state.message ? `<p id="admin-save-success" class="admin-message" role="status" tabindex="-1">${esc(a(state.message))}</p>` : ''}${state.saveError ? `<div id="admin-save-error" class="admin-message admin-message-error" role="alert" tabindex="-1">${esc(a(state.saveError))}${state.conflict ? `<br><button type="button" class="admin-button" data-action="reload-latest">${esc(a('reloadLatest'))}</button>` : ''}</div>` : ''}`;
}
function renderActionForm(record) {
  const draft = state.draft || draftFor(record),
    closed = record.status === 'Resolved',
    disabled = !inQueue(record.id) || state.detailLoading || state.saving || !!state.pendingRequest || closed;
  const options = nextStatuses[record.status] || [];
  const retaining = !closed && draft.status === record.status;
  return `
    <form id="admin-action-form" class="admin-action-form" novalidate>
    <div class="admin-action-pair">
    <div class="admin-field">
    <label for="admin-next-status">${esc(a('nextStatus'))}</label>
    <select id="admin-next-status" ${retaining ? 'aria-describedby="admin-retain-status"' : ''} ${disabled ? 'disabled' : ''}>${(options.length ? options : [record.status]).map((status) => `<option value="${esc(status)}" ${draft.status === status ? 'selected' : ''}>${esc(statusLabel(status))}</option>`).join('')}</select>
    ${retaining ? `<p id="admin-retain-status" class="admin-help">${esc(a('retainStatus'))}</p>` : ''}</div>
    <div class="admin-field">
    <label for="admin-assigned">${esc(a('assignment'))}</label>
    <select id="admin-assigned" ${disabled ? 'disabled' : ''}>${roles.map((role) => `<option value="${role}" ${draft.assignedTo === role ? 'selected' : ''}>${esc(a(role || 'unassigned'))}</option>`).join('')}</select></div></div>
    <p class="admin-help">${esc(a('assignmentHelp'))}</p>

    <div class="admin-field admin-reply-public">
    <label for="admin-public-reply">${esc(a('publicReply'))}${draft.status === 'Resolved' ? ' *' : ''}</label>
    <p id="admin-public-help" class="admin-help">${esc(a('publicHelp'))}</p>
    <textarea id="admin-public-reply" rows="4" aria-describedby="admin-public-help admin-public-count" ${disabled ? 'readonly' : ''}>${esc(draft.publicReply)}</textarea><span id="admin-public-count" class="admin-field-count">${esc(a('characterCount', { count: [...draft.publicReply].length }))}</span></div>

    <div class="admin-field admin-reply-private">
    <label for="admin-internal-note">${esc(a('internalNote'))}</label>
    <p id="admin-internal-help" class="admin-help">${esc(a('internalHelp'))}</p>
    <textarea id="admin-internal-note" rows="3" aria-describedby="admin-internal-help admin-internal-count" ${disabled ? 'readonly' : ''}>${esc(draft.internalNote)}</textarea><span id="admin-internal-count" class="admin-field-count">${esc(a('characterCount', { count: [...draft.internalNote].length }))}</span></div>

    <div class="admin-feedback-save">${renderFeedbackStatus()}
    <div class="admin-form-footer">
    <div class="admin-save-context"><span id="admin-draft-label" class="admin-draft-label" ${dirty() ? '' : 'hidden'}>${esc(a('draft'))}</span><span class="admin-help">${esc(a('timeZone'))}</span></div>
    <button type="submit" id="admin-save" class="admin-button admin-button-primary" ${!inQueue(record.id) || state.detailLoading || state.saving || closed || state.conflict ? 'disabled' : ''}>${esc(state.pendingRequest ? n('retrySave') : a(state.saving ? 'saving' : 'save'))}${icon('next')}</button></div></div></form>`;
}

async function loadSession() {
  const seq = ++sessionSequence;
  state.sessionError = '';
  state.session = null;
  render();
  try {
    const session = await api('/api/admin/session');
    if (seq !== sessionSequence) return;
    if (isRecoverySession(session)) {
      clearPrivate();
      state.session = null;
      render();
      location.replace(recoveryURL());
      return;
    }
    state.session = session;
    render();
    if (session.authorized) {
      if (activeManager()) {
        await activeManager().enter();
        return;
      }
      const params = new URLSearchParams(location.search);
      const initialId = params.get('id');
      if (initialId) {
        const queue = params.get('queue');
        state.status = statuses.includes(queue) ? queue : '';
        const page = Number(params.get('page'));
        if (Number.isSafeInteger(page) && page > 0 && page <= 10000) state.page = page;
      }
      await loadList();
      if (seq === sessionSequence && initialId && !state.selectedId) {
        if (inQueue(initialId)) await selectRecord(initialId);
        else syncSelection('');
      }
    }
  } catch (error) {
    if (seq !== sessionSequence) return;
    state.sessionError = !error?.status || error.status >= 500 ? 'sessionUnavailable' : errorKey(error);
    state.session = { authenticated: false, authorized: false };
    render();
  }
}
function inQueue(id) {
  return !state.listLoading && !state.listError && state.records.some((row) => row.id === id);
}
function syncSelection(id) {
  const url = new URL(location.href);
  for (const key of ['id', 'queue', 'page']) url.searchParams.delete(key);
  if (id) {
    url.searchParams.set('id', id);
    url.searchParams.set('queue', state.status);
    if (state.page > 1) url.searchParams.set('page', state.page);
  }
  history.replaceState(null, '', url);
}
function filterFeedback(update) {
  if (state.saving || state.pendingRequest || (dirty() && !allowDiscard())) {
    render();
    return;
  }
  detailSequence++;
  Object.assign(
    state,
    {
      selectedId: '',
      record: null,
      draft: null,
      mobileDetail: false,
      detailLoading: false,
      detailError: '',
      message: '',
      saveError: '',
      conflict: false,
      page: 1,
    },
    update,
  );
  syncSelection('');
  loadList();
}
async function loadList() {
  if (section !== 'feedback' || !state.session?.authorized) return;
  const seq = ++listSequence;
  state.listLoading = true;
  state.listError = '';
  state.records = [];
  state.counts = null;
  render();
  const query = new URLSearchParams({
    status: state.status,
    station: state.station,
    q: state.q,
    source: state.source,
    page: String(state.page),
  });
  try {
    const result = await api('/api/admin/feedback?' + query);
    if (seq !== listSequence) return;
    state.records = result.records || [];
    state.counts = result.counts || {};
    state.total = result.total || 0;
    state.page = result.page || state.page;
    state.pageSize = result.pageSize || 20;
  } catch (error) {
    if (seq !== listSequence) return;
    state.listError = errorKey(error);
  } finally {
    if (seq === listSequence) {
      state.listLoading = false;
      if (
        section === 'feedback' &&
        state.selectedId &&
        !state.pendingRequest &&
        !state.saving &&
        !inQueue(state.selectedId)
      ) {
        detailSequence++;
        Object.assign(state, {
          selectedId: '',
          record: null,
          draft: null,
          mobileDetail: false,
          detailLoading: false,
          detailError: '',
        });
        syncSelection('');
      }
      render();
    }
  }
}
async function selectRecord(id, { keepDraft = false, focus = true } = {}) {
  if (section !== 'feedback' || state.saving || state.pendingRequest) return;
  if (!inQueue(id)) return;
  if (id !== state.selectedId && !allowDiscard()) return;
  const seq = ++detailSequence;
  const previousDraft = keepDraft ? state.draft : null;
  state.listScroll = document.querySelector('.admin-record-list')?.scrollTop || 0;
  if (!state.mobileDetail) state.queueScrollY = window.scrollY;
  Object.assign(state, {
    selectedId: id,
    detailLoading: true,
    detailError: '',
    saveError: '',
    message: '',
    mobileDetail: true,
  });
  syncSelection(id);
  if (!keepDraft) {
    state.record = null;
    state.draft = null;
    state.conflict = false;
  }
  render();
  try {
    const result = await api('/api/admin/feedback/' + encodeURIComponent(id));
    if (seq !== detailSequence) return;
    if (result.record.id !== id || !inQueue(id) || (state.status && result.record.status !== state.status)) {
      Object.assign(state, { selectedId: '', record: null, draft: null, mobileDetail: false });
      syncSelection('');
      await loadList();
      return;
    }
    state.record = result.record;
    state.draft = previousDraft
      ? { ...previousDraft, expectedVersion: result.record.version, actionId: null }
      : draftFor(result.record);
    if (previousDraft && !nextStatuses[result.record.status]?.includes(state.draft.status))
      state.draft.status = result.record.status;
    state.conflict = false;
    if (keepDraft) state.message = 'reloaded';
    syncSelection(id);
  } catch (error) {
    if (seq !== detailSequence) return;
    state.detailError = errorKey(error);
    if(!keepDraft)syncSelection('');
  } finally {
    if (seq === detailSequence) {
      state.detailLoading = false;
      render();
      if (focus) byId('admin-detail-title')?.focus({ preventScroll: false });
    }
  }
}
async function refresh() {
  if (section !== 'feedback' || state.saving || state.listLoading || !allowDiscard()) return;
  const id = state.selectedId,
    seq = ++detailSequence,
    epoch = privateEpoch;
  state.draft = state.record ? draftFor(state.record) : null;
  state.pendingRequest = null;
  state.conflict = false;
  state.saveError = '';
  state.message = '';
  await loadList();
  if (
    section === 'feedback' &&
    seq === detailSequence &&
    epoch === privateEpoch &&
    id === state.selectedId &&
    id &&
    !dirty() &&
    !state.pendingRequest &&
    !state.saving &&
    state.session?.authorized
  )
    await selectRecord(id, { focus: false });
}
function updateDraft(field, value) {
  if (!state.draft || state.saving || state.pendingRequest) return;
  state.draft[field] = value;
  state.draft.actionId = null;
  state.message = '';
  byId('admin-save-success')?.remove();
  const label = byId('admin-draft-label');
  if (label) label.hidden = !dirty();
  if (field === 'publicReply' || field === 'internalNote') {
    const count = byId(field === 'publicReply' ? 'admin-public-count' : 'admin-internal-count');
    if (count) count.textContent = a('characterCount', { count: [...value].length });
  }
}
async function saveAction() {
  if (
    state.detailLoading ||
    !inQueue(state.selectedId) ||
    state.record?.id !== state.selectedId ||
    !state.session?.authorized
  )
    return;
  if (state.saving || state.conflict || !state.draft || !state.record || state.record.status === 'Resolved')
    return;
  const draft = state.draft;
  const publicReply = draft.publicReply.trim(),
    internalNote = draft.internalNote.trim();
  state.saveError = '';
  state.message = '';
  if ([...publicReply].length > 2000 || [...internalNote].length > 2000) state.saveError = 'textTooLong';
  else if (draft.status === 'Resolved' && !publicReply) state.saveError = 'replyRequired';
  else if (draft.status === state.record.status && !publicReply && !internalNote)
    state.saveError = 'noteRequired';
  if (state.saveError) {
    render();
    byId(
      state.saveError === 'noteRequired' ||
        (state.saveError === 'textTooLong' && [...publicReply].length <= 2000)
        ? 'admin-internal-note'
        : 'admin-public-reply',
    )?.focus();
    return;
  }
  if (!draft.actionId) {
    try {
      draft.actionId = crypto.randomUUID();
    } catch {
      state.saveError = 'secureContext';
      render();
      return;
    }
  }
  const request = state.pendingRequest || {
    expectedVersion: draft.expectedVersion,
    expectedUserId: draft.expectedUserId,
    actionId: draft.actionId,
    status: draft.status,
    publicReply,
    internalNote,
    assignedTo: draft.assignedTo,
  };
  const id = state.record.id,
    epoch = privateEpoch,
    uid = state.session?.user?.id;
  state.saving = true;
  render();
  const canFocusResult = captureMutationResultFocus('feedback');
  try {
    const result = await api(`/api/admin/feedback/${encodeURIComponent(id)}/events`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    if (!state.session?.authorized || epoch !== privateEpoch || uid !== state.session?.user?.id) return;
    state.pendingRequest = null;
    if (result.record) {
      state.record = result.record;
      state.draft = draftFor(result.record);
    } else {
      const detail = await api('/api/admin/feedback/' + encodeURIComponent(id));
      if (epoch !== privateEpoch || !state.session?.authorized) return;
      state.record = detail.record;
      state.draft = draftFor(detail.record);
    }
    state.message = 'saved';
    state.conflict = false;
    announce(a('saved'));
    await loadList();
    if (state.listError) state.message = 'savedListStale';
    else if (
      section === 'feedback' &&
      state.selectedId === id &&
      !state.records.some((row) => row.id === id)
    ) {
      detailSequence++;
      Object.assign(state, { selectedId: '', record: null, draft: null, mobileDetail: false });
      syncSelection('');
    }
  } catch (error) {
    if (!state.session?.authorized || epoch !== privateEpoch) return;
    state.saveError = errorKey(error);
    state.conflict = state.saveError === 'conflict';
    if (state.conflict) state.pendingRequest = null;
    else if (!error.status || error.status >= 500 || state.pendingRequest) {
      state.pendingRequest = request;
      state.saveError = 'errorTimeout';
    }
  } finally {
    const focusResult = epoch === privateEpoch && uid === state.session?.user?.id && canFocusResult();
    if (epoch === privateEpoch) state.saving = false;
    render();
    if (focusResult && canFocusResult())
      byId(
        state.pendingRequest
          ? 'admin-save'
          : state.saveError === 'replyRequired'
            ? 'admin-public-reply'
            : state.saveError
              ? 'admin-save-error'
              : 'admin-save-success',
      )?.focus();
  }
}

document.addEventListener('input', (event) => {
  if (activeManager()?.input(event)) return;
  const id = event.target.id;
  if (id === 'admin-search') state.searchDraft = event.target.value;
  if (id === 'admin-public-reply') updateDraft('publicReply', event.target.value);
  if (id === 'admin-internal-note') updateDraft('internalNote', event.target.value);
});
document.addEventListener('change', (event) => {
  if (activeManager()?.input(event)) return;
  const id = event.target.id;
  if (id === 'admin-station' || id === 'admin-source') {
    filterFeedback({ [id === 'admin-station' ? 'station' : 'source']: event.target.value });
  }
  if (id === 'admin-next-status') {
    updateDraft('status', event.target.value);
    render();
  }
  if (id === 'admin-assigned') updateDraft('assignedTo', event.target.value);
});
document.addEventListener('submit', (event) => {
  if (activeManager()?.submit(event)) return;
  if (event.target.id === 'admin-filters') {
    event.preventDefault();
    filterFeedback({ q: state.searchDraft.trim() });
  }
  if (event.target.id === 'admin-action-form') {
    event.preventDefault();
    saveAction();
  }
});
document.addEventListener('click', (event) => {
  const target = event.target.closest('button,a');
  if (!target) return;
  if (target.dataset.section) {
    event.preventDefault();
    changeSection(target.dataset.section);
    return;
  }
  if (activeManager()?.click(target)) return;
  if (target.matches('[data-admin-locale]')) {
    setLocale(target.dataset.adminLocale);
    byId(target.id)?.focus({ preventScroll: true });
    return;
  }
  if (target.matches('[data-leave]') && !allowDiscard()) {
    event.preventDefault();
    return;
  }
  if (target.matches('[data-status]')) {
    filterFeedback({ status: target.dataset.status });
    return;
  }
  if (target.matches('[data-page]')) {
    filterFeedback({ page: Number(target.dataset.page) });
    return;
  }
  if (target.matches('[data-record]')) {
    if (target.dataset.record === state.selectedId && state.record) {
      state.queueScrollY = window.scrollY;
      state.mobileDetail = true;
      render();
      byId('admin-detail-title')?.focus();
    } else selectRecord(target.dataset.record);
    return;
  }
  switch (target.dataset.action) {
    case 'session':
      loadSession();
      break;
    case 'refresh':
      refresh();
      break;
    case 'list-retry':
      loadList();
      break;
    case 'detail-retry':
      selectRecord(state.selectedId, { keepDraft: !!state.draft });
      break;
    case 'reload-latest':
      selectRecord(state.selectedId, { keepDraft: true });
      break;
    case 'back':
      if (state.saving || state.pendingRequest) return;
      state.mobileDetail = false;
      render();
      window.scrollTo({ top: state.queueScrollY, behavior: 'instant' });
      byId('record-' + state.selectedId)?.focus({ preventScroll: true });
      break;
    case 'clear-filters':
      filterFeedback({ status: '', station: '', source: '', q: '', searchDraft: '' });
      break;
    case 'signout':
      event.preventDefault();
      if (state.saving || notices.busy() || businesses.busy() || scenarios.busy() || !allowDiscard()) return;
      {
        const url = logoutURL();
        state.saving = true;
        authRequest('/api/auth/logout', {})
          .then(() => {
            clearPrivate();
            state.session = { authenticated: false, authorized: false };
            render();
            window.top.location.href = url;
          })
          .catch(() => {
            state.saving = false;
            state.sessionError = 'errorUnavailable';
            announce(a('errorUnavailable'));
            render();
          });
      }
      break;
  }
});
window.addEventListener('beforeunload', (event) => {
  if (
    dirty() ||
    state.saving ||
    state.pendingRequest ||
    notices.dirty() ||
    notices.busy() ||
    notices.pending() ||
    businesses.dirty() ||
    businesses.busy() ||
    businesses.pending() ||
    scenarios.dirty() ||
    scenarios.busy() ||
    scenarios.pending()
  ) {
    event.preventDefault();
    event.returnValue = '';
  }
});
// Never restore management data from the back-forward cache after leaving or signing out.
window.addEventListener('pagehide', () => {
  clearPrivate();
  state.session = null;
  render();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) loadSession();
});
async function changeSection(next) {
  if (
    next === section ||
    !['feedback', 'announcements', 'businesses', 'scenarios'].includes(next) ||
    !allowDiscard()
  )
    return;
  if (activeManager()) {
    activeManager().resetDraft();
    activeManager().suspend();
  } else {
    listSequence++;
    detailSequence++;
    state.listLoading = false;
    state.detailLoading = false;
    state.draft = state.record ? draftFor(state.record) : null;
    state.pendingRequest = null;
    state.saveError = '';
    state.conflict = false;
  }
  section = next;
  const url = new URL(location.href);
  url.searchParams.set('section', section);
  url.searchParams.delete('id');
  url.searchParams.delete('announcement');
  url.searchParams.delete('business');
  url.searchParams.delete('scenario');
  if (section === 'feedback' && state.selectedId) url.searchParams.set('id', state.selectedId);
  if (section === 'announcements' && notices.state.selectedId)
    url.searchParams.set('announcement', notices.state.selectedId);
  if (section === 'businesses' && businesses.state.selectedId)
    url.searchParams.set('business', businesses.state.selectedId);
  if (section === 'scenarios' && scenarios.state.selectedId)
    url.searchParams.set('scenario', scenarios.state.selectedId);
  history.replaceState(null, '', url);
  render();
  if (activeManager()) await activeManager().enter();
  else {
    if (!state.records.length) await loadList();
    if (section === 'feedback' && !state.record && state.selectedId && state.session?.authorized)
      await selectRecord(state.selectedId, { focus: false });
  }
}
let checkingSession = false;
async function recheckSession() {
  if (checkingSession || document.hidden || !state.session?.authorized) return;
  checkingSession = true;
  const uid = state.session.user?.id,
    epoch = privateEpoch;
  try {
    const session = await api('/api/admin/session');
    if (epoch !== privateEpoch) return;
    if (!session.authorized || session.user?.id !== uid) {
      clearPrivate();
      state.session = session;
      state.sessionError = session.authorized ? '' : 'errorSession';
      render();
      if (session.authorized) {
        if (activeManager()) await activeManager().enter();
        else await loadList();
      }
    } else state.session = session;
  } catch {
    if (state.session?.authorized) {
      clearPrivate();
      state.session = null;
      state.sessionError = 'sessionUnavailable';
      render();
    }
  } finally {
    checkingSession = false;
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) recheckSession();
});
window.addEventListener('mutialine:session-ended', (event) => {
  clearPrivate();
  state.session = { authenticated: false, authorized: false };
  state.sessionError =
    { expired: 'sessionIdleExpired', logout: 'sessionLogout', unavailable: 'sessionUnavailable', changed: 'errorSessionChanged' }[
      event.detail?.reason
    ] || 'errorSession';
  render();
});
window.addEventListener('mutialine:session-session', (event) => {
  // A normal account can remain signed in after its administrator permission
  // is revoked. A full session reload temporarily sets state.session to null;
  // still clear its old data and invalidate the pending session response.
  if (
    (state.session?.authorized || event.detail?.authenticated === true) &&
    event.detail?.authorized !== true
  )
    loseAccess(event.detail?.authenticated ? 403 : 401);
});
window.addEventListener('focus', recheckSession);
onLocaleChange(() => {
  announce('');
  render();
});
loadSession();
