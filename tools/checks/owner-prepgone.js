/* @family. — tools/checks/owner-prepgone.js THE OWNER'S LESSON PREP GONE, PROVEN ON A BOOK() FIRST (owner, 7 Dec):
   backend/access-job-ownerPrepGone7Dec.gs run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's
   cell changed, "Prep next week’s lessons" (a curly apostrophe, a note line) deleted and every other item as it was, including a similar
   title; on rows a one-off row past the header's ~n kept once and ~n then the task-row count; a re-run "nothing to do". because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: "Prep next week's lessons" }] }] };
  const start = [{ title: 'Book dentist' }, { title: '  prep next week’s  LESSONS\nfolders', every: 21, minutes: 60 }, { title: "Prep next week's lessons plan B" }, { title: 'Walk', every: 1 }];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: start }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  let extra = [];
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; }
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 4 }))]); clearCache(); return "";');
    if (r) { out.push('the overflow row was not added: ' + r); return out; }
    extra = [{ title: 'One-off today', date: '2026-12-07' }]; }
  if (plant && plant.pure) $('ownerPrepGonePure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-prepgone-7dec", backup: "backup_owner_prepgone_7dec" }, ownerPrepGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = [start[0], start[2], start[3]].concat(extra);
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => String(x.title).split('\n')[0])));
  if (plant && plant.rows) {
    const rows = bk.tabs.things.v.slice(1).map(r => { let f = {}; try { f = JSON.parse(r[6] || '{}'); } catch (e) { f = {}; } return { id: String(r[0]), kind: r[1], f }; })
      .filter(r => (r.kind === 'docket' && r.id === 'POWN') || (r.kind === 'task' && r.id.indexOf('docket-POWN-') === 0));
    const head = rows.find(r => r.kind === 'docket'), tasks = rows.filter(r => r.kind === 'task').length;
    const hi = head && head.f.cell && head.f.cell.lists && head.f.cell.lists[0].items, n = Array.isArray(hi) && !hi.length ? tasks : hi && hi['~n']; /* refactor 3f: a one-list header holds no count, its rows are its items */
    if (n !== want.length || tasks !== want.length) out.push('the docket header ~n (' + n + ') and task rows (' + tasks + ') are not ' + want.length);
    if (bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && JSON.stringify(r).indexOf('One-off today') >= 0).length !== 1) out.push('the one-off past ~n was dropped or doubled');
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_prepgone_7dec || bk.tabs.backup_owner_prepgone_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerPrepGone_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'the owner\'s "Prep next week\'s lessons" is still on his Docket', pass: '"Prep next week\'s lessons" deleted on a book(), backup first, ~n kept with a row past it, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing deleted', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-prepgone: ' + x));
  console.log('owner-prepgone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
