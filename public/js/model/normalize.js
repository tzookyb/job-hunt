// Brings any saved data (old or partial) up to the current shape. Pure: no DOM, no I/O.
// Every schema change must be handled here, so old data always loads.
import { uid } from '../util.js';
import { STATUSES, OLD_STATUS, RESEARCH } from '../config.js';
import { blankContact, upgradeContacts, upgradeWhatsapp } from './contacts.js';
import { blankAction } from './action.js';
import { newStep, applicationStep, LOCKED_NAME, MODES } from './stages.js';

// 2 = every company has its own stages (`c.steps`). The server refuses to overwrite it with older data.
export const SCHEMA = 2;

// Returns { data, migrated }. `migrated` = an upgrade changed the data and it should be saved once.
export function normalize(raw) {
  const d = raw && typeof raw === 'object' ? structuredClone(raw) : {};
  let migrated = false;
  if (!Array.isArray(d.companies)) d.companies = [];
  if (!Array.isArray(d.bookmarks)) d.bookmarks = [];
  d.cvs = Array.isArray(d.cvs) ? d.cvs.filter(x => x && x.id && x.file) : [];
  if (Array.isArray(d.stages)) { toOwnStages(d); migrated = true; }   // the old shared stage list
  d.schema = SCHEMA;
  for (const c of d.companies) {
    c.steps = cleanSteps(c.steps);
    for (const f of ['name', 'position', 'website', 'careersUrl', 'comments', 'lastInteraction', 'closeReason', 'logo', 'statusSince', ...RESEARCH.map(r => r.field)]) c[f] = c[f] || '';
    c.jobText = typeof c.jobText === 'string' ? c.jobText : '';   // a pasted job post (AI lookup)
    c.ai = c.ai && typeof c.ai === 'object' && !Array.isArray(c.ai) ? c.ai : null;   // read-only AI notes
    c.notes = Array.isArray(c.notes) ? c.notes : [];
    c.action = { ...blankAction(), ...(c.action && typeof c.action === 'object' ? c.action : {}) };
    c.actionLog = Array.isArray(c.actionLog) ? c.actionLog : [];
    c.cv = d.cvs.some(x => x.id === c.cv) ? c.cv : '';
    if (upgradeContacts(c)) migrated = true;
    if (!c.contacts.length) c.contacts.push(blankContact());
    c.contacts = c.contacts.map(x => ({ ...blankContact(), ...x }));
    for (const x of c.contacts) if (upgradeWhatsapp(x)) migrated = true;
    c.status = OLD_STATUS[c.status] || c.status;
    if (!STATUSES.some(([k]) => k === c.status)) c.status = 'active';
  }
  return { data: d, migrated };
}

// Every company has the locked Application stage first; every stage has all its fields.
function cleanSteps(list) {
  const steps = (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object').map(x => {
    const s = { ...newStep(''), ...x };
    s.done = !!s.done;
    s.duration = Number(s.duration) > 0 ? Math.round(Number(s.duration)) : 0;
    if (!MODES.some(([k]) => k === s.mode)) s.mode = '';
    for (const f of ['name', 'meeting', 'interviewer', 'role', 'comment']) s[f] = typeof s[f] === 'string' ? s[f] : '';
    return s;
  });
  const first = steps.find(s => s.locked) || applicationStep();
  steps.forEach(s => { delete s.locked; });
  first.locked = true;
  first.name = first.name || LOCKED_NAME;
  return [first, ...steps.filter(s => s !== first)];
}

// One-time upgrade: the shared stage list + per-company switches become each company's own stages. A company keeps
// every stage that was switched on for it, or that holds a ✓, a meeting or a comment, in its own order.
function toOwnStages(d) {
  d.stages = d.stages.filter(s => s && s.id);
  if (!d.stageDefaultsV2) upgradeStageDefaults(d);
  const locked = lockedStage(d);
  for (const c of d.companies) {
    if (!Array.isArray(c.steps)) {   // already converted if an old tab saved the shared list again
      const old = c.stages && typeof c.stages === 'object' ? c.stages : {};
      const own = Array.isArray(c.order) ? c.order : [];
      const ids = [...new Set([locked.id, ...own, ...d.stages.map(s => s.id)])];
      c.steps = ids.flatMap(id => {
        const s = d.stages.find(x => x.id === id);
        if (!s) return [];
        const x = { enabled: !!s.defaultOn, ...old[id] };
        if (s !== locked && !(x.enabled || x.done || x.meeting || x.comment)) return [];
        return [newStep(String(s.name || ''), {
          id, done: !!x.done, meeting: x.meeting || '', comment: x.comment || '', ...(s === locked ? { locked: true } : {}),
        })];
      });
    }
    delete c.stages;
    delete c.order;
  }
  delete d.stages;
  delete d.stageDefaultsV2;
}

// Old data: only "Applied" and "HR Initial" were on by default. Companies that aren't past HR Initial get their
// other stages switched off — except stages that already have a ✓, a meeting or a comment.
function upgradeStageDefaults(d) {
  const picked = d.stages.filter(s => /^(applied|hr initial|hr phone)$/i.test(String(s.name).trim()));
  const on = (picked.length ? picked : d.stages.slice(0, 2)).map(s => s.id);
  d.stages.forEach(s => { s.defaultOn = on.includes(s.id); });
  for (const c of d.companies) {
    if (!c.stages || typeof c.stages !== 'object') continue;
    const pastFirst = Object.entries(c.stages).some(([id, x]) => x?.done && id !== on[0]);
    if (pastFirst) continue;
    for (const [id, x] of Object.entries(c.stages)) {
      if (x && !on.includes(id) && !x.done && !x.meeting && !x.comment) x.enabled = false;
    }
  }
}

// The old locked stage, else the one named like "Applied" / "Application", else a new one.
function lockedStage(d) {
  let s = d.stages.find(x => x.locked) || d.stages.find(x => /^appl/i.test(String(x.name).trim()));
  if (!s) { s = { id: uid(), name: LOCKED_NAME, defaultOn: true }; d.stages.unshift(s); }
  return s;
}
