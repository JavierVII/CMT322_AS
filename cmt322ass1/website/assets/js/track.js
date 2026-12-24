import {words as portalWords} from './portal-context.js';
import {RECEIPT_PREFIX} from './feedback-api.js';
import { initLayout, content, esc, formatDate, onLocaleChange, revealReference, locale } from './common.js';
import { sampleFeedback } from './legacy-data.js';
import { locations, legacyLocations } from './locations.js';
import { createFeedbackStore, currentStatus, isValidFeedbackId, normalizeFeedbackId, STATUSES } from './feedback-store.js';
import { getDataSource, withDataSource } from './navigation-context.js';
import { stakeholderText, sampleRoleKey } from './stakeholder-content.js';
import { lookupFeedback, readReceipt, saveReceipt, validQueryToken, normalizeQueryToken, progressStages, sourceForFeedback } from './feedback-api.js';
import { remoteText as t, remoteError } from './remote-feedback-strings.js';

initLayout('track');
const main = document.querySelector('#main');
const store = createFeedbackStore({ samples: sampleFeedback, locations, legacyLocationIds: legacyLocations.map(location => location.id) });
let source = getDataSource(window.location.search);
// Only an existing receipt or an explicit choice allows storage. A missing
// receipt also covers a declined submission, cleared storage and a new device.
const state = {
  pendingRemember: null, remember: false, saveOnLookup: false,
  input: '', queryToken: '', tokenId: '', recordToken: '',
  result: null, busy: false, showKey: false, receiptOpen: false, receiptSaved: true,
  copyMessage: '', checkedAt: null, localOpen: false, rolesOpen: false,
};

// Return true only when the user's pre-entry refusal requires confirmation
// before removing an existing copy.
function selectReceipt(id, fromInput = false) {
  if (id === state.tokenId) return false;
  const valid = isValidFeedbackId(id);
  // A choice made before entering an ID belongs only to the next typed ID,
  // never to a refresh of the previous result or a sample link.
  const pending = fromInput ? state.pendingRemember : null;
  if (valid || !fromInput) state.pendingRemember = null;
  const saved = valid ? readReceipt(id) : null;
  state.remember = pending ?? Boolean(saved);
  state.saveOnLookup = valid && pending === true;
  state.queryToken = state.remember && saved ? saved.queryToken : '';
  state.tokenId = id;
  return pending === false && Boolean(saved);
}

let querySequence = 0;
const e = value => esc(String(value));
const stageLabel = status => t(`tr.stage${STATUSES.indexOf(status)}`);

