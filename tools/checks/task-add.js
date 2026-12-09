/* @family. — tools/checks/task-add.js HOMEWORK IS A TASK (coordinator, 9 Dec): the owner adds a task with its due date to a student's Docket
   by the one add-task form (js/view.js newPart_, kinds.json docket `new`: title and date) and the one todo save, the person the only
   difference; no homework kind, no field of its own. Another person's Docket is written for an admin alone, decided by the backend
   (backend/items.gs itemCellWhose_; the todo cell has no `family` door), and offered on a student's card to the owner alone; the student
   deletes it as any task in their own Docket. because: should.once+persons */
'use strict';
function faults(read, plant) {
  const out = [];
  let kt = read('data/settings/kinds.json');
  if (plant === 'homework') kt = kt.replace('"stored": {', '"stored": {"homework": {"sheet": {"tab": "homework", "id": "homework_id"}},');
  if (plant === 'family') kt = kt.replace('"todo": {\n   "store": {\n    "in": "person",\n    "whose": "self"', '"todo": {\n   "store": {\n    "in": "person",\n    "family": true,\n    "whose": "self"');
  const K = JSON.parse(kt), all = Object.assign({}, K.kinds, K.stored, K.cells);
  Object.keys(all).filter(k => /homework/i.test(k) || /homework/i.test(((all[k] || {}).sheet || {}).tab || '')).forEach(k => out.push('a homework kind of its own: ' + k + ' (homework is a task)'));
  const N = (((K.kinds || {}).docket) || {}).new || {};
  if (N.cell !== 'todo' || JSON.stringify(N.fields) !== JSON.stringify(['title', 'date'])) out.push('the Docket\'s one add-task form is not its words and due date kept in the todo cell (kinds.json docket.new)');
  if (((K.cells || {}).todo || {}).store && K.cells.todo.store.family) out.push('a carer may write a child\'s Docket (kinds.json cells.todo.store.family)');
  let v = read('js/view.js'), it = read('backend/items.gs');
  if (plant === 'nogate') v = v.replace("if (!mayMake_(k) || (pid && !may_('owner'))) return '';", "if (!mayMake_(k)) return '';");
  if (plant === 'anyone') it = it.replace("if (!v.admin && !(st.family && mine)) return", 'if (false) return');
  if (plant === 'other') v = v.replace("const studentTasksPart_ = x => { const pid = String((x && (x.person_id || x.personId)) || ''); if (!pid || !USER", "const studentTasksPart_ = x => { const pid = String((x && (x.person_id || x.personId)) || '') + 'x'; if (!pid || !USER");
  if (v.indexOf("if (!mayMake_(k) || (pid && !may_('owner'))) return '';") < 0) out.push('the add-task form for another person\'s Docket is offered to someone other than the owner (js/view.js newPart_)');
  if (!/const studentTasksPart_ = x => \{ const pid = String\(\(x && \(x\.person_id \|\| x\.personId\)\) \|\| ''\); if \(!pid \|\| !USER[^\n]*!may_\('owner'\)\) return '';/.test(v) || v.indexOf("add = newPart_('docket', pid)") < 0) out.push('a student\'s card does not offer the owner the one add-task form for that student (js/view.js studentTasksPart_)');
  if (v.indexOf("pid ? { targetId: pid } : {}") < 0) out.push('the one todo save does not name the student whose Docket it writes (js/view.js itemCellChange_)');
  if (it.indexOf('if (!v.admin && !(st.family && mine)) return') < 0) out.push('backend/items.gs itemCellWhose_ lets a non-admin write another person\'s Docket');
  return out;
}
module.exports = {
  fail: 'homework is not a task added by the one form: a kind of its own, or another person\'s Docket written by someone other than an admin',
  pass: 'homework is a task: the one add-task form (words, due date) and the one todo save, a student\'s Docket written by an admin alone',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a homework kind', p: 'homework' }, { what: 'a carer writes a child\'s Docket', p: 'family' }, { what: 'the form offered beyond the owner', p: 'nogate' }, { what: 'the backend lets anyone write another\'s Docket', p: 'anyone' }, { what: 'the student card adds to the wrong person', p: 'other' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('task-add: ' + x)); console.log('task-add: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
