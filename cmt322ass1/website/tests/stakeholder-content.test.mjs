import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleRoleKey, stakeholderText } from '../assets/js/stakeholder-content.js';
import { sampleFeedback } from '../assets/js/legacy-data.js';

test('role annotations require a recorded sample event, never a local receipt or future stage', () => {
  const resolved = sampleFeedback.find(record => record.history.at(-1).status === 'Resolved');
  assert.equal(sampleRoleKey(resolved, resolved.history[0]), null);
  assert.equal(sampleRoleKey(resolved, resolved.history[1]), 'sampleTeam');
  assert.equal(sampleRoleKey(resolved, resolved.history[2]), 'sampleContractor');
  assert.equal(sampleRoleKey(resolved, resolved.history[3]), 'sampleFollowUp');
  assert.equal(sampleRoleKey({ ...resolved, sourceType: 'local' }, resolved.history[1]), null);
  assert.equal(sampleRoleKey(resolved, { ...resolved.history[1] }), null);
  assert.equal(sampleRoleKey(sampleFeedback[0], undefined), null);
  const wrongNote = { status: 'In Review', noteKey: 'history.submitted' };
  assert.equal(sampleRoleKey({ sourceType: 'sample', history: [wrongNote] }, wrongNote), null);
});

test('all role and receipt explanations have four-language coverage', () => {
  const keys = Object.keys(stakeholderText('en'));
  for (const language of ['en', 'ms', 'zh-Hans', 'zh-Hant']) {
    const words = stakeholderText(language);
    assert.deepEqual(Object.keys(words), keys);
    for (const key of keys) assert.ok(typeof words[key] === 'string' && words[key].trim(), `${language}:${key}`);
  }
});
