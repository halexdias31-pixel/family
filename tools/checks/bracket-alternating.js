/* @family. — tools/checks/bracket-alternating.js AN ALTERNATING SUM OF FRACTIONS IN TALL BRACKETS IS READ AS ONE (AQA 8300 Nov 2018 2H
   Q11, "4(1 − 22/57 + 22/85 − 22/105 + 22/117 − 22/242)", left as bracket pieces, its middle row's right piece set on the bottom row beside
   the bottom's own): tools/lib/paper-maths.js vectors, on the real rows. Planted: the middle's moved right piece not looked for; the
   alternating rule gone. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const ROWS = ['                          \uf8eb    22 22   22   22   22 \uf8f6', '                        4 \uf8ec1 \u2212   +   \u2212    +    \u2212', '                          \uf8ed    57 85 105 117 242 \uf8f7\uf8f8'];
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
const WANT = '(1 \u2212 \u27e6f:22\u241f57\u27e7 + \u27e6f:22\u241f85\u27e7 \u2212 \u27e6f:22\u241f105\u27e7 + \u27e6f:22\u241f117\u27e7 \u2212 \u27e6f:22\u241f242\u27e7)';
function bad(M) { const o = M.vectors(ROWS.slice(), []).join('\n'); return o.indexOf(WANT) < 0 || /[\uf8eb-\uf8fe]/.test(o) ? o : ''; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = [], b = bad(load(src));
  if (b) out.push('8300 Nov 2018 2H Q11\'s sum is not read as one bracket: ' + JSON.stringify(b));
  [['rows[b][bRight - 1] === R[1]', 'false'], ["if (L[0] === '\\uf8eb' && signs.length >= 2", "if (false && signs.length >= 2"]].forEach(([a, z]) => { const p = src.replace(a, z);
    if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p))) out.push('the check passes with the rule removed: ' + a); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-alternating: ' + x)); console.log('bracket-alternating: ' + (o.length ? 'FAIL' : 'an alternating sum of fractions in tall brackets read as one')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
