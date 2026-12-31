/* @family. — js/cheatsheet.js @lazy (loaded when the cheat sheet card is first drawn: tools/files-order.js, js/shell.js lazyJs_) THE CHEAT SHEET MAKER
   (owner, 25 Dec; the older site's tool back on the one core): a task under Task › Tool whose activity draws this. A learner picks formulas from
   the formula sheets the site holds (data/inserts.json, `of: sheet`, each line's name and maths: nothing written here), and the chosen lines are
   packed onto one A4 sheet at the largest type that fits, in as many columns as that needs (csFit_, measured in the page, never guessed); Print
   is the browser's own, of the sheet alone, with the site's own stylesheet (learn.js printCss_: its @page A4). Every size is settings.json
   `cheat`. The picks are kept on this device and in the address (?cheat=), so a reload or a shared link opens the same sheet. Proven by
   tools/checks/cheat-sheet.js. because: word:derive */
/* THE PAPER, BY ISO 216'S OWN RULE: A0 is one square metre with sides in the ratio √2, each size half the last, rounded down to the
   millimetre (A4: 210 × 297). */
const csPaper_ = n => ({ w: Math.floor(1000 / Math.pow(2, (2 * n + 1) / 4)), h: Math.floor(1000 / Math.pow(2, (2 * n - 1) / 4)) });
const CS_ = () => Object.assign({ page: csPaper_(SHARED_SETTINGS.cheat.paper) }, SHARED_SETTINGS.cheat);
const CS_KEY_ = 'familyCheat', CS_PARAM_ = 'cheat', CS_SEP_ = ',';
/* A LINE'S NAME IN THE SITE'S LANGUAGE: its concept's Wikidata label (js/concept-names.js, built by tools/concept-names.js), else as the
   sheet says it. tools/checks/formula-concepts.js */
const conceptName_ = n => { const c = typeof CONCEPT_NAMES === 'object' && CONCEPT_NAMES[n]; return (c && typeof lang_ === 'function' && c[lang_()]) || n; };
/* THE LINES ONE CAN PICK: each formula sheet's lines in the order the sheet gives them, its own name, heading and maths; a line two sheets
   share (Higher repeats Foundation's) once, under the first. */
const csSheets_ = () => (((typeof LEARN === 'object' && LEARN.books) || []).filter(b => b && b.of === 'sheet' && Array.isArray(b.sections) && b.sections.some(s => (s.lines || []).length)));
const csLines_ = () => { const out = [], seen = new Set();
  csSheets_().forEach(b => b.sections.forEach(s => (s.lines || []).forEach(l => { const id = l && l.id != null ? String(l.id) : '';
    if (id && !seen.has(id)) { seen.add(id); out.push({ id, name: conceptName_(l.name || ''), math: l.math || '', head: s.head || '', sheet: b.name || b.insert_id }); } })));
  return out; };
/* THE PICKS: from the address first (a shared link), else this device; kept in both on every change. */
const csRead_ = () => { let q = ''; try { q = new URLSearchParams(location.search).get(CS_PARAM_) || ''; } catch (e) { /* no address */ }
  const k = typeof keepGet_ === 'function' ? keepGet_(CS_KEY_) : null; return q ? q.split(CS_SEP_).filter(Boolean) : Array.isArray(k) ? k : []; };
let CS_PICKS_ = null;
const csPicks_ = () => (CS_PICKS_ || (CS_PICKS_ = csRead_()));
function csKeep_(ids) { CS_PICKS_ = ids.slice(); if (typeof keepSet_ === 'function') keepSet_(CS_KEY_, CS_PICKS_);
  try { const u = new URL(location.href); if (CS_PICKS_.length) u.searchParams.set(CS_PARAM_, CS_PICKS_.join(CS_SEP_)); else u.searchParams.delete(CS_PARAM_);
    history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* a page with no history keeps its address */ } }
const csPick_ = id => { const P = csPicks_(); csKeep_(P.indexOf(id) === -1 ? P.concat(id) : P.filter(x => x !== id)); };
/* THE SHEET ITSELF: the chosen lines, in the order picked, each its name and its maths as the sheet writes it. */
const csPage_ = ids => { const by = new Map(csLines_().map(l => [l.id, l]));
  return '<div class="cs-page"><div class="cs-flow">' + ids.map(id => by.get(id)).filter(Boolean).map(l =>
    '<p class="cs-line" data-id="' + esc(l.id) + '"><b>' + esc(l.name) + '</b> ' + l.math + '</p>').join('') + '</div></div>'; };
/* THE CARD: how many are chosen and Print, the sheet as it will print, then each sheet's lines as tags to pick (pressed when chosen; tapped
   again, taken off). */
