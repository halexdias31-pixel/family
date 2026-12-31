/* @family. — tools/checks/fig-in-words.js A FIGURE PRINTED AS WORDS IS SHOWN (31 Dec: AQA 8525 June 2025 1C's "Figure 5", a program set as
   lines of text under its caption, withheld with every part that names it). js/shared-lost.js, run as the site runs it: a row holding the
   caption and its lines is not lost, nor a part of its question that names it; a row naming a figure no row holds still is. Planted breaks:
   the words not counted as the row's own, and not lent to the question's parts. because: owner (a question is shown whole, or not at all) */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', '..', 'js', 'shared-lost.js');
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; }
const STEM = '<p>The program in Figure 5 adds five numbers.</p><p>Figure 5</p><p>Dim a As Integer = 1</p><p>Dim b As Integer = 2</p><p>Console.WriteLine(a + b)</p>';
const PART = '<p>State the data type used in Figure 5.</p>', OTHER = '<p>Use Figure 6 to describe the circuit.</p>';
function lost(L) { const R = [{ row_id: 'a', paper_id: 'P', question: '5' }, { row_id: 'b', paper_id: 'P', question: '5' }, { row_id: 'c', paper_id: 'P', question: '6' }];
  const has = { a: L.lostTokens_({ html: STEM }).join(' '), b: L.lostTokens_({ html: PART }).join(' '), c: L.lostTokens_({ html: OTHER }).join(' ') };
  return L.lostIds_(R, has).join(); }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = [], got = lost(load(src));
  if (got !== 'c') out.push('a figure printed as words: lost rows "' + got + '", not "c" alone');
  const plants = { token: [/FIG_WORDS_\.test\(h\) \? '~words' : ''/, "''"], lent: [/ \|\| t\.indexOf\('~words'\) !== -1/, ''] };
  Object.keys(plants).forEach(n => { const p = src.replace(plants[n][0], plants[n][1]);
    if (p === src) out.push('planted "' + n + '" found nothing to break'); else if (lost(load(p)) === 'c') out.push('planted "' + n + '" not caught'); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('fig-in-words: ' + x)); console.log('fig-in-words: ' + (o.length ? 'FAIL' : 'a figure printed as words is shown, and its parts with it')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
