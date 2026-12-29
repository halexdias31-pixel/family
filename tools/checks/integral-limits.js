/* @family. — tools/checks/integral-limits.js AN INTEGRAL KEEPS ITS LIMITS (29 Dec: Pearson 9MA0 June 2023 P2 10b printed "1" over "∫ f(x) dx = 21"
   over "−3"; the upper limit was read as a page number and dropped, the lower one left as a line of its own). tools/lib/paper-maths.js
   limits sets a short figure or letter alone just above and just below the sign, at its column, as the sign's limits, and the page pass runs
   it. Made-up rows. Planted: the rule not run; a lone number above with nothing below taken as a limit. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..');
const load = (rel, src) => { const file = path.join(ROOT, rel), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
const ROWS = ['   (b) Hence find k for which', '                      4', '', '                  \u222b g ( x) dx = 15', '                      \u22122', ''];
const LONE = ['   (c) Page', '                      7', '', '                  \u222b h ( x) dx', '', '   Next part words here'];
function faults(read, plant) {
  let src = read('tools/lib/paper-maths.js');
  if (plant === 'off') src = src.replace('  rows = limits(rows);\n', '');
  if (plant === 'one') src = src.replace('if (!up || !down) continue;', 'if (!up) continue;').replace("mark('d', [down.t])", "(down ? mark('d', [down.t]) : '')").replace("rows[kd] = '';", "if (down) rows[kd] = '';");
  let M; try { M = load('tools/lib/paper-maths.js', src); } catch (e) { return ['tools/lib/paper-maths.js would not load: ' + e.message]; }
  const out = [], got = M.page(ROWS.join('\n')), want = '\u222b\u27e6d:\u22122\u27e7\u27e6p:4\u27e7 g ( x) dx = 15';
  if (got.indexOf(want) < 0) out.push('the integral read ' + JSON.stringify(got.split('\n').map(r => r.trim()).filter(Boolean)) + ', not with its limits');
  if (/\u27e6/.test(M.page(LONE.join('\n')))) out.push('a lone number above an integral with nothing below taken as its limit');
  let pp = read('tools/gen/paper-pdfs.js'); if (plant === 'kept') pp = pp.replace('unbidi(lim(unmarked(', 'unbidi((unmarked(');
  if (!/unbidi\(lim\(unmarked\(/.test(pp)) out.push('a paper\'s kept text is not given its integrals\' limits (tools/gen/paper-pdfs.js pdfText)');
  return out;
}
module.exports = { fail: 'an integral lost its limits', pass: 'an integral printed with its limits above and below keeps them',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the limits rule not run', p: 'off' }, { what: 'a lone number taken as a limit', p: 'one' }, { what: 'a kept text not given its limits', p: 'kept' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read);
  f.forEach(x => console.error('integral-limits: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  missed.forEach(w => console.error('integral-limits: a planted break was not caught: ' + w));
  console.log('integral-limits: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass + '; ' + module.exports.breaks.length + ' planted breaks caught')); process.exit(f.length || missed.length ? 1 : 0); }
