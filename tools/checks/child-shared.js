/* @family. — tools/checks/child-shared.js A CHILD'S LIST REACHES THE PARENT (owner, 22 Dec; live 25 Dec): backend/items.gs sharedTasksOf_,
   run as written, gives a parent (the viewer's accepted `family`) each task on the child's own list, under the child's id and the task's own,
   and only the viewer's own children's; and each task on anyone's list whose People names the viewer, with its maker (live 26 Dec). Done is never carried (each ticks their own). Planted: the children's tasks dropped; the People-named tasks dropped; done carried. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let src = read('backend/items.gs');
  const a = src.indexOf('function sharedTasksOf_('), b = src.indexOf('\n}\n', a);
  if (a < 0 || b < 0) return ['backend/items.gs: sharedTasksOf_ not found'];
  let fn = src.slice(a, b + 2);
  if (p === 'drop') fn = fn.replace('.concat(...kids, ...named)', '.concat(...named)');
  if (p === 'named') fn = fn.replace('.concat(...kids, ...named)', '.concat(...kids)');
  if (p === 'done') fn = fn.replace("Object.assign({ [colName_('madeBy')]: pidOf_(k) }, t)", "Object.assign({ [colName_('madeBy')]: pidOf_(k), done: true }, t)");
  const C = { S: x => (x == null ? '' : String(x)), DELETED_F: 'deleted', colName_: k => k, pidOf_: r => r && r.person_id, findPerson: (e, id) => ({ person_id: id, handle: '@' + id }),
    taskKind_: () => ({}), taskRows_: () => [], taskMaySee_: () => true,
    listOf_: v => (Array.isArray(v) ? v.map(String).filter(Boolean) : v == null || v === '' ? [] : [String(v)]), readKind_: () => ({ rows: [{ person_id: 'A' }, { person_id: 'C' }, { person_id: 'M' }, { person_id: 'O' }] }),
    docketTasksOf_: k => (k.person_id === 'C' ? [{ id: 't1', title: 'Read a chapter' }, { id: 't2', title: 'Gone', deleted: '2026-12-01' }]
      : k.person_id === 'M' ? [{ id: 'm1', title: 'Bring the folder', people: ['M', 'A'] }, { id: 'm2', title: 'Mine alone', people: ['M'] }] : [{ id: 'x', title: 'Not yours' }]),
    sharedRowPure_: (id, d) => Object.assign({}, d, { id }) };
  try { vm.runInNewContext(fn + '\nthis.f = sharedTasksOf_;', C); } catch (e) { return ['sharedTasksOf_ does not run: ' + e.message]; }
  const out = [], got = C.f({ row: {}, id: 'A', family: ['C'] }) || [];
  const t = got.find(r => r.id === 'C:t1');
  if (!t) out.push('a parent does not see their child\'s list task (sharedTasksOf_ gave ' + JSON.stringify(got.map(r => r.id)) + ')');
  else if (t.done) out.push('a child\'s task reaches the parent already done (each ticks their own)');
  if (got.some(r => r.id === 'C:t2')) out.push('a deleted child task reaches the parent');
  if (got.some(r => /x$/.test(r.id) || r.id === 'M:m2')) out.push('another person\'s list reaches the viewer');
  const m = got.find(r => r.id === 'M:m1');
  if (!m) out.push('a task whose People name the viewer does not reach them (sharedTasksOf_ gave ' + JSON.stringify(got.map(r => r.id)) + ')');
  else if ((m.madeBy || m.made_by) !== 'M') out.push('a task shared by its People does not say who made it');
  if (got.filter(r => r.id === 'C:t1').length > 1) out.push('a child\'s task reaches the parent twice');
  return out;
}
module.exports = { run, fail: 'a child\'s list does not reach the parent', pass: 'a child\'s list reaches the parent, each ticking their own',
  breaks: [{ what: 'the children\'s tasks dropped', p: 'drop' }, { what: 'the tasks naming the viewer in People dropped', p: 'named' }, { what: 'done carried', p: 'done' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('child-shared: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('child-shared: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
