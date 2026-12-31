/* @family. — tools/checks/stem-held-empty.js A HELD SHARED START WITH NOTHING IN IT GOES (paper walk, 31 Dec: STA KS2 2018 Paper 2's
   "S-Q-…-5" and Paper 3's 7 and 15, OCR J247 Nov 2020's 19c, starts held from before the machine read papers, no words or figure of their own,
   their words read onto the first part: an empty card above the parts): tools/gen/paper-pdfs.js heldEmptyStems names each held start with no
   words (lib_has), figure or diagram that the reader sent no start for, and the read retires it (retireRows). A start with words, a figure, or
   one the reader read, stays. Planted: the retirement dropped. because: owner */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const out = [], all = [{ row_id: 'S-Q-X-5', paper_id: 'P-X', kind: 'preamble', active: 'True' }, { row_id: 'S-Q-X-7', paper_id: 'P-X', kind: 'preamble', active: 'True', lib_has: 'html' },
    { row_id: 'S-Q-X-8', paper_id: 'P-X', kind: 'preamble', active: 'True', figure: 'hexagons' }, { row_id: 'S-Q-X-9', paper_id: 'P-X', kind: 'preamble', active: 'True' },
    { row_id: 'S-Q-Y-5', paper_id: 'P-Y', kind: 'preamble', active: 'True' }, { row_id: 'Q-X-5a', paper_id: 'P-X', kind: 'question', active: 'True' }];
  const got = P.heldEmptyStems(all, 'P-X', new Set(['S-Q-X-9'])).map(r => r.row_id).join(' ');
  if (got !== 'S-Q-X-5') out.push('the held starts retired are "' + got + '", not "S-Q-X-5"');
  let src = (read || (f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8')))('tools/gen/paper-pdfs.js');
  if (plant) src = src.replace('retireRows(heldEmptyStems(all, pid, sent))', 'retireRows([])');
  if (!/retireRows\(heldEmptyStems\(all, pid, sent\)\)\.forEach\(w => \{ paperOf\.set\(w\.id, pid\); made_rows\.push\(w\); \}\)/.test(src)) out.push('the read does not retire a held start with nothing in it');
  return out;
}
module.exports = { run, breaks: [{ what: 'the retirement dropped', p: 'none' }], fail: 'a held shared start with nothing in it still shows', pass: 'a held shared start with no words or figure, read by no start, is retired' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('stem-held-empty: ' + x)); console.log('stem-held-empty: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
