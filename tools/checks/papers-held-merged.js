/* @family. — tools/checks/papers-held-merged.js A READ OF HELD PAPERS STOPS WHERE THEIR ROWS ARE NOT MERGED (31 Dec: the Ledger's cards
   fetched but tools/machine-cards.js not run, every held paper was read as a new one and 13 of a 59-paper sample were left whole, no row
   read, said only as "left, new paper"). tools/gen/paper-pdfs.js unmerged on made-up rows: the machine's papers mostly missing from the file
   is said; all held, or a few new, is not. Planted: nothing said; everything said. because: should.now */
'use strict';
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), un = plant === 'quiet' ? () => '' : plant === 'loud' ? () => 'x' : P.unmerged, out = [];
  const cards = ['P-A-1', 'P-A-2', 'P-A-3', 'P-A-4'].map(p => ({ paper_id: p, row_id: 'D-' + p }));
  const all = cards.map(c => ({ paper_id: c.paper_id, row_id: c.row_id }));
  if (!un([{ paper_id: 'P-A-1' }], cards)) out.push('3 of 4 machine papers missing from data/questions.json is not said');
  if (un(all, cards)) out.push('every machine paper held is said to be unmerged');
  if (un(all.slice(0, 3), cards)) out.push('one new paper of four is said to be unmerged');
  return out;
}
const PLANTS = ['quiet', 'loud'];
module.exports = { fail: 'held papers read as new where their rows are not merged', pass: 'a read whose held rows are not merged stops, said',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-held-merged: ' + x)); console.log('papers-held-merged: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
