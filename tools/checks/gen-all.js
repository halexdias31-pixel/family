/* @family. — tools/checks/gen-all.js EVERY GENERATED QUESTION THE SITE SHOWS, NOT A SAMPLE (owner, 22 Dec: correctness before scope; the
   owner must never meet an error). tools/checks/web-questions.js draws every web question on its whole card; this takes every generated
   question in the library (rows Q-GEN-*, every subject, every template) through the same tests in the site's own page (jsdom, owner 30 Nov):
   - its words, set as the card sets them (view.js safeHtml_), are there with no raw notation;
   - a figure it has is drawn, and every number the figure labels is its own (in its words, its answer, or the numbers its id was made from),
     or a numbered scale's;
   - through the site's own marking (learnMarkOf_): its key scores, its planted wrong answer (the template's `wrong`, filled as the generator
     filled it: qgen emit `wrongs`) does not, and an equal form of its key scores;
   - and one question of each figure kind and answer type is drawn on its whole card (shell.js card_), whole and with its figure.
   Planted: the marker taking any answer; a figure not drawn. because: owner (never meet an error) */
'use strict';
const WQ = require('./web-questions.js');
async function page(plant) {
  const SB = require('../lib/site-browser.js'), wrongs = require('../lib/qgen.js').emit().wrongs;
  const pg = await SB.open({ as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300, js: WQ.PLANTS[plant] });
  const r = await pg.evaluate(async ([WR, RAWS, EQ, SCALES]) => {
    const RAW = new RegExp(RAWS), equal = new Function('return ' + EQ)();
    learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const rows = learnRows_().filter(x => /^Q-GEN-/.test(x.row_id || '')), ix = LEARN.index, by = {};
    rows.forEach(x => { const g = (ix.gen || {})[x.paper_id]; (by[g] = by[g] || []).push(x); });
    const gs = Object.keys(by); for (let i = 0; i < gs.length; i += 32) await Promise.all(gs.slice(i, i + 32).map(g => learnGet_(g).then(w => by[g].forEach(x => { LEARN.words[learnWire_(x)] = (w || {})[x.row_id] || {}; }))));
    const out = { n: rows.length, figs: 0, wrongs: 0, equals: 0, cards: 0, bad: [] }, box = document.createElement('div'), seenKind = new Set();
    rows.forEach(x => { const id = x.row_id, w = LEARN.words[learnWire_(x)] || {};
      if (!w.html) { out.bad.push(id + ': no words'); return; }
      if (w.draw_answer || w.scheme_points) return;   /* a drawing or a task: proved by one-draw and the scheme marker */
      box.innerHTML = safeHtml_(w.html); const text = box.textContent;
      if (!text.trim()) out.bad.push(id + ': no words shown');
      else if (RAW.test(text)) { const m = RAW.exec(text); out.bad.push(id + ': raw notation "' + m[0] + '" in: ' + text.slice(Math.max(0, m.index - 50), m.index + 30)); }
      if (x.figure || w.diagram) { box.innerHTML = safeHtml_(w.diagram || ''); const svg = box.querySelector('svg');
        if (!svg) out.bad.push(id + ': its figure is not drawn');
        else { out.figs++; const aria = svg.getAttribute('aria-label') || '', grid = new RegExp(SCALES).test(aria);
          const own = new Set(markNums_(text).concat(markNums_(String(w.accept || '')), (/-[0-9a-f]{8}-(.*)$/.exec(id) || ['', ''])[1].split('-').map(t => +t.replace(/^m/, '-'))).map(String));
          [...svg.querySelectorAll('text')].map(t => t.textContent.trim()).filter(t => /^-?\d+(?:\.\d+)?$/.test(t)).forEach(t => {
            if (!own.has(String(+t)) && !(grid && Number.isInteger(+t))) out.bad.push(id + ': its figure labels ' + t + ', which is not its own'); }); } }
      const X = Object.assign({}, x, w), key = String(w.accept || '').split('|').map(s => s.trim()).find(s => s && !/^rule:/i.test(s));
      if (!key) { if (!/\brule:/.test(String(w.accept || ''))) out.bad.push(id + ': no key'); return; }
      if (learnMarkOf_(X, key, 'sent') !== true) out.bad.push(id + ': its key "' + key + '" does not score');
      const wr = WR[id]; if (wr != null && wr.trim() !== key && String(w.accept).split('|').map(s => s.trim()).indexOf(wr.trim()) === -1) { out.wrongs++; if (learnMarkOf_(X, wr, 'sent') !== false) out.bad.push(id + ': its wrong answer "' + wr + '" is not marked wrong'); }
      /* an answer picked from the options its words give (Which is greater: 3/8 or 2/5?) is written as given; no other form is asked */
      const eq = text.indexOf(key) === -1 ? equal(key, text) : null; if (eq != null) { out.equals++; if (learnMarkOf_(X, eq, 'sent') !== true) out.bad.push(id + ': an equal form "' + eq + '" of "' + key + '" does not score'); }
      /* one of each figure kind and answer type on its whole card */
      const kind = (x.figure || '') + '|' + (x.answer_type || ''); if (!seenKind.has(kind) && x.answer_type !== 'spoken') {   /* a question said aloud shows only where the browser listens (card_), never in jsdom */ seenKind.add(kind); out.cards++;
        box.innerHTML = card_(X, cardSame_([X]), false, [X], [X], null); const t = [...box.querySelectorAll('.words')].map(e => e.textContent).join(' ');
        if (!t.trim()) out.bad.push(id + ': its card shows no words'); else if (RAW.test(t)) out.bad.push(id + ': its card shows raw notation');
        if (x.figure && !box.querySelector('svg')) out.bad.push(id + ': its card draws no figure'); } });
    return out; }, [wrongs, WQ.RAW.source, WQ.equal.toString(), WQ.SCALE.source]);
  await pg.close(); SB.closeAll && SB.closeAll();
  return r;
}
function faults(plant) {
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p }))), 280000);
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('gen-all: ' + o.n + ' generated questions (' + o.figs + ' figures, ' + o.wrongs + ' planted wrong answers, ' + o.equals + ' equal forms, ' + o.cards + ' whole cards) opened and marked');
  const out = o.bad.slice(); if (!o.n) out.push('no generated question was found'); if (!o.figs) out.push('no generated question showed a figure');
  return out.length > 40 ? out.slice(0, 40).concat([(out.length - 40) + ' more']) : out;
}
module.exports = { fail: 'a generated question is not whole, or its marking is wrong',
  pass: 'every generated question the site shows: whole, its figure its own, its key and an equal form scoring, its planted wrong answer not',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the marker taking any answer', p: 'any' }, { what: 'a figure not drawn', p: 'fig' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('gen-all: ' + x)); process.exit(f.length ? 1 : 0); }
