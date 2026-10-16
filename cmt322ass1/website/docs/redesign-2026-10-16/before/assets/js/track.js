import { initLayout, t, content, esc, formatDate, onLocaleChange } from './common.js';
import { zones, sampleFeedback } from './data.js';
import { createFeedbackStore, currentStatus, isValidFeedbackId, STATUSES } from './feedback-store.js';

initLayout('track');
const main = document.querySelector('#main');
const store = createFeedbackStore({ samples: sampleFeedback, zoneIds: zones.map(zone => zone.id) });
const state = { input: '', result: null };
const e = value => esc(String(value));
const stageLabel = status => t(`tr.stage${STATUSES.indexOf(status)}`);

function renderRecord(record) {
  const zone = zones.find(item => item.id === record.zoneId);
  const current = currentStatus(record);
  const stage = STATUSES.indexOf(current);
  const sample = record.sourceType === 'sample';
  const title = sample ? content(record.titleTranslations ?? record.title) : record.title;
  const description = sample ? content(record.descriptionTranslations ?? record.description) : record.description;
  return `<article class="panel feedback-record" aria-labelledby="record-title">
    <div class="record-heading"><span class="badge">${e(t(sample ? 'tr.sample' : 'tr.local'))}</span><span class="badge feedback-status status-${stage}">${e(stageLabel(current))}</span></div>
    <p class="eyebrow">${e(t('tr.resultTitle'))}</p><h2 id="record-title">${e(title)}</h2>
    <dl class="record-meta">
      <div class="record-id"><dt>${e(t('tr.id'))}</dt><dd>${e(record.id)}</dd></div>
      <div><dt>${e(t('tr.category'))}</dt><dd>${e(t(`fb.category.${record.category}`))}</dd></div>
      <div><dt>${e(t('tr.zone'))}</dt><dd>${e(record.zoneId)} · ${e(content(zone.name))}</dd></div>
      <div><dt>${e(t('tr.submittedAt'))}</dt><dd><time datetime="${e(record.submittedAt)}">${e(formatDate(record.submittedAt))}</time></dd></div>
      <div><dt>${e(t('tr.expected'))}</dt><dd>${record.expectedReplyAt ? `<time datetime="${e(record.expectedReplyAt)}">${e(formatDate(record.expectedReplyAt))}</time>` : e(t('tr.assessment'))}</dd></div>
    </dl>
    <section class="record-description"><h3>${e(t('tr.description'))}</h3><p class="user-description">${e(description)}</p></section>
    <section class="record-progress" aria-labelledby="timeline-heading"><h3 id="timeline-heading">${e(t('tr.timeline'))}</h3><p class="muted">${e(t('tr.historyNote'))}</p>
      <ol class="timeline feedback-timeline">${STATUSES.map((status, index) => {
        const history = record.history[index];
        return `<li class="${history ? 'is-complete' : 'is-pending'} ${index === stage ? 'is-current' : ''}" ${index === stage ? 'aria-current="step"' : ''}>
          <span class="timeline-dot" aria-hidden="true">${history ? '✓' : index + 1}</span>
          <div><div class="timeline-title"><h4>${e(stageLabel(status))}</h4><span class="muted">${e(t(index === stage ? 'tr.current' : history ? 'tr.completed' : 'tr.pending'))}</span></div>
          ${history ? `<time datetime="${e(history.timestamp)}">${e(formatDate(history.timestamp))}</time><p>${e(t(history.noteKey))}</p>` : `<p class="muted">${e(t('tr.pending'))}</p>`}</div>
        </li>`;
      }).join('')}</ol>
    </section>
  </article>`;
}

function renderResult() {
  if (!state.result) return '';
  if (state.result.ok) return renderRecord(state.result.record);
  return `<div class="notice notice-warning track-error" role="alert"><p>${e(t(`tr.error.${state.result.error}`))}</p>${state.result.error === 'notFound' ? `<a href="feedback.html">${e(t('tr.new'))} →</a>` : ''}</div>`;
}

function runQuery(raw, moveFocus = false) {
  state.result = store.lookup(raw);
  state.input = state.result.id;
  render();
  const url = new URL(window.location.href);
  if (isValidFeedbackId(state.result.id)) url.searchParams.set('id', state.result.id);
  else url.searchParams.delete('id');
  window.history.replaceState(null, '', url);
  if (moveFocus) {
    if (state.result.ok || ['notFound', 'corrupt', 'storageFailure'].includes(state.result.error)) document.querySelector('#track-result').focus();
    else document.querySelector('#feedback-id').focus();
  }
}

function render() {
  const invalid = state.result && !state.result.ok && ['empty', 'invalid'].includes(state.result.error);
  main.innerHTML = `<div class="container feedback-page">
    <header class="page-heading"><p class="eyebrow">${e(t('tr.eyebrow'))}</p><h1>${e(t('tr.heading'))}</h1><p class="lead">${e(t('tr.intro'))}</p></header>
    <div class="feedback-layout track-layout"><div class="feedback-main">
      <section class="panel track-search" aria-label="${e(t('tr.search'))}">
        <form id="track-form" novalidate><div class="field"><label for="feedback-id">${e(t('tr.label'))}</label>
          <div class="track-input-row"><input id="feedback-id" name="feedback-id" type="text" value="${e(state.input)}" placeholder="FB-20261012-A1B2C3D4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="track-help${invalid ? ' track-result' : ''}" ${invalid ? 'aria-invalid="true"' : ''}><button type="submit" class="button">${e(t('tr.search'))}<span aria-hidden="true"> →</span></button></div>
          <p class="muted field-help" id="track-help">${e(t('tr.help'))}</p>
        </div></form>
      </section>
      <div id="track-result" class="track-result" tabindex="-1" aria-live="polite">${renderResult()}</div>
    </div>
    <aside class="feedback-sidebar"><section class="panel sample-panel"><h2>${e(t('tr.samples'))}</h2><p class="muted">${e(t('tr.sampleHelp'))}</p>
      <div class="sample-list">${sampleFeedback.map(record => `<button class="sample-button" type="button" data-sample-id="${e(record.id)}"><span class="sample-stage">${e(stageLabel(currentStatus(record)))}</span><span class="sample-id">${e(record.id)}</span><span class="sample-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>
    </section><section class="feedback-local-note"><h2>${e(t('tr.localTitle'))}</h2><p>${e(t('tr.localText'))}</p><p class="muted">${e(t('tr.demoNote'))}</p><a class="button button-secondary" href="feedback.html">${e(t('tr.new'))} →</a></section></aside>
    </div>
  </div>`;
  document.querySelector('#track-form').addEventListener('submit', event => {
    event.preventDefault();
    runQuery(document.querySelector('#feedback-id').value, true);
  });
  document.querySelector('#feedback-id').addEventListener('input', event => { state.input = event.target.value; });
  document.querySelectorAll('[data-sample-id]').forEach(button => button.addEventListener('click', () => runQuery(button.dataset.sampleId, true)));
}

render();
const parameter = new URLSearchParams(window.location.search);
if (parameter.has('id')) runQuery(parameter.get('id'));
onLocaleChange(() => {
  const activeId = document.activeElement?.id;
  state.input = document.querySelector('#feedback-id').value;
  render();
  if (activeId === 'feedback-id') document.querySelector('#feedback-id').focus({ preventScroll: true });
});
