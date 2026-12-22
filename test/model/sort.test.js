import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortCompanies, nextSort } from '../../public/js/model/sort.js';
import { nextMeeting } from '../../public/js/model/meetings.js';

const co = (name, extra = {}) => ({ name, steps: [], status: 'active', lastInteraction: '', closeReason: '', ...extra });

test('sorts by a column; empty values go last in both directions', () => {
  const list = [co('b', { lastInteraction: '2026-10-01' }), co('a'), co('c', { lastInteraction: '2026-10-20' })];
  const names = s => sortCompanies(list, s).map(c => c.name).join('');
  assert.equal(names({ key: 'last', dir: 1 }), 'bca');
  assert.equal(names({ key: 'last', dir: -1 }), 'cba');
  assert.equal(names({ key: 'name', dir: 1 }), 'abc');
});

test('ties: next meeting, then last interaction (recent first), then status, then name', () => {
  const app = { name: 'Application', locked: true, done: true, meeting: '' };
  const half = (name, last, meeting = '', status = 'active') => co(name, {
    steps: [app, { name: 'HR', done: false, meeting }], lastInteraction: last, status,
  });
  const list = [
    half('Wiz', '2026-10-20'),
    half('Tonkean', '2026-10-25'),
    half('Gong', '2026-10-25'),
    half('Visual Layer', '2026-10-25', '2026-10-26T10:00'),
    co('Loora', { steps: [app, { name: 'HR', done: true, meeting: '' }], lastInteraction: '2026-10-20' }),
    half('Acme', '2026-10-25', '', 'interested'),
  ];
  // progress = the number of done stages
  const names = sortCompanies(list, { key: 'progress', dir: -1 }, { today: '2026-10-26' }).map(c => c.name);
  assert.deepEqual(names, ['Loora', 'Visual Layer', 'Acme', 'Gong', 'Tonkean', 'Wiz']);
});

test('clicking a header: new column starts in its natural direction, same column flips', () => {
  assert.deepEqual(nextSort({ key: null, dir: 1 }, 'name'), { key: 'name', dir: 1 });
  assert.deepEqual(nextSort({ key: 'name', dir: 1 }, 'last'), { key: 'last', dir: -1 });
  assert.deepEqual(nextSort({ key: 'last', dir: -1 }, 'last'), { key: 'last', dir: 1 });
});

test('next meeting: the earliest upcoming one, never the Application date', () => {
  const c = co('x', { steps: [
    { name: 'Application', locked: true, meeting: '2026-10-23T09:00' },
    { name: 'Past', meeting: '2026-10-01T10:00' },
    { name: 'Later', meeting: '2026-10-25T09:00' },
    { name: 'Next', meeting: '2026-10-24T15:30' },
  ] });
  assert.deepEqual(nextMeeting(c, '2026-10-22'), { when: '2026-10-24T15:30', name: 'Next' });
  assert.equal(nextMeeting(c, '2026-11-01'), null);
});

test('24-hour time typing', async () => {
  const { parseTime, combineMeeting } = await import('../../public/js/model/meetings.js');
  assert.equal(parseTime('9'), '09:00');
  assert.equal(parseTime('930'), '09:30');
  assert.equal(parseTime('21:05'), '21:05');
  assert.equal(parseTime('21.05'), '21:05');
  assert.equal(parseTime(''), '');
  assert.equal(parseTime('25:00'), null);
  assert.equal(parseTime('9pm'), null);
  assert.equal(combineMeeting('2026-10-24', '14:00'), '2026-10-24T14:00');
  assert.equal(combineMeeting('2026-10-24', ''), '2026-10-24');
  assert.equal(combineMeeting('', '14:00'), '');
});
