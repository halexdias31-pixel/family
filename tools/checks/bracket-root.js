/* @family. — tools/checks/bracket-root.js NO BRACKET REBUILT OVER A DRAWN ROOT (31 Dec: AQA 7367 June 2025 2 Q13's M = [[1, −√3], [√3, 1]], its
   roots drawn as strokes the text does not hold: any rebuild that reads only the figures would publish −3 for −√3). tools/lib/paper-maths.js,
   both rebuild paths: vectors() writes each drawn root inside a bracket where it stands first (7367 Q13 read [[1, −√3], [√3, 1]], the middle
   piece set beside the bottom one cleared too), and leaves a bracket whose root it cannot place, pieces and all (so the question stays withheld); it rebuilds the same bracket with no root; fontFix's named-pieces reader refuses a bracket whose box holds a drawn root. Planted: each
   refusal taken out. because: owner (never a wrong question) */
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const FILE = path.join(__dirname, '..', 'lib', 'paper-maths.js');
function load(src) { const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(src, FILE); return m.exports; }
const ROWS = ['     \uf8ee 1   4\uf8f9', 'M =  \uf8ef      \uf8fa', '     \uf8f0 3   1\uf8fb'];
const D = () => ({ rowAt: y => y / 10, roots: [{ y: 20, done: false, x0: 0, x1: 999, y0: 0 }] });
/* AQA 7367 June 2025 2 Q13 as the reader's own rows hold it (its page's layout, dumped 1 Jan): the middle row's pair set three columns left
   of the top and bottom pieces, the bottom row's middle piece after its bottom one; its roots where the page's positions put them */
const MAT = ['                                            \uf8ee 1     \u2212 3\uf8f9', '13       The matrix M is defined by M = \uf8ef               \uf8fa',
  '                                            \uf8f0\uf8ef 3     1 \uf8fb\uf8fa'];
const DM = () => ({ rowAt: y => y, roots: [{ under: ['3'], before: '\u2212', after: '\uf8f9', y: 0.0014, done: false, index: '' }, { under: ['3'], before: '\uf8ef', after: '1', y: 1.61, done: false, index: '' }] });
const WANT = /^13 {7}The matrix M is defined by M = +\u27e6x:1\u241e\u2212\u27e6s:3\u27e7\u241f\u27e6s:3\u27e7\u241e1\u27e7 *$/;
const rooted = M => { const o = M.vectors(MAT.slice(), [], DM()); return WANT.test(o[1]) && !/[\uf8ee-\uf8fb]/.test(o.join('')); };
const kept = M => /\uf8ee/.test(M.vectors(ROWS.slice(), [], D()).join('\n'));
const built = M => /\u27e6x:/.test(M.vectors(ROWS.slice(), [], null).join('\n'));
const PLANTS = { pair: [/rows\[k\] = \[\.\.\.rows\[k\]\]\.map\(/, 'rows[k] = [...rows[k]].filter(() => true).map(() => 0) && rows[k] || [].map('], vectors: [/if \(!ok\) \{ rows\.splice/, 'if (false) { rows.splice'], place: [/rows\[k\] = rows\[k\]\.slice\(0, at\) \+ said \+ rest/, 'rows[k] = rows[k]'], named: [/if \(rts\.some\(/, 'if (false && rts.some('] };
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), M = load(src), out = [];
  if (!kept(M)) out.push('a bracket over a drawn root is rebuilt from its figures alone');
  if (!built(M)) out.push('a bracket with no root is no longer rebuilt');
  if (!rooted(M)) out.push('7367 Q13\'s matrix is not read as [[1, −√3], [√3, 1]]: ' + JSON.stringify(M.vectors(MAT.slice(), [], DM())));
  if (!PLANTS.named[0].test(src)) out.push('the named-pieces reader lost its refusal of a bracket over a drawn root');
  Object.keys(PLANTS).forEach(n => { const p = src.replace(PLANTS[n][0], PLANTS[n][1]).replace(n === 'pair' ? 'near >= 0 ? near : nth(k)' : /$^/, 'near'); /* (the pair cleared is what is left when the squeezed middle is not found: planted with that finding off, tools/checks/bracket-squeezed.js) */ if (p === src) return out.push('planted "' + n + '" found nothing');
    if (n === 'vectors' && kept(load(p))) out.push('planted "vectors" not caught');
    if ((n === 'place' || n === 'pair') && rooted(load(p))) out.push('planted "' + n + '" not caught');
    if (n === 'named' && PLANTS.named[0].test(p)) out.push('planted "named" not caught'); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('bracket-root: ' + x)); console.log('bracket-root: ' + (o.length ? 'FAIL' : 'no bracket rebuilt over a drawn root')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
