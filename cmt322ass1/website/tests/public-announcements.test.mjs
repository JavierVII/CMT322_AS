import * as portal from '../assets/js/portal-context.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnnouncementStore, validatePublicAnnouncements, announcementsForStation, watchAnnouncementChanges, announcementEmptyText, announcementUnavailableText } from '../assets/js/announcement-data.js';
import { renderAnnouncementPoster } from '../assets/js/announcement-poster.js';
import { demoAnnouncements, demoScenarios } from '../assets/js/demo-impact-data.js';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const records = () => structuredClone(demoAnnouncements).map(item => ({ ...item, version: 0, updatedAt: null }));
const response = announcements => new Response(JSON.stringify({ ok: true, announcements }), { headers: { 'Content-Type': 'application/json' } });

test('one public snapshot is shared by concurrent callers and language renders without refetching', async () => {
  let requests = 0, deliver;
  const latest = records();
  latest[0].title.en = 'Updated road access';
  latest[0].version = 2;
  const store = createAnnouncementStore({ fetcher: async (url, options) => {
    requests++;
    assert.equal(url, '/api/announcements');
    assert.equal(options.cache, 'no-store');
    return new Promise(resolve => { deliver = resolve; });
  } });
  const first = store.load(), second = store.load();
  assert.strictEqual(first, second);
  assert.equal(store.snapshot().announcements.length, 0, 'No stale bundled notices on public loading');
  deliver(response(latest));
  await first;
  for (const language of locales) { await store.load(); assert.equal(store.snapshot().announcements[0].title.en, 'Updated road access', language); }
  assert.equal(requests, 1);
  assert.equal(store.snapshot().status, 'ready');
});

test('public failure never masquerades as a successful static fallback; explicit retry can recover', async () => {
  let requests = 0;
  const store = createAnnouncementStore({ fetcher: async () => ++requests === 1 ? new Response('Unavailable', { status: 503 }) : response(records()) });
  await store.load();
  assert.equal(store.snapshot().status, 'error');
  assert.equal(store.snapshot().announcements.length, 0);
  await store.load();
  assert.equal(requests, 1, 'A locale render does not loop on an error');
  await store.load({ retry: true });
  assert.equal(store.snapshot().status, 'ready');
  assert.equal(store.snapshot().announcements.length, 6);
});

test('a failed refresh preserves the last successful version with an error state', async () => {
  const updated = records(); updated[0].version = 4; updated[0].title.en = 'Published revision four';
  const invalid = records(); delete invalid[0].title.en;
  let requests = 0;
  const store = createAnnouncementStore({ fetcher: async () => ++requests === 1 ? response(updated) : response(invalid) });
  await store.load();
  await store.load({ retry: true });
  assert.equal(store.snapshot().status, 'error');
  assert.equal(store.snapshot().announcements[0].version, 4);
  assert.equal(store.snapshot().announcements[0].title.en, 'Published revision four');
});

test('documented static preview retains all six bundled notices without requiring an API', async () => {
  const store = createAnnouncementStore({ staticPreview: true, fetcher: () => { throw Error('Static preview should not need server API'); } });
  await store.load();
  assert.equal(store.snapshot().status, 'local');
  assert.equal(store.snapshot().announcements.length, 6);
});

test('public snapshot rejects missing translations, duplicate IDs and inconsistent station associations', () => {
  assert.equal(validatePublicAnnouncements({ ok: true, announcements: records() }).length, 6);
  for (const mutate of [
    value => { delete value[0].title['zh-Hant']; },
    value => { value[1].id = value[0].id; },
    value => { value[0].stationIds = ['S08']; },
    value => { value[0].scenarioId = 'DEMO-S08'; },
    value => { value[0].sourceType = 'official'; },
    value => { value[0].currentStatus = 'invented'; },
    value => { value[0].version = -1; }
  ]) {
    const items = records(); mutate(items);
    assert.throws(() => validatePublicAnnouncements({ ok: true, announcements: items }));
  }
});

