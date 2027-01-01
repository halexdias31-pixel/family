/* @family. — tools/checks/stem-no-words.js A SHARED START WITH NO WORDS IS NEVER OFFERED (live walk, 1 Jan: STA KS2 2018 P2/P3 and OCR J247
   Nov 2020 each drew an empty shared start): tools/machine-cards.js emptyStems names an active preamble with no words, figure or diagram, the
   deploy sets it broken with the questions with no words, and a start with words of its own is kept. Planted: every start offered; a start
   whose figure a part draws taken; a figure label no part draws kept; the deploy not setting them. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let src = R('tools/machine-cards.js');
  if (p === 'none') src = src.replace("r.kind === 'preamble' && r.active", "r.kind === 'none' && r.active");
  if (p === 'fig') src = src.replace(" && !(r.figure && drawn.has(r.paper_id + '|' + r.question))", '');
  if (p === 'label') src = src.replace(" && !(r.figure && drawn.has(r.paper_id + '|' + r.question))", ' && !r.figure');
  if (p === 'deploy') src = src.replace('none = noWords(rows).concat(emptyStems(rows));', 'none = noWords(rows);');
  const fn = (src.match(/function emptyStems\(rows\) \{\n[\s\S]*?\n\}/) || [])[0]; let emptyStems = () => [];
  try { emptyStems = fn ? new Function(fn + '\nreturn emptyStems;')() : emptyStems; } catch (e) { return ['emptyStems does not run: ' + e.message]; }
  const rows = [{ row_id: 'S-Q-X-5', kind: 'preamble', paper_id: 'P-X', active: 'True' }, { row_id: 'S-Q-X-6', kind: 'preamble', paper_id: 'P-X', active: 'True', lib_has: 'html' },
    { row_id: 'S-Q-X-7', kind: 'preamble', paper_id: 'P-X', question: '7', active: 'True', figure: 'f' }, { row_id: 'Q-X-7a', kind: 'question', paper_id: 'P-X', question: '7', active: 'True', lib_has: 'html diagram' }, { row_id: 'S-Q-X-9', kind: 'preamble', paper_id: 'P-X', question: '9', active: 'True', figure: 'hexagons' }, { row_id: 'S-Q-X-8', kind: 'preamble', paper_id: 'P-X', active: 'False' }];
  const e = emptyStems(rows);
  if (e.join() !== 'S-Q-X-5,S-Q-X-9') out.push('the shared starts with no words are not exactly the empty one: ' + JSON.stringify(e));
  if (!/none = noWords\(rows\)\.concat\(emptyStems\(rows\)\);/.test(src)) out.push('the deploy does not set an empty shared start broken');
  return out;
}
module.exports = { run, fail: 'an empty shared start is offered', pass: 'a shared start with no words is never offered; one with words or a figure is',
  breaks: [{ what: 'every start offered', p: 'none' }, { what: 'a start with a figure taken', p: 'fig' }, { what: 'a figure no part draws kept', p: 'label' }, { what: 'the deploy not setting them', p: 'deploy' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('stem-no-words: ' + x));
  console.log('stem-no-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
