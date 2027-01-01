/* @family. — tools/checks/empty-box.js AN EMPTY TALL BRACKET IS AN ANSWER BOX (1 Jan: AQA 8300's column-vector answer box, "Answer ⎛ ⎞ /
   ⎜ ⎟ / ⎝ ⎠", withheld as flattened maths): a top, middle and bottom each enclosing nothing lose their pieces; a bracket holding anything keeps
   them (9FM0 Nov 2020 3A, its middle a whole line). tools/lib/paper-maths.js emptyBoxes, on the real rows. Planted: the rule removed.
   because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const BOX = ['                   \uf8eb        \uf8f6', 'Answer       \uf8ec        \uf8f7', '                   \uf8ed        \uf8f8'].join('\n');
const FULL = ['  \uf8eb                 \uf8f6', '', 'f(x) dx = K \uf8ec arctan 3 + \u03c0 \uf8f7', '', '  \uf8ed                 \uf8f8'].join('\n');
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
function bad(M) { const o = [], b = M.layout(BOX), f = M.layout(FULL), P = M.PIECE_ANY;
  if (P.test(b) || !/Answer/.test(b)) o.push('an empty answer box keeps its pieces: ' + JSON.stringify(b));
  if (!P.test(f) && !/\(/.test(f)) o.push('a bracket holding a line lost its pieces: ' + JSON.stringify(f));
  return o; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src)), a = 'loneBars(emptyBoxes(squeezedFractions(rows.map(leftovers))))', p = src.replace(a, 'loneBars(squeezedFractions(rows.map(leftovers)))');
  if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('empty-box: ' + x)); console.log('empty-box: ' + (o.length ? 'FAIL' : 'an empty answer box loses its pieces, a full bracket keeps them')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
