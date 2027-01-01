/* @family. — tools/checks/bracket-squeezed-fraction.js A FRACTION IN A BRACKET TWO ROWS TALL IS READ (1 Jan: Pearson 1MA1 Nov 2018 1H Q14a,
   "⎛ 16 ⎞ / ⎜⎝ ⎟⎠ / 81" with its power read raised beside it, withheld as flattened maths): tools/lib/paper-maths.js squeezedFractions writes
   "(16/81)" and its power after it, on the real rows. Planted: the rule removed. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const ROWS = ['                                  \u239b 16 \u239e\u27e6q:3\u241f4\u27e7', '14 (a) Work out the value of      \u239c\u239d \u239f\u23a0', '                                    81'];
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
const bad = M => { const t = M.page(ROWS.join('\n')); return /value of +\(\u27e6f:16\u241f81\u27e7\)\u27e6q:3\u241f4\u27e7/.test(t) && !/[\u239b-\u23ad]/.test(t) ? [] : ['the fraction in a squeezed bracket is not read: ' + JSON.stringify(t)]; };
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src)), a = 'emptyBoxes(squeezedFractions(rows.map(leftovers)))', p = src.replace(a, 'emptyBoxes(rows.map(leftovers))');
  if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-squeezed-fraction: ' + x)); console.log('bracket-squeezed-fraction: ' + (o.length ? 'FAIL' : 'a fraction in a squeezed bracket read, its power after it')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
