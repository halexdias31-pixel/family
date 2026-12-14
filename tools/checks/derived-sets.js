/* @family. — tools/checks/derived-sets.js TWO SETS READ FROM THE SCHEMA, EXACTLY AS THEY WERE TYPED (coordinator, 14 Dec): a task's time
   (schema.json task fields `timing`, and details.task.std.timingOld), whose change re-reads a task's due (js/learn.js tickWhenSig_), and what
   makes a row a question (schema.json qengine.answers), never a lead-in (js/shared-marking.js markLeadIn_). Both reach the site as
   TASK_KINDS.timing and TASK_KINDS.answers (tools/kinds.js). A detail added or dropped from either changes behaviour, so it fails here. */
'use strict';
const vm = require('vm');
const WAS = {
  timing: ['when', 'repeat', 'rrule', 'exdate', 'rdate', 'moved', 'end', 'every', 'unit', 'on', 'again', 'at', 'time'],
  answers: ['answer', 'accept', 'choice_right', 'choices', 'cells', 'draw_answer'] };
function faults(read, plant) {
  const box = {}; try { vm.runInNewContext(read('js/kinds.js').replace(/^const /gm, 'var '), box); } catch (e) { return ['js/kinds.js does not load (run node tools/build.js --fast): ' + e.message]; }
  const K = box.TASK_KINDS || {}, got = { timing: [].concat(K.timing || []), answers: [].concat(K.answers || []) };
  if (plant === 'timing') got.timing.push('weekday');
  if (plant === 'answers') got.answers = got.answers.filter(f => f !== 'cells');
  const out = [];
  Object.keys(WAS).forEach(k => { const a = got[k].slice().sort().join(), b = WAS[k].slice().sort().join();
    if (a !== b) out.push('TASK_KINDS.' + k + ' is not the set it replaced: ' + got[k].filter(f => WAS[k].indexOf(f) < 0).concat(WAS[k].filter(f => got[k].indexOf(f) < 0).map(f => '-' + f)).join(', ')); });
  return out;
}
module.exports = { fail: 'a set read from the schema (a task\'s time, what makes a row a question) is not the set it replaced',
  pass: 'a task\'s time and what makes a row a question are read from the schema, each exactly the set it replaced',
  run: (read, tracked, b) => faults(read, b && b.p),
  breaks: [{ what: 'a detail added to a task\'s time', p: 'timing' }, { what: 'a detail dropped from what makes a row a question', p: 'answers' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const o = faults(read); o.forEach(x => console.error('derived-sets: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length);
  console.log('derived-sets: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
