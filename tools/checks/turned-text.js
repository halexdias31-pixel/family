/* @family. — tools/checks/turned-text.js A TURNED TABLE'S SUBSCRIPTS AND POWERS ARE READ (1 Jan: Pearson 1MA1 SAM 1H's scheme, its tables set a
   quarter turn on portrait pages, "x₁ =" and "8y²" read "x1 =", "8y2": the keys withheld as flattened maths). tools/lib/paper-maths.js
   uprightParts turns such words upright, so inlineSubs and inlinePowers find them as on an upright page, and gives an upright page's words
   alone. Made-up words, a line read bottom to top: "value of x1 = 1". Planted: the words never turned. because: owner (nothing hand-typed) */
'use strict';
const fs = require('fs'), path = require('path');
/* a turned line: each word's box across the line's height (12 points), its letters down the page, read upwards */
const W = (t, y1, h, dx, g) => ({ t, x0: 100 + (dx || 0), x1: 100 + (dx || 0) + (h || 12), y0: y1 - t.length * (g || 5.5), y1 });
const WORDS = [W('value', 400), W('of', 368), W('x', 350), W('1', 344, 7, 6, 3.6), W('=', 335), W('than', 320), W('more', 290), W('this', 260), W('with', 230), W('then', 200)];
function faults(plant) {
  const M = require('../lib/paper-maths.js'), parts = plant ? [WORDS] : M.uprightParts(WORDS), out = [];
  const subs = [].concat(...parts.map(ws => M.inlineSubs(ws)));
  if (!subs.some(f => f.base === 'x' && f.sub.join('') === '1')) out.push('a turned "x" with its lowered "1" is not read as x₁: ' + JSON.stringify(subs));
  const flat = WORDS.map(w => ({ t: w.t, x0: w.y0, x1: w.y1, y0: 100, y1: 112 })), fp = M.uprightParts(flat);
  if (fp.length !== 1 || fp[0] !== flat) out.push('an upright page\'s words are not given alone');
  return out;
}
module.exports = { fail: 'a table set turned loses its subscripts and powers', pass: 'a turned table\'s subscripts and powers are read',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the words never turned', p: 'never' }] };
if (require.main === module) { const f = faults(); if (!faults('never').length) f.push('plant not caught');
  f.forEach(x => console.error('turned-text: ' + x)); console.log('turned-text: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
