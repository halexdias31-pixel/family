/* @family. — tools/checks/shared-edit.js WHAT ANYONE ON A SHARED TASK MAY CHANGE (owner.json Sharing, 11 Dec: full access; live walk, 26 Dec:
   a child's Share on a shared task listed every schema field, Unit to Deleted, as a change button, its people as ids, and the change went to
   the tasks tab under `<maker id>:<task id>`, a row that is not there, so it never reached the maker). js/learn.js sharedChange_, run, draws
   one box for each of the New task card's tags (settings.json newTask) and nothing of the schema; backend/post-account.gs docketSharedEdit_,
   run, writes a person on it's tag into the maker's own cell, and refuses someone not on it and any other detail. Done stays each person's
   own (tools/checks/done-one.js). Planted: the schema's change picker back; any detail let through; anyone let in; written to one's own cell.
   because: should.once+persons */
'use strict';
const vm = require('vm');
const fnOf = (src, n) => { const a = src.indexOf('function ' + n + '('); return a < 0 ? '' : src.slice(a, src.indexOf('\n}\n', a) + 2); };
const constOf = (src, n) => { const a = src.indexOf('const ' + n + ' = '); return a < 0 ? '' : src.slice(a, src.indexOf('\nconst ', a + 1)); };
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let ln = read('js/learn.js'), be = read('backend/post-account.gs');
  if (p === 'schema') ln = ln.replace("const sharedChange_ = x => (x.sharedId ? [].concat(", "const sharedChange_ = x => (x.sharedId ? [changePills_(x)].concat(");
  if (p === 'any') be = be.replace("if ((((SHARED_SETTINGS.newTask || {}).details) || []).indexOf(f) < 0 || !v)", 'if (!v)');
  if (p === 'anyone') be = be.replace('if (!on) return', 'if (false) return');
  if (p === 'mine') be = be.replace('return docketPlanSave_(plan, pidOf_(maker));', 'return docketPlanSave_(plan, myId);');
  const settings = JSON.parse(read('data/settings/settings.json')), D = ((settings.newTask || {}).value || {}).details || [];
  /* the card: its boxes */
  const sc = constOf(ln, 'sharedChange_');
  if (!sc) return ['js/learn.js sharedChange_ not found'];
  const C = { REQ_: { said: { shared: {} } }, NEW_DETAILS_: () => D, label_: (k, f) => f, changePills_: () => '[schema Unit On Rdate Deleted]',
    pill_: (is, o) => (is === 'box' ? '[box ' + o.data.f + ' ' + o.data.sign + ' ' + o.data.sid + ']' : [].concat((o || {}).html || (o || {}).text || '').join('')) };
  try { vm.runInNewContext(sc + '\nthis.f = sharedChange_;', C); } catch (e) { return ['sharedChange_ does not run: ' + e.message]; }
  const drawn = [].concat(C.f({ sharedId: 'M:t9', id: 'shared-M:t9', kind: 'task', title: 'Bring PE kit', unit: 'week', deleted: '' })).join('');
  const boxes = (drawn.match(/\[box (\w+) shared M:t9\]/g) || []).map(b => b.split(' ')[1]);
  if (boxes.join() !== D.join()) out.push('a shared task offers ' + JSON.stringify(boxes) + ' to change, not the New task card\'s tags ' + JSON.stringify(D));
  if (/schema|Unit|Rdate|Deleted/.test(drawn)) out.push('a shared task offers its schema\'s details to change: ' + drawn.slice(0, 120));
  /* the backend: who may write what, and where it goes */
  const ed = fnOf(be, 'docketSharedEdit_'), one = fnOf(be, 'docketEditOne_'), sv = fnOf(be, 'docketPlanSave_');
  if (!ed || !one || !sv) return out.concat('backend/post-account.gs docketSharedEdit_ / docketEditOne_ / docketPlanSave_ not found');
  const people = { M: { person_id: 'M', todo: 'm' }, K: { person_id: 'K' }, X: { person_id: 'X' } };
  const B = { S: x => (x == null ? '' : String(x)), SHARED_SETTINGS: { newTask: { details: D } }, text_: k => k, pidOf_: r => r && r.person_id, DELETED_F: 'deleted', LINE_MAX: 500, DOCKET_CELL_MAX: 1e5,
    TASK_FORM_: new Function((/^const TASK_FORM_ = [^\n]*/m.exec(read('js/shared-time.js')) || ['const TASK_FORM_ = {};'])[0] + '\nreturn TASK_FORM_;')(), /* the one form (js/shared-time.js) */ listOf_: v => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []), findPerson: (a, id) => people[id] || null,
    taskViewer_: r => ({ id: r.person_id, row: r, family: [] }), docketPeopleOf_: () => ({ pids: ['X'] }), taskTidy_: c => c, jsonOut: o => o,
    taskWrite_: () => ({ ok: true }), taskSet_: () => ({ ok: true }), saved: [] };
  B.docketPlanOf_ = (w, who) => (who.person_id === 'M' ? { got: { v: 1 }, tasks: [{ id: 't9', title: 'Bring PE kit', people: ['M', 'K'] }] } : { got: { v: 1 }, tasks: [] });
  B.postSavePerson_ = (w, f, cell) => { B.saved.push({ to: w.personId, cell: JSON.parse(cell) }); return { success: true }; };
  try { vm.runInNewContext(one + sv + ed + '\nthis.f = docketSharedEdit_;', B); } catch (e) { return out.concat('docketSharedEdit_ does not run: ' + e.message); }
  const r1 = B.f(people.K, 'M:t9', 'notes', 'and socks'), s1 = B.saved.pop();
  if (!r1 || !r1.success || !s1 || s1.to !== 'M' || s1.cell.lists[0].tasks[0].notes !== 'and socks') out.push('a person on a shared task changing its notes does not reach the maker\'s own task: ' + JSON.stringify([r1, s1]));
  const r2 = B.f(people.X, 'M:t9', 'notes', 'mine now'); if (!r2 || !r2.error || B.saved.length) out.push('someone not on a shared task may change it: ' + JSON.stringify(r2));
  B.saved.length = 0; const r3 = B.f(people.K, 'M:t9', 'rdate', '2027-01-02'); if (!r3 || !r3.error || B.saved.length) out.push('a shared task\'s detail outside the New task card\'s tags (its rdate) may be changed: ' + JSON.stringify(r3));
  B.saved.length = 0; const r4 = B.f(people.K, 'M:t9', 'when', '2027-01-02'), s4 = B.saved.pop(); if (!r4 || !r4.success || !s4 || s4.cell.lists[0].tasks[0].when !== '2027-01-02') out.push('a person on a shared task may not change its When');
  return out;
}
module.exports = { run, fail: 'a shared task shows raw details to change, or a change on it never reaches its one stored task',
  pass: 'a shared task is changed only by the New task card\'s tags, written to its one stored task by anyone on it',
  breaks: [{ what: 'the schema\'s change picker on a shared task', p: 'schema' }, { what: 'any detail let through', p: 'any' }, { what: 'anyone let in', p: 'anyone' }, { what: 'written to one\'s own cell', p: 'mine' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('shared-edit: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('shared-edit: planted break not caught: ' + missed.join(', '));
  console.log('shared-edit: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
