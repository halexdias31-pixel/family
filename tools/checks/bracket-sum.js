/* @family. — tools/checks/bracket-sum.js A SUM ENDING ON A FRACTION IN TALL BRACKETS IS READ AS ONE (31 Dec: AQA 8300 June 2024 2H Q19a,
   "2x²(6 − 5/x)" set in Symbol's bracket pieces over three rows, was left as pieces and withheld as flattened maths). tools/lib/paper-maths.js
   vectors reads three made-up rows as "(6 − 5/x)", no private-use piece left. Planted breaks: the rule's own test (the middle a term and a sign)
   loosened away, and a bar that names another fraction. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const ROWS = ['          \uf8eb  5\uf8f6', '  2x2     \uf8ec6 \u2212 \uf8f7 simplifies', '          \uf8ed  x\uf8f8'];
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
function bad(M, bars) { const out = M.vectors(ROWS.slice(), bars).join('\n');
  return /[\uf8eb-\uf8f8]/.test(out) || !/\(6 \u2212 \u27e6f:5\u241fx\u27e7\)/.test(out); }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), M = load(src), out = [];
  if (bad(M, [{ n: '5', d: 'x' }])) out.push('"2x²(6 − 5/x)" in bracket pieces is not read as one bracket: ' + JSON.stringify(M.vectors(ROWS.slice(), [{ n: '5', d: 'x' }])));
  /* planted: the rule gone, and a bar naming another fraction: each must leave the pieces */
  const plant = src.replace(/entries\.length === 3 && term\(entries\[0\]\)/, 'false && term(entries[0])');
  if (plant === src) out.push('the planted break found no rule to remove');
  else if (!bad(load(plant), [{ n: '5', d: 'x' }])) out.push('the check passes with the rule removed');
  if (!bad(M, [{ n: '7', d: 'y' }])) out.push('a bracket is read as a fraction no bar draws');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-sum: ' + x)); console.log('bracket-sum: ' + (o.length ? 'FAIL' : 'a sum ending on a fraction in tall brackets read as one')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