test('new announcement UUIDs and any active count including zero are accepted; malformed IDs are not', () => {
  const created = { ...records()[0], id: 'AN-12345678-1234-4234-8234-1234567890ab', version: 1 };
  for (const items of [[], [created], records().slice(0, 2), [...records(), created]]) {
    assert.equal(validatePublicAnnouncements({ ok: true, announcements: items }).length, items.length);
  }
  for (const id of ['AN-not-a-uuid', 'AN-12345678-1234-4234-8234-1234567890AB', '<svg/onload=alert(1)>', 'DA99']) {
    assert.throws(() => validatePublicAnnouncements({ ok: true, announcements: [{ ...created, id }] }));
  }
  assert.throws(() => validatePublicAnnouncements({ ok: true, announcements: [created, created] }));
});

test('deleting every announcement produces a successful empty snapshot, not an error or bundled revival', async () => {
  let current = records();
  const store = createAnnouncementStore({ fetcher: async () => response(current) });
  await store.load(); current = []; await store.load({ retry: true });
  assert.equal(store.snapshot().status, 'ready');
  assert.equal(store.snapshot().hasSnapshot, true);
  assert.deepEqual(store.snapshot().announcements, []);
  await store.load();
  assert.deepEqual(store.snapshot().announcements, []);
  for (const language of locales) {
    assert.ok(announcementEmptyText(language).length > 5);
    assert.ok(announcementUnavailableText(language).length > 5);
  }
});

test('a change received during an old GET queues one fresh GET so deletion cannot be lost', async () => {
  let count = 0, finishOld;
  const store = createAnnouncementStore({ fetcher: async () => {
    count++;
    return count === 1 ? new Promise(resolve => { finishOld = resolve; }) : response([]);
  } });
  const first = store.load();
  store.load({ retry: true }); store.load({ retry: true });
  finishOld(response(records())); await first;
  assert.equal(count, 2);
  assert.equal(store.snapshot().status, 'ready');
  assert.deepEqual(store.snapshot().announcements, []);
});

test('a superseded empty GET never publishes a terminal snapshot that would invalidate a restored deep link', async () => {
  let finishOld, count = 0;
  const created = { ...records()[0], id: 'AN-12345678-1234-4234-8234-1234567890ab' };
  const store = createAnnouncementStore({ fetcher: async () => ++count === 1 ? new Promise(resolve => { finishOld = resolve; }) : response([created]) });
  let deepLink = created.id, selected = null;
  const published = [];
  store.subscribe(snapshot => {
    published.push({ status: snapshot.status, count: snapshot.announcements.length });
    if (snapshot.status !== 'ready' || !deepLink) return;
    const record = snapshot.announcements.find(item => item.id === deepLink);
    if (record) selected = record.stationId;
    else deepLink = null;
  });
  const pending = store.load(); store.load({ retry: true });
  finishOld(response([])); await pending;
  assert.equal(deepLink, created.id);
  assert.equal(selected, created.stationId);
  assert.deepEqual(published.filter(snapshot => snapshot.status === 'ready'), [{ status: 'ready', count: 1 }]);
});

