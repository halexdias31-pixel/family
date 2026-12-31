/* @family. — tools/checks/qp-stopped-numbers.js A QUESTION PAPER THAT ENDS ITS NUMBERS WITH A FULL STOP IS READ (Pearson 9MA0 June 2024
   Papers 1, 2 and 31: "1.\t\tg(x) = ...", "2. (a) Find", "6." alone beside its figure, read as no parts at all, so their rows' keys never
   attached: question-health no-key): tools/gen/paper-pdfs.js parts reads "N." as question N where the paper's question 1 is so printed;
   a numbered list inside a paper of bare numbers ("1 Work out", then "3. add") stays words. Planted: the stop never read; every stop read. */
'use strict';
const P = require('../gen/paper-pdfs.js');
const STOPPED = ['1.\t\tGiven that (x - 3) is a factor of g(x), find the value of k.', '                         (3)', '2. (a) Find the first four terms', '                         (3)',
  '   (b) Explain why the expansion is not valid', '                         (1)', '3.', '      The curve C has equation y = f(x)', '                         (2)'].join('\n');
const BARE = ['1 Work out 3 + 4', '                         (1)', '2 Follow these steps:', '3. add the numbers', '                         (2)'].join('\n');
const ids = r => r.map(x => x.id.replace(/^.*-/, '')).join(' ');
function run(text, tracked, plant) {
  const f = plant && plant.never ? (t, p) => P.parts(t.replace(/^(\s{0,3}\d{1,2})\./gm, '$1x'), p) : plant && plant.always ? (t, p) => P.parts(t.replace(/^(\s{0,3}\d{1,2})\.\s*/gm, '$1  '), p) : P.parts, out = [];
  const a = ids(f(STOPPED, 'P-9MA0-2406-P1')), b = ids(f(BARE, 'P-1MA1-2406-1H'));
  if (a !== '1 2a 2b 3') out.push('a paper of stopped numbers read as "' + a + '", not "1 2a 2b 3"');
  if (b !== '1 2') out.push('a numbered list in a paper of bare numbers read as "' + b + '", not "1 2"');
  return out;
}
module.exports = { run, breaks: [{ what: 'the stop never read', never: true }, { what: 'every stop read', always: true }], fail: 'a question paper\'s "N." numbers are not read, or a numbered list is read as questions', pass: 'a paper\'s stopped numbers are its questions' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('qp-stopped-numbers: ' + x)); console.log('qp-stopped-numbers: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
