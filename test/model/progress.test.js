import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progress, closedText } from '../../public/js/model/progress.js';

const steps = (...done) => done.map((d, i) => ({ name: 'abcd'[i], done: d }));

test('counts done stages and finds the next and last ones', () => {
  assert.deepEqual(progress({ steps: steps(true, false, true, false) }), { done: 2, total: 4, next: 'b', last: 'c' });
});

test('nothing done yet', () => {
  assert.deepEqual(progress({ steps: steps(false) }), { done: 0, total: 1, next: 'a', last: null });
});

test('a closed company names the last stage it completed', () => {
  assert.equal(closedText('Rejected', 'Phone interview'), 'Rejected after Phone interview');
  assert.equal(closedText('Withdrew', 'HR'), 'Withdrew after HR');
  assert.equal(closedText('Gone cold', 'Application'), 'Gone cold after Application');
  assert.equal(closedText('Rejected', null), 'Rejected');
});
