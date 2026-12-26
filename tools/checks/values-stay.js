/* @family. — tools/checks/values-stay.js A VALUE OFFERED IS A VALUE THAT HOLDS (owner, 15 Dec: "questions are constantly going wrong"; live: Edexcel
   1MA1 June 2024 1H Q22 was offered, tapped, and gone: its words came holding a PDF's private glyphs, js/learn.js lostGlyphs_, and the step
   it was offered at no longer held it). On the guest's page (tools/lib/site-browser.js), on a sample of papers reached through the Finder's own
   taps, every question number the step offers is tapped and must stay chosen: cards or a further step under it, never the step again
   without it. Then the same with Q22's words arriving glyph-laden after it was offered: it must not vanish once the deploy has marked it
   (js/shared-lost.js lostIds_ over the Ledger's `~glyph`, tools/machine-cards.js: broken in its slice, js/learn.js learnRowsNow_), and does
   vanish when nothing marks it (the planted break, which is the live bug). because: word:shows (something false shown makes a person know less) */
'use strict';
const CASE = 'Q-1MA1-2406-1H-22a';
async function page(mode) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function' && !!document.querySelector('#s-stuff'), timeout: 90000 });
  try { return await (await pg.evaluate(async O => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = { papers: 0, tapped: 0, vanished: [] };
    learnLoad_(); while (!LEARN.index) await wait(100); const use0 = LEARN.use; LEARN.use = null; const n = LEARN.index.slices.length;
    for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
    const rows = learnRows_(), caseRow = rows.find(r => r.row_id === O.CASE), byPaper = {};
    rows.forEach(r => { if (r.kind === 'question' && r.paper_id) (byPaper[r.paper_id] = byPaper[r.paper_id] || []).push(r); });
    const papers = [caseRow.paper_id].concat(Object.keys(byPaper).filter(p => p !== caseRow.paper_id && byPaper[p].length >= 12).filter((p, i) => i % 97 === 0).slice(0, 2));
    if (O.mode === 'unmarked') papers.splice(1); /* the plant changes only its own paper's words: the others walk as in `clean`, already walked */
    const wires = byPaper[caseRow.paper_id].filter(r => String(r.question) === String(caseRow.question)).map(learnWire_);
    if (O.mode === 'marked') Object.values(LEARN.slices).forEach(s => (s.rows || []).forEach(r => { if (wires.indexOf(learnWire_(r)) !== -1) s.status = Object.assign({}, s.status, { [r.row_id]: 'broken' }); })); /* as the deploy marks it */
    LEARN.use = use0;
    const until = async ok => { for (let i = 0; i < 200 && !ok(); i++) await wait(50); };
    for (const p of papers) { const x0 = recOf_(byPaper[p][0], 'question'); pathGo_({ t: 'clear' }); await wait(100);
      let row = null;
      for (let s = 0; s < 16; s++) { row = document.querySelector('#s-stuff [data-do="filter"][data-f="question"]'); if (row) break;
        const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(e => { const f = e.dataset.f, v = e.dataset.v; if (!f || v == null || e.dataset.any) return false; return detailOwn_(detailDef_(f), x0).some(t => spellKey_(t) === spellKey_(v)); });
        /* a step the card answers with several values (a country: it is taught in more than one) does not single it out: Does not matter */
        const many = b && detailOwn_(detailDef_(b.dataset.f), x0).length > 1, b2 = many ? document.querySelector('#s-stuff [data-do="filter"][data-any][data-f="' + b.dataset.f + '"]') || b : b;
        /* a step the card does not answer at all (a paper with no year): Does not matter */
        const b3 = b2 || (() => { const a = document.querySelector('#s-stuff > p.chips:not(:first-child) [data-do="filter"][data-any]'); return a && !detailOwn_(detailDef_(a.dataset.f), x0).length && !STUFF.filters.some(f => f.detail === a.dataset.f) ? a : null; })();
        if (!b3) break; const was = JSON.stringify(STUFF.filters); b3.click(); await until(() => JSON.stringify(STUFF.filters) !== was); await until(() => { const e = document.querySelector('#s-stuff [data-do="filter"][data-f="question"]') || document.querySelector('#s-stuff [data-do="filter"]'); return !!e && !STUFF.filters.some(f => f.detail === e.dataset.f); }); } /* the next row drawn, not the one just answered */
      if (!row) continue; out.papers++;
      const at = STUFF.filters.slice(), vals = [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="question"]')].map(e => e.dataset.v).filter(v => v && v !== ANY_);
      for (const v of vals) { STUFF.filters = at.slice(); STUFF.base = at.slice(); paint(); await wait(30);
        const b = [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="question"]')].find(e => e.dataset.v === v); if (!b) continue;
        if (O.mode !== 'clean' && p === caseRow.paper_id && String(v) === String(caseRow.question)) wires.forEach(t => { LEARN.words[t] = Object.assign({}, LEARN.words[t] || {}, { html: '<p>for 0 \ue000 x \ue000 360</p>' }); }); /* its words come, glyph-laden, after it was offered, before the tap */
        out.tapped++; b.click(); await until(() => STUFF.filters.some(f => f.detail === 'question') || !document.querySelector('#s-stuff [data-do="filter"][data-f="question"]'));
        await wait(30); if (!STUFF.filters.some(f => f.detail === 'question' && String(f.value) === String(v))) out.vanished.push(p + ' question ' + v); } }
    return out; }, { mode, CASE })); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
const MODES = ['clean', 'marked', 'unmarked'];
function faults(plant) {
  const all = require('../lib/site-browser.js').pages(__filename, MODES.map(m => ({ mode: m })), 3), out = [];
  const g = m => all[MODES.indexOf(m)];
  if (plant) { const u = g('unmarked'); return !u || u.error ? ['the page did not open: ' + ((u && u.error) || '')] : u.vanished.length ? ['a value vanished once tapped: ' + u.vanished.join(', ')] : []; }
  MODES.slice(0, 2).forEach(m => { const x = g(m); if (!x || x.error) { out.push(m + ': the page did not open: ' + ((x && x.error) || '')); return; }
    if (x.papers < 3 || x.tapped < 20) out.push(m + ': too little walked (' + x.papers + ' papers, ' + x.tapped + ' values)');
    if (x.vanished.length) out.push(m + ': a value vanished once tapped: ' + x.vanished.slice(0, 5).join(', ')); });
  if (!out.length) console.log('values-stay: ' + g('clean').tapped + ' question values tapped on ' + g('clean').papers + ' papers, none vanished; with ' + CASE + ' glyph-laden and marked, none either');
  return out;
}
module.exports = { fail: 'a value the Finder offers vanishes once tapped', pass: 'every question value offered holds when tapped',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'words that can not be shown arriving after the value was offered, unmarked (the live bug)', p: 'unmarked' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).mode).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('values-stay: ' + x)); console.log('values-stay: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
