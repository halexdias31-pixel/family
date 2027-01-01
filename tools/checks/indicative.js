/* @family. — tools/checks/indicative.js A SCHEME'S INDICATIVE STANDARDS ARE READ AS ITS OWN EXEMPLARS, COLUMN BY COLUMN (owner, 1 Jan: the
   written marker tested against the boards' own answers). tools/lib/indicative.js over a made-up grid in AQA 8700's layout (a header placing
   the third column, level heads, the column's start drifting a few spaces line to line, a descriptor's words running on beside it): each
   level's exemplar must be its own column's words only, with its marks, and the scheme without exemplars (bare) must hold none of them.
   tools/mark-exemplars.js then marks the 20 cached 8700 schemes' 196 exemplars: level exact 29%, within one 80% (1 Jan). Planted: the drift
   not allowed, the header unread, the descriptors' column kept in the exemplar, the exemplars left in the bare scheme. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '..', '..');
const pad = (a, b, c) => a.padEnd(18) + b.padEnd(32) + c;
const T = ['Indicative content: the use of the adjective', '', pad('Level', 'Skills Descriptors', 'Indicative Standard'), '',
  pad('  Level 4', 'Shows perceptive and', 'The writer criticises the hyena as grotesque.'), pad('Perceptive', 'detailed analysis', '  Its blunt sentence labels it.'),
  pad('7–8 marks', '• Analyses the effects', 'It is a malicious threat.'), '',
  pad('   Level 3', 'Shows clear understanding', 'The writer makes the hyena seem unpleasant.'), pad('5–6 marks', '• Explains clearly', ' The adjective ugly is clear.'), '',
  pad('Level 2', 'Shows some understanding', 'The writer uses adjectives.'), pad('3–4 marks', '', 'It seems horrible.'), ''].join('\n');
const WANT = [[4, 7, 8, 'The writer criticises the hyena as grotesque. Its blunt sentence labels it. It is a malicious threat.'], [3, 5, 6, 'The writer makes the hyena seem unpleasant. The adjective ugly is clear.'],
  [2, 3, 4, 'The writer uses adjectives. It seems horrible.']];
const PLANTS = { drift: ['SLACK = 8,', 'SLACK = 0,'], header: ['Indicative\\s+Standard\\s*$/i', 'Indicative\\s+Standards\\s*$/i'], descr: ["line.slice(best).trim()", "line.trim()"],
  bare: ['(from + k >= g.at ? l.slice(0, Math.max(0, g.col - 2)) : l)', 'l'] };
function load(src, file) { const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; }
function faults(read, plant) {
  const out = [], P = PLANTS[plant] || ['\u0000', ''], I = load(read('tools/lib/indicative.js').replace(P[0], P[1]), path.join(ROOT, 'tools/lib/indicative.js'));
  const G = I.grids(T); if (G.length !== 1) return ['the grid read as ' + G.length + ' grids, not 1'];
  const got = G[0].levels.map(l => [l.n, l.lo, l.hi, l.text]); if (JSON.stringify(got) !== JSON.stringify(WANT)) out.push('the exemplars read as ' + JSON.stringify(got));
  const b = I.bare(T, G[0], 0); if (/grotesque|horrible|unpleasant\./.test(b)) out.push('the scheme without exemplars still holds an exemplar\'s words');
  if (b.indexOf('Indicative content') === -1 || !/Shows perceptive/.test(b)) out.push('the scheme without exemplars lost its own words');
  return out;
}
module.exports = { fail: 'a scheme\'s indicative standards are not read as its exemplars', pass: 'each indicative standard read as its level\'s exemplar, the scheme kept without them',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['drift', 'the column\'s drift not allowed'], ['header', 'the grid\'s header unread'], ['descr', 'the descriptors kept in the exemplar'], ['bare', 'the exemplars left in the scheme']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('indicative: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('indicative: break "' + b.what + '" not caught'); });
  console.log('indicative: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
