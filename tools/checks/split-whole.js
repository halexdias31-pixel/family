/* @family. — tools/checks/split-whole.js A PART PRINTED WHOLE WHERE ITS HELD ROWS WERE A HAND SPLIT IS MADE (STA KS2 2024 Paper 3: "10a" and "10b"
   held where the paper prints 10 whole; judge retired them, but no row of 10 was made, so 10a stayed held with no key): tools/gen/paper-pdfs.js
   newPrinted gives the printed part its row once every held row of its question is retired, and only then. Planted: none retired. A rule of tools/ci.js. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const out = [], held = [{ row_id: 'Q-X-9', question: '9' }, { row_id: 'Q-X-10a', question: '10', part: 'a' }, { row_id: 'Q-X-10b', question: '10', part: 'b' }, { row_id: 'Q-X-11', question: '11' }];
  const g = (pl, m) => ({ id: 'Q-X-' + pl, place: pl, words: 'Write the missing numbers.', marks: m, answer: '4, 8' });
  const got = [g('9', 1), g('10', 2), g('11', 1)];
  const gone = plant && plant.none ? [] : P.judge(held, got, false).retire;
  const made = P.newPrinted('P-X', held, got, new Set(held.map(r => r.row_id)), gone).map(c => c.row_id);
  if (made.join() !== 'Q-X-10') out.push('a part printed whole over a retired hand split made as ' + JSON.stringify(made));
  /* one split row still matched (10a printed, 10b a hand split under it) makes no second row of 10 */
  const half = P.newPrinted('P-X', held, [g('9', 1), g('10a', 2), g('11', 1)], new Set(), ['Q-X-10b']).map(c => c.row_id);
  if (half.length) out.push('a question still held by a matched row gets a whole row too: ' + half.join());
  return out;
}
module.exports = { run, breaks: [{ what: 'none retired', none: true }], fail: 'a hand split over a part printed whole stays held, keyless', pass: 'a part printed whole over a hand split is made, its split retired' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('split-whole: ' + x)); console.log('split-whole: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
