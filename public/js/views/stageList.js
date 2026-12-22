// A company's own stages: done ✓, name, when, duration, remote/onsite, interviewer, position, comment, reorder
// (drag ⋮⋮ or ↑↓), delete, and an always-blank last row that becomes a stage once named. `quickListHtml` is the read-only version for the sheet's popover.
import { esc, today } from '../util.js';
import { mainEl, delegate, $$ } from '../dom.js';
import { getState, save } from '../store.js';
import { emit } from '../bus.js';
import { addStep, removeStep, moveStep, dropStep, stepById, stepHasData, stepDuration, formatDuration, MODES } from '../model/stages.js';
import { setStageDone } from '../model/company.js';
import { parseTime, combineMeeting } from '../model/meetings.js';
import { noteProgress } from '../model/autoStatus.js';
import { companyOf } from './common.js';
import { cvSlotHtml } from './cv.js';
import { companyCv } from '../model/cvs.js';

const LOCK_TIP = 'Always the first stage: it can’t be renamed, moved or removed';

// Read-only list for the sheet's progress popover: ✓ done is the one thing you can change.
export function quickListHtml(c) {
  const cv = companyCv(getState(), c);
  return `<div class="stagelist quick">
    <table class="stbl">
      <thead><tr><th>#</th><th>Done</th><th>Stage</th><th>when?</th><th>Duration</th><th>Where</th><th>Interviewer</th><th>Position</th><th>Comment</th></tr></thead>
      <tbody>${c.steps.map((x, i) => `
        <tr class="srow ${x.done ? 'done' : ''}" data-stage="${x.id}">
          <td class="num">${i + 1}</td>
          <td><input type="checkbox" data-sd="${x.id}" ${x.done ? 'checked' : ''}></td>
          <td class="sname">${esc(x.name)}${x.locked && cv ? `<span class="cvslot has"><button class="cvchip" data-cvopen="${cv.id}" title="Preview ${esc(cv.name)} (Space)"><span class="cvic">📄</span><span class="cvn">${esc(cv.name)}</span></button></span>` : ''}</td>
          <td class="qwhen">${esc(whenText(x.meeting))}</td>
          <td class="qwhen">${esc(formatDuration(x.duration))}</td>
          <td class="qwhen">${esc(MODES.find(m => m[0] === x.mode)?.[1] || '')}</td>
          <td class="qcomment" dir="auto">${esc(x.interviewer)}</td>
          <td class="qcomment">${esc(x.role)}</td>
          <td class="qcomment">${esc(x.comment)}</td>
        </tr>`).join('')}</tbody>
    </table>
  </div>`;
}

const whenText = m => m ? `${m.slice(0, 10)}${m.length > 10 ? ' ' + m.slice(11, 16) : ''}` : '';

const textInput = (x, field, label) =>
  `<input class="scomment" data-st="${field}" value="${esc(x[field])}" placeholder="${label.toLowerCase()}…" aria-label="${label}" title="${esc(x[field])}">`;

