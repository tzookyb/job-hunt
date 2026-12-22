import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches } from '../../public/js/model/search.js';

const c = {
  name: 'Acme', position: 'Frontend Engineer', website: '', careersUrl: '', comments: 'remote friendly',
  steps: [{ name: 'Screen', interviewer: 'Noam', role: 'CTO', comment: 'ask about the team' }], notes: [{ title: 'Tech phone', body: 'React hooks' }],
};

test('every word must match somewhere, case-insensitive', () => {
  assert.ok(matches(c, 'acme frontend'));
  assert.ok(matches(c, 'HOOKS team'));
  assert.ok(!matches(c, 'acme backend'));
});

test('an empty query matches everything', () => assert.ok(matches(c, '  ')));

test('stage names, interviewers and positions are searchable', () => assert.ok(matches(c, 'screen noam cto')));

test('contacts are searchable', () => {
  assert.ok(matches({ ...c, contacts: [{ name: 'Dana Recruiter' }] }, 'dana'));
});
