/* @family. — tools/checks/power-minus-word.js A POWER'S MINUS SET AS A WORD OF ITS OWN IS READ WITH ITS FIGURES (1 Jan: Pearson 1MA1 Nov 2019
   2F's scheme "4.56 × 10 −2", AQA 7405's "mol dm −3", OCR's "12 ms −1": the "−" and the figures two words of the symbol font, so no word was a
   power and every one read flattened): tools/lib/paper-maths.js inlinePowers joins a lone minus to the figures touching it, never to figures a
   point runs on from ("200e −0.08t"). Planted: the join removed. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
const W = (t, x0, x1, y0, y1) => ({ t, x0, x1, y0, y1 });
/* the words as pdftotext -bbox gives them for "4.56 × 10 −2" and for "200e −0.08t" */
const TEN = [W('4.56', 130.1, 149.5, 256.97, 266.64), W('\u00d7', 150.8, 156.9, 253.5, 266.63), W('10', 157.4, 168.47, 256.97, 266.64), W('\u2212', 168.86, 172.7, 252.62, 260.98), W('2', 172.71, 176.21, 254.83, 260.98)];
const E = [W('200e', 100, 120, 256.97, 266.64), W('\u2212', 120.4, 124.2, 252.62, 260.98), W('0', 124.21, 127.7, 254.83, 260.98), W('.08t', 127.71, 136, 254.83, 260.98)];
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE }); return m.exports; }
function bad(M) { const o = [], t = M.inlinePowers(TEN), e = M.inlinePowers(E);
  if (!t.some(f => f.base === '10' && f.pow === '\u22122')) o.push('"10 −2" with its minus a word of its own is not a power: ' + JSON.stringify(t));
  if (e.some(f => f.pow === '\u22120')) o.push('"200e −0.08t" is read as a power of −0: ' + JSON.stringify(e));
  return o; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src)), a = 'if (m && !runsOn && ', p = src.replace(a, 'if (false && m && !runsOn && ');
  if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed');
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('power-minus-word: ' + x)); console.log('power-minus-word: ' + (o.length ? 'FAIL' : 'a power\'s minus set as its own word read with its figures')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
