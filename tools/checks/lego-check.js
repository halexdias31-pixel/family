/* @family. — tools/checks/lego-check.js THE LEGO CHECK SAYS WHEN IT IS SURE, AND ITS BEST GUESS WHEN NOT (owner, 25 Dec; best effort, 30 Dec; js/lego-check.js). Worked out on known
   pieces (no pictures needed): two batches whose shaken photos agree, the set ahead by the measured margin, give a sure % complete and its
   missing piece; a piece no reference comes near is a joined lump, warned about; a mixed pile reports only its best single set; an assembled minifigure counts as its pieces; photos that disagree, a weight that does not fit, or no measured gates (no data/rebrickable/sure.json) are never sure. In
   the page, as a guest: the recogniser is not loaded until a LEGO card is drawn (every js/lego-*.js @lazy), then it is; the card shows "% complete"
   and one tag per missing piece for a sure result, and for an unsure one the same led by "Best guess, N% sure" and the set; one unsure photo
   still gives a guess, and each photo added never lowers its confidence. Planted breaks: each of those undone. */
'use strict';
const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'];
/* the four modules, from (possibly planted) text, as node would load them */
function load(read, plant) {
  const mods = {}, req = n => mods[n.replace('./', 'js/')];
  SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} };
    new Function('module', 'require', 'exports', t)(m, req, m.exports); mods[f] = m.exports; });
  return mods['js/lego-check.js'];
}
/* a made-up set T-1: 3 of part a (red, 4), 2 of part b (blue, 1) and a spare b; the pile is short of one b. A second set U-1 shares a. */
const INV = { 'T-1': { p: [['a', 4, 3, 0], ['b', 1, 2, 0], ['b', 1, 1, 1]], n: { a: 'Brick a', b: 'Plate b' } },
  /* F-1: one brick and a minifigure of a head and a torso, 40 x 18 mm assembled */
  'F-1': { p: [['a', 4, 1, 0], ['h', 2, 1, 0], ['t', 2, 1, 0]], n: {}, f: [['fig-1', 1, [['h', 2, 1], ['t', 2, 1]], 40, 18]] }, 'U-1': { p: [['a', 4, 9, 0], ['c', 0, 9, 0]], n: {} } };
const D = { loadSet: s => Promise.resolve(INV[s] || null), setsWithPart: p => Promise.resolve(p === 'a' ? [['T-1', 3], ['U-1', 9]] : p === 'b' ? [['T-1', 2]] : []),
  total: s => ({ 'T-1': 5, 'U-1': 18 })[s], weightOf: p => ({ a: 2.3, b: 0.4 })[p], refs: [], pal: null };
const pc = (part, color) => ({ part, color, parts: [[part, 0]] }), FIG = { parts: [], m: { len: 40, wid: 18 } }, PILE = [pc('a', 4), pc('a', 4), pc('a', 4), pc('b', 1)], T = { agree: 0.9, margin: 0.1 };
/* a JPEG head with one EXIF APP1 (little-endian TIFF): IFD0 holding only the Exif pointer, the Exif IFD holding only Flash = f */
const exifJpeg = f => { const tiff = [0x49, 0x49, 0x2A, 0, 8, 0, 0, 0, 1, 0, 0x69, 0x87, 4, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0x09, 0x92, 3, 0, 1, 0, 0, 0, f, 0, 0, 0, 0, 0, 0, 0],
  app = [0x45, 0x78, 0x69, 0x66, 0, 0].concat(tiff), len = app.length + 2; return new Uint8Array([0xFF, 0xD8, 0xFF, 0xE1, len >> 8, len & 255].concat(app, [0xFF, 0xDA, 0, 2])); };
