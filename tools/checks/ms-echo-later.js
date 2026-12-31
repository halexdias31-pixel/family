/* @family. — tools/checks/ms-echo-later.js A PART THE SCHEME LISTS TWICE TAKES THE RUN THAT READS ITS GUIDANCE (paper walk, 31 Dec: AQA 7152 Nov
   2020 Paper 1 prints 01-03 together above one level grid, then each again over its indicative content; the first run read "01" as its
   question alone, so its Mark scheme showed the question itself). Over made-up runs, tools/gen/paper-pdfs.js's own step swaps a part whose
   scheme is only its question for the later run's, the one that restates the question and reads on, never a level grid's "1  1–3" line.
   Planted: no swap; the grid line taken. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, P0) {
  const p = P0 && (P0.p || P0), out = []; let s = read('tools/gen/paper-pdfs.js');
  if (p === 'noswap') s = s.replace('if (alt) a[k] = alt;', '');
  if (p === 'grid') s = s.replace(' && opensWith(y.text, qWords.get(p))', '');
  const helpers = ['const echoN_ = ', 'const echoOnly = ', 'const opensWith = '].map(h => { const i = s.indexOf(h); return i < 0 ? '' : s.slice(i, s.indexOf('\n', i)); });
  const i = s.indexOf('a.forEach((x, k) => { if (!echoOnly('), j = i < 0 ? -1 : s.indexOf('\n    msLines = lines;', i);
  if (helpers.some(h => !h) || i < 0 || j < 0) return ['tools/gen/paper-pdfs.js no longer swaps a part whose scheme is only its question (echoOnly, opensWith)'];
  const Q = 'Explain and analyse three ways in which judicial independence is upheld in the UK.';
  const first = { q: '1', text: '    ' + Q + '\n      [9 marks]\n' }, grid = { q: '1', text: '   1–3    • limited knowledge of political concepts' }, later = { q: '1', text: '      ' + Q + '\n   [9 marks]\nIndicative content\n• the Constitutional Reform Act 2005' };
  const C = { a: [first], runs: [[first], [grid], [later]], qWords: new Map([['1', Q]]), placeOf: (q, part) => String(q) + (part || '') };
  try { vm.runInNewContext(helpers.join('\n') + '\n' + s.slice(i, j), C); } catch (e) { return ['the swap does not run: ' + e.message]; }
  const got = C.a[0];
  if (got === first) out.push('a part whose scheme is only its question keeps it, though a later run reads its guidance');
  else if (got === grid) out.push('a level grid\'s "1  1–3" line is taken as part 1\'s scheme');
  else if (!/Indicative content/.test(got.text)) out.push('the swapped scheme lacks its guidance');
  return out;
}
module.exports = { run, fail: 'a part listed twice in its scheme shows only its question', pass: 'a part listed twice takes the run that reads its guidance',
  breaks: [{ what: 'no swap', p: 'noswap' }, { what: 'the grid line taken', p: 'grid' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('ms-echo-later: ' + x)); console.log('ms-echo-later: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
