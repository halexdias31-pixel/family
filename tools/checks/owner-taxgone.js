/* @family. — tools/checks/owner-taxgone.js THE OWNER'S TAX ONE-OFFS GONE, PROVEN ON A BOOK() FIRST (owner, 6 Dec): backend/access-job-ownerTaxGone6Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's cell changed, the three tax one-offs deleted
   (matched on their first line, case and spaces aside, a note under one kept no matter), every other item as it was in order, on rows the docket
   header's ~n the task count, a re-run "nothing to do", and a cell without them left alone.
   because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant, had) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  const start = [{ title: 'Book dentist' }, { title: '10-minute tidy', every: 1, minutes: 10, place: 'home' }, { title: 'Philosophise', every: 1, minutes: 15 }];
  const gone = [{ title: 'Tax: send Claude personal Monzo statement (6 Apr 2025 – 5 Apr 2026, and to date)' },
    { title: '  tax:  get HSBC statements: Kinetic (closed, call HSBC) and personal (app/online), Apr 2024 – Apr 2026\nnote' },
    { title: 'Tax: download PayPal activity (Apr 2024 – now) and send to Claude ' }];
  const keep = start.concat([{ title: 'Tax: send Claude any other income records (cash lessons, Deliveroo/Uber Eats statements)' }]);
  const cell = had ? keep : [keep[0], gone[0], keep[1], gone[1], keep[2], gone[2], keep[3]];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: cell }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerTaxGonePure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-taxgone-6dec", backup: "backup_owner_taxgone_6dec" }, ownerTaxGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = keep;
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items));
  if (plant && plant.rows) { /* the docket header row's ~n is the owner's task-row count */
    const rows = bk.tabs.things.v.slice(1).map(r => { let f = {}; try { f = JSON.parse(r[6] || '{}'); } catch (e) { f = {}; } return { id: String(r[0]), kind: r[1], f }; })
      .filter(r => (r.kind === 'docket' && r.id === 'POWN') || (r.kind === 'task' && r.id.indexOf('docket-POWN-') === 0));
    const head = rows.find(r => r.kind === 'docket'), tasks = rows.filter(r => r.kind === 'task').length;
    const hi = head && head.f.cell && head.f.cell.lists && head.f.cell.lists[0].items, n = Array.isArray(hi) && !hi.length ? tasks : hi && hi['~n']; /* refactor 3f: a one-list header holds no count, its rows are its items */
    const N = keep.length; if (n !== N || tasks !== N) out.push('the docket header ~n (' + n + ') and task rows (' + tasks + ') are not ' + N);
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!had && (!bk.tabs.backup_owner_taxgone_6dec || bk.tabs.backup_owner_taxgone_6dec.v.length < 2)) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTaxGone_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(plant, true).map(x => 'already gone: ' + x), faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing deleted', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({}, true).map(x => 'already gone: ' + x), faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-taxgone: ' + x));
  console.log('owner-taxgone: ' + (f.length ? 'FAIL' : 'the three tax one-offs deleted on a book(), backup first, ~n kept, re-run nothing to do'));
  process.exit(f.length ? 1 : 0);
}
