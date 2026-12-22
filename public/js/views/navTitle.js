// On the company page: once the name has scrolled out of sight, show the logo and name in the top bar.
// Clicking them goes back to the top of the page.
import { $ } from '../dom.js';
import { esc } from '../util.js';
import { on } from '../bus.js';
import { companyOf, logoHtml } from './common.js';

let shown = '';

function update() {
  const slot = $('#navCompany'), title = $('.detail .title');
  const c = title && companyOf(title);
  const gone = !!c && location.hash.startsWith('#/c/') && title.getBoundingClientRect().bottom <= $('header').offsetHeight;
  const html = gone ? `${logoHtml(c, 'mini')}<b>${esc(c.name)}</b>` : '';
  if (html !== shown) slot.innerHTML = shown = html;
  slot.hidden = !gone;
  lineUp(slot, gone);
}

// Start at the same left edge as the page below. When the margin there is too small for "Job Hunt" next to it,
// only the app's icon stays.
function lineUp(slot, visible) {
  const header = $('header');
  header.classList.remove('compact');
  slot.style.marginLeft = '0px';
  if (!visible) return;
  const edge = $('.detail').getBoundingClientRect().left;
  if (slot.getBoundingClientRect().left > edge) header.classList.add('compact');
  slot.style.marginLeft = Math.max(0, edge - slot.getBoundingClientRect().left) + 'px';
}

export function init() {
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  const later = () => requestAnimationFrame(update);   // after the view has been drawn
  on('route', later);
  on('field', later);
  $('#navCompany').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}
