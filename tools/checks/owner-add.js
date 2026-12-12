/* @family. — tools/checks/owner-add.js THE OWNER'S THREE NEW TASKS, PROVEN ON A BOOK() FIRST (owner, 5 Dec): backend/access-job-ownerAdd5Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's cell changed, the three tasks added
   and nothing else, a re-run "nothing to do"; then each task's next days as the Docket reads them (tickOccur_): the assignment on 7 Jan
   2027 at 23:59, the bills on each 25th, the rent on each last day (28 Feb 2027, 29 Feb 2028). because: should.safe+word:time */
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
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Book dentist' }] }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerAddPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-add-5dec", backup: "backup_owner_add_5dec" }, ownerAddJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const g = cellOf('POWN'), items = (g && g.lists && g.lists[0].items) || [];
  if (JSON.stringify(items.map(x => x.title)) !== JSON.stringify(['Book dentist', 'Uni assignment', 'Pay bills', 'Pay rent', 'Build the 3D printer (Prusa MK4S kit)'])) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => x.title)));
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_add_5dec || bk.tabs.backup_owner_add_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerAdd_();') !== '') out.push('the proof does not hold after the job');
  /* EACH TASK'S DAYS, as the Docket reads them. */
  const days = (t, a, b) => { const x = items.find(i => i.title === t); if (!x) return ''; const M = B.$('tickMin_'), iso = B.$('tickIso_');
    const w = B.$('whenOld_')(x); return w.start ? [...B.$('tickOccur_')(B.$('whenWrite_')(Object.assign({}, x), w), M(a), M(b))].map(iso).join(' ') : w.day + 'T' + x.time; };
  const bills = days('Pay bills', '2027-01-01', '2027-04-01'), rent = days('Pay rent', '2027-01-01', '2027-04-01'), leap = days('Pay rent', '2028-02-01', '2028-03-01');
  if (bills !== '2027-01-25T00:00 2027-02-25T00:00 2027-03-25T00:00') out.push('Pay bills: ' + bills);
  if (rent !== '2027-01-31T00:00 2027-02-28T00:00 2027-03-31T00:00') out.push('Pay rent: ' + rent);
  if (leap !== '2028-02-29T00:00') out.push('Pay rent in a leap February: ' + leap);
  if (days('Uni assignment') !== '2027-01-07T23:59') out.push('Uni assignment: ' + days('Uni assignment'));
  const pr = items.find(i => /^Build the 3D printer/.test(i.title)) || {};
  if (Object.keys(pr).join() !== 'title') out.push('the printer task is not a one-off with no date: ' + JSON.stringify(pr));
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing added', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('owner-add: ' + x));
  console.log('owner-add: ' + (f.length ? 'FAIL' : 'the three tasks added on a book(), backup first; bills each 25th, rent each last day, the assignment 7 Jan 23:59'));
  process.exit(f.length ? 1 : 0);
}
