import {words} from './portal-context.js';
import { initLayout, content, esc, onLocaleChange, revealReference, locale } from './common.js';
import { locations } from './locations.js';
import { validateFeedback, codePointLength, CATEGORIES } from './feedback-store.js';
import { getDataSource, withDataSource } from './navigation-context.js';
import { createSubmission, submitFeedback, saveReceipt, submissionUncertain, receiptTrackingLink } from './feedback-api.js';
import { remoteText as t, remoteError } from './remote-feedback-strings.js';
import {readAccountSession} from './account-nav.js';
import {loginURL} from './auth-api.js';
import {a} from './account-strings.js';

initLayout('feedback');
const main = document.querySelector('#main');
const locationIds = locations.map(location => location.id);
const params = new URLSearchParams(window.location.search);
const source = getDataSource(window.location.search);
const requestedLocation = params.get('station') ?? params.get('location');
const state = {
  values: { category: '', title: '', description: '', locationId: locationIds.includes(requestedLocation) ? requestedLocation : '', email: '', consent: false },
  remember:true, errors: {}, failure: null, busy: false, attempt: null, uncertain: false, receipt: null, copyMessage: '', showKey: false,
  disclosures: { next: true, local: false },
  authBlocked: false, authReason: '',
};
let draftUserId = null;
window.addEventListener('mutialine:session-session',event=>{
  const userId=event.detail.authenticated?event.detail.user?.id:null;
  if(state.authBlocked && state.authReason==='unavailable' && userId!==draftUserId){
    state.authReason=userId?'changed':event.detail.sessionExpired?'expired':'logout';
    render();
  }
  if(userId&&(!draftUserId||draftUserId===userId)){draftUserId=userId;if(state.authBlocked){state.authBlocked=false;state.authReason='';render();}}
});
window.addEventListener('mutialine:session-ended',event=>{
  if(!draftUserId||state.receipt)return;
  readInput();state.authReason=event.detail?.reason;state.authBlocked=true;render();
});
const fieldOrder = ['locationId', 'category', 'title', 'description', 'email', 'consent'];
const e = value => esc(String(value));
const selectChevron = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m6 9 6 6 6-6"/></svg>';

function readInput() {
  const form = document.querySelector('#feedback-form');
  if (!form) return;
  state.remember = document.getElementById('remember-key').checked;
  for (const field of fieldOrder) state.values[field] = field === 'consent' ? form.elements[field].checked : form.elements[field].value;
  document.querySelectorAll('[data-feedback-disclosure]').forEach(details => {
    state.disclosures[details.dataset.feedbackDisclosure] = details.open;
  });
}

function errorFor(field) {
  return state.errors[field] ? `<p class="error" id="${field}-error">${e(t(`fb.error.${state.errors[field]}`))}</p>` : '';
}

function inputAttributes(field, help = '') {
  const describedBy = [help, state.errors[field] ? `${field}-error` : ''].filter(Boolean).join(' ');
  return `${state.errors[field] ? 'aria-invalid="true"' : ''} ${describedBy ? `aria-describedby="${describedBy}"` : ''}`;
}

