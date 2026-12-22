// Each company owns its list of stages (`c.steps`): there is no shared list. Pure functions, no DOM.
import { uid } from '../util.js';

export const LOCKED_NAME = 'Application';
export const MODES = [['remote', 'Remote'], ['onsite', 'Onsite']];
export const DURATION_STEP = 15;   // minutes

export const newStep = (name, extra = {}) => ({
  id: uid(), name, done: false,
  meeting: '',      // "when?": "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  duration: 0,      // minutes, 0 = not set
  mode: '',         // 'remote' | 'onsite' | '' = not set
  interviewer: '', role: '', comment: '', ...extra,
});

// The Application stage is locked: always the first one, and it can't be renamed, moved or removed.
export const applicationStep = (extra = {}) => newStep(LOCKED_NAME, { locked: true, ...extra });

// A stage can get a date (or anything else) before it gets a name.
export const stepLabel = s => s.name || 'Unnamed stage';

export const stepById = (c, id) => c.steps.find(s => s.id === id) || null;

export function addStep(c, name) {
  name = String(name || '').trim();
  if (!name) return null;
  const s = newStep(name);
  c.steps.push(s);
  return s;
}

export function removeStep(c, id) {
  const s = stepById(c, id);
  if (!s || s.locked) return false;
  c.steps = c.steps.filter(x => x !== s);
  return true;
}

// Would removing it lose anything beyond the name?
export const stepHasData = s => !!(s.done || s.meeting || s.duration || s.mode || s.interviewer || s.role || s.comment);

// Move a stage up (-1) or down (+1). The locked stage never moves and nothing passes it.
export function moveStep(c, id, delta) {
  const i = c.steps.findIndex(s => s.id === id), j = i + delta;
  if (i < 0 || j < 0 || j >= c.steps.length || c.steps[i].locked || c.steps[j].locked) return false;
  [c.steps[i], c.steps[j]] = [c.steps[j], c.steps[i]];
  return true;
}

// Drag and drop: put stage `id` before or after `targetId` (never before the locked one).
export function dropStep(c, id, targetId, after) {
  const s = stepById(c, id), target = stepById(c, targetId);
  if (!s || !target || s === target || s.locked) return false;
  const rest = c.steps.filter(x => x !== s);
  rest.splice(rest.indexOf(target) + (after || target.locked ? 1 : 0), 0, s);
  c.steps = rest;
  return true;
}

// Move `id` before or after `targetId` inside a list of ids (used to reorder the sheet's columns).
export function moveTo(ids, id, targetId, after) {
  if (id === targetId) return ids;
  const out = ids.filter(x => x !== id);
  out.splice(out.indexOf(targetId) + (after ? 1 : 0), 0, id);
  return out;
}

// The ▲ / ▼ buttons: to the next 15-minute mark in that direction. An odd value (20) goes to 30 or 15.
export function stepDuration(minutes, delta) {
  const m = Number(minutes) || 0;
  const next = delta > 0 ? Math.floor(m / DURATION_STEP) + 1 : Math.ceil(m / DURATION_STEP) - 1;
  return Math.max(0, next * DURATION_STEP);
}

// 90 → "1h 30m", 45 → "45m", 0 → ""
export function formatDuration(minutes) {
  const m = Number(minutes) || 0;
  return [m >= 60 ? `${Math.floor(m / 60)}h` : '', m % 60 ? `${m % 60}m` : ''].filter(Boolean).join(' ');
}
