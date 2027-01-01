/* @family. — tools/checks/walk-vanished.js A PAPER LEAVING THE WALK IS GIVEN ITS REASON, OR NAMED VANISHED (tools/walk-vanished.js, run by
   paper-walk.yml after the join, the last walk's `walked` kept for it). Planted: every paper given a reason; the walk's own hiding not read.
   because: should.safe */
'use strict';
const V = require('../walk-vanished.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let explain = V.explain;
  if (p === 'all') explain = (a, b) => Object.fromEntries(a.filter(x => b.indexOf(x) < 0).map(x => [x, 'withheld']));
  if (p === 'hid') explain = (a, b, r, s, w) => V.explain(a, b, r, s, w, {});
  const rows = [{ row_id: 'Q-A-1', paper_id: 'P-A', kind: 'question', lib_has: 'html' }, { row_id: 'Q-B-1', paper_id: 'P-B', kind: 'question', lib_has: 'html' },
    { row_id: 'Q-C-1', paper_id: 'P-C', kind: 'question', lib_has: 'html' }, { row_id: 'Q-E-1', paper_id: 'P-E', kind: 'question', lib_has: 'html' }];
  const r = explain(['P-A', 'P-B', 'P-C', 'P-D', 'P-E', 'P-F'], ['P-F'], rows, { 'Q-A-1': 'broken', 'Q-C-1': 'broken' }, { 'lost: ~pic': ['Q-A-1'] }, { 'P-E': { classes: ['no-scheme'] } });
  if (!/^withheld: lost$/.test(r['P-A'] || '')) out.push('a withheld paper is not given its cause: ' + r['P-A']);
  if (r['P-B'] !== '') out.push('a paper still offered but not walked is not named');
  if (r['P-C'] !== '') out.push('a paper withheld with no cause is given one');
  if (r['P-D'] !== '') out.push('a paper gone from the library is not named vanished');
  if (!/^hidden by the walk/.test(r['P-E'] || '')) out.push('a paper the walk hid is not said so');
  if ('P-F' in r) out.push('a paper still walked is counted as gone');
  return out;
}
module.exports = { run, fail: 'a paper can leave the walk with no reason named', pass: 'every paper leaving the walk has its reason, or is named vanished',
  breaks: [{ what: 'every paper given a reason', p: 'all' }, { what: 'the walk\'s own hiding not read', p: 'hid' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('walk-vanished: ' + x));
  miss.forEach(b => console.error('walk-vanished: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('walk-vanished: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
