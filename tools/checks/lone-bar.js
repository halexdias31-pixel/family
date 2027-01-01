/* @family. — tools/checks/lone-bar.js A BRACKET'S MIDDLE PIECE ALONE IS A BAR (1 Jan: Pearson 1MA1 Nov 2020 1H's stem-and-leaf "Key: 15 ⎜ 8",
   1ST0 June 2024 2H's "P(A ⎜B)", withheld as flattened maths): a middle piece with no bracket piece within three rows, nor its pair on its row,
   is "|"; a tall bracket's middle (a top two rows away, 9FM0 Nov 2020 3A; doubled, AQA 7408 June 2024 1) is left to the bracket rules.
   tools/lib/paper-maths.js loneBars, on the real rows. Planted: the rule removed. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const KEY = '\nKey: 15 \uf8ec 8 represents 158 cm\n', GIVEN = '\n   (b) Find P(A \uf8ecB).\n';
const TALL = ['  \uf8eb                 \uf8f6', '', 'f(x) dx = K \uf8ec arctan 3 + \u03c0 \uf8f7', '', '  \uf8ed                 \uf8f8'].join('\n');
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
function bad(M) { const o = [], k = M.layout(KEY), g = M.layout(GIVEN), t = M.layout(TALL);
  if (!/15 \| 8/.test(k)) o.push('the stem-and-leaf key is not read as a bar: ' + JSON.stringify(k));
  if (!/P\(A \|B\)/.test(g)) o.push('P(A|B) is not read as a bar: ' + JSON.stringify(g));
  if (/\|/.test(t)) o.push('a tall bracket\'s middle is read as a bar: ' + JSON.stringify(t));
  return o; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src)), a = 'return loneBars(emptyBoxes(squeezedFractions(rows.map(leftovers))))', p = src.replace(a, 'return emptyBoxes(squeezedFractions(rows.map(leftovers)))');
  if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('lone-bar: ' + x)); console.log('lone-bar: ' + (o.length ? 'FAIL' : 'a lone middle piece read as a bar, a tall bracket left')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