function render() {
  if (state.receipt) return renderReceipt();
  if(state.authBlocked){
    const offline=state.authReason==='unavailable';
    const reason=({logout:'sessionLogout',expired:'errorExpired',changed:'errorSessionChanged'})[state.authReason];
    const explanation=offline?a('sessionUnavailable'):[reason?a(reason):'',a('feedbackSessionPaused')].filter(Boolean).join(' ');
    const action=offline
      ? '<button class="button" type="button" id="feedback-retry-session">'+e(a('retrySession'))+'</button>'
      : '<a class="button" href="'+e(loginURL())+'" target="_blank" rel="noopener noreferrer">'+e(a('login'))+'</a>';
    main.innerHTML='<div class="container feedback-page"><section id="feedback-session-gate" class="feedback-surface"><h1>'+e(t('fb.heading'))+'</h1><p role="alert">'+e(explanation)+'</p>'+action+'</section></div>';
    document.querySelector('#feedback-retry-session')?.addEventListener('click',()=>readAccountSession({refresh:true}));
    return;
  }
  const v = state.values;
  main.innerHTML = `<div class="container feedback-page feedback-submit-page"><div class="feedback-surface">
    <header class="feedback-heading">
      <h1>${e(t('fb.heading'))}</h1><p class="lead">${e(t('fb.intro'))}</p>
    </header>
    <div class="feedback-layout">
      <section class="feedback-main feedback-form-section" aria-labelledby="feedback-form-title">
        <div class="feedback-section-heading"><h2 id="feedback-form-title">${e(t('fb.formTitle'))}</h2><p class="muted">${e(t('fb.required'))}</p></div>
        ${Object.keys(state.errors).length ? `<p id="feedback-error-summary" class="notice notice-warning" role="alert">${e(t('fb.errorSummary'))}</p>` : ''}
        ${state.failure ? `<div class="notice notice-warning" id="submit-error" role="alert" tabindex="-1"><p>${e(remoteError(state.failure))}</p>${state.uncertain ? `<p>${e(t('retryNote'))}</p>` : ''}</div>` : ''}
        <form id="feedback-form" novalidate>
          <fieldset class="feedback-fields" ${state.busy || state.uncertain ? 'disabled' : ''}>
          <div class="feedback-context-fields">
          <div class="field"><label for="locationId">${e(t('fb.location'))}</label>
            <div class="feedback-select-wrap"><select id="locationId" name="locationId" required ${inputAttributes('locationId', 'location-help')}>
              <option value="">${e(t('fb.chooseLocation'))}</option>
              ${locations.map(location => `<option value="${e(location.id)}" ${v.locationId === location.id ? 'selected' : ''}>${e(location.id)} · ${e(content(location.name))}${location.provisional ? ` · ${e(t('fb.provisional'))}` : ''}</option>`).join('')}
            </select>${selectChevron}</div><p class="muted field-help" id="location-help">${e(t(v.locationId === 'S17' ? 'fb.locationPending' : 'fb.locationHelp'))}</p>${errorFor('locationId')}
          </div>
          <div class="field"><label for="category">${e(t('fb.category'))}</label>
            <div class="feedback-select-wrap"><select id="category" name="category" required ${inputAttributes('category')}>
              <option value="">${e(t('fb.chooseCategory'))}</option>
              ${CATEGORIES.map(category => `<option value="${category}" ${v.category === category ? 'selected' : ''}>${e(t(`fb.category.${category}`))}</option>`).join('')}
            </select>${selectChevron}</div>${errorFor('category')}
          </div>
          </div>
          <div class="feedback-writing-fields">
          <div class="field"><label for="title">${e(t('fb.title'))}</label>
            <input id="title" name="title" type="text" required value="${e(v.title)}" ${inputAttributes('title', 'title-help')}>
            <p class="muted field-help" id="title-help">${e(t('fb.titleHelp'))}</p>${errorFor('title')}
          </div>
          <div class="field"><label for="description">${e(t('fb.description'))}</label>
            <textarea id="description" name="description" rows="6" required ${inputAttributes('description', 'description-help description-count')}>${e(v.description)}</textarea>
            <div class="feedback-description-help"><p class="muted field-help" id="description-help">${e(t('fb.descriptionHelp'))}</p>
            <p class="character-count muted" id="description-count">${e(t('fb.count', { count: codePointLength(v.description.trim()) }))}</p></div>${errorFor('description')}
          </div>
          </div>
          <div class="field feedback-email-field"><label for="email">${e(t('fb.email'))}</label>
            <input id="email" name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" value="${e(v.email)}" ${inputAttributes('email', 'email-help')}>
            <p class="muted field-help" id="email-help">${e(t('fb.emailHelp'))}</p>${errorFor('email')}
          </div>
          <div class="notice consent-notice">
            <h3 id="demo-title">${e(t('fb.demoTitle'))}</h3><p id="demo-terms">${e(t('fb.demoText'))}</p>
            <div class="consent-row"><input id="consent" name="consent" type="checkbox" required ${v.consent ? 'checked' : ''} ${inputAttributes('consent', 'demo-terms')}><label for="consent">${e(t('fb.consent'))}</label></div>
            ${errorFor('consent')}
<div class="consent-row"><input type="checkbox" id="remember-key" ${state.remember?'checked':''}><label for="remember-key">${words(locale(),'Keep the lookup key after sign-out. Uncheck on shared devices.','Simpan kunci selepas log keluar. Nyahtanda pada peranti kongsi.','退出后仍在此浏览器保存查询密钥。共用设备请取消勾选。','登出後仍在此瀏覽器保存查詢密鑰。共用裝置請取消勾選。')}</label></div>
          </div>
          </fieldset>
          <div class="feedback-form-actions"><button class="button feedback-submit" type="submit" ${state.busy ? 'disabled aria-busy="true"' : ''}><span>${e(t(state.busy ? 'fb.submitting' : state.uncertain ? 'retry' : 'fb.submit'))}</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M13 5l7 7-7 7"/></svg></button>
          <p class="feedback-crosslink">${e(t('fb.already'))} <a href="${e(withDataSource('track.html', source))}">${e(t('fb.trackLink'))}</a></p></div>
        </form>
      </section>
      <aside class="feedback-sidebar" data-reveal>
        <details class="feedback-disclosure" data-feedback-disclosure="next" ${state.disclosures.next ? 'open' : ''}>
          <summary id="feedback-next-summary"><span>${e(t('fb.sideTitle'))}</span><span class="disclosure-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></summary>
          <div class="disclosure-content"><ol class="feedback-steps"><li>${e(t('fb.step1'))}</li><li>${e(t('fb.step2'))}</li><li>${e(t('fb.step3'))}</li></ol></div>
        </details>
        <details class="feedback-disclosure" data-feedback-disclosure="local" ${state.disclosures.local ? 'open' : ''}>
          <summary id="feedback-local-summary"><span>${e(t('fb.localTitle'))}</span><span class="disclosure-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></summary>
          <div class="disclosure-content"><p>${e(t('fb.localText'))}</p><p class="muted">${e(t('fb.statusNote'))}</p></div>
        </details>
      </aside>
    </div>
  </div></div>`;
  document.querySelectorAll('[data-feedback-disclosure]').forEach(details => details.addEventListener('toggle', () => {
    state.disclosures[details.dataset.feedbackDisclosure] = details.open;
  }));
  revealReference(main);
  const form = document.querySelector('#feedback-form');
  function checkField(input) {
    const field = input.name;
    if (!fieldOrder.includes(field)) return;
    const error = validateFeedback(state.values, locationIds).errors[field];
    const id = field + '-error';
    const existing = document.getElementById(id);
    const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(v => v && v !== id);
    if (error) {
      state.errors[field] = error;
      if (existing) existing.textContent = t(`fb.error.${error}`);
      else if (field === 'consent') input.closest('.consent-row').insertAdjacentHTML('afterend', errorFor(field));
      else input.closest('.field').insertAdjacentHTML('beforeend', errorFor(field));
      input.setAttribute('aria-invalid', 'true');
      ids.push(id);
    } else {
      existing?.remove();
      delete state.errors[field];
      input.removeAttribute('aria-invalid');
      if (existing && !Object.keys(state.errors).length) {
        document.getElementById('feedback-error-summary')?.remove();
        if (state.failure === 'validation') {
          state.failure = null;
          document.getElementById('submit-error')?.remove();
        }
      }
    }
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  }
  const textFields = ['title', 'description', 'email'];
  form.addEventListener('focusout', event => {
    if (textFields.includes(event.target.name)) {
      readInput();
      checkField(event.target);
    }
  });
  form.addEventListener('change', event => {
    if (!['locationId', 'category', 'consent'].includes(event.target.name)) return;
    readInput();
    checkField(event.target);
    if (event.target.name === 'locationId') {
      document.querySelector('#location-help').textContent = t(state.values.locationId === 'S17' ? 'fb.locationPending' : 'fb.locationHelp');
    }
  });
  form.addEventListener('input', event => {
    readInput();
    if (textFields.includes(event.target.name) && state.errors[event.target.name]) checkField(event.target);
    if (event.target.name === 'description') {
      document.querySelector('#description-count').textContent = t('fb.count', { count: codePointLength(state.values.description.trim()) });
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (state.busy) return;
    readInput();
    // Recheck immediately before submitting. A previous passive expiry check
    // may already have cleared cookies; never silently downgrade this draft.
    const fresh=await readAccountSession({refresh:true});
    if(state.busy)return;
    if(state.authBlocked||(draftUserId&&(!fresh.authenticated||fresh.user?.id!==draftUserId))){
      if(!state.authBlocked&&fresh.unavailable)state.authReason='unavailable';
      state.authBlocked=true;render();return;
    }
    state.failure = null;
    const checked = validateFeedback(state.values, locationIds);
    state.errors = checked.errors;
    if (!checked.valid) {
      render();
      document.getElementById(fieldOrder.find(field => state.errors[field])).focus();
      return;
    }
    const payloadChanged = state.attempt && Object.entries(checked.values).some(([key, value]) => state.attempt[key] !== value);
    if (!state.attempt || (!state.uncertain && payloadChanged)) {
      try { state.attempt = createSubmission(checked.values, source, locale()); }
      catch { state.failure = 'crypto'; render(); document.querySelector('#submit-error')?.focus(); return; }
    }
    state.busy = true;
    render();
    const result = await submitFeedback(state.attempt);
    if (result.ok) {
      state.busy = false;
      const { queryToken } = state.attempt;
      const saved = state.remember && saveReceipt(result.id, queryToken, source);
      state.receipt = { id: result.id, queryToken, saved };
      state.attempt = null;
      state.uncertain = false;
      if (saved) window.location.assign(withDataSource('track.html', source, { id: result.id }));
      else { render(); document.querySelector('#receipt-title')?.focus(); }
      return;
    }
    state.busy = false;
    state.failure = result.error;
    state.uncertain = submissionUncertain(state.uncertain, result);
    if (result.error === 'validation') state.errors = Object.fromEntries(Object.entries(result.errors ?? {}).filter(([key]) => fieldOrder.includes(key)));
    render();
    document.querySelector('#submit-error')?.focus();
  });
}

render();
onLocaleChange(() => {
  const active = document.activeElement;
  const activeId = active?.id;
  const selectionStart = active?.selectionStart;
  const selectionEnd = active?.selectionEnd;
  readInput();
  render();
  if (fieldOrder.includes(activeId) || ['feedback-next-summary', 'feedback-local-summary'].includes(activeId)) {
    const replacement = document.getElementById(activeId);
    replacement.focus({ preventScroll: true });
    if (typeof selectionStart === 'number' && replacement.type !== 'email') replacement.setSelectionRange?.(selectionStart, selectionEnd);
  }
});

function renderReceipt() {
  const receipt = state.receipt;
  main.innerHTML = `<div class="container feedback-page feedback-submit-page"><div class="feedback-surface"><header class="feedback-heading"><h1 id="receipt-title" tabindex="-1">${e(t('saved'))}</h1><p class="lead">${e(t('savedText'))}</p></header><section class="feedback-receipt" aria-labelledby="receipt-details-title"><h2 id="receipt-details-title">${e(t('receipt'))}</h2>${receipt.saved || !state.remember ? '' : `<p class="notice notice-warning">${e(t('storageNotice'))}</p>`}<div class="field"><label for="receipt-id">${e(t('tr.id'))}</label><input id="receipt-id" readonly value="${e(receipt.id)}"></div><div class="field"><label for="receipt-key">${e(t('key'))}</label><div class="receipt-key-row"><input id="receipt-key" type="${state.showKey ? 'text' : 'password'}" readonly value="${e(receipt.queryToken)}" spellcheck="false" autocomplete="off"><button type="button" id="receipt-reveal" class="button button-secondary" aria-pressed="${state.showKey}">${e(t(state.showKey ? 'hide' : 'show'))}</button></div></div><p>${e(t('privacy'))}</p>${receipt.saved ? '' : `<p id="receipt-manual-help">${e(t('manualTrack'))}</p>`}<div class="feedback-form-actions"><button type="button" id="receipt-copy" class="button">${e(t('copy'))}</button>${receipt.saved ? '' : `<button type="button" id="receipt-copy-key" class="button button-secondary">${e(t('copyKey'))}</button>`}<a class="text-link" href="${e(receiptTrackingLink(receipt, source))}" ${receipt.saved ? '' : 'target="_blank" rel="noopener noreferrer" aria-describedby="receipt-manual-help"'}>${e(t('openTrack'))}</a></div><p id="receipt-copy-status" role="status">${e(state.copyMessage ? t(state.copyMessage) : '')}</p></section></div></div>`;
  document.querySelector('#receipt-reveal').addEventListener('click', () => { state.showKey = !state.showKey; render(); document.querySelector('#receipt-reveal').focus(); });
  document.querySelector('#receipt-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(`${receipt.id}\n${receipt.queryToken}`); state.copyMessage = 'copied'; }
    catch { state.copyMessage = 'copyFallback'; state.showKey = true; }
    render();
    document.querySelector(state.copyMessage === 'copyFallback' ? '#receipt-key' : '#receipt-copy').focus();
    if (state.copyMessage === 'copyFallback') document.querySelector('#receipt-key').select();
  });
  document.querySelector('#receipt-copy-key')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(receipt.queryToken); state.copyMessage = 'keyCopied'; }
    catch { state.copyMessage = 'copyFallback'; state.showKey = true; }
    render();
    document.querySelector(state.copyMessage === 'copyFallback' ? '#receipt-key' : '#receipt-copy-key').focus();
    if (state.copyMessage === 'copyFallback') document.querySelector('#receipt-key').select();
  });
}

// A cached back-navigation must not keep a previously submitted form disabled.
window.addEventListener('beforeunload', event => {
  if (state.busy || state.uncertain) { event.preventDefault(); event.returnValue = ''; }
});
window.addEventListener('pageshow', event => {
  if (event.persisted && state.receipt) { render(); return; }
  if (event.persisted && state.busy) {
    readInput();
    state.busy = false;
    state.uncertain = Boolean(state.attempt);
    render();
  }
});
