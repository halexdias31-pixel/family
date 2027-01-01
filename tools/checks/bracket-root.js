/* @family. — tools/checks/bracket-root.js NO BRACKET REBUILT OVER A DRAWN ROOT (31 Dec: AQA 7367 June 2025 2 Q13's M = [[1, −√3], [√3, 1]], its
   roots drawn as strokes the text does not hold: any rebuild that reads only the figures would publish −3 for −√3). tools/lib/paper-maths.js,
   both rebuild paths: vectors() leaves a bracket whose rows hold a drawn root not yet read, pieces and all (so the question stays withheld),
   and rebuilds the same bracket with no root; fontFix's named-pieces reader refuses a bracket whose box holds a drawn root. Planted: each
   refusal taken out. because: owner (never a wrong question) */
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
function load(src) { const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(src, FILE); return m.exports; }
const ROWS = ['     \uf8ee 1   4\uf8f9', 'M =  \uf8ef      \uf8fa', '     \uf8f0 3   1\uf8fb'];
const D = { rowAt: y => y / 10, roots: [{ y: 20, done: false, x0: 0, x1: 999, y0: 0 }] };
const kept = M => /\uf8ee/.test(M.vectors(ROWS.slice(), [], D).join('\n'));
const built = M => /\u27e6x:/.test(M.vectors(ROWS.slice(), [], null).join('\n'));
const PLANTS = { vectors: [/if \(d && d\.rowAt && \(d\.roots \|\| \[\]\)\.some\(/, 'if (false && d && d.rowAt && (d.roots || []).some('], named: [/if \(rts\.some\(/, 'if (false && rts.some('] };
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), M = load(src), out = [];
  if (!kept(M)) out.push('a bracket over a drawn root is rebuilt from its figures alone');
  if (!built(M)) out.push('a bracket with no root is no longer rebuilt');
  if (!PLANTS.named[0].test(src)) out.push('the named-pieces reader lost its refusal of a bracket over a drawn root');
  Object.keys(PLANTS).forEach(n => { const p = src.replace(PLANTS[n][0], PLANTS[n][1]); if (p === src) return out.push('planted "' + n + '" found nothing');
    if (n === 'vectors' && kept(load(p))) out.push('planted "vectors" not caught');
    if (n === 'named' && PLANTS.named[0].test(p)) out.push('planted "named" not caught'); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-root: ' + x)); console.log('bracket-root: ' + (o.length ? 'FAIL' : 'no bracket rebuilt over a drawn root')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