function renderRecord(record) {
  const words = stakeholderText(locale());
  const legacy = record.schemaVersion === 1;
  const locationId = legacy ? record.zoneId : record.locationId;
  const locationName = legacy ? legacyLocations.find(item => item.id === locationId)?.name : record.locationNameSnapshot;
  const current = currentStatus(record);
  const stage = STATUSES.indexOf(current);
  const sample = record.sourceType === 'sample';
  const remote = record.sourceType === 'remote';
  const title = sample ? content(record.titleTranslations ?? record.title) : record.title;
  const description = sample ? content(record.descriptionTranslations ?? record.description) : record.description;
  return `<article class="feedback-record" aria-labelledby="record-title">
    <div class="record-heading"><span class="badge">${e(t(remote ? 'remote' : sample ? 'tr.sample' : 'tr.local'))}</span><span class="badge feedback-status status-${stage}">${e(stageLabel(current))}</span></div>
    <h2 id="record-title">${e(title)}</h2>
    ${sample ? '' : `<p class="record-scope-note">${e(remote ? t('remoteReceipt') : words.localReceipt)}</p>`}
    ${remote ? `<div class="record-update-actions"><button id="record-refresh" type="button" class="button button-secondary" ${state.busy ? 'disabled' : ''}>${e(t(state.busy ? 'loading' : 'refresh'))}</button>${state.checkedAt ? `<p class="muted">${e(t('checkedAt', { time: formatDate(state.checkedAt) }))}</p>` : ''}</div>${renderReceipt(record)}` : ''}
    ${legacy ? `<p class="notice">${e(t('tr.legacyLocationNote'))}</p>` : ''}
    <div class="record-body"><div class="record-details">
    <dl class="record-meta">
      <div class="record-id"><dt>${e(t('tr.id'))}</dt><dd>${e(record.id)}</dd></div>
      <div><dt>${e(t('tr.category'))}</dt><dd>${e(t(`fb.category.${record.category}`))}</dd></div>
      <div class="record-location"><dt>${e(t(legacy ? 'tr.legacyLocation' : 'tr.location'))}</dt><dd><span>${e(locationId)} · ${e(locationName ? content(locationName) : t('tr.unknownLocation'))}</span>${legacy ? '' : ` <a class="record-map-link" href="${e(withDataSource('map.html', source, { station: locationId, view: 'streets' }))}">${e(t('tr.viewLocation'))}<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`}</dd></div>
      <div><dt>${e(t('tr.submittedAt'))}</dt><dd><time datetime="${e(record.submittedAt)}">${e(formatDate(record.submittedAt))}</time></dd></div>
      <div><dt>${e(t('tr.expected'))}</dt><dd>${record.expectedReplyAt ? `<time datetime="${e(record.expectedReplyAt)}">${e(formatDate(record.expectedReplyAt))}</time>` : e(t('tr.assessment'))}</dd></div>
    </dl>
    <section class="record-description"><h3>${e(t(sample ? 'tr.sampleDescription' : 'tr.description'))}</h3><p class="user-description">${e(description)}</p></section>
    </div>
    <section class="record-progress" aria-labelledby="timeline-heading"><h3 id="timeline-heading">${e(t('tr.timeline'))}</h3><p class="muted">${e(t(remote ? 'history' : 'tr.historyNote'))}</p>
      <ol class="timeline feedback-timeline">${progressStages(record, STATUSES).map(({ status, events, skipped }, index) => {
        const history = events.at(-1);
        const roleKey = history && sampleRoleKey(record, history);
        return `<li class="${history ? 'is-complete' : skipped ? 'is-skipped' : 'is-pending'} ${index === stage ? 'is-current' : ''}" ${index === stage ? 'aria-current="step"' : ''}>
          <span class="timeline-dot" aria-hidden="true">${history ? '<svg viewBox="0 0 24 24"><path d="m6 12 4 4 8-8"/></svg>' : index + 1}</span>
          <div><div class="timeline-title"><h4>${e(stageLabel(status))}</h4><span class="muted">${e(t(index === stage ? 'tr.current' : history ? 'tr.completed' : skipped ? 'skipped' : 'tr.pending'))}</span></div>
          ${history ? remote ? events.map(event => `<div class="timeline-event"><time datetime="${e(event.timestamp)}">${e(formatDate(event.timestamp))}</time>${event.publicReply ? `<p class="timeline-reply"><strong>${e(t('publicReply'))}</strong><span>${e(event.publicReply)}</span></p>` : ''}</div>`).join('') : `<time datetime="${e(history.timestamp)}">${e(formatDate(history.timestamp))}</time>${roleKey ? `<p class="timeline-role">${e(words[roleKey])}</p>` : ''}<p>${e(t(history.noteKey))}</p>` : ''}</div>
        </li>`;
      }).join('')}</ol>
    </section>
    </div>
  </article>`;
}

function renderResult() {
  if (state.busy && !state.result?.ok) return `<p class="track-loading" role="status">${e(t('loading'))}</p>`;
  if (!state.result) return '';
  if (state.result.ok) return renderRecord(state.result.record);
  return `<div class="notice notice-warning track-error" role="alert"><p>${e(state.result.remote ? remoteError(state.result.error) : t(`tr.error.${state.result.error}`))}</p>${state.result.error === 'notFound' ? `<a href="${e(withDataSource('feedback.html', source))}">${e(t('tr.new'))}</a>` : ''}</div>`;
}

