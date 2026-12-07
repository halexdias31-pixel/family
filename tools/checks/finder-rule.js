/* @family. — tools/checks/finder-rule.js THE FINDER FULLY BY RULE (owner, 6 Dec: every step, the first too): on the page, nextFacet offers the
   facet worth most per choice (the split's entropy over its count of answers), never the one first in a typed order: of two facets, the one
   typed earlier but splitting 1 card from 19 loses to the one typed later splitting 10 and 10, either way round; and equal worth falls to the
   build order. because: should.once+persons */
'use strict';
const PLANT_RANK = t => t.replace('last(a[0]) - last(b[0]) || w.get(b[0]) - w.get(a[0]) || rank(a[0]) - rank(b[0])', 'rank(a[0]) - rank(b[0]) || a[1].length - b[1].length');
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => typeof nextFacet === 'function' && typeof ITEM_KINDS === 'object', timeout: 60000, js: plant ? PLANT_RANK : undefined });
  const got = await pg.evaluate(() => {
    const F = (ITEM_KINDS.facets || []).filter(f => f.active !== false), by = n => F.find(f => f.field === n);
    const a = by('exam'), b = by('tier'); if (!a || !b) return { err: 'no exam or tier facet' };
    const mk = (n, ea, tb) => Array.from({ length: n }, (_, i) => ({ kind: 'question', id: 'Q' + i, name: 'Q' + i, exam: ea(i), tier: tb(i) }));
    const was = [a.sort_order, b.sort_order], run = (sa, sb, items) => { a.sort_order = sa; b.sort_order = sb; const f = nextFacet(items); return f ? f.field : ''; };
    const lop = mk(20, i => (i ? 'GCSE' : 'A-Level'), i => (i % 2 ? 'Higher' : 'Foundation')), lop2 = mk(20, i => (i % 2 ? 'GCSE' : 'A-Level'), i => (i ? 'Higher' : 'Foundation'));
    const even = mk(20, i => (i % 2 ? 'GCSE' : 'A-Level'), i => (i % 2 ? 'Higher' : 'Foundation'));
    const out = { tierFirst: run(1, 2, lop), examFirst: run(1, 2, lop2), tieA: run(1, 2, even), tieB: run(2, 1, even) };
    a.sort_order = was[0]; b.sort_order = was[1]; return out; });
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!(plant && plant.rank) }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (g.err) return [g.err];
  const out = [];
  if (g.tierFirst !== 'tier') out.push('exam typed first but splitting 1 from 19 was offered over tier splitting 10 and 10 (' + g.tierFirst + ')');
  if (g.examFirst !== 'exam') out.push('tier typed later and splitting 1 from 19, but exam splitting 10 and 10 was not offered first (' + g.examFirst + ')');
  if (g.tieA !== 'exam' || g.tieB !== 'tier') out.push('equal worth did not fall to the build order (' + g.tieA + ', ' + g.tieB + ')');
  return out;
}
module.exports = { fail: 'a Finder step is offered by a typed order, not by its worth', pass: 'each Finder step is the facet worth most per choice, ties by build order',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the typed step order back first', rank: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-rule: ' + x)); console.log('finder-rule: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
