// The "Prepare" button on a stage: a dialog with a ready-to-paste prompt (model/prepare.js) and a Copy button.
// The app only writes the text; whoever gets it does the research and the calendar.
import { $, mainEl, delegate } from '../dom.js';
import { getState } from '../store.js';
import { getProfile } from '../api.js';
import { today } from '../util.js';
import { stepById, stepLabel } from '../model/stages.js';
import { companyCv } from '../model/cvs.js';
import { preparePrompt } from '../model/prepare.js';
import { companyOf } from './common.js';

const dlg = () => $('#prepDlg');

async function open(c, stepId) {
  // "About you" from ⚙; without a server there's none, and the prompt is still useful
  const profile = await getProfile().catch(() => '');
  const s = stepById(c, stepId);
  $('#prepTitle').textContent = `Prepare: ${stepLabel(s)} at ${c.name || 'Untitled'}`;
  $('#prepText').value = preparePrompt(c, stepId, {
    profile, today: today(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, cvName: companyCv(getState(), c)?.name,
  });
  $('#prepMsg').textContent = '';
  dlg().showModal();
  $('#prepText').scrollTop = 0;
  $('#prepCopy').focus();
}

async function copy() {
  const box = $('#prepText');
  let ok = true;
  try {
    await navigator.clipboard.writeText(box.value);
  } catch {
    box.select();
    ok = document.execCommand('copy');
  }
  $('#prepMsg').textContent = ok ? '✓ Copied. Paste it into a chat with web search and your calendar.' : 'Couldn’t copy: select the text and press ⌘C.';
}

export function init() {
  delegate(mainEl(), 'click', '.sprep', (e, el) => open(companyOf(el), el.closest('.srow').dataset.stage));
  $('#prepCopy').addEventListener('click', copy);
  $('#prepClose').addEventListener('click', () => dlg().close());
  window.addEventListener('hashchange', () => dlg().close());
}
