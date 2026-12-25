/* @family. — js/cheatsheet.js @lazy (loaded when the cheat sheet card is first drawn: tools/files-order.js, js/shell.js lazyJs_) THE CHEAT SHEET MAKER
   (owner, 25 Dec; the older site's tool back on the one core): a task under Task › Tool whose activity draws this. A learner picks formulas from
   the formula sheets the site holds (data/inserts.json, `of: sheet`, each line's name and maths: nothing written here), and the chosen lines are
   packed onto one A4 sheet at the largest type that fits, in as many columns as that needs (csFit_, measured in the page, never guessed); Print
   is the browser's own, the A4 page alone (css/030-card.css .cs-*). The picks are kept on this device and in the address (?cheat=), so a reload
   or a shared link opens the same sheet. Proven by tools/checks/cheat-sheet.js. because: word:derive */
const CS_ = { key: 'familyCheat', param: 'cheat', sep: ',', mm: { w: 210, h: 297, pad: 10, gap: 4 }, line: 1.25, after: '0.4em', font: { min: 4, max: 72, step: 0.25 }, colsMax: 4 };
/* THE LINES ONE CAN PICK: each formula sheet's lines in the order the sheet gives them, its own name, heading and maths; a line two sheets share (Higher repeats Foundation's) once, under the first. */
const csSheets_ = () => (((typeof LEARN === 'object' && LEARN.books) || []).filter(b => b && b.of === 'sheet' && Array.isArray(b.sections) && b.sections.some(s => (s.lines || []).length)));
const csLines_ = () => { const out = [], seen = new Set(); csSheets_().forEach(b => b.sections.forEach(s => (s.lines || []).forEach(l => { if (l && l.id && !seen.has(String(l.id)) && seen.add(String(l.id))) out.push({ id: String(l.id), name: l.name || '', math: l.math || '', head: s.head || '', sheet: b.name || b.insert_id }); }))); return out; };
/* THE PICKS: from the address first (a shared link), else this device; kept in both on every change. */
const csRead_ = () => { let q = ''; try { q = new URLSearchParams(location.search).get(CS_.param) || ''; } catch (e) { /* no address */ }
  const k = typeof keepGet_ === 'function' ? keepGet_(CS_.key) : null; return q ? q.split(CS_.sep).filter(Boolean) : Array.isArray(k) ? k : []; };
let CS_PICKS_ = null;
const csPicks_ = () => (CS_PICKS_ || (CS_PICKS_ = csRead_()));
function csKeep_(ids) { CS_PICKS_ = ids.slice(); if (typeof keepSet_ === 'function') keepSet_(CS_.key, CS_PICKS_);
  try { const u = new URL(location.href); if (CS_PICKS_.length) u.searchParams.set(CS_.param, CS_PICKS_.join(CS_.sep)); else u.searchParams.delete(CS_.param); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* a page with no history keeps its address */ } }
/* THE SHEET ITSELF: the chosen lines, in the order picked, each its name and its maths as the sheet writes it. */
const csPage_ = ids => { const L = csLines_(), by = new Map(L.map(l => [l.id, l]));
  return '<div class="cs-page" data-n="' + ids.length + '"><div class="cs-flow">' + ids.map(id => by.get(id)).filter(Boolean).map(l =>
    '<p class="cs-item" data-id="' + esc(l.id) + '"><b>' + esc(l.name) + '</b> ' + l.math + '</p>').join('') + '</div></div>'; };
