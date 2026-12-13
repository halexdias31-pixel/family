/* @family. — tools/checks/finder-nest.js THE FINDER GOES GENERAL BEFORE SPECIFIC, BY NESTING (owner, 7 Dec: subject ⊃ board ⊃ tier ⊃ paper ⊃
   question; entropy and even-split orders were tried and rejected): on the page, of two facets where every value of one lies inside a single
   value of the other, nextFacet offers the holding one first, whichever has fewer values; two that do not nest go by the same principle,
   the one with fewer distinct values across every record first (js/shell.js facetOrder_), then the field's own name; and no facet in
   kinds.json carries a typed order number (`sort_order`). because: should.once+persons */
'use strict';
const PLANT_TYPED = t => t.replace('attemptLast_(a[0]) - attemptLast_(b[0]) || held(a[0]) - held(b[0]) || gen(a[0], b[0]) || rank(a[0]) - rank(b[0])', 'attemptLast_(a[0]) - attemptLast_(b[0]) || rank(a[0]) - rank(b[0])');
const PLANT_COUNT = t => t.replace('n(a[0]) - n(b[0]) || (a[0].field', '(a[0].field');
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => typeof nextFacet === 'function' && typeof ITEM_KINDS === 'object', timeout: 60000, js: plant === 'typed' ? PLANT_TYPED : plant === 'count' ? PLANT_COUNT : undefined });
  const got = await pg.evaluate(() => {
    const F = (ITEM_KINDS.facets || []).filter(f => f.active !== false), by = n => F.find(f => f.field === n);
    const a = by('exam'), b = by('tier'); if (!a || !b) return { err: 'no exam or tier facet' };
    const was = Object.assign({}, FACET_N_), run = (sa, sb, items) => { FACET_N_ = { exam: sa, tier: sb }; /* only the two facets weighed: the page's own counts (the door counts its records ahead, js/shell.js nextWarm_) are not what this asks */ const f = nextFacet(items); return f ? f.field : ''; };
    const [FD, HI] = SHARED_SETTINGS.levels.list.find(l => l.level === 'GCSE').tiers; /* the register's tiers */
    const mk = (n, ea, tb) => Array.from({ length: n }, (_, i) => ({ kind: 'question', id: 'Q' + i, name: 'Q' + i, exam: ea(i), tier: tb(i) }));
    /* tier inside exam: T1, T2 only under GCSE; T3, T4 only under A-Level */
    const inExam = mk(8, i => (i < 4 ? 'GCSE' : 'A-Level'), i => 'T' + (1 + (i >> 1)));
    /* exam inside tier: GCSE, A-Level only under Higher; Entry, Award only under Foundation */
    const inTier = mk(8, i => ['GCSE', 'A-Level', 'Entry', 'Award'][i >> 1], i => (i < 4 ? HI : FD));
    const cross = mk(8, i => (i % 2 ? 'GCSE' : 'A-Level'), i => (i < 4 ? HI : FD));
    const out = { examHolds: run(9, 1, inExam), tierHolds: run(1, 9, inTier), crossA: run(2, 5, cross), crossB: run(5, 2, cross), crossTie: run(3, 3, cross),
      written: a.field < b.field ? 'exam' : 'tier' /* a tie falls to the field's own name (js/shell.js facetOrder_), never the order written */ };
    FACET_N_ = was; return out; });
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.typed ? 'typed' : plant && plant.count ? 'count' : '' }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (g.err) return [g.err];
  const out = [];
  if (g.examHolds !== 'exam') out.push('every tier lies inside one exam, but ' + (g.examHolds || 'nothing') + ' was offered first (tier typed first)');
  if (g.tierHolds !== 'tier') out.push('every exam lies inside one tier, but ' + (g.tierHolds || 'nothing') + ' was offered first (exam typed first)');
  if (g.crossA !== 'exam' || g.crossB !== 'tier') out.push('of two facets that do not nest, the one with fewer values was not first (' + g.crossA + ', ' + g.crossB + ')');
  if (g.crossTie !== g.written) out.push('two facets with as many values did not fall to the field name (' + g.crossTie + ')');
  const K = require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8') + (plant && plant.number ? '\n{"field": "x", "sort_order": 1}' : '');
  const typed = (K.match(/"sort_order"\s*:\s*-?[0-9.]+/g) || []).length; if (typed) out.push('kinds.json types ' + typed + ' order number(s) (sort_order) again');
  return out;
}
module.exports = { fail: 'a Finder step is offered by a typed order, not general before specific', pass: 'the holding facet first (nesting), else fewer distinct values, else the field name; no typed order number',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the typed step order back in place of nesting', typed: true }, { what: 'facets ordered by name, not fewer values first', count: true }, { what: 'a typed order number back in kinds.json', number: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-nest: ' + x)); console.log('finder-nest: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
