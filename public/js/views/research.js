// The research sites as icons on the company page's title line. An icon with a link opens it in a new tab; without
// one it is grey. The small ✎ (on hover) edits the link; clicking a grey icon does the same.
import { esc, href } from '../util.js';
import { mainEl, delegate, $ } from '../dom.js';
import { RESEARCH } from '../config.js';
import { on } from '../bus.js';
import { companyOf } from './common.js';

const mark = (color, inner) => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="${color}"/>${inner}</svg>`;
const letters = (text, size) => `<text x="12" y="17" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${size}" fill="#fff">${text}</text>`;
const ICONS = {
  glassdoorUrl: mark('#0caa41', '<path fill="none" stroke="#fff" stroke-width="2.6" d="M7.5 7.5V6a1 1 0 0 1 1-1h8v11M16.5 16.5V18a1 1 0 0 1-1 1h-8V8"/>'),
  linkedinUrl: mark('#0a66c2', letters('in', 15)),
  crunchbaseUrl: mark('#146aff', letters('cb', 13)),
};

const siteSearch = (c, domain) => 'https://www.google.com/search?q=' + encodeURIComponent(`${c.name || ''} site:${domain}`);

const sourceHtml = (c, { field, label, domain, tip }) => `<span class="src" data-src="${field}">
    <span class="srccap">${esc(label)}:</span><span class="srcbox">
    <a class="srcic${c[field] ? '' : ' off'}" ${c[field] ? `href="${esc(href(c[field]))}"` : 'role="button" tabindex="0"'} target="_blank" rel="noopener" aria-label="${esc(label)}" title="${esc(label)}${c[field] ? '' : ' (not set)'}: ${esc(tip)}">${ICONS[field]}</a>
    <button class="srcedit" title="Change the ${esc(label)} link" aria-label="Change the ${esc(label)} link">✎</button>
    </span>
    <span class="srcpop">
      <input class="field" data-f="${field}" value="${esc(c[field])}" placeholder="${esc(label)} link — Enter to save, Esc to cancel">
      <a class="srcfind" target="_blank" rel="noopener" href="${esc(siteSearch(c, domain))}" title="Search Google for it">🔍</a>
    </span>
  </span>`;

export const sourcesHtml = c => `<span class="sources">${RESEARCH.map(s => sourceHtml(c, s)).join('')}</span>`;

function openEditor(el) {
  const src = el.closest('.src'), input = $('input', src);
  input.dataset.orig = companyOf(el)[src.dataset.src] || '';
  src.classList.add('editing');
  input.focus();
  input.select();
}

export function init() {
  const main = mainEl();
  delegate(main, 'click', '.srcedit', (e, el) => openEditor(el));
  delegate(main, 'click', '.srcic.off', (e, el) => openEditor(el));
  delegate(main, 'keydown', '.srcic.off', (e, el) => { if (e.key === 'Enter') openEditor(el); });
  delegate(main, 'keydown', '.srcpop input', (e, el) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    if (e.key === 'Escape' && el.value !== el.dataset.orig) {
      el.value = el.dataset.orig;
      el.dispatchEvent(new Event('input', { bubbles: true }));   // goes through the normal field binding
    }
    e.stopPropagation();   // Esc here must not leave the page
    el.closest('.src').classList.remove('editing');
    el.blur();
  });
  delegate(main, 'focusout', '.srcpop', (e, el) => {
    if (!el.contains(e.relatedTarget)) el.closest('.src').classList.remove('editing');
  });
  // keep the icon (and the search link) in step while typing
  on('field', ({ c, el }) => {
    const host = el.closest('.detail');
    if (!host) return;
    for (const { field, label, domain, tip } of RESEARCH) {
      const src = host.querySelector(`.src[data-src="${field}"]`);
      if (!src) continue;
      const a = $('.srcic', src);
      a.classList.toggle('off', !c[field]);
      a.title = `${label}${c[field] ? '' : ' (not set)'}: ${tip}`;
      if (c[field]) { a.href = href(c[field]); a.removeAttribute('role'); a.removeAttribute('tabindex'); }
      else { a.removeAttribute('href'); a.setAttribute('role', 'button'); a.tabIndex = 0; }
      $('.srcfind', src).href = siteSearch(c, domain);
    }
  });
}
