/* @family. — tools/checks/parts-total.js A PAPER'S MARKS COUNTED ONCE (owner, 9 Dec: one path per job; never a wrong score): the paper's
   total_marks and the guard against its printed total both come from tools/gen/paper-pdfs.js partsTotal; no second count of its parts' marks.
   Planted: a second count beside it; a count that lets a part with no marks make the total NaN. because: owner */
'use strict';
const path = require('path'), SECOND = /\.reduce\(\(t, g\) => t \+ \(?(?:g\.alt \? 0 : )?\+g\.marks/g; /* (an alternative question, `alt`, counted once: tools/checks/papers-pearson-parts.js) */
function run(read, tracked, plant) {
  const bad = [], src = plant && plant.src != null ? plant.src : read('tools/gen/paper-pdfs.js');
  if ((src.match(SECOND) || []).length !== 1) bad.push('tools/gen/paper-pdfs.js counts a paper\'s marks in more than one place (use partsTotal)');
  const P = plant && plant.partsTotal || require(path.join(__dirname, '..', 'gen', 'paper-pdfs.js')).partsTotal;
  if (P([{ marks: 2 }, { marks: '3' }, {}]) !== 5) bad.push('partsTotal does not count a paper\'s parts (2 + "3" + none should be 5)');
  return bad;
}
module.exports = { run,
  fail: 'a paper\'s marks are counted twice, or wrongly',
  pass: 'a paper\'s marks are counted once (partsTotal)',
  breaks: [
    { what: 'a second count', src: 'const partsTotal = got => got.reduce((t, g) => t + (+g.marks || 0), 0);\nconst x = got.reduce((t, g) => t + +g.marks, 0);' },
    { what: 'a part with no marks making NaN', partsTotal: got => got.reduce((t, g) => t + +g.marks, 0) }
  ] };
