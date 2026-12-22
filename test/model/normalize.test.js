import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../../public/js/model/normalize.js';

const names = c => c.steps.map(s => s.name);

test('empty data loads with no companies', () => {
  const { data, migrated } = normalize(null);
  assert.deepEqual(data.companies, []);
  assert.equal(data.schema, 2);
  assert.equal(migrated, false);
});

test('every company gets the locked Application stage, first', () => {
  const { data } = normalize({ schema: 2, companies: [
    { id: 'a' },
    { id: 'b', steps: [{ id: 'x', name: 'HR' }, { id: 'y', name: 'Application', locked: true }] },
  ] });
  assert.deepEqual(names(data.companies[0]), ['Application']);
  assert.deepEqual(names(data.companies[1]), ['Application', 'HR']);
  assert.equal(data.companies[1].steps[1].duration, 0);
  assert.equal(data.companies[1].steps[1].mode, '');
});

test('normalize does not mutate its input', () => {
  const raw = { stages: [{ id: 'a', name: 'Applied' }], companies: [{ id: 'c1' }] };
  normalize(raw);
  assert.equal(raw.companies[0].steps, undefined);
  assert.equal(raw.stages.length, 1);
});

test('removed statuses load as their replacements; unknown ones as "In process"', () => {
  const { data } = normalize({ companies: [{ status: 'offer' }, { status: 'closed' }, { status: 'weird' }, { status: 'approached' }] });
  assert.deepEqual(data.companies.map(c => c.status), ['active', 'withdrawn', 'active', 'approached']);
});

const shared = () => ({
  stageDefaultsV2: true,
  stages: [{ id: 'h', name: 'HR', defaultOn: true }, { id: 'a', name: 'Application', locked: true, defaultOn: true },
    { id: 't', name: 'Tech' }, { id: 'o', name: 'Offer' }],
  companies: [{ id: 'x', order: ['a', 't', 'h', 'o'], stages: {
    a: { enabled: true, done: true, meeting: '2026-10-01', comment: '' },
    t: { enabled: true, comment: 'prep' },
    h: { enabled: false, done: true },        // switched off but holds a ✓ → kept
    o: { enabled: false },                    // switched off and empty → dropped
  } }],
});

test('the shared stage list becomes each company\'s own stages, in its own order', () => {
  const { data, migrated } = normalize(shared());
  assert.equal(migrated, true);
  assert.equal(data.stages, undefined);
  const c = data.companies[0];
  assert.equal(c.stages, undefined);
  assert.equal(c.order, undefined);
  assert.deepEqual(names(c), ['Application', 'Tech', 'HR']);
  assert.deepEqual([c.steps[0].done, c.steps[0].meeting, c.steps[1].comment, c.steps[2].done], [true, '2026-10-01', 'prep', true]);
  assert.equal(normalize(data).migrated, false);   // runs once
});

test('very old data (no defaults flag, no Application stage) still converts', () => {
  const { data } = normalize({ stages: [{ id: 'h', name: 'HR Initial' }, { id: 't', name: 'Tech' }],
    companies: [{ id: 'c', stages: { t: { enabled: true } } }] });
  assert.deepEqual(names(data.companies[0]), ['Application', 'HR Initial']);
});

test('an old tab saving the shared list again does not undo the stages', () => {
  const data = normalize(shared()).data;
  data.companies[0].steps[1].interviewer = 'Dana';
  const again = normalize({ ...data, stages: [{ id: 'z', name: 'Stale' }] }).data;
  assert.deepEqual(names(again.companies[0]), ['Application', 'Tech', 'HR']);
  assert.equal(again.companies[0].steps[1].interviewer, 'Dana');
});
