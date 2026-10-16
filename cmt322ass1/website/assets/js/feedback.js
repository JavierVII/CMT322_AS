import { initLayout, t, content, esc, onLocaleChange } from './common.js';
import { zones, sampleFeedback } from './data.js';
import { createFeedbackStore, validateFeedback, codePointLength, CATEGORIES } from './feedback-store.js';

initLayout('feedback');
const main = document.querySelector('#main');
const store = createFeedbackStore({ samples: sampleFeedback, zoneIds: zones.map(zone => zone.id) });
const state = {
  values: { category: '', title: '', description: '', zoneId: '', email: '', consent: false },
  errors: {}, failure: null, busy: false,
};
const fieldOrder = ['category', 'title', 'description', 'zoneId', 'email', 'consent'];
const e = value => esc(String(value));

function readInput() {
  const form = document.querySelector('#feedback-form');
  if (!form) return;
  for (const field of fieldOrder) state.values[field] = field === 'consent' ? form.elements[field].checked : form.elements[field].value;
}

function errorFor(field) {
  return state.errors[field] ? `<p class="error" id="${field}-error">${e(t(`fb.error.${state.errors[field]}`))}</p>` : '';
}

function inputAttributes(field, help = '') {
  const describedBy = [help, state.errors[field] ? `${field}-error` : ''].filter(Boolean).join(' ');
  return `${state.errors[field] ? 'aria-invalid="true"' : ''} ${describedBy ? `aria-describedby="${describedBy}"` : ''}`;
}

function render() {
  const v = state.values;
  main.innerHTML = `<div class="container feedback-page">
    <header class="page-heading">
      
      <h1>${e(t('fb.heading'))}</h1><p class="lead">${e(t('fb.intro'))}</p>
    </header>
    <div class="feedback-layout">
      <section class="panel feedback-main" aria-labelledby="feedback-form-title">
        <h2 id="feedback-form-title">${e(t('fb.formTitle'))}</h2><p class="muted">${e(t('fb.required'))}</p>
        ${Object.keys(state.errors).length ? `<p class="notice notice-warning" role="alert">${e(t('fb.errorSummary'))}</p>` : ''}
        ${state.failure ? `<p class="notice notice-warning" id="submit-error" role="alert" tabindex="-1">${e(t(`fb.error.${state.failure}`))}</p>` : ''}
        <form id="feedback-form" novalidate>
          <div class="field"><label for="category">${e(t('fb.category'))}</label>
            <select id="category" name="category" required ${inputAttributes('category')}>
              <option value="">${e(t('fb.chooseCategory'))}</option>
              ${CATEGORIES.map(category => `<option value="${category}" ${v.category === category ? 'selected' : ''}>${e(t(`fb.category.${category}`))}</option>`).join('')}
            </select>${errorFor('category')}
          </div>
          <div class="field"><label for="title">${e(t('fb.title'))}</label>
            <input id="title" name="title" type="text" required value="${e(v.title)}" ${inputAttributes('title', 'title-help')}>
            <p class="muted field-help" id="title-help">${e(t('fb.titleHelp'))}</p>${errorFor('title')}
          </div>
          <div class="field"><label for="description">${e(t('fb.description'))}</label>
            <textarea id="description" name="description" rows="7" required ${inputAttributes('description', 'description-help description-count')}>${e(v.description)}</textarea>
            <p class="muted field-help" id="description-help">${e(t('fb.descriptionHelp'))}</p>
            <p class="character-count muted" id="description-count">${e(t('fb.count', { count: codePointLength(v.description.trim()) }))}</p>${errorFor('description')}
          </div>
          <div class="field"><label for="zoneId">${e(t('fb.zone'))}</label>
            <select id="zoneId" name="zoneId" required ${inputAttributes('zoneId')}>
              <option value="">${e(t('fb.chooseZone'))}</option>
              ${zones.map(zone => `<option value="${e(zone.id)}" ${v.zoneId === zone.id ? 'selected' : ''}>${e(zone.id)} · ${e(content(zone.name))}</option>`).join('')}
            </select>${errorFor('zoneId')}
          </div>
          <div class="field"><label for="email">${e(t('fb.email'))}</label>
            <input id="email" name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" value="${e(v.email)}" ${inputAttributes('email', 'email-help')}>
            <p class="muted field-help" id="email-help">${e(t('fb.emailHelp'))}</p>${errorFor('email')}
          </div>
          <div class="notice notice-warning consent-notice">
            <h3 id="demo-title">${e(t('fb.demoTitle'))}</h3><p id="demo-terms">${e(t('fb.demoText'))}</p>
            <div class="consent-row"><input id="consent" name="consent" type="checkbox" required ${v.consent ? 'checked' : ''} ${inputAttributes('consent', 'demo-terms')}><label for="consent">${e(t('fb.consent'))}</label></div>
            ${errorFor('consent')}
          </div>
          <button class="button feedback-submit" type="submit" ${state.busy ? 'disabled aria-busy="true"' : ''}>${e(t(state.busy ? 'fb.submitting' : 'fb.submit'))}</button>
        </form>
        <p class="feedback-crosslink">${e(t('fb.already'))} <a href="track.html">${e(t('fb.trackLink'))}</a></p>
      </section>
      <aside class="feedback-sidebar">
        <section class="panel"><h2>${e(t('fb.sideTitle'))}</h2>
          <ol class="feedback-steps"><li>${e(t('fb.step1'))}</li><li>${e(t('fb.step2'))}</li><li>${e(t('fb.step3'))}</li></ol>
        </section>
        <section class="feedback-local-note"><h2>${e(t('fb.localTitle'))}</h2><p>${e(t('fb.localText'))}</p><p class="muted">${e(t('fb.statusNote'))}</p></section>
      </aside>
    </div>
  </div>`;
  const form = document.querySelector('#feedback-form');
  form.addEventListener('input', () => {
    readInput();
    document.querySelector('#description-count').textContent = t('fb.count', { count: codePointLength(state.values.description.trim()) });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (state.busy) return;
    readInput();
    state.failure = null;
    const checked = validateFeedback(state.values, zones.map(zone => zone.id));
    state.errors = checked.errors;
    if (!checked.valid) {
      render();
      document.getElementById(fieldOrder.find(field => state.errors[field])).focus();
      return;
    }
    state.busy = true;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = t('fb.submitting');
    const result = store.submit(state.values);
    if (result.ok) {
      window.location.assign(`track.html?id=${encodeURIComponent(result.id)}`);
      return;
    }
    state.busy = false;
    state.failure = result.error;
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
  if (fieldOrder.includes(activeId)) {
    const replacement = document.getElementById(activeId);
    replacement.focus({ preventScroll: true });
    if (typeof selectionStart === 'number' && replacement.type !== 'email') replacement.setSelectionRange?.(selectionStart, selectionEnd);
  }
});