async function runQuery(raw, moveFocus = false) {
  const sequence = ++querySequence;
  const id = normalizeFeedbackId(raw);
  const local = store.lookup(id);
  state.input = id;
  selectReceipt(id);
  state.copyMessage = '';
  const url = withDataSource(window.location.pathname, source,
    isValidFeedbackId(id) ? { id } : {});
  window.history.replaceState(null, '', url);
  if (local.ok || ['empty', 'invalid', 'corrupt'].includes(local.error)) {
    state.result = local;
  } else if (!validQueryToken(normalizeQueryToken(state.queryToken))) {
    state.result = { ok: false, id, remote: true, error: state.queryToken.trim() ? 'keyInvalid' : 'keyRequired' };
  } else {
    state.queryToken = normalizeQueryToken(state.queryToken);
    state.busy = true;
    state.result = null;
    render();
    const response = await lookupFeedback(id, state.queryToken);
    if (sequence !== querySequence) return;
    state.busy = false;
    state.result = { ...response, id, remote: true };
    if (response.ok) {
      source = sourceForFeedback(response.record, source);
      window.history.replaceState(null, '', withDataSource(window.location.pathname, source, { id }));
      document.dispatchEvent(new CustomEvent('mutialine:source'));
      state.recordToken = state.queryToken;
      // Keep the confirmed source up to date without recreating a key
      // that was removed in another tab while the lookup was pending.
      const saved = readReceipt(id);
      const matchingKey = saved?.queryToken === state.queryToken;
      state.remember = state.remember && (state.saveOnLookup || matchingKey);
      state.receiptSaved = state.remember && (
        (matchingKey && saved.source === source) || saveReceipt(id, state.queryToken, source)
      );
      if (state.receiptSaved) state.saveOnLookup = false;
      state.receiptOpen = state.receiptOpen || !state.receiptSaved;
      state.checkedAt = new Date().toISOString();
    }
  }
  state.busy = false;
  render();
  if (moveFocus) {
    if (state.result.ok || !['empty', 'invalid', 'keyRequired', 'keyInvalid'].includes(state.result.error)) document.querySelector('#track-result').focus();
    else if (['keyRequired', 'keyInvalid'].includes(state.result.error)) document.querySelector('#query-token').focus();
    else document.querySelector('#feedback-id').focus();
  }
}

function renderReceipt(record) {
  return `<details class="track-receipt feedback-disclosure" ${state.receiptOpen ? 'open' : ''}><summary id="receipt-summary">${e(t('receipt'))}</summary><div class="disclosure-content">${state.receiptSaved || !state.remember ? '' : `<p class="notice notice-warning">${e(t('storageNotice'))}</p>`}<p>${e(t('privacy'))}</p><label for="saved-receipt">${e(t('tr.id'))} · ${e(t('key'))}</label><textarea id="saved-receipt" readonly rows="3" autocomplete="off" spellcheck="false">${e(record.id)}\n${e(state.recordToken)}</textarea><button type="button" class="button button-secondary" id="receipt-copy">${e(t('copy'))}</button><p id="copy-status" role="status">${e(state.copyMessage ? t(state.copyMessage) : '')}</p></div></details>`;
}

