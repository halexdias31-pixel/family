/* @family. — tools/checks/gen-set-keep.js A GENERATED SET IS KEPT ONLY WHOLE (live 25 Dec, pt-BR walk: a generated slope question's answers got
   "Can not be marked yet" or nothing): backend/post-marks.gs marksGenSet_ never keeps a set read empty or without its keys, and a question
   missing from a kept set reads the set afresh; a question the library copy lacks is answered `pending` (asked again), and a mark call that fails
   is asked again (js/learn.js learnMark_). Planted: an empty set kept; the failed call left waiting. because: should.now */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let b = read('backend/post-marks.gs'), l = read('js/learn.js');
  if (p === 'keep') b = b.replace('if (Object.keys(out).length && Object.keys(keys).length) try {', 'try {');
  if (p === 'hang') l = l.replace("paint(); }, () => { /* A CALL THAT FAILED OUTRIGHT", "paint(); }, () => { return; /* A CALL THAT FAILED OUTRIGHT");
  if (!/if \(Object\.keys\(out\)\.length && Object\.keys\(keys\)\.length\) try \{ cache\.put\(k/.test(b)) out.push('backend/post-marks.gs marksGenSet_ keeps a set read empty or without keys');
  if (!/set = marksGenSet_\(pid, true\)/.test(b)) out.push('backend/post-marks.gs marksOf_: a question missing from a kept set is never read afresh');
  if (!/pending\.length \? \{ pending: pending \} : \{\}/.test(b)) out.push('backend/post-marks.gs postMarkTasks_: no `pending` for questions not copied yet');
  if (!/\}, \(\) => \{ \/\* A CALL THAT FAILED OUTRIGHT[^\n]*\n\s*list\.forEach\(\(\[id, answer, vd, , , ea\]\) => askDone_\(/.test(l)) out.push('js/learn.js learnMark_: a failed mark call leaves its answer waiting forever');
  return out;
}
module.exports = { run, fail: 'a mark can be left waiting or kept unmarkable', pass: 'a generated set kept only whole; a failed or early mark asked again',
  breaks: [{ what: 'an empty set kept', p: 'keep' }, { what: 'the failed call left waiting', p: 'hang' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('gen-set-keep: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('gen-set-keep: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
