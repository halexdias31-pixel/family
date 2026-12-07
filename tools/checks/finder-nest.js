/* @family. — tools/checks/finder-nest.js THE FINDER GOES GENERAL BEFORE SPECIFIC, BY NESTING (owner, 7 Dec: subject ⊃ board ⊃ tier ⊃ paper ⊃
   question; entropy and even-split orders were tried and rejected): on the page, of two facets where every value of one lies inside a single
   value of the other, nextFacet offers the holding one first, whichever is typed first; two facets that do not nest fall to the build
   order. because: should.once+persons */
'use strict';
const PLANT_TYPED = t => t.replace('last(a[0]) - last(b[0]) || held(a[0]) - held(b[0]) || rank(a[0]) - rank(b[0])', 'last(a[0]) - last(b[0]) || rank(a[0]) - rank(b[0])');
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => typeof nextFacet === 'function' && typeof ITEM_KINDS === 'object', timeout: 60000, js: plant ? PLANT_TYPED : undefined });
  const got = await pg.evaluate(() => {
    const F = (ITEM_KINDS.facets || []).filter(f => f.active !== false), by = n => F.find(f => f.field === n);
    const a = by('exam'), b = by('tier'); if (!a || !b) return { err: 'no exam or tier facet' };
    const was = [a.sort_order, b.sort_order], run = (sa, sb, items) => { a.sort_order = sa; b.sort_order = sb; const f = nextFacet(items); return f ? f.field : ''; };
    const mk = (n, ea, tb) => Array.from({ length: n }, (_, i) => ({ kind: 'question', id: 'Q' + i, name: 'Q' + i, exam: ea(i), tier: tb(i) }));
    /* tier inside exam: T1, T2 only under GCSE; T3, T4 only under A-Level */
    const inExam = mk(8, i => (i < 4 ? 'GCSE' : 'A-Level'), i => 'T' + (1 + (i >> 1)));
    /* exam inside tier: GCSE, A-Level only under Higher; Entry, Award only under Foundation */
    const inTier = mk(8, i => ['GCSE', 'A-Level', 'Entry', 'Award'][i >> 1], i => (i < 4 ? 'Higher' : 'Foundation'));
    const cross = mk(8, i => (i % 2 ? 'GCSE' : 'A-Level'), i => (i < 4 ? 'Higher' : 'Foundation'));
    const out = { examHolds: run(2, 1, inExam), tierHolds: run(1, 2, inTier), crossA: run(1, 2, cross), crossB: run(2, 1, cross) };
    a.sort_order = was[0]; b.sort_order = was[1]; return out; });
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!(plant && plant.typed) }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (g.err) return [g.err];
  const out = [];
  if (g.examHolds !== 'exam') out.push('every tier lies inside one exam, but ' + (g.examHolds || 'nothing') + ' was offered first (tier typed first)');
  if (g.tierHolds !== 'tier') out.push('every exam lies inside one tier, but ' + (g.tierHolds || 'nothing') + ' was offered first (exam typed first)');
  if (g.crossA !== 'exam' || g.crossB !== 'tier') out.push('facets that do not nest did not fall to the build order (' + g.crossA + ', ' + g.crossB + ')');
  return out;
}
module.exports = { fail: 'a Finder step is offered by a typed order, not general before specific', pass: 'the Finder offers the holding facet first (nesting), non-nesting by build order',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the typed step order back in place of nesting', typed: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-nest: ' + x)); console.log('finder-nest: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
