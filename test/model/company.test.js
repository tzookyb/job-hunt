import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../../public/js/model/normalize.js';
import { newCompany, setStageDone } from '../../public/js/model/company.js';

const state = () => normalize(null).data;

test('adding a company is not an interaction', () => {
  assert.equal(newCompany(state()).lastInteraction, '');
});

test('a new company starts with only the locked Application stage', () => {
  assert.deepEqual(newCompany(state()).steps.map(s => [s.name, s.locked]), [['Application', true]]);
});

test('ticking a stage sets last interaction; unticking leaves it', () => {
  const c = newCompany(state());
  const [{ id }] = c.steps;
  setStageDone(c, id, true, '2026-10-22');
  assert.equal(c.lastInteraction, '2026-10-22');
  setStageDone(c, id, false, '2026-10-23');
  assert.equal(c.lastInteraction, '2026-10-22');
  assert.equal(c.steps[0].done, false);
});