function render() {
  const words = stakeholderText(locale());
  const invalid = state.result && !state.result.ok && ['empty', 'invalid'].includes(state.result.error);
  main.innerHTML = `<div class="container feedback-page track-page"><div class="feedback-surface track-surface">
    <header class="feedback-heading"><h1>${e(t('tr.heading'))}</h1><p class="lead">${e(t('tr.intro'))}</p></header>
    <div class="track-layout">
      <section class="feedback-main track-search" aria-label="${e(t('tr.search'))}">
        <form id="track-form" novalidate><div class="field"><div class="track-query-heading"><label for="feedback-id">${e(t('tr.label'))}</label><a class="text-link track-new-link" href="${e(withDataSource('feedback.html', source))}">${e(t('tr.new'))}</a></div>
          <div class="track-input-row"><input id="feedback-id" name="feedback-id" type="text" value="${e(state.input)}" placeholder="FB-20261012-A1B2C3D4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="track-help${invalid ? ' track-result' : ''}" ${invalid ? 'aria-invalid="true"' : ''} ${state.busy ? 'disabled' : ''}><button type="submit" class="button" ${state.busy ? 'disabled aria-busy="true"' : ''}><span>${e(t(state.busy ? 'loading' : 'tr.search'))}</span><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button></div>
          <p class="muted field-help" id="track-help">${e(t('tr.help'))}</p>
        </div><div class="field track-key-field"><label for="query-token">${e(t('key'))}</label><div class="track-key-row"><input id="query-token" name="query-token" type="${state.showKey ? 'text' : 'password'}" value="${e(state.queryToken)}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="query-token-help" ${state.busy ? 'disabled' : ''}><button type="button" class="button button-secondary" id="key-reveal" aria-pressed="${state.showKey}">${e(t(state.showKey ? 'hide' : 'show'))}</button></div><p id="query-token-help" class="muted field-help">${e(t('keyHelp'))}</p>
<label><input type="checkbox" id="remember-key" ${state.remember?'checked':''} ${state.busy?'disabled':''}> ${portalWords(locale(),'Remember this key after sign-out','Ingat kunci ini selepas log keluar','退出后在本机记住密钥','登出後在本機記住密鑰')}</label>
<button type="button" class="text-link" id="forget-key" ${state.busy?'disabled':''}>${portalWords(locale(),'Remove this receipt from this browser','Padam resit ini daripada pelayar','清除此编号的本机回执','清除此編號的本機回執')}</button>
</div></form>
      </section>
      <div id="track-result" class="track-result" tabindex="-1" aria-live="polite">${renderResult()}</div>
      <section class="sample-panel" aria-labelledby="sample-title"><div class="sample-heading"><h2 id="sample-title">${e(t('tr.samples'))}</h2><p class="muted">${e(t('tr.sampleHelp'))}</p></div>
        <div class="sample-list">${sampleFeedback.map(record => `<button class="sample-button" type="button" data-sample-id="${e(record.id)}" aria-pressed="${state.result?.ok && state.result.id === record.id ? 'true' : 'false'}"><span class="sample-copy"><span class="sample-stage">${e(stageLabel(currentStatus(record)))}</span><span class="sample-id">${e(record.id)}</span></span><span class="sample-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h16M13 5l7 7-7 7"/></svg></span></button>`).join('')}</div>
      </section>
      <div class="track-support"><details class="feedback-disclosure track-roles-note" ${state.rolesOpen ? 'open' : ''}>
        <summary id="track-roles-summary"><span>${e(words.rolesTitle)}</span><span class="disclosure-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></summary>
        <div class="disclosure-content"><p>${e(t('roles'))}</p><dl class="workflow-roles">${['admin', 'team', 'contractor'].map(role => `<div><dt>${e(words[role])}</dt><dd>${e(words[`${role}Duty`])}</dd></div>`).join('')}</dl></div>
      </details>
      <details class="feedback-disclosure track-local-note" data-reveal ${state.localOpen ? 'open' : ''}>
        <summary id="track-local-summary"><span>${e(t('tr.localTitle'))}</span><span class="disclosure-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></summary>
        <div class="disclosure-content"><p>${e(t('tr.localText'))}</p></div>
      </details></div>
    </div>
  </div></div>`;
  document.querySelector('.track-local-note').addEventListener('toggle', event => { state.localOpen = event.currentTarget.open; });
  document.querySelector('.track-roles-note').addEventListener('toggle', event => { state.rolesOpen = event.currentTarget.open; });
  revealReference(main);
  document.querySelector('#track-form').addEventListener('submit', event => {
    event.preventDefault();
    if (state.busy) return;
    runQuery(document.querySelector('#feedback-id').value, true);
  });
  document.querySelector('#feedback-id').addEventListener('input', event => {
    state.input = event.target.value;
    const id = normalizeFeedbackId(state.input);
    const removeSaved = selectReceipt(id, true);
    document.querySelector('#query-token').value = state.queryToken;
    document.querySelector('#remember-key').checked = state.remember;
    if (removeSaved) forgetKey();
  });
  document.querySelector('#remember-key').onchange = event => {
    const id = normalizeFeedbackId(state.input);
    state.remember = event.target.checked;
    const valid = isValidFeedbackId(id);
    state.pendingRemember = valid ? null : state.remember;
    state.saveOnLookup = valid && state.remember;
    if (!state.remember && readReceipt(id)) forgetKey();
  };
  function restoreSavedChoice(id) {
    state.tokenId = '';
    selectReceipt(id);
    render();
  }
  function forgetKey() {
    const id = normalizeFeedbackId(state.input);
    if(!readReceipt(id)){window.alert(portalWords(locale(),'No saved receipt for this ID.','Tiada resit untuk ID ini.','本机没有该编号的回执。','本機沒有該編號的回執。'));return;}
    if(!window.confirm(id+' · '+portalWords(locale(),'Save a copy first. Remove only the local key?','Simpan salinan dahulu. Padam kunci setempat sahaja?','请先另存密钥。确认仅清除本机副本？','請先另存密鑰。確認僅清除本機副本？'))){
      restoreSavedChoice(id);
      return;
    }
    try {
      localStorage.removeItem(RECEIPT_PREFIX + id);
      if (localStorage.getItem(RECEIPT_PREFIX + id) !== null) throw new Error();
    } catch {
      restoreSavedChoice(id);
      window.alert(portalWords(locale(),
        'Could not confirm removal. The key may still be saved in this browser.',
        'Pemadaman tidak dapat disahkan. Kunci mungkin masih disimpan dalam pelayar ini.',
        '无法确认清除成功，密钥可能仍保留在此浏览器中。',
        '無法確認清除成功，金鑰可能仍保留在此瀏覽器中。'));
      return;
    }
    Object.assign(state, {
      pendingRemember: null, remember: false, saveOnLookup: false,
      queryToken: '', recordToken: '', result: null, receiptOpen: false, copyMessage: '',
    });
    render();
  }
  document.querySelector('#forget-key').onclick=forgetKey;
  document.querySelector('#query-token').addEventListener('input', event => { state.queryToken = event.target.value; state.tokenId = normalizeFeedbackId(state.input); });
  document.querySelector('#key-reveal').addEventListener('click', () => { state.showKey = !state.showKey; const input = document.querySelector('#query-token'); input.type = state.showKey ? 'text' : 'password'; const button = document.querySelector('#key-reveal'); button.textContent = t(state.showKey ? 'hide' : 'show'); button.setAttribute('aria-pressed', String(state.showKey)); });
  document.querySelector('#record-refresh')?.addEventListener('click', () => {
    if (state.busy) return;
    // Discard any unfinished choice in the search field before a refresh.
    selectReceipt(state.result.id);
    state.queryToken = state.recordToken;
    runQuery(state.result.id, true);
  });
  document.querySelector('.track-receipt')?.addEventListener('toggle', event => { state.receiptOpen = event.currentTarget.open; });
  document.querySelector('#receipt-copy')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(`${state.result.id}\n${state.recordToken}`); state.copyMessage = 'copied'; }
    catch { state.copyMessage = 'copyFallback'; }
    document.querySelector('#copy-status').textContent = t(state.copyMessage);
    if (state.copyMessage === 'copyFallback') { document.querySelector('#saved-receipt').focus(); document.querySelector('#saved-receipt').select(); }
  });
  document.querySelectorAll('[data-sample-id]').forEach(button => button.addEventListener('click', () => runQuery(button.dataset.sampleId, true)));
}

render();
const parameter = new URLSearchParams(window.location.search);
if (parameter.has('id')) runQuery(parameter.get('id'));
onLocaleChange(() => {
  const activeId = document.activeElement?.id;
  state.input = document.querySelector('#feedback-id').value;
  state.queryToken = document.querySelector('#query-token').value;
  state.localOpen = document.querySelector('.track-local-note').open;
  state.rolesOpen = document.querySelector('.track-roles-note').open;
  render();
  if (['feedback-id', 'query-token', 'key-reveal', 'receipt-summary', 'receipt-copy', 'saved-receipt', 'track-local-summary', 'track-roles-summary'].includes(activeId)) document.getElementById(activeId)?.focus({ preventScroll: true });
});