test('publish broadcasts and foreground restoration refresh public data without a language-change listener', async () => {
  const events = new Map(), callbacks = new Map();
  const doc = { visibilityState: 'visible', addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
  const win = { addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
  let calls = 0, closed = false, status = 'ready';
  const unwatch = watchAnnouncementChanges({ snapshot: () => ({ status }), load: options => { assert.equal(options.retry, true); calls++; } }, {
    document: doc, window: win,
    BroadcastChannel: class { constructor(name) { assert.equal(name, 'mutialine-announcements'); } addEventListener(name, fn) { callbacks.set(name, fn); } close() { closed = true; } }
  });
  callbacks.get('message')({ data: { type: 'changed' } });
  callbacks.get('message')({ data: { type: 'unknown' } });
  doc.visibilityState = 'hidden'; events.get('visibilitychange')();
  doc.visibilityState = 'visible'; events.get('visibilitychange')();
  events.get('pageshow')({ persisted: true }); events.get('pageshow')({ persisted: false });
  assert.equal(calls, 3);
  status = 'local'; callbacks.get('message')({ data: { type: 'changed' } });
  assert.equal(calls, 3);
  assert.deepEqual([...events.keys()].sort(), ['pageshow', 'visibilitychange']);
  unwatch(); assert.equal(closed, true); assert.equal(events.size, 0);
});

test('moving an announcement follows current stationIds and the existing target road network', () => {
  const items = records(), moved = items[0], scene = demoScenarios.find(item => item.stationId === 'S20');
  Object.assign(moved, { stationId: scene.stationId, stationIds: [scene.stationId], scenarioId: scene.id, locationText: scene.locationText, version: 1 });
  assert.ok(!announcementsForStation('S07', items).some(item => item.id === moved.id));
  assert.ok(announcementsForStation('S20', items).some(item => item.id === moved.id));
  const poster = renderAnnouncementPoster(moved);
  assert.match(poster.svg, /S20/);
  assert.match(poster.svg, /DEMO-S20/);
  assert.ok(!poster.svg.includes('DEMO-S07'));
  assert.ok(poster.svg.includes(scene.locationText.en));
  const target = renderAnnouncementPoster(items.find(item => item.stationId === 'S20' && item.id !== moved.id));
  const paths = svg => [...svg.matchAll(/<path d="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(paths(poster.svg), paths(target.svg), 'Moved notice uses exactly the saved target geometry');
});

test('all six notices render in four languages at both sizes using saved OSM geometry', () => {
  let rendered = 0;
  for (const notice of records()) for (const language of locales) for (const mobile of [false, true]) {
    const poster = renderAnnouncementPoster(notice, language, mobile, 0, 3);
    assert.ok(poster.svg.includes('OpenStreetMap contributors'));
    assert.ok(poster.svg.includes('navigationSuitable'));
    assert.ok(poster.svg.includes(notice.impactStartAt));
    assert.equal(poster.metrics.width, mobile ? 800 : 1400);
    assert.equal(poster.metrics.height, mobile ? 1000 : 825);
    assert.ok(poster.metrics.headingBottom < (mobile ? 455 : 420));
    assert.ok(!/NaN|Infinity|undefined/.test(poster.svg));
    rendered++;
  }
  assert.equal(rendered, 48);
});

test('runtime poster uses edited headings and schedule without static SVG regeneration', () => {
  const notice = records()[0];
  for (const language of locales) notice.title[language] = 'Updated access <gate> & hours';
  notice.impactStartAt = '2027-01-02'; notice.impactEndAt = '2027-01-10';
  for (const language of locales) for (const mobile of [false, true]) {
    const { svg } = renderAnnouncementPoster(notice, language, mobile);
    assert.ok(svg.includes('Updated access &lt;gate&gt; &amp; hours'));
    assert.ok(svg.includes('2027-01-02 – 2027-01-10'));
    assert.ok(!svg.includes('<gate>'));
  }
});

test('long, unbroken and malicious titles stay bounded, escaped and encodable without breaking homepage', () => {
  for (const title of ['槟'.repeat(120), 'W'.repeat(120), 'Road access information '.repeat(5), '<script>alert("test")</script>&\'"', 'Gate\u0000\uD800 access']) {
    const notice = records()[0];
    for (const language of locales) notice.title[language] = title;
    for (const language of locales) for (const mobile of [false, true]) {
      const { svg, metrics } = renderAnnouncementPoster(notice, language, mobile);
      assert.doesNotThrow(() => encodeURIComponent(svg));
      assert.ok(metrics.headingLines <= 3);
      assert.ok(metrics.headingBottom <= (mobile ? 455 : 420));
      assert.ok(metrics.headingSize >= 42);
      assert.ok(!svg.includes('<script>'));
      assert.ok(!svg.includes('\u0000'));
      if (title.length === 120) assert.equal(metrics.headingTruncated, true);
    }
  }
});

test('homepage inserts fresh poster images after its original three photos and preserves slide identity across four locales', async () => {
  const emptyNode = () => ({ classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, contains() { return false; }, matches() { return false; }, focus() {} });
  const projectCard = { ...emptyNode(), querySelector: () => emptyNode() };
  const loadMessage = { innerHTML: '' };
  let markup = '', activeId = '', language = 'en', renders = 0, updates;
  const main = {
    get innerHTML() { return markup; },
    set innerHTML(value) { markup = value; activeId = value.match(/class="hero-slide [^"]*is-active" id="([^"]+)"/)?.[1] || ''; },
    querySelector(selector) { return selector === '.home-project-card' ? projectCard : selector === '[data-hero-slide].is-active' && activeId ? { id: activeId } : null; },
    addEventListener() {}
  };
  const items = [];
  let loads = 0;
  const context = vm.createContext({ ...portal, portalWords:portal.words, TextEncoder, Event, window:{dispatchEvent(){}}, detailURL(key,id){portal.detailURL(key,id,context);},
    document: { activeElement: null, getElementById: id => id === 'main' ? main : id === 'announcement-load-message' ? loadMessage : emptyNode() },
    communityAnnouncements: () => items,
    loadCommunityAnnouncements: () => { loads++; },
    onCommunityAnnouncements: callback => { updates = callback; },
    announcementLoadMessage: () => '',
    renderAnnouncementPoster,
    initLayout() {}, initialSource: () => 'demo', setSourceURL() {},
    t: key => key, content: value => value?.[language] || value?.en || value || '',
    esc: value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'),
    locale: () => language, onLocaleChange() {}, revealReference() {},
    mountHomeMotion: () => { renders++; return () => {}; },
    homeMotionText: () => ({ communityPhoto: n => `Photo ${n}`, photo: n => `Slide ${n}`, headline: ['Community'], slideshow: 'Slideshow', controls: 'Controls', pause: 'Pause' }),
    projectHomeText: () => ({}), homeServiceText: () => ({})
  });
  const source = (await readFile(new URL('../assets/js/home.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
  const page = vm.runInContext(`${source}\n({render,heroState})`, context);
  assert.equal((markup.match(/data-hero-kind="community"/g) || []).length, 3);
  assert.equal((markup.match(/data-hero-kind="announcement"/g) || []).length, 0);
  items.push(...records()); items[0].title.en = 'Live edited road notice';
  activeId = 'hero-community-2'; page.heroState.active = 1;
  updates({ status: 'ready' });
  assert.equal(activeId, 'hero-community-2');
  assert.equal((markup.match(/data-hero-kind="community"/g) || []).length, 3);
  assert.equal((markup.match(/data-hero-kind="announcement"/g) || []).length, 3);
  assert.ok(markup.includes('data:image/svg+xml;charset=utf-8,'));
  assert.ok(!markup.includes('assets/images/announcement-posters/'));
  assert.ok(!markup.includes('class="announcement-list"'));
  activeId = 'hero-announcement-DA02'; page.heroState.active = 4; page.heroState.paused = true;
  for (const next of locales) { language = next; page.render(); assert.equal(activeId, 'hero-announcement-DA02'); assert.equal(page.heroState.paused, true); }
  assert.equal(loads, 1, 'Locale re-renders never fetch again');
  assert.equal(renders, 6);
  // A newly published notice changes the order, while the active notice follows
  // its identity rather than accidentally switching to whichever has its index.
  items[1].publishAt = '2027-01-01'; updates({ status: 'ready' });
  assert.equal(page.heroState.active, 3);
  assert.equal(activeId, 'hero-announcement-DA02');
  const restored = { ...items[1] };
  items.splice(0, items.length, { ...items[0], publication:'community', id: 'AN-12345678-1234-4234-8234-1234567890ab' });
  updates({ status: 'ready' });
  assert.equal((markup.match(/data-hero-kind="announcement"/g) || []).length, 1);
  assert.equal(page.heroState.active, 0);
  assert.equal(activeId, 'hero-community-1');
  assert.ok(!markup.includes('hero-announcement-DA02'));
  items.length = 0; updates({ status: 'ready' });
  assert.equal((markup.match(/data-hero-kind="community"/g) || []).length, 3);
  assert.equal((markup.match(/data-hero-kind="announcement"/g) || []).length, 0);
  assert.equal(page.heroState.active, 0);
  items.push(...records(), restored);
  // Restoration preserves its original publication date and re-enters the
  // ordered latest slots; duplicate fixtures are removed as the API requires.
  items.splice(items.findIndex(item => item.id === restored.id), 1);
  updates({ status: 'ready' });
  assert.ok(markup.indexOf('hero-announcement-DA02') < markup.indexOf('hero-announcement-DA01'));
});
