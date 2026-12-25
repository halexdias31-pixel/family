/* @family. — tools/checks/child-shared.js A CHILD'S LIST REACHES THE PARENT (owner, 22 Dec; live 25 Dec): backend/items.gs sharedTasksOf_,
   run as written, gives a parent (the viewer's accepted `family`) each task on the child's own list, under the child's id and the task's own,
   and only the viewer's own children's. Done is never carried (each ticks their own). Planted: the children's tasks dropped; done carried. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let src = read('backend/items.gs');
  const a = src.indexOf('function sharedTasksOf_('), b = src.indexOf('\n}\n', a);
  if (a < 0 || b < 0) return ['backend/items.gs: sharedTasksOf_ not found'];
  let fn = src.slice(a, b + 2);
  if (p === 'drop') fn = fn.replace('.concat(...kids)', '');
  if (p === 'done') fn = fn.replace("Object.assign({ [colName_('madeBy')]: pidOf_(k) }, t)", "Object.assign({ [colName_('madeBy')]: pidOf_(k), done: true }, t)");
  const C = { S: x => (x == null ? '' : String(x)), DELETED_F: 'deleted', colName_: k => k, pidOf_: r => r && r.person_id, findPerson: (e, id) => ({ person_id: id, handle: '@' + id }),
    taskKind_: () => ({}), taskRows_: () => [], taskMaySee_: () => true,
    docketTasksOf_: k => (k.person_id === 'C' ? [{ id: 't1', title: 'Read a chapter' }, { id: 't2', title: 'Gone', deleted: '2026-12-01' }] : [{ id: 'x', title: 'Not yours' }]),
    sharedRowPure_: (id, d) => Object.assign({}, d, { id }) };
  try { vm.runInNewContext(fn + '\nthis.f = sharedTasksOf_;', C); } catch (e) { return ['sharedTasksOf_ does not run: ' + e.message]; }
  const out = [], got = C.f({ row: {}, id: 'A', family: ['C'] }) || [];
  const t = got.find(r => r.id === 'C:t1');
  if (!t) out.push('a parent does not see their child\'s list task (sharedTasksOf_ gave ' + JSON.stringify(got.map(r => r.id)) + ')');
  else if (t.done) out.push('a child\'s task reaches the parent already done (each ticks their own)');
  if (got.some(r => r.id === 'C:t2')) out.push('a deleted child task reaches the parent');
  if (got.some(r => /x$/.test(r.id))) out.push('another person\'s list reaches the viewer');
  return out;
}
module.exports = { run, fail: 'a child\'s list does not reach the parent', pass: 'a child\'s list reaches the parent, each ticking their own',
  breaks: [{ what: 'the children\'s tasks dropped', p: 'drop' }, { what: 'done carried', p: 'done' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('child-shared: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('child-shared: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
