/* @family. — tools/checks/offer-yields.js A CHOICE OFFERED ALWAYS YIELDS CARDS (live, 1 Jan: Maths › @family › Level 8 › KS4 › Adding offered
   "Tree diagrams"; its one question names "a tree diagram" the person is to draw, so once its words came it was dropped as a figure lost
   (js/learn.js learnFigLost_), its paper's card was still offered, and the tap drew nothing and stepped back): on the guest's page with
   every slice and every question's words in hand, each paper card still offered (kept_) keeps at least one of its questions, so no value
   a card gives a step is ever a tap to nothing. Walked over the built data, then with one paper whose every question is made to name a
   figure it lacks (as Tree diagrams did). Planted: js/learn.js's hold of a card whose questions all dropped taken out. because: word:shows */
'use strict';
const HOLD = 'out.forEach(x => { const id = x[J.by]; if (collection_(x) && id != null && live.has(id) && !keptBy.has(id)) LEARN_HELD_.add(x); });';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function', timeout: 90000, settle: 0,
    js: plant === 'hold' ? t => t.replace(HOLD, '') : null });
  try { return await pg.evaluate(async walk => { const wait = ms => new Promise(r => setTimeout(r, ms));
    const T0 = Date.now(), ph = []; learnLoad_(); while (!LEARN.index && Date.now() - T0 < 60000) await wait(100); ph.push('index ' + (Date.now() - T0)); if (!LEARN.index) return { diag: ph.join(' ') }; LEARN.use = null;
    for (let k = 0; k < 600 && !Object.keys(LEARN.index.gen || {}).some(p => (LEARN.index.at || {})[p] != null); k++) await wait(100); /* the Finder's cards, which say where generated words are, may come after the index */
    /* only the slices that hold a generated paper (one, for the planted page) */
    const G = LEARN.index.gen || {}, at = LEARN.index.at || {}, want = [...new Set(Object.keys(G).filter(p => at[p] != null).map(p => at[p]))].slice(0, walk ? undefined : 1);
    ph.push('gen ' + (Date.now() - T0) + ' slices ' + want.length); for (let i = 0; i < want.length; i += 8) await Promise.all(want.slice(i, i + 8).map(k => learnSlice_(+k))); ph.push('sliced ' + (Date.now() - T0));
    const J = libOf_('question').joined || {}, empty = () => { LEARN.use = null; const rows = kept_(learnRowsNow_(new Set(Object.keys(LEARN.slices)))), has = new Set(rows.filter(r => !collection_(r)).map(r => r[J.by]));
      return rows.filter(r => collection_(r) && (LEARN.index.at || {})[r[J.by]] != null && !has.has(r[J.by])).map(r => r[J.by]); };
    /* the words that come with the site in hand (each generated paper's file, js/learn.js learnWords_ index.gen: every derived set's), as after a
       walk that opened each; a paper whose words are the backend's is walked by the live sweep */
    window.paint = () => {}; LEARN.use = null; /* every slice in hand counted (a paint since may have narrowed it to the address's); no screen painted while the words come, only the rows read */
    const ask = learnRows_().filter(r => !collection_(r) && (LEARN.index.gen || {})[r[J.by]] && walk), gen = walk ? ask.length : -1; /* (the planted page walks only its one paper) */
    /* each generated file read once, many at a time, its words laid where js/learn.js learnWords_ lays them (the question's own row, or same_as) */
    const byFile = {}; ask.forEach(r => { (byFile[G[r[J.by]]] = byFile[G[r[J.by]]] || []).push(r); }); const files = Object.keys(byFile);
    const lane = async () => { for (let f; (f = files.shift());) { const w = await learnGet_(f).catch(() => null); if (w) byFile[f].forEach(r => { const t = learnWire_(r), x = w[r.same_as || r.row_id]; if (t && x) LEARN.words[t] = x; }); } };
    await Promise.all(Array.from({ length: 32 }, lane));
    ph.push('words ' + (Date.now() - T0)); const built = walk ? empty().filter(p => (LEARN.index.gen || {})[p]) : [];
    /* one generated paper's every question made to name a figure it lacks */
    const rows = learnRows_(), P = (rows.find(r => collection_(r) && (LEARN.index.at || {})[r[J.by]] != null && (LEARN.index.gen || {})[r[J.by]] && rows.some(q => !collection_(q) && q[J.by] === r[J.by])) || {})[J.by];
    if (P == null) return { none: true };
    const i = String(LEARN.index.at[P]); (LEARN.slices[i].rows || []).filter(r => r[J.by] === P).forEach(r => { const t = learnWire_(r); if (t) LEARN.words[t] = Object.assign({}, LEARN.words[t], { html: '<p>Work out the length AC in the diagram.</p>' }); });
    return { diag: ph.join(' ') + ' ' + [learnRows_().length, (LEARN.index.cards || []).length, Object.keys(LEARN.index.gen || {}).length, Object.keys(LEARN.slices).length].join('/'), gen, words: Object.keys(LEARN.words).length, built: built.slice(0, 5), builtN: built.length, planted: empty().indexOf(P) !== -1, P }; }, plant !== 'hold'); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'hold' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.diag && g.gen == null) return ['the page stopped early: ' + g.diag];
  if (g.none) return ['no paper card with questions in the library'];
  if (!g.gen) out.push('no question to walk (' + g.diag + ')');
  if (g.builtN) out.push(g.builtN + ' paper card(s) offered whose every question is dropped, a tap to nothing, e.g. ' + g.built.join(', '));
  if (g.planted) out.push('a paper whose every question names a figure it lacks (' + g.P + ') still offers its card');
  return out;
}
module.exports = { fail: 'a choice is offered whose tap yields no cards', pass: 'every paper card offered keeps a question its tap shows',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a card whose questions all dropped kept', p: 'hold' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(process.argv[2] === '--plant'); f.forEach(x => console.error('offer-yields: ' + x)); console.log('offer-yields: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
