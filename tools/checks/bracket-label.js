/* @family. — tools/checks/bracket-label.js A TALL BRACKET OVER A LABEL'S LINE IS THAT QUESTION'S (AQA 7367 June 2025 2 Q13: the matrix's
   top row, "⎡ ⟦s:3⟧  − 3⎤", set over "13  The matrix M is defined by M = ⎢  ⎥", stayed with question 12: a root is longer than the short rows
   the splitter takes): tools/gen/paper-pdfs.js parts gives a question the rows above its label whose bracket pieces run on down into its
   label's line, and never a row whose pieces do not. Planted: a bracket's running on not read. */
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const FILE = path.join(__dirname, '../gen/paper-pdfs.js');
function load(plant) { if (!plant) return require(FILE);
  const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE));
  m._compile(fs.readFileSync(FILE, 'utf8').replace('(runsOn(L[k - 1], k === L.length ? line : L[k]) || ', '(false || '), FILE); return m.exports; }
const ROOT_SAID = /\u27e6s:3\u27e7/, PAD = ' '.repeat(43), ID = 'P-AQA-7367-2506-2';
function run(read, tracked, plant) {
  const P = load(plant), out = [];
  const t = ['1        Work out 4 x 9.', '', PAD + '\uf8ee \u27e6s:3\u27e7     \u2212 3\uf8f9', '2        The matrix M is defined by M = \uf8ef               \uf8fa', PAD + '\uf8f0 3     1 \uf8fb'].join('\n') + '\n';
  const q = P.parts(t, ID);
  if (!q[1] || !ROOT_SAID.test(q[1].text) || ROOT_SAID.test(q[0].text)) out.push('a matrix\'s top row over question 2\'s label stays with question 1: ' + JSON.stringify(q.map(x => x.text)));
  /* a row whose pieces run on nowhere (a bracket that closed above) stays where it was */
  const u = ['1        Work out the value.', PAD + '\uf8f0 \u27e6s:3\u27e7     \u2212 3\uf8fb', '2        The matrix M is defined by M.'].join('\n') + '\n';
  const r = P.parts(u, ID);
  if (!r[0] || !ROOT_SAID.test(r[0].text)) out.push('a closed bracket\'s row above a label left its question: ' + JSON.stringify(r.map(x => x.text)));
  return out;
}
module.exports = { run, breaks: [{ what: 'a bracket\'s running on not read', p: 'off' }], fail: 'a tall bracket over a label\'s line stays with the question before', pass: 'a tall bracket over a label\'s line is that question\'s' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('bracket-label: ' + x)); console.log('bracket-label: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
