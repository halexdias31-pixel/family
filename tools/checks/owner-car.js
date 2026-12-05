/* @family. — tools/checks/owner-car.js THE OWNER'S "COMPILE CAR RECORDS", PROVEN ON A BOOK() FIRST (owner, 5 Dec): backend/access-job-ownerCar5Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's cell changed, the one-off added last with its
   note under the title and no date (title alone, as every one-off), every other item as it was, a re-run "nothing to do". because: should.safe */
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
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Book dentist' }, { title: 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)\nalready here' }] }] }), person('B', 'POTHER', other)]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerCarPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-car-5dec", backup: "backup_owner_car_5dec" }, ownerCarJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const g = cellOf('POWN'), items = (g && g.lists && g.lists[0].items) || [];
  const C = 'Compile car records\nGather every car record in one place: repairs and parts paid for, garage receipts, MOT, insurance, tax, service history, dates and costs.';
  const P = 'Prep next week\'s lessons\nFor each lesson next week: what we\'ll cover, questions or papers to set, print anything needed.';
  if (JSON.stringify(items.map(x => x.title)) !== JSON.stringify(['Book dentist', 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)\nalready here', C, P])) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => x.title)));
  if (JSON.stringify(items.slice(0, 2)) !== JSON.stringify([{ title: 'Book dentist' }, { title: 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)\nalready here' }])) out.push('an item already there changed');
  if (items[2] && Object.keys(items[2]).join() !== 'title') out.push('not a one-off with no date: ' + JSON.stringify(items[2]));
  if (JSON.stringify(items[3]) !== JSON.stringify({ title: P, every: 1, minutes: 60 })) out.push('the prep task is not 60 minutes every part (8 hours): ' + JSON.stringify(items[3]));
  /* every 8 hours as the Docket reads it: one part of the keeper's day (three parts), the same unit as the rule table's `8h`. */
  const rr = ((require('../../data/settings/kinds.json').kinds || {}).docket || {}).list || {};
  const parts = JSON.stringify([$('return SHARED_SETTINGS.keeperDay.bounds.join(" ");'), ((rr.repeatRule || {}).words || {})['8h']]);
  if (parts !== '["00:00 08:00 16:00","part"]') out.push('a part of the day is not 8 hours (keeperDay parts and repeatRule 8h): ' + parts);
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_car_5dec || bk.tabs.backup_owner_car_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerCar_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing added', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('owner-car: ' + x));
  console.log('owner-car: ' + (f.length ? 'FAIL' : 'both tasks added on a book(), backup first, first-line match; car records no date, prep 60 min every 8 hours'));
  process.exit(f.length ? 1 : 0);
}
