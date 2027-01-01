/* @family. — tools/checks/bracket-squeezed.js TWO TALL-BRACKET SHAPES READ (AQA 7367 June 2025 2): Q1's second column vector, its middle
   row squeezed four columns left of its top ("⎡c ⎤ / and ⎢ ⎥ / ⎣ 1⎦"), read as the i-th middle piece on a row with as many as the top row;
   and Q10b's set in tall braces, its middle ending on a relation, "{k : k ≥ −8/5}". tools/lib/paper-maths.js vectors, on the real rows.
   Planted: the squeezed middle not looked for; the relation not allowed. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const VEC = ['                    \uf8eea \uf8f9      \uf8eec \uf8f9', '1    The vectors \uf8ef \uf8fa and \uf8ef \uf8fa are perpendicular.', '                 \uf8f0b \uf8fb    \uf8f0 1\uf8fb'];
const SET = ['                                                             \uf8f1         8\uf8fc', '10 (b)   Without using calculus, show that the range of f is \uf8f2k : k \u2265 \u2212 \uf8fd', '                                                             \uf8f3         5\uf8fe'];
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
function bad(M) { const o = [], v = M.vectors(VEC.slice(), []).join('\n'), s = M.vectors(SET.slice(), []).join('\n');
  if (!/\u27e6m:c\u241f1\u27e7/.test(v) || /[\uf8eb-\uf8fe]/.test(v)) o.push('Q1\'s squeezed vector (c, 1) is not read: ' + JSON.stringify(v));
  if (!/\{k : k \u2265 \u2212\u27e6f:8\u241f5\u27e7\}/.test(s) || /[\uf8eb-\uf8fe]/.test(s)) o.push('Q10b\'s set {k : k ≥ −8/5} is not read: ' + JSON.stringify(s));
  return o; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src));
  [['near >= 0 ? near : nth(k)', 'near'], ['|| REL_MID.test(entries[1]))', ')']].forEach(([a, b]) => { const p = src.replace(a, b);
    if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed: ' + a); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-squeezed: ' + x)); console.log('bracket-squeezed: ' + (o.length ? 'FAIL' : 'a squeezed column vector and a set in tall braces read')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
