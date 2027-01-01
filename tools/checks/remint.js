/* @family. — tools/checks/remint.js A MACHINE PAPER WHOSE FIXED READ DIFFERS IS MADE AGAIN (live, 27 Dec: AQA 7677 minted under a misread, its
   question 2 holding 102 marks, then left so by "marks differ"). tools/gen/paper-pdfs.js remintable: a paper whose held rows are all minted by the
   machine, read with marks on every part, is retired and made again; a paper with any hand-typed row, or a read missing a part's marks, never.
   Planted: nothing made again. A rule of tools/ci.js. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const R = plant && plant.never ? () => false : plant && plant.stems ? (h, g, m) => !!(h.length && g.length && h.every(r => m(r.row_id)) && g.every(x => +x.marks > 0)) : P.remintable, out = [];
  const held = [{ row_id: 'Q-X-02' }, { row_id: 'Q-X-0212' }], mint = new Set(['Q-X-02', 'Q-X-0212']), got = [{ id: 'Q-X-02', marks: 12 }, { id: 'Q-X-03', marks: 5 }];
  if (!R(held, got, id => mint.has(id))) out.push('a machine paper whose read differs is not made again');
  if (R(held, got, id => id === 'Q-X-02')) out.push('a paper with a hand-typed row would be made again');
  if (R(held, [{ id: 'Q-X-02', marks: 12 }, { id: 'Q-X-03' }], id => mint.has(id))) out.push('a read missing a part\'s marks would be made again');
  /* a part printed over its own parts, with no marks (their stem, as mint drops it), does not hold the paper back (OCR J249 June 2024 4, 1 Jan) */
  if (!R(held, [{ id: 'Q-X-17c', place: '17c', marks: 0 }, { id: 'Q-X-17ci', place: '17ci', marks: 2 }, { id: 'Q-X-17cii', place: '17cii', marks: 3 }], id => mint.has(id))) out.push('a read whose only parts without marks are stems over their parts is not made again');
  /* and its retired cards pass the Ledger's door (papers run, 27 Dec: a document's card sent with words was refused, the whole pack with it) */
  const B = require('../lib/backend-vm.js').load({ at: true });
  const rows = (plant && plant.words ? cs => cs.map(c => ({ id: c.row_id, html: '<p>Retired.</p>', card: JSON.stringify(Object.assign({}, c, { active: 'False' })) })) : P.retireRows)([
    { row_id: 'Q-AQA-7677-2206-1-02', paper_id: 'P-AQA-7677-2206-1', kind: 'question', marks: '12' }, { row_id: 'D-P-AQA-7677-2206-1', paper_id: 'P-AQA-7677-2206-1', kind: 'document' }]);
  if (!rows.every(r => B.$('libMachineRowOk_(' + JSON.stringify(r) + ')') === true)) out.push('a retired card is refused by the Ledger\'s door');
  /* and a retired paper whose shared starts stayed active is made again, not left between held and made (walk, 28 Dec: 7677 2206-1 off the site) */
  const pid = 'P-AQA-7677-2206-1', mf = plant && plant.starts ? (a, c, sc) => P.mintFrom(a.map(r => (r.kind === 'preamble' ? Object.assign({}, r, { kind: 'question' }) : r)), c, sc) : P.mintFrom;
  const M = mf([{ row_id: 'Q-AQA-7677-2206-1-02', paper_id: pid, kind: 'preamble', active: 'True' }, { row_id: 'Q-AQA-7677-2206-1-021', paper_id: pid, kind: 'question', active: 'False' }, { row_id: 'D-' + pid, paper_id: pid, kind: 'document', active: 'False' }], null, null);
  if (M.papers.has(pid)) out.push('a retired paper held by a shared start alone is never made again');
  return out;
}
module.exports = { run, breaks: [{ what: 'nothing made again', never: true }, { what: 'a stem taken as a part without marks', stems: true }, { what: 'a document card sent with words', words: true }, { what: 'a shared start holding its paper', starts: true }], fail: 'a machine paper stays misread', pass: 'a machine paper whose fixed read differs is made again' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('remint: ' + x)); console.log('remint: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
