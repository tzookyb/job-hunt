// The next scheduled meeting across a company's stages.
import { stepLabel } from './stages.js';

// Earliest meeting on or after `fromDay` (YYYY-MM-DD), as { when, name }, or null. The locked Application stage
// never counts: its "when?" is the day you applied, not a meeting.
export function nextMeeting(c, fromDay) {
  let best = null;
  for (const x of c.steps) {
    if (x.locked) continue;
    if (x.meeting && x.meeting.slice(0, 10) >= fromDay && (!best || x.meeting < best.when)) best = { when: x.meeting, name: stepLabel(x) };
  }
  return best;
}

// True once a meeting is over: a timed one after its start time, a date-only one after that day.
// `now` is local time as "YYYY-MM-DDTHH:mm".
export const meetingPassed = (when, now) => when.length > 10 ? when < now : when < now.slice(0, 10);

// Times are always shown and typed in 24-hour format (owner's preference), whatever the browser's locale.
export const TIME_24 = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };

// What the user typed in a time box → "HH:MM", '' when empty, or null when it isn't a time.
// Accepts "9", "930", "0930", "9:30", "21.05".
export function parseTime(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  const m = t.match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/);
  if (!m) return null;
  const h = +m[1], min = +(m[2] || 0);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

// date "YYYY-MM-DD" + time "HH:MM" → the stored meeting value ("YYYY-MM-DDTHH:mm", a bare date, or '').
export const combineMeeting = (date, time) => !date ? '' : time ? `${date}T${time}` : date;