function cheatSheetBoard_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  if (!csSheets_().length) return pending_(4);
  const L = csLines_(), on = new Set(csPicks_()), n = csPicks_().filter(id => L.some(l => l.id === id)).length;
  const picks = csSheets_().map(b => { const mine = L.filter(l => l.sheet === (b.name || b.insert_id));
    return mine.length ? pill_('head', { text: b.name || b.insert_id }) + pill_('row', { html: mine.map(l => pill_('choice', { data: { cs: 'pick', id: l.id }, on: on.has(l.id), text: l.name })) }) : ''; }).join('');
  const act = pill_('row', { html: [pill_('said', { text: n || { w: 'eink-none' } })].concat(n ? [pill_('choice', { data: { cs: 'print' }, text: { w: 'print' } })] : []) });
  setTimeout(csFitAll_, 0);
  return pill_('body', { attrs: { class: 'cs' }, html: [act, n ? '<div class="cs-view">' + csPage_(csPicks_()) + '</div>' : '', picks] });
}
/* THE LARGEST TYPE THAT FITS, given only whether a column count at a size fits (pure: tools/checks/cheat-sheet.js asks it of a made-up page):
   for each column count the largest size by halving; the largest of those wins, fewer columns on a tie. */
function csFitBy_(fits) { const F = CS_().font; let best = { cols: 1, fs: F.min };
  for (let c = 1; c <= CS_().colsMax; c++) { let lo = F.min, hi = F.max; if (!fits(c, lo)) continue;
    if (fits(c, hi)) lo = hi; else while (hi - lo > F.step) { const m = (lo + hi) / 2; if (fits(c, m)) lo = m; else hi = m; }
    if (lo > best.fs) best = { cols: c, fs: lo }; }
  return best; }
/* A MILLIMETRE IN THIS PAGE'S PIXELS, measured (CSS's own 96 to the inch where nothing can be measured). */
const csPx_ = () => { const C = CS_(), d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:' + C.page.w + 'mm'; document.body.appendChild(d);
  const p = d.getBoundingClientRect().width / C.page.w; d.remove(); return p || C.pxPerInch / C.mmPerInch; };
/* ONE PAGE'S LOOK, every size from settings.json `cheat`: the page A4 with its margin, the flow its inner box in columns, a line never split
   across columns or broken mid-word. */
function csLook_(page, pad) { const C = CS_(), f = page.querySelector('.cs-flow'), W = C.page.w - 2 * C.margin, H = C.page.h - 2 * C.margin;
  Object.assign(page.style, { boxSizing: 'content-box', width: W + 'mm', height: H + 'mm', padding: pad ? C.margin + 'mm' : '0', transformOrigin: 'left top', background: 'var(--bg)' });
  Object.assign(f.style, { width: W + 'mm', height: H + 'mm', overflow: 'hidden', columnFill: 'auto', columnGap: C.gap + 'mm', lineHeight: String(C.line) });
  [].forEach.call(f.children, i => Object.assign(i.style, { breakInside: 'avoid', margin: '0', marginBottom: C.after + 'em', overflowWrap: 'normal', wordBreak: 'normal' }));
  return f; }
function csFit_(page) {
  const C = CS_(), f = csLook_(page, true), px = csPx_(), W = (C.page.w - 2 * C.margin) * px, H = (C.page.h - 2 * C.margin) * px;
  const fits = (cols, fs) => { f.style.columnCount = cols; f.style.fontSize = fs + 'px';
    return f.scrollWidth <= W + 1 && f.scrollHeight <= H + 1 && ![].some.call(f.children, i => i.scrollWidth > i.clientWidth + 1); }; /* nothing past the box, no word spilling out of its column */
  const best = csFitBy_(fits); fits(best.cols, best.fs); page.dataset.cols = best.cols; page.dataset.fs = best.fs;
  return best;
}
/* THE SHEET ON THE CARD: fitted at its true size, then shown scaled to the card's width. */
function csFitAll_() { document.querySelectorAll('.cs-view').forEach(v => { const p = v.querySelector('.cs-page'); if (!p) return; csFit_(p);
  const k = v.clientWidth / (p.offsetWidth || 1); v.style.overflow = 'hidden'; p.style.transform = 'scale(' + k + ')'; v.style.height = p.offsetHeight * k + 'px'; }); }
window.addEventListener('resize', () => csFitAll_());
/* PRINT: the fitted sheet alone, in a frame of its own with the site's stylesheet (its @page A4) and dark ink on light paper, by the browser's
   own print; the browser's margin stands where the card's margin was. The frame goes once printed. */
const csPrintHtml_ = () => { const p = document.querySelector('.cs-view .cs-page'); if (!p) return '';
  const c = p.cloneNode(true); csLook_(c, false); Object.assign(c.style, { transform: 'none', color: 'var(--dark)', background: 'var(--light)' });
  return '<!doctype html><html><head><meta charset="utf-8"><style>' + (typeof printCss_ === 'function' ? printCss_() : '') + '</style></head><body style="margin:0;background:var(--light)">' + c.outerHTML + '</body></html>'; };
function csPrint_() { const h = csPrintHtml_(); if (!h) return;
  const fr = document.createElement('iframe'); fr.className = 'cs-frame'; Object.assign(fr.style, { position: 'fixed', width: '0', height: '0', border: '0', visibility: 'hidden' });
  fr.onload = () => { const w = fr.contentWindow; if (!w) return; w.onafterprint = () => fr.remove(); try { w.focus(); w.print(); } catch (e) { fr.remove(); } };
  fr.srcdoc = h; document.body.appendChild(fr); }
document.addEventListener('click', e => { const el = e.target && e.target.closest && e.target.closest('[data-cs]'); if (!el) return;
  if (el.dataset.cs === 'print') { csPrint_(); return; }
  csPick_(el.dataset.id); paint(); });
