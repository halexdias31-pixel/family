/* @family. — tools/checks/new-task-tags.js TAGS AFTER ADDING (owner, 25 Dec: on the New task card, after adding, due time, notes and people
   are optional tags on the task): the card's detail boxes show only once Write… has added a task (js/sign.js NEW_.last), each Enter writes
   onto that task (postDocketImport_ `edit`), and the details are settings.json newTask's when, notes and people. Planted: boxes before
   adding; the edit door dropped. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let sg = read('js/sign.js'), be = read('backend/post-account.gs');
  if (p === 'before') sg = sg.replace('(NEW_.last ? NEW_DETAILS_() : [])', 'NEW_DETAILS_()');
  if (p === 'door') be = be.replace("if (S(body.edit).trim()) {", 'if (false) {');
  if (!/\(NEW_\.last \? NEW_DETAILS_\(\) : \[\]\)\.map\(f => pill_\('answer'/.test(sg)) out.push('js/sign.js: the detail boxes are offered before a task is added');
  if (!/edit: NEW_\.last, f, v: val/.test(sg)) out.push('js/sign.js newTaskEdit_: a tag is not written onto the task just added');
  if (!/if \(S\(body\.edit\)\.trim\(\)\) \{/.test(be)) out.push('backend/post-account.gs postDocketImport_: no edit of the task just added');
  const d = ((JSON.parse(read('data/settings/settings.json')).newTask || {}).value || {}).details || [];
  ['when', 'notes', 'people'].forEach(f => { if (d.indexOf(f) < 0) out.push('settings.json newTask.details lacks ' + f); });
  return out;
}
module.exports = { run, fail: 'the new task\'s tags are not offered after adding', pass: 'due, notes and people are optional tags once a task is added',
  breaks: [{ what: 'boxes before adding', p: 'before' }, { what: 'the edit door dropped', p: 'door' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('new-task-tags: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('new-task-tags: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