/* THE CARD: each sheet's lines as tags to pick (pressed when chosen), then the sheet and Print. */
function cheatSheetBoard_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  const on = new Set(csPicks_()), S = csSheets_();
  if (!S.length) return pending_(4);
  const L = csLines_(), picks = S.map(b => { const mine = L.filter(l => l.sheet === (b.name || b.insert_id)); return mine.length ? pill_('head', { text: b.name || b.insert_id }) + pill_('row', { html: mine.map(l =>
    pill_('choice', { do: 'cs-pick', data: { id: l.id }, on: on.has(l.id), text: l.name })) }) : ''; }).join('');
  const n = csPicks_().filter(id => L.some(l => l.id === id)).length;
  const act = pill_('row', { html: [pill_('said', { text: n ? { w: 'cheat-chosen', vars: { n } } : { w: 'eink-none' } })].concat(n ? [pill_('choice', { do: 'cs-print', text: { w: 'print' } }), pill_('choice', { do: 'cs-clear', text: { w: 'cheat-clear' } })] : []) });
  setTimeout(csFitAll_, 0);
  return pill_('body', { attrs: { class: 'cs' }, html: [act, n ? '<div class="cs-view">' + csPage_(csPicks_()) + '</div>' : '', picks] });
}
/* FITTING (derived, never guessed): the page's inner box in pixels from millimetres; for each column count, the largest type (by halving) at
   which the flow neither spills a column past the box nor its height; the largest of those wins, fewer columns on a tie. */
const csPx_ = () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:100mm'; document.body.appendChild(d); const p = d.getBoundingClientRect().width / 100; d.remove(); return p || 96 / 25.4; };
/* THE LARGEST TYPE THAT FITS, given only whether a column count at a size fits (pure: tools/checks/cheat-sheet.js asks it of a made-up page). */
function csFitBy_(fits) { let best = { cols: 1, fs: CS_.font.min };
  for (let c = 1; c <= CS_.colsMax; c++) { let lo = CS_.font.min, hi = CS_.font.max; if (!fits(c, lo)) continue;
    if (fits(c, hi)) lo = hi; else while (hi - lo > CS_.font.step) { const m = (lo + hi) / 2; if (fits(c, m)) lo = m; else hi = m; }
    if (lo > best.fs) best = { cols: c, fs: lo }; }
  return best; }
function csFit_(page) {
  const f = page.querySelector('.cs-flow'); if (!f) return null;
  const px = csPx_(), W = (CS_.mm.w - 2 * CS_.mm.pad) * px, H = (CS_.mm.h - 2 * CS_.mm.pad) * px;
  const fits = (cols, fs) => { f.style.columnCount = cols; f.style.fontSize = fs + 'px'; return f.scrollWidth <= W + 1 && f.scrollHeight <= H + 1 && ![].some.call(f.children, i => i.scrollWidth > i.clientWidth + 1); }; /* no word broken or spilling out of its column */
  page.style.padding = CS_.mm.pad + 'mm'; f.style.columnGap = CS_.mm.gap + 'mm'; f.style.lineHeight = CS_.line; f.querySelectorAll('.cs-item').forEach(i => { i.style.marginBottom = CS_.after; }); page.style.width = CS_.mm.w + 'mm'; page.style.height = CS_.mm.h + 'mm'; f.style.width = W + 'px'; f.style.height = H + 'px';
  const best = csFitBy_(fits);
  fits(best.cols, best.fs); page.dataset.cols = best.cols; page.dataset.fs = best.fs;
  return best;
}
function csFitAll_() { document.querySelectorAll('.cs-page').forEach(p => { csFit_(p); const v = p.parentElement; if (v && v.classList.contains('cs-view')) { const k = v.clientWidth / p.offsetWidth; p.style.transform = 'scale(' + k + ')'; v.style.height = p.offsetHeight * k + 'px'; } }); }
window.addEventListener('resize', () => csFitAll_());
/* PRINT: the sheet alone, at its true size (css .cs-printing), by the browser's own print; the page as it was after. */
function csPrint_() { const p = document.querySelector('.cs-view .cs-page'); if (!p) return;
  const host = document.createElement('div'); host.id = 'cs-print'; host.appendChild(p.cloneNode(true)); host.firstChild.style.transform = 'none'; document.body.appendChild(host);
  document.documentElement.classList.add('cs-printing'); /* the clone keeps the fitted size and columns: a hidden page measures nothing */
  const done = () => { document.documentElement.classList.remove('cs-printing'); host.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); if (typeof window.print === 'function') window.print(); }
DO_['cs-pick'] = el => { const id = el.dataset.id, P = csPicks_(); csKeep_(P.indexOf(id) === -1 ? P.concat(id) : P.filter(x => x !== id)); paint(); };
DO_['cs-clear'] = () => { csKeep_([]); paint(); };
DO_['cs-print'] = () => csPrint_();
