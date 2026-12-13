/* @family. — tools/checks/owner-trash.js THE OWNER'S TRASH, PROVEN ON A BOOK() FIRST (owner, 6 Dec): backend/access-job-ownerTrash6Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell holding "  clear  BINS\nnote" (every 8 hours, 5 min, home): backup
   first, only the owner's cell changed, its first line now "Throw trash away" (note line, 8 hours, 5 min, home and its place kept), every
   other item as it was, on rows the docket header's ~n the task count, a re-run "nothing to do", and owner-bins-6dec then "nothing to do".
   because: should.safe */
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
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  const start = [{ title: 'Book dentist' }, { title: '10-minute tidy', every: 1, minutes: 10, place: 'home' }, { title: '  clear  BINS\nnote', every: 1, minutes: 5, place: 'home' }, { title: 'Philosophise', every: 1, minutes: 15 }];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: start }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerTrashPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-trash-6dec", backup: "backup_owner_trash_6dec" }, ownerTrashJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = start.map(x => (/bins/i.test(x.title) ? Object.assign({}, x, { title: 'Throw trash away\nnote' }) : x));
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items));
  if (plant && plant.rows) { /* the docket header row's ~n is the owner's task-row count */
    const rows = bk.tabs.things.v.slice(1).map(r => { let f = {}; try { f = JSON.parse(r[6] || '{}'); } catch (e) { f = {}; } return { id: String(r[0]), kind: r[1], f }; })
      .filter(r => (r.kind === 'docket' && r.id === 'POWN') || (r.kind === 'task' && r.id.indexOf('docket-POWN-') === 0));
    const head = rows.find(r => r.kind === 'docket'), tasks = rows.filter(r => r.kind === 'task').length;
    const hi = head && head.f.cell && head.f.cell.lists && head.f.cell.lists[0].items, n = Array.isArray(hi) && !hi.length ? tasks : hi && hi['~n']; /* refactor 3f: a one-list header holds no count, its rows are its items */
    if (n !== 4 || tasks !== 4) out.push('the docket header ~n (' + n + ') and task rows (' + tasks + ') are not 4');
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_trash_6dec || bk.tabs.backup_owner_trash_6dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTrash_();') !== '') out.push('the proof does not hold after the job');
  const bins = $('return migrate_(Object.assign({ id: "owner-bins-6dec", backup: "backup_owner_bins_6dec" }, ownerBinsJob_()));');
  if (bins !== 'nothing to do') out.push('owner-bins-6dec after the rename was not "nothing to do": ' + bins);
  if ($('return proofOwnerBins_();') !== '') out.push('owner-bins-6dec proof does not hold after the rename');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing changed', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-trash: ' + x));
  console.log('owner-trash: ' + (f.length ? 'FAIL' : 'Clear bins renamed Throw trash away on a book(), backup first, ~n kept, re-run nothing to do'));
  process.exit(f.length ? 1 : 0);
}