async function cases(LC) {
  const ev = (b, o) => LC.evaluate(b, D, o);
  return {
    sure: await ev([{ photos: [PILE, PILE], weight: '7' }, { photos: [], weight: null }], { T }),
    shaky: await ev([{ photos: [PILE, PILE.slice(1)], weight: null }], { T }),
    heavy: await ev([{ photos: [PILE, PILE], weight: '40' }], { T }),
    ungated: await ev([{ photos: [PILE, PILE], weight: null }], { T: null }),
    // a mixed pile, mostly U-1's pieces with some of T-1's: only the best single set is reported, measured against that set alone
    mixed: await ev([{ photos: [PILE.concat(Array(9).fill(pc('c', 0))), PILE.concat(Array(9).fill(pc('c', 0)))], weight: null }], { T }),
    // the F-1 pile photographed with its minifigure assembled: a 40 x 18 mm lump no part fits counts as the head and the torso at once
    fig: await ev([{ photos: [[pc('a', 4), FIG], [pc('a', 4), FIG]], weight: null }], { set: 'F-1', T }),
    // THE SHADOWED VIEWS (28 Dec): asked for only once the set is known, for that set's parts, and added to the references the pile is looked at again with
    lit: await (async () => { const seen = { asked: [], added: 0 }, R = []; R.concat = (...a) => { seen.added += [].concat(...a).length; return Array.prototype.concat.apply([], [R].concat(a)); };
      await LC.evaluate([{ photos: [PILE, PILE], weight: null }], Object.assign({}, D, { refs: R, litFor: inv => { seen.asked.push(inv.p.map(r => r[0]).join()); return Promise.resolve([{ part: 'z', len: 1, wid: 1 }]); } }), { set: 'T-1', T });
      return seen; })(),
    lumps: LC.lumps ? LC.lumps([{ parts: [] }, { parts: [['a', 0]] }]) : null,
    // a photo with a joined lump (owner photos of 42218, 30 Dec: every one had some) is still read: its pieces count, it is never sure
    // T-1 named, its pile in four photos: each piece as often as the photo that sees it most (live, 1 Jan: second most read the owner's pile 43%,
    // most 65%, junk 15.5% either way): 80%, one b missing (one photo reading it is enough), never beyond the set's need (two photos read four a: net shortfall 1, not 0)
    views: await ev([{ photos: [[pc('a', 4), pc('a', 4), pc('a', 4), pc('a', 4), pc('b', 1)], [pc('a', 4), pc('a', 4), pc('a', 4), pc('a', 4)], [pc('a', 4)], [pc('a', 4)]], weight: null }], { set: 'T-1', T }),
    lumpy: await ev([{ photos: [PILE.concat([{ parts: [], m: { len: 90, wid: 70 } }])], weight: null }], { set: 'T-1', T }),
    // the flash read from the photo's EXIF (made-up JPEG heads: Flash fired, not fired, no EXIF)
    exif: LC.exifFlash ? [exifJpeg(1), exifJpeg(16), new Uint8Array([0xFF, 0xD8, 0xFF, 0xDA, 0, 2])].map(b => LC.exifFlash(b)) : null,
    // BEST EFFORT (owner, 30 Dec): one unsure photo still gives its best set and a confidence; each photo added (the same pile) never lowers it
    grow: await (async () => { const out = [], ph = [PILE.slice(1), PILE, PILE.slice(1), PILE]; let prev = null;
      for (let k = 1; k <= ph.length; k++) { const r = await ev([{ photos: ph.slice(0, k), weight: null }], { T, prev }); out.push({ set: r.set, c: r.confidence, sure: r.sure }); prev = r.set ? { set: r.set, confidence: r.confidence } : prev; }
      return out; })(),
  };
}
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  /* ready once the LEGO card it draws has brought the recogniser in; whether it was there before is noted on the first look */
  const pg = await SB.open({ as: 'none', lazy: false, at: '#type=Task', js: PLANTS[plant], timeout: 90000, ready: () => { if (window.LG_BEFORE == null) window.LG_BEFORE = typeof LegoCheck !== 'undefined';
    const at = document.querySelector('#s-stuff'); if (!at || typeof card_ !== 'function' || typeof stuffTasksBuild_ !== 'function') return false;
    if (typeof legoShow_ === 'function') return true; if (!window.LG_DRAWN) { const xs = stuffTasksBuild_(), lg = xs.find(x => x.activity === 'legoVerifier'); if (lg) { window.LG_DRAWN = 1; at.innerHTML = card_(lg, null, false, xs, xs); } } return false; } });
  await SB.settled(pg);
  const r = await pg.evaluate(async () => {
    const before = window.LG_BEFORE, xs = stuffTasksBuild_(), lg = xs.find(x => x.activity === 'legoVerifier'), at = document.querySelector('#s-stuff');
    at.innerHTML = lg ? card_(lg, null, false, xs, xs) : '';
    const after = typeof LegoCheck !== 'undefined', f = at.querySelector('.task-result') && at.querySelector('.task-result').closest('form'), tx = () => ((f && f.querySelector('.task-result')) || {}).textContent || '';
    const prog = { percent: 80, complete: false, missing: [{ part: 'b', name: 'Plate b' }] };
    if (typeof legoShow_ === 'function' && f) legoShow_(f, { sure: true, progress: prog }); const sure = tx(), tags = f ? f.querySelectorAll('.task-result .pill').length : 0;
    if (typeof legoShow_ === 'function' && f) legoShow_(f, { sure: false, set: 'T-1', confidence: 0.42, progress: prog }); const unsure = tx();
    return { before, after, sure, tags, unsure, lazy: (window.LAZY || []).filter(n => /^lego-/.test(n)) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const SHOWN = /80% complete[\s\S]*Plate b/; /* the made-up result's % and its missing tag, as the card shows them */
const PLANTS = {
  shown: t => t.replace("const guess = res && !res.sure && P ?", "const guess = false ?"),
  hidden: t => t.replace('(res && P ? [', '(false ? ['),
};
const PAGE_PLANTS = ['', 'shown', 'hidden'];
function faults(read, plant) {
  const out = [];
  SRC.forEach(f => { const t = plant && plant.file === f ? plant.edit(read(f)) : read(f); if (!/@lazy\b/.test(t.split('\n')[0])) out.push(f + ' is not loaded on demand (@lazy on its first line)'); });
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf((plant && plant.page) || '')];
  if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || ''));
  else {
    if (g.before || !g.lazy.length) out.push('the recogniser is in the first screen\'s bytes (on demand: ' + g.lazy.join() + ')');
    if (!g.after) out.push('the recogniser is not loaded when a LEGO card is drawn');
    if (!SHOWN.test(g.sure) || /More photos/.test(g.sure)) out.push('a sure result is not shown as its % and missing tags: "' + g.sure + '"');
    if (!require('./tool-tasks.js').MORE.test(g.unsure) || !/42% sure/.test(g.unsure) || !/T-1/.test(g.unsure) || !SHOWN.test(g.unsure)) out.push('an unsure result is not shown as the best guess (its confidence, set, % and missing tags): "' + g.unsure + '"');
    if (require('./tool-tasks.js').MORE.test(g.sure)) out.push('a sure result is shown as a guess: "' + g.sure + '"');
  }
  return out;
}
async function pure(read, plant) {
  const out = []; let C;
  try { C = await cases(load(read, plant)); } catch (e) { return ['js/lego-check.js did not run: ' + e.message]; }
  const s = C.sure;
  if (!s.sure || s.set !== 'T-1' || !s.progress || s.progress.missing.length !== 1 || s.progress.missing[0].name !== 'Plate b' || Math.round(s.progress.percent) !== 80) out.push('a sure case (photos agree, set ahead, weight fits) is not sure with 80% and Plate b missing: ' + JSON.stringify(s));
  if (JSON.stringify((C.views.perPhoto || []).map(q => Math.round(q.percent))) !== '[80,60,20,20]') out.push('each photo\'s own share of a named set is not given (80, 60, 20, 20% expected): ' + JSON.stringify(C.views.perPhoto));
  if (!C.views.progress || Math.round(C.views.progress.percent) !== 80 || C.views.progress.missing.length !== 1 || C.views.progress.net !== 1) out.push('a named set\'s pile in four photos is not counted by the photo that sees each piece most, within the set\'s need (80%, one missing, net 1): ' + JSON.stringify(C.views.progress && { pc: C.views.progress.percent, missing: C.views.progress.missing.length, net: C.views.progress.net }));
  if (C.shaky.sure) out.push('photos that disagree are taken as sure');
  if (!C.lumpy.progress || !(C.lumpy.progress.percent > 0) || C.lumpy.sure || !C.lumpy.left) out.push('a photo with a joined lump is dropped, or taken as sure, or the lump not warned about: ' + JSON.stringify({ pc: C.lumpy.progress && C.lumpy.progress.percent, sure: C.lumpy.sure, left: C.lumpy.left }));
  if (JSON.stringify(C.exif) !== '[true,false,null]') out.push('the flash is not read from the EXIF (fired, not fired, none): ' + JSON.stringify(C.exif));
  const G = C.grow || [];
  if (!G[0] || G[0].set !== 'T-1' || !(G[0].c > 0) || G[0].sure) out.push('one unsure photo does not give its best guess with a confidence: ' + JSON.stringify(G[0]));
  for (let k = 1; k < G.length; k++) if (!(G[k].c >= G[k - 1].c)) out.push('photo ' + (k + 1) + ' of the same pile lowered the confidence: ' + JSON.stringify(G.map(g => +g.c.toFixed(3))));
  if (C.heavy.sure) out.push('a batch whose weight does not fit is taken as sure');
  if (C.mixed.set !== 'U-1' || !C.mixed.progress || C.mixed.progress.total !== 18) out.push('a mixed pile does not report only its best single set (U-1, 18 pieces): ' + JSON.stringify({ set: C.mixed.set, total: C.mixed.progress && C.mixed.progress.total }));
  if (!C.fig.progress || C.fig.progress.missing.length || C.fig.left) out.push('an assembled minifigure does not count as its pieces at once: ' + JSON.stringify(C.fig.progress && C.fig.progress.missing));
  if (typeof C.lumps !== 'number' || C.lumps !== 1) out.push('a piece no reference comes near (pieces still joined) is not counted as a lump to warn about: ' + C.lumps);
  if (!C.lit || C.lit.asked.join('|') !== 'a,b,b' || !C.lit.added) out.push('the shadowed views are not fetched for the chosen set\'s parts alone and added when the pile is looked at again: ' + JSON.stringify(C.lit));
  if (C.ungated.sure) out.push('with no measured gates (no sure.json) a result is taken as sure');
  return out;
}
/* the pure cases run in a child node (checks are synchronous), on the four files as read here (a plant applied here) */
function pureSync(read, plant) {
  const cp = require('child_process'), path = require('path'), files = {};
  SRC.forEach(f => { files[f] = plant && plant.file === f ? plant.edit(read(f)) : read(f); });
  const r = cp.spawnSync(process.execPath, [__filename, '--pure'], { cwd: path.join(__dirname, '../..'), encoding: 'utf8', input: JSON.stringify(files) });
  try { return JSON.parse(r.stdout); } catch (e) { return ['the pure cases did not run: ' + (r.stderr || '').slice(0, 300)]; }
}
const BREAKS = [
  { what: 'each photo given the whole batch\'s share', file: 'js/lego-check.js', edit: t => t.replace('percent: Mm().progress(own, p.inv, null, null).percent', 'percent: Mm().progress(kept, p.inv, null, null).percent') },
  { what: 'a named set counted by the median photo', file: 'js/lego-check.js', edit: t => t.replace('typed ? 1 : 0)', 'typed ? 0 : 0)') },
  { what: 'a named set counted by the second photo', file: 'js/lego-check.js', edit: t => t.replace('typed ? 1 : 0)', 'typed ? 2 : 0)') },
  { what: 'a named set counted beyond its need', file: 'js/lego-check.js', edit: t => t.replace('Math.min(seenMost[k], need[k] || 0)', 'seenMost[k]') },
  { what: 'agreement ignored', file: 'js/lego-check.js', edit: t => t.replace('st.agree.every(function (a) { return a >= T.agree; })', 'true') },
  { what: 'weight ignored', file: 'js/lego-check.js', edit: t => t.replace('st.weights.every(function (w) { return !w || w.fits; })', 'true') },
  { what: 'sure with no measured gates', file: 'js/lego-check.js', edit: t => t.replace('if (!T || T.agree == null ||', 'if (T && T.agree == null ||') },
  { what: 'an assembled minifigure not counted', file: 'js/lego-check.js', edit: t => t.replace('return { list: out, left: left };', 'return { list: list, left: left + list.filter(function (g) { return !g.parts.length; }).length };') },
  { what: 'not the best single set', file: 'js/lego-check.js', edit: t => t.replace('D.loadSet(ranked[0].set)', 'D.loadSet(ranked[ranked.length - 1].set)') },
  { what: 'joined lumps not warned about', file: 'js/lego-check.js', edit: t => t.replace('return !g.parts.length;', 'return false;') },
  { what: 'loaded eagerly', file: 'js/lego-check.js', edit: t => t.replace('// @lazy (loaded when', '// (loaded when') },
  { what: 'shadowed views never fetched', file: 'js/lego-check.js', edit: t => t.replace('D.litFor ? D.litFor(p.inv) : []', '[]') },
  { what: 'shadowed views fetched but not used', file: 'js/lego-check.js', edit: t => t.replace('(L || []).length ? D.refs.concat(L) : D.refs', 'D.refs') },
  { what: 'an unsure best guess hidden', page: 'shown' }, { what: 'a sure result hidden', page: 'hidden' },
  { what: 'an added photo lowers the confidence', file: 'js/lego-check.js', edit: t => t.replace('return prev && prev.set === o.set && prev.confidence > c ? prev.confidence : c;', 'return prev && prev.set === o.set ? Math.min(prev.confidence, c) * 0.9 : c;') },
  { what: 'a photo with a lump dropped', file: 'js/lego-check.js', edit: t => t.replace('.map(function (r) { if (r.left) { out.left++; out.leftPhotos.push(r.n); } return r.list; }); });', '.filter(function (r) { if (r.left) { out.left++; out.leftPhotos.push(r.n); } return !r.left; }).map(function (r) { return r.list; }); });') },
  { what: 'the flash bit ignored', file: 'js/lego-check.js', edit: t => t.replace('return f == null ? null : !!(f & 1);', 'return f == null ? null : true;') },
  { what: 'one photo gives no guess', file: 'js/lego-check.js', edit: t => t.replace('if (!o || !o.set) return 0;', 'if (!o || !o.set || o.photos < 2) return 0;') },
];
module.exports = {
  fail: 'the LEGO check hides its best guess or its sure result, lowers its confidence as photos are added, or loads its recogniser up front',
  pass: 'LEGO check: sure only when photos agree, the set leads by the measured margin and weights fit; the card shows % and missing tags then, "Best guess, N% sure" with the set, % and missing tags otherwise, never less sure for an added photo; the recogniser loads when a LEGO card is drawn',
  run: (read, tracked, plant) => [].concat(pureSync(read, plant), faults(read, plant)),
  breaks: BREAKS,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module && process.argv[2] === '--pure') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const files = JSON.parse(s);
    pure(f => files[f], null).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0))); });
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = module.exports.run(read, []); f.forEach(x => console.error('lego-check: ' + x));
  const caught = BREAKS.map(b => [b.what, module.exports.run(read, [], b).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('lego-check: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('lego-check: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
