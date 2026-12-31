/* @family. — tools/checks/mark-said.js EXTRA WORDS AROUND AN ANSWER COST NO MARKS UNLESS THEY CONTRADICT IT (owner, decision: "the answer
   is 12", "12 because …"; the marker finds the answer within what was typed). The one marker (js/mark-levels.js markAnswer_, markCore_)
   on made-up keys of each type: a word key ("it is the mitochondria", "the mitochondria because it releases energy"), algebra ("the
   answer is 2x+2"), a number; and never right where the words deny it or offer another ("not mitochondria", "it is 2x+3", "12 or 13").
   Planted: the article kept; the words never taken off; every cored answer taken as right. because: owner */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PLANTS = {
  article: s => s.replace("replace(/^(?:the|an?)\\s+(?=[A-Za-z]{2})/i, '')", 'trim()'),
  never: s => s.replace('const markCore_ = g => {', 'const markCore_ = g => String(g == null ? "" : g).trim(); const markCoreX_ = g => {'),
  every: s => s.replace('&& (c => c && c.marks * 2 >= c.of)(markCriteria_(x, k, A, D))) return true; }', ') return true; }')
};
function marker(plant) {
  let lv = read('js/mark-levels.js'); if (plant) { const t = PLANTS[plant](lv); if (t === lv) throw new Error('plant ' + plant + ' did not apply'); lv = t; }
  const box = { WORDS_FILE: {}, module: undefined }; vm.runInNewContext(read('js/shared-marking.js') + '\n' + lv + '\nthis.M = markAnswer_;', box);
  const D = { rows: require('../lib/marking-rows.js')(read) }, A = { key: 'answer', accept: 'accept', or: '|' };
  return (x, g) => { try { return box.M(x, g, null, A, D); } catch (e) { return 'error'; } };
}
const CELL = { html: '<p>Name the organelle where respiration happens.</p>', answer: 'mitochondria', accept: 'mitochondria' };
const ALG = { html: '<p>Simplify 2(x + 1)</p>', answer: '2x + 2' }, NUM = { html: '<p>Work out 7 + 5</p>', answer: '12', accept: '12' };
const RIGHT = [[CELL, 'it is the mitochondria'], [CELL, 'the mitochondria because it releases energy'], [CELL, 'mitochondria'], [ALG, 'the answer is 2x+2'], [ALG, '2(x+1)'], [NUM, 'the answer is 12'], [NUM, '12 because 7 + 5 = 12']];
const WRONG = [[CELL, 'not mitochondria'], [CELL, 'it is the ribosome'], [CELL, 'the mitochondria or the ribosome'], [ALG, 'the answer is 2x+3'], [ALG, 'it is not 2x+2'], [NUM, '12 or 13'], [NUM, 'it is 13']];
function faults(plant) {
  const M = marker(plant), out = [];
  RIGHT.forEach(([x, g]) => { if (M(x, g) !== true) out.push(JSON.stringify(g) + ' for ' + x.answer + ' not marked right'); });
  WRONG.forEach(([x, g]) => { if (M(x, g) === true) out.push(JSON.stringify(g) + ' for ' + x.answer + ' marked right'); });
  return out;
}
module.exports = { fail: 'extra words around an answer cost its mark, or words that contradict it are marked right', pass: 'the answer is found within its words, never past a denial',
  run: (t, tr, p) => faults(p && p.p), breaks: Object.keys(PLANTS).map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); Object.keys(PLANTS).forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('mark-said: ' + x)); console.log('mark-said: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
