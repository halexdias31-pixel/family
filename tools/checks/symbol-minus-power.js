/* @family. — tools/checks/symbol-minus-power.js A POWER WHOSE MINUS IS SYMBOL'S PRIVATE CODE IS READ (1 Jan: AQA 7408 June 2017 3A's scheme,
   "× 10−2" its raised word "\uf02d2", Symbol's minus left as U+F02D, so no power was found and the key was withheld as flattened maths):
   tools/lib/paper-maths.js inlinePowers reads a raised word of U+F02D (or U+0002) and figures as a minus and those figures. Made-up words
   "3.2 × 10" with "\uf02d2" raised after the 10. Planted: U+F02D not read. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const fs = require('fs'), path = require('path');
const WORDS = [{ t: '3.2', x0: 422, y0: 494.3, x1: 440, y1: 503.6 }, { t: '\u00d7', x0: 450.9, y0: 494.3, x1: 456.8, y1: 503.6 },
  { t: '10', x0: 459.6, y0: 494.3, x1: 470.7, y1: 503.6 }, { t: '\uf02d2', x0: 470.74, y0: 490.5, x1: 477.9, y1: 498.4 }, { t: 'and', x0: 480.6, y0: 494.3, x1: 497.4, y1: 503.6 }];
function faults(plant) {
  let M = require('../lib/paper-maths.js');
  if (plant) { const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'paper-maths.js'), 'utf8').replace('[\\u0002\\uf02d]\\d{1,3}', '\\u0002\\d{1,3}'), m = { exports: {} };
    new Function('module', 'exports', 'require', src)(m, m.exports, f => require(f.startsWith('.') ? path.join(__dirname, '..', 'lib', f) : f)); M = m.exports; }
  const f = M.inlinePowers(WORDS), out = [];
  if (!f.some(x => x.base === '10' && x.pow === '\u22122')) out.push('"10" with a raised "\\uf02d2" is not read as 10⁻²: ' + JSON.stringify(f));
  const rows = M.applyInline(['  3.2 \u00d7 10\u22122 and'], f);
  if (!/10\u27e6p:\u22122\u27e7/.test(rows[0])) out.push('the row is not marked 10⟦p:−2⟧: ' + rows[0]);
  return out;
}
module.exports = { fail: 'a power whose minus is Symbol\'s private code is read flat', pass: 'a power whose minus is Symbol\'s private code is read',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'U+F02D not read', p: 'plain' }] };
if (require.main === module) { const f = faults(); if (!faults('plain').length) f.push('plant not caught');
  f.forEach(x => console.error('symbol-minus-power: ' + x)); console.log('symbol-minus-power: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
