// Read-only controller-output audit. This is not a browser or layout measurement.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, dispatchEvent() {} };
const { locales, setLocale, locale } = await import('../../assets/js/i18n.js');
const { adminStrings } = await import('../../assets/js/admin-strings.js');
const { createAnnouncementManager } = await import('../../assets/js/admin-announcements.js');
const { createBusinessManager } = await import('../../assets/js/admin-businesses.js');
const { createScenarioManager } = await import('../../assets/js/admin-scenarios.js');

const origin = 'http://localhost:3222';
const report = { startedAt: new Date().toISOString(), origin,
  environment: 'Actual manager render functions and dictionaries, minimal document shim, explicit view states, local fixture GET data. No writes; no browser, CSS measurement or real authentication.',
  cases: [], passed: false };
const clone = value => JSON.parse(JSON.stringify(value));
const configs = [
  { name: 'announcements', prefix: 'notice', id: 'DA01', factory: createAnnouncementManager, textField: 'title', lifecycle: true },
  { name: 'businesses', prefix: 'biz', id: 'DB01', factory: createBusinessManager, textField: 'name', lifecycle: true },
  { name: 'scenarios', prefix: 'scenario', id: 'DEMO-S07', factory: createScenarioManager, textField: 'description', lifecycle: false },
];

// A small token stack is sufficient to check form ancestry and duplicate IDs
// for these generated fragments. It is deliberately not a browser substitute.
function parse(html) {
  const root = { tag: '#fragment', attrs: {}, parent: null };
  const stack = [root], nodes = [], voids = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr']);
  for (const match of html.matchAll(/<\/?([a-z][\w:-]*)\b[^>]*>/gi)) {
    const tag = match[1].toLowerCase(), token = match[0];
    if (token.startsWith('</')) {
      assert.equal(stack.at(-1).tag, tag, `Unexpected closing ${tag}`);
      stack.pop();
      continue;
    }
    const attrText = token.slice(1 + match[1].length, token.length - (token.endsWith('/>') ? 2 : 1));
    const attrs = Object.fromEntries([...attrText.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(item => [item[1], item[2] ?? true]));
    const node = { tag, attrs, parent: stack.at(-1), position: match.index };
    nodes.push(node);
    if (!voids.has(tag) && !token.endsWith('/>')) stack.push(node);
  }
  assert.equal(stack.length, 1, 'All markup elements close');
  const ids = nodes.filter(node => node.attrs.id).map(node => node.attrs.id);
  assert.equal(new Set(ids).size, ids.length, 'IDs are unique');
  return nodes;
}
const hasClass = (node, name) => String(node.attrs.class || '').split(/\s+/).includes(name);
function ancestor(node, predicate) {
  for (let current = node?.parent; current; current = current.parent) if (predicate(current)) return current;
  return null;
}
const insideClass = (node, name) => ancestor(node, item => hasClass(item, name));

function inspect(config, app, view) {
  const nodes = parse(app.html()), id = name => nodes.find(node => node.attrs.id === `${config.prefix}-${name}`);
  const panel = nodes.filter(node => hasClass(node, 'notice-save-panel'));
  const operation = nodes.filter(node => hasClass(node, 'notice-operation-status'));
  const form = id('edit-form'), save = id('save'), draft = id('draft-label');
  assert.ok(form, 'Exactly one record editor exists');
  assert.equal(nodes.filter(node => node.tag === 'form').length, 1);
  assert.equal(operation.length, 1, 'One operation-status area');
  const deleted = !!app.state.record.deletedAt;
  if (deleted) {
    assert.equal(panel.length, 0); assert.equal(save, undefined); assert.equal(draft, undefined);
    assert.equal(ancestor(operation[0], node => node.tag === 'form'), null, 'Deleted state remains above read-only form');
    assert.ok(operation[0].position < form.position);
  } else {
    assert.equal(panel.length, 1);
    assert.equal(insideClass(operation[0], 'notice-save-panel'), panel[0]);
    assert.equal(insideClass(save, 'notice-save-panel'), panel[0]);
    assert.equal(insideClass(draft, 'notice-save-panel'), panel[0]);
    assert.ok(insideClass(draft, 'admin-save-context'));
    assert.ok(operation[0].position < save.position);
    assert.equal(save.attrs.type, 'submit');
    assert.equal(ancestor(save, node => node.tag === 'form'), form);
  }
  for (const button of nodes.filter(node => node.tag === 'button' && ancestor(node, parent => parent.tag === 'form'))) {
    assert.equal(button.attrs.type, button === save ? 'submit' : 'button', `${button.attrs.id || button.attrs['data-' + config.prefix + '-action']}: no implicit submit`);
  }
  for (const node of nodes.filter(node => node.attrs['data-' + config.prefix + '-action'] === 'confirm')) {
    assert.equal(ancestor(node, parent => parent.tag === 'form'), null, 'Lifecycle confirmation is outside edit form');
    assert.equal(node.attrs.type, 'button');
  }
  if (app.state.message) {
    assert.ok(id('save-success')); assert.equal(id('save-success').attrs.role, 'status');
    assert.equal(insideClass(id('save-success'), 'notice-operation-status'), operation[0]);
  }
  if (app.state.uncertain) {
    assert.ok(id('retry-operation')); assert.equal(id('retry-operation').attrs.type, 'button');
    assert.equal(insideClass(id('retry-operation'), 'notice-operation-status'), operation[0]);
    if (save) assert.equal(save.attrs.disabled, true);
  }
  if (app.state.saving || app.state.conflict) if (save) assert.equal(save.attrs.disabled, true);
  const content = nodes.find(node => hasClass(node, 'notice-content-section'));
  for (const field of nodes.filter(node => ['input', 'textarea'].includes(node.tag) && ancestor(node, parent => parent === content))) {
    assert.equal(field.attrs.lang, app.state.contentLanguage, 'Content language is independent of interface language');
  }
  assert.equal(nodes.some(node => hasClass(node, 'admin-placeholder-icon')), false);
  return { module: config.name, interfaceLanguage: locale(), contentLanguage: app.state.contentLanguage, view,
    statusArea: deleted ? 'above read-only form' : 'inside save panel', passed: true };
}

try {
  for (const config of configs) {
    const response = await fetch(`${origin}/api/admin/${config.name}/${config.id}`, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 200);
    const detail = await response.json();
    const views = ['clean', 'dirty', 'saved', 'conflict', 'uncertain', 'saving'];
    if (config.lifecycle) views.push('new', 'delete-confirm', 'deleted', 'deleted-saved', 'deleted-uncertain', 'restore-confirm');
    for (const language of locales) for (const contentLanguage of locales) for (const view of views) {
      setLocale(language);
      const app = config.factory({ api: async () => { throw Error('No manager API writes permitted in this audit'); }, render() {},
        getSession: () => ({ authorized: true, user: { id: 'local-semantic-audit' } }), announce() {},
        common: key => adminStrings[locale()][key] ?? adminStrings.en[key] ?? key });
      Object.assign(app.state, { records: [clone(detail.record)], loaded: true, selectedId: config.id, record: clone(detail.record),
        base: clone(detail.values), draft: clone(detail.values), draftUserId: 'local-semantic-audit', history: clone(detail.history), contentLanguage });
      if (view !== 'clean') app.state.draft[config.textField][contentLanguage] += ' — Local semantic audit';
      if (view === 'saved' || view === 'deleted-saved') app.state.message = config.lifecycle && view.startsWith('deleted') ? 'deleted' : 'saved';
      if (view === 'conflict') Object.assign(app.state, { conflict: true, saveError: 'conflict' });
      if (view === 'uncertain' || view === 'deleted-uncertain') Object.assign(app.state, { uncertain: true, saveError: 'pendingOperation',
        pending: { operation: view.startsWith('deleted') ? 'restore' : 'edit' } });
      if (view === 'saving') Object.assign(app.state, { saving: true, pending: { operation: 'edit' } });
      if (view === 'new') Object.assign(app.state, { isNew: true, base: null, selectedId: '', record: { ...clone(detail.record), id: '', version: 0 } });
      if (view.startsWith('deleted') || view === 'restore-confirm') {
        app.state.record.deletedAt = '2026-10-25T00:00:00.000Z'; app.state.filter = 'deleted';
      }
      if (view === 'delete-confirm' || view === 'restore-confirm') app.state.confirmation = { operation: view === 'delete-confirm' ? 'delete' : 'restore' };
      const beforeDraft = JSON.stringify(app.state.draft), beforePending = JSON.stringify(app.state.pending);
      report.cases.push(inspect(config, app, view));
      assert.equal(JSON.stringify(app.state.draft), beforeDraft, 'Rendering preserves the draft');
      assert.equal(JSON.stringify(app.state.pending), beforePending, 'Rendering preserves frozen request state');
    }
  }
  report.passed = true;
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(new URL('./manager-save-semantics-results.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: report.passed, renderedViewStates: report.cases.length, error: report.error }));
}
