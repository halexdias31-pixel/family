/* @family. — tools/checks/bracket-gap.js A TALL BRACKET PARTED BY MARGIN NOTES IS READ WHOLE (1 Jan: Pearson 1MA1 Nov 2019 2F Q30's two
   column vectors, their tops eight rows of "DO NOT WRITE IN THIS AREA" and blanks above their middles, withheld as flattened maths):
   tools/lib/paper-maths.js closeGaps drops the rows between, so the vector rule reads "a = (5, 2)". Planted: the rule removed. because: owner */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const ROWS = ['30 Here are two column vectors.', '', '      \uf8eb 5\uf8f6          \uf8eb 3\uf8f6', 'DO NOT WRITE IN THIS AREA', '', '', '           DO NOT WRITE IN THIS AREA', '', '', '', '',
  '  a = \uf8ec \uf8f7       b = \uf8ec \uf8f7', '      \uf8ed 2\uf8f8          \uf8ed \u22121\uf8f8'].join('\n');
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
const bad = M => { const t = M.layout(ROWS); return /a = \u27e6v:5\u241f2\u27e7/.test(t) && /b = \u27e6v:3\u241f\u22121\u27e7/.test(t) ? [] : ['the vectors parted by margin notes are not read: ' + JSON.stringify(t)]; };
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src)), a = 'vectors(closeGaps(rows),', p = src.replace(a, 'vectors(rows,');
  if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-gap: ' + x)); console.log('bracket-gap: ' + (o.length ? 'FAIL' : 'a tall bracket parted by margin notes read whole')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