const rowHtml = (c, x) => `
        <tr class="srow ${x.done ? 'done' : ''} ${x.locked ? 'locked cv-row' : ''}" data-stage="${x.id}">
          ${x.locked ? `<td class="lock" title="${LOCK_TIP}">🔒</td>` : '<td class="grip" title="Drag to reorder">⋮⋮</td>'}
          <td><input type="checkbox" data-sd="${x.id}" ${x.done ? 'checked' : ''} aria-label="Done"></td>
          <td class="sname">${x.locked ? `${esc(x.name)}${cvSlotHtml(c)}` : textInput(x, 'name', 'Stage name')}</td>
          <td><span class="swhen ${x.meeting ? 'has' : ''}" data-sm="${x.id}" title="When (24-hour time)"><input type="date" class="smeet sdate" value="${esc(x.meeting.slice(0, 10))}"><input class="smeet stime" value="${esc(x.meeting.slice(11, 16))}" placeholder="--:--" maxlength="5" inputmode="numeric" autocomplete="off"></span></td>
          <td><span class="dur"><button class="icon ddn" title="15 minutes less">▼</button><input class="dval" readonly value="${formatDuration(x.duration)}" placeholder="—" aria-label="Duration (↑ ↓ to change)"><button class="icon dup" title="15 minutes more">▲</button></span></td>
          <td><span class="mode">${MODES.map(([k, label]) => `<button data-mode="${k}" aria-pressed="${x.mode === k}">${label}</button>`).join('')}</span></td>
          <td class="swho">${textInput(x, 'interviewer', 'Interviewer')}</td>
          <td class="swho">${textInput(x, 'role', 'Position')}</td>
          <td class="snote"><textarea class="scomment" data-st="comment" rows="1" dir="auto" placeholder="comment…" aria-label="Comment">${esc(x.comment)}</textarea></td>
          <td class="mv">${x.locked ? '' : '<button class="icon up" title="Move up">↑</button><button class="icon down" title="Move down">↓</button><button class="icon sdel" title="Delete stage">✕</button>'}</td>
        </tr>`;

// Always the last line: not a stage until it has a name.
const NEW_ROW = `
        <tr class="newrow"><td></td><td></td><td class="sname"><input class="scomment newstage" placeholder="new stage…" aria-label="New stage name"></td><td colspan="7"></td></tr>`;

export function stageListHtml(c) {
  return `<div class="stagelist">
    <table class="stbl edit">
      <thead><tr><th></th><th>Done</th><th>Stage</th><th>when?</th><th>Duration</th><th>Where</th><th>Interviewer</th><th>Position</th><th>Comment</th><th></th></tr></thead>
      <tbody>${c.steps.map(x => rowHtml(c, x)).join('')}${NEW_ROW}</tbody>
    </table>
  </div>`;
}

// Turn the blank line into a stage: add its row above, and leave the line blank again. Only the new row is
// drawn, so focus and clicks elsewhere in the table are not lost.
function addFromBlank(el) {
  const c = companyOf(el), s = addStep(c, el.value);
  if (!s) return null;
  el.value = '';
  const blank = el.closest('tr');
  blank.insertAdjacentHTML('beforebegin', rowHtml(c, s));
  save();
  emit('stage:renamed', c);   // updates the progress line
  return blank.previousElementSibling;
}

const changed = c => { save(); emit('company:changed', c); };
const stepOf = el => { const c = companyOf(el); return { c, s: stepById(c, el.closest('.srow').dataset.stage) }; };

function setDuration(el, delta) {
  const { s } = stepOf(el);
  s.duration = stepDuration(s.duration, delta);
  el.closest('.dur').querySelector('.dval').value = formatDuration(s.duration);
  save();
}

