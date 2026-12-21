import test from 'node:test';
import assert from 'node:assert/strict';
import { getDataSource, withDataSource } from '../assets/js/navigation-context.js';
import { createFeedbackStore, currentStatus } from '../assets/js/feedback-store.js';
import { locations } from '../assets/js/locations.js';

test('only the supported official query selects official data; missing and invalid source use demo', () => {
  assert.equal(getDataSource('?source=official&station=S08'), 'official');
  for (const query of ['', '?source=demo', '?source=unknown', '?source=OFFICIAL', '?station=S08']) {
    assert.equal(getDataSource(query), 'demo', query);
  }
});

test('navigation retains either source alongside feedback and map identifiers', () => {
  for (const source of ['demo', 'official']) {
    const track = new URL(withDataSource('track.html', source, { id: 'FB-20261018-01234567' }), 'https://example.test/');
    assert.equal(track.searchParams.get('source'), source);
    assert.equal(track.searchParams.get('id'), 'FB-20261018-01234567');
    const map = new URL(withDataSource('map.html', getDataSource(track.search), { station: 'S08', view: 'streets' }), track);
    assert.equal(map.searchParams.get('source'), source);
    assert.equal(map.searchParams.get('station'), 'S08');
    assert.equal(map.searchParams.get('view'), 'streets');
    assert.equal(withDataSource('feedback.html', getDataSource(track.search)), `feedback.html?source=${source}`);
  }
});

test('URL construction excludes content and identity and encodes allowed values safely', () => {
  const url = new URL(withDataSource('track.html', 'official', {
    id: 'FB-20261018-01234567&source=demo',
    title: 'PRIVATE TITLE', description: 'PRIVATE DESCRIPTION', email: 'private@example.test',
    role: 'admin', source: 'demo', station: null, view: '',
  }), 'https://example.test/');
  assert.deepEqual([...url.searchParams.keys()], ['source', 'id']);
  assert.equal(url.searchParams.get('source'), 'official');
  assert.equal(url.searchParams.get('id'), 'FB-20261018-01234567&source=demo');
  assert.ok(!url.href.includes('PRIVATE'));
});

test('official navigation does not turn locally submitted feedback into an official record or advance its status', () => {
  const saved = new Map();
  const store = createFeedbackStore({
    locations,
    storage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
    crypto: { getRandomValues: bytes => bytes.set([0, 1, 2, 3]) },
    now: () => new Date('2026-10-18T01:00:00.000Z'),
  });
  const result = store.submit({ category: 'complaint', title: 'Course access check', description: 'Please check the temporary entrance sign in this course example.', locationId: 'S08', email: '', consent: true });
  assert.equal(result.ok, true);
  const url = new URL(withDataSource('track.html', 'official', { id: result.id, ...result.record }), 'https://example.test/');
  assert.deepEqual([...url.searchParams.keys()], ['source', 'id']);
  const found = store.lookup(url.searchParams.get('id'));
  assert.equal(found.record.sourceType, 'local');
  assert.equal(currentStatus(found.record), 'Submitted');
  assert.equal(found.record.history.length, 1);
  assert.equal(found.record.expectedReplyAt, null);
  assert.equal(Object.hasOwn(found.record, 'source'), false);
  assert.equal(Object.hasOwn(found.record, 'role'), false);
});
