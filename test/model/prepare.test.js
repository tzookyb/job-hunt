import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCompany } from '../../public/js/model/company.js';
import { newStep } from '../../public/js/model/stages.js';
import { canPrepare, preparePrompt } from '../../public/js/model/prepare.js';

const company = () => {
  const c = newCompany({}, { name: 'Acme', position: 'Frontend', jobText: 'We need React.', comments: 'Nice people' });
  c.steps[0].done = true;
  c.steps.push(newStep('Tech interview', { id: 't', meeting: '2026-05-10T14:30', duration: 90, mode: 'remote', interviewer: 'Dana', role: 'Team lead' }));
  return c;
};

test('only open interview stages can be prepared', () => {
  const c = company();
  assert.equal(canPrepare(c.steps[0]), false);
  assert.equal(canPrepare(c.steps[1]), true);
  assert.equal(canPrepare({ ...c.steps[1], done: true }), false);
});

test('the prompt carries the stage, the company, the profile and the instructions', () => {
  const p = preparePrompt(company(), 't', { profile: 'Six years of React', today: '2026-05-01', timeZone: 'Asia/Jerusalem', cvName: 'cv.pdf' });
  for (const part of ['"Tech interview" interview stage at Acme for the Frontend role', '2026-05-10 14:30', '1h 30m', 'Remote',
    'Dana, Team lead', 'We need React.', 'Nice people', 'Six years of React', 'cv.pdf', 'Asia/Jerusalem', 'Glassdoor',
    'create an event', '3-4 good questions', '30-minute review', 'cheat sheet', 'same conversation', 'earlier sessions', 'ready-to-paste prompt', 'between now and the interview']) assert.ok(p.includes(part), part);
  assert.ok(!p.includes('undefined'));
});

test('a missing or past date is asked about', () => {
  const c = company();
  assert.match(preparePrompt(c, 't', { today: '2026-06-01' }), /has passed: ask me/);
  c.steps[1].meeting = '';
  assert.match(preparePrompt(c, 't', { today: '2026-05-01' }), /no date in my tracker: ask me/);
});
