/* @family. — tools/checks/power-minus.js A POWER'S MINUS IS READ (31 Dec: AQA 7357 June 2019 1 Q6, "f⁻¹(x)", its raised "−1" given by the
   words as U+0002 then 1, 2.4 points after the f: read f −1 (x), withheld as flattened maths). tools/lib/paper-maths.js inlinePowers, on
   made-up words, finds the power −1 on f. Planted breaks: the raw minus not read, and the gap held to 2 points. because: owner (a rule, checked) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(path.dirname(FILE), x) : x), console, __dirname: path.dirname(FILE), __filename: FILE, process }); return m.exports; }
const WORDS = [{ t: 'Find', x0: 107.7, x1: 128.9, y0: 270.4, y1: 280.6 }, { t: 'f', x0: 132.5, x1: 136.6, y0: 269.9, y1: 280.8 }, { t: '\u00021', x0: 138.95, x1: 150.5, y0: 267.7, y1: 276.5 }, { t: '(', x0: 151.0, x1: 154.7, y0: 270.4, y1: 280.6 }];
const ok = M => M.inlinePowers(WORDS.map(w => Object.assign({}, w))).some(f => f.base === 'f' && f.pow === '\u22121');
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = [];
  if (!ok(load(src))) out.push('f then a raised "−1" (its minus the raw U+0002, 2.4 points off) is not read as f⁻¹');
  const plants = { raw: [/\/\^\[\\u0002\\uf02d\]\\d\{1,3\}\$\/\.test\(w\.t\)/, 'false'], gap: [/\(\/\^\[\\u2212\\-\\u2013\]\/\.test\(p\.t\) \? 3 : 2\)/, '2'] };
  Object.keys(plants).forEach(n => { const p = src.replace(plants[n][0], plants[n][1]);
    if (p === src) out.push('planted "' + n + '" found nothing to break'); else if (ok(load(p))) out.push('planted "' + n + '" not caught'); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('power-minus: ' + x)); console.log('power-minus: ' + (o.length ? 'FAIL' : 'a power\'s minus read, raw or set off its base')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
