import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applicationStep, addStep, removeStep, moveStep, dropStep, moveTo, stepHasData, stepDuration, formatDuration } from '../../public/js/model/stages.js';

const company = () => {
  const c = { steps: [applicationStep({ id: 'app' })] };
  for (const n of ['b', 'c']) addStep(c, n).id = n;
  return c;
};
const ids = c => c.steps.map(s => s.id);

test('adding a stage needs a name and touches only that company', () => {
  const c = company(), other = company();
  assert.equal(addStep(c, '   '), null);
  assert.equal(addStep(c, ' CTO ').name, 'CTO');
  assert.equal(c.steps.length, 4);
  assert.equal(other.steps.length, 3);
});

test('the Application stage is never removed, moved or passed', () => {
  const c = company();
  assert.equal(removeStep(c, 'app'), false);
  assert.equal(moveStep(c, 'app', 1), false);
  assert.equal(moveStep(c, 'b', -1), false);
  assert.equal(dropStep(c, 'app', 'c', true), false);
  assert.equal(dropStep(c, 'c', 'app', false), true);   // dropped before it → after it
  assert.deepEqual(ids(c), ['app', 'c', 'b']);
});

test('reorder and remove', () => {
  const c = company();
  assert.equal(moveStep(c, 'b', 1), true);
  assert.deepEqual(ids(c), ['app', 'c', 'b']);
  assert.equal(removeStep(c, 'c'), true);
  assert.deepEqual(ids(c), ['app', 'b']);
  assert.deepEqual(moveTo(['a', 'b', 'c'], 'a', 'c', true), ['b', 'c', 'a']);
});

test('a stage holds data once anything but its name is filled', () => {
  const [s] = company().steps;
  assert.equal(stepHasData(s), false);
  assert.equal(stepHasData({ ...s, interviewer: 'Dana' }), true);
});

test('duration moves in 15-minute marks and never below zero', () => {
  assert.equal(stepDuration(0, 1), 15);
  assert.equal(stepDuration(15, -1), 0);
  assert.equal(stepDuration(0, -1), 0);
  assert.equal(stepDuration(20, 1), 30);
  assert.equal(stepDuration(20, -1), 15);
  assert.equal(formatDuration(0), '');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(90), '1h 30m');
});