function initEditing(main) {
  delegate(main, 'change', 'input[data-sd]', (e, el) => {
    const c = companyOf(el);
    const moved = setStageDone(c, el.dataset.sd, el.checked, today());
    changed(c);
    if (moved) emit('company:moved', c);
  });
  // text fields: save as typed, without redrawing the list (it would take the focus away)
  delegate(main, 'input', 'input[data-st]', (e, el) => {
    const { c, s } = stepOf(el);
    s[el.dataset.st] = el.value;
    el.title = el.value;
    save();
    if (el.dataset.st === 'name') emit('stage:renamed', c);
  });
  delegate(main, 'click', '.ddn', (e, el) => setDuration(el, -1));
  delegate(main, 'click', '.dup', (e, el) => setDuration(el, 1));
  delegate(main, 'keydown', '.dval', (e, el) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    setDuration(el, e.key === 'ArrowUp' ? 1 : -1);
  });
  delegate(main, 'click', '.mode button', (e, el) => {
    const { s } = stepOf(el);
    s.mode = s.mode === el.dataset.mode ? '' : el.dataset.mode;   // click the chosen one again to clear it
    $$('button', el.parentElement).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
    save();
  });
  // "when?": a date plus a 24-hour time box (the browser's own time picker follows the OS locale, often AM/PM)
  const meetingFrom = box => {
    const time = parseTime(box.querySelector('.stime').value);
    return { time, value: combineMeeting(box.querySelector('.sdate').value, time || '') };
  };
  delegate(main, 'input', '.swhen input', (e, el) => {
    const box = el.closest('.swhen'), c = companyOf(el), { time, value } = meetingFrom(box);
    box.querySelector('.stime').classList.toggle('bad', time === null);
    if (time === null) return;   // half-typed or invalid time: keep the last good value
    stepById(c, box.dataset.sm).meeting = value;
    box.classList.toggle('has', !!value);
    const moved = !!value && noteProgress(c, today());   // a scheduled meeting is progress → In process
    save();
    emit('meeting:changed', c);   // updates the Next up cell without redrawing this list
    if (moved) emit('company:moved', c);
  });
  delegate(main, 'focusout', '.stime', (e, el) => {
    const t = parseTime(el.value);
    if (t) el.value = t;   // "930" → "09:30"
  });
  delegate(main, 'click', '.sdel', (e, el) => {
    const { c, s } = stepOf(el);
    if (stepHasData(s) && !confirm(`Delete “${s.name || 'this stage'}” and what's written on it?`)) return;
    removeStep(c, s.id);
    changed(c);
  });
  delegate(main, 'change', '.newstage', (e, el) => addFromBlank(el));   // clicked away
  delegate(main, 'keydown', '.newstage', (e, el) => {
    const tab = e.key === 'Tab' && !e.shiftKey;
    if ((e.key !== 'Enter' && !tab) || !el.value.trim()) return;
    e.preventDefault();
    const row = addFromBlank(el);
    if (tab) row.querySelector('.sdate').focus();   // on to the new stage's "when?"; Enter stays for the next name
  });
}

function initReorder(main) {
  delegate(main, 'click', '.srow .up, .srow .down', (e, el) => {
    const { c, s } = stepOf(el);
    if (moveStep(c, s.id, el.classList.contains('up') ? -1 : 1)) changed(c);
  });

  // drag & drop: rows only become draggable while the ⋮⋮ handle is held
  let drag = null;
  const clearMarks = () => $$('.drop-before,.drop-after', main).forEach(r => r.classList.remove('drop-before', 'drop-after'));
  delegate(main, 'mousedown', '.grip', (e, el) => { el.closest('.srow').draggable = true; });
  main.addEventListener('mouseup', () => $$('.srow[draggable=true]', main).forEach(r => { r.draggable = false; }));
  delegate(main, 'dragstart', '.srow', (e, row) => {
    drag = { c: companyOf(row), id: row.dataset.stage };
    row.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', drag.id);
  });
  delegate(main, 'dragover', '.srow', (e, row) => {
    if (!drag || companyOf(row) !== drag.c) return;
    e.preventDefault();
    clearMarks();
    const r = row.getBoundingClientRect();
    const after = row.classList.contains('locked') || e.clientY > r.top + r.height / 2;   // nothing goes above the locked stage
    row.classList.add(after ? 'drop-after' : 'drop-before');
  });
  delegate(main, 'drop', '.srow', (e, row) => {
    if (!drag || companyOf(row) !== drag.c) return;
    e.preventDefault();
    const { c, id } = drag;
    drag = null;
    if (dropStep(c, id, row.dataset.stage, row.classList.contains('drop-after'))) changed(c);
  });
  main.addEventListener('dragend', () => {
    clearMarks();
    $$('.srow', main).forEach(r => { r.classList.remove('dragging'); r.draggable = false; });
    drag = null;
  });
}

export const isDraggingStage = () => !!document.querySelector('.srow.dragging');

export function init() {
  const main = mainEl();
  initEditing(main);
  initReorder(main);
}
