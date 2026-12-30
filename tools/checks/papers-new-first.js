/* @family. — tools/checks/papers-new-first.js A PAPER NEVER MADE IS READ FIRST (30 Dec: every papers run spent its budget on ~4,600 held
   papers read again, the never-made ones after them, so OBMEP's papers, in the chain since it was added, were never read and none reached
   the site). tools/gen/paper-pdfs.js readOrder on a chain of three held papers and two new: the two new come first, each paper once, a paper
   not in the chain left out. Planted: the held first. because: should.now */
'use strict';
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), out = [];
  const order = plant === 'held' ? (h, ps, m) => h.concat(ps.filter(x => x.role === 'qp' && !m.has(x.paper_id)).map(x => x.paper_id)) : P.readOrder;
  const papers = ['P-A-1', 'P-A-2', 'P-A-3', 'P-OBMEP-N1-2506-1', 'P-OBMEP-N2-2506-1'].flatMap(id => [{ paper_id: id, role: 'qp' }, { paper_id: id, role: 'ms' }]);
  const got = order(['P-A-1', 'P-A-2', 'P-A-3', 'P-GONE-1'], papers, new Set(['P-A-1']));
  if (got.slice(0, 2).join() !== 'P-OBMEP-N1-2506-1,P-OBMEP-N2-2506-1') out.push('the never-made papers are not read first (' + got.slice(0, 2).join(', ') + ')');
  if (new Set(got).size !== got.length || got.length !== 5) out.push('each chain paper is not read once (' + got.join(', ') + ')');
  return out;
}
const PLANTS = ['held'];
module.exports = { fail: 'a never-made paper waits behind every held paper read again', pass: 'a paper never made is read first',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'the held read first', p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-new-first: ' + x)); console.log('papers-new-first: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
