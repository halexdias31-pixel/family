/* @family. — tools/checks/booking-task.js A BOOKING IS A TASK, PROVEN ON A BOOK() FIRST (owner, 10 Dec: booking a lesson is adding a task;
   its money open to everyone on it): backend/access-job-bookingTask10Dec.gs run through migrate_ on an in-memory Ledger holding made-up
   bookings (one with money, one booked by a name), a receipt and a task naming a booking, and a booking whose id a task already holds: the
   job refuses the clash, nothing changed; with it gone, every booking row becomes kind task with activity booking, the same id, title its
   subject, every money field the same, its person the one who booked it and its shared_with everyone on it, as ids; the receipt is backed up
   whole and every old cell too; the proof is not clear before and clear after, and sees money that differs; a re-run is "nothing to do".
   Planted: the money changed on the way, and a booking's id not kept. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 10, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const H = V().HEAD, J = JSON.stringify;
  const booking = (id, subj, set, f) => [id, 'booking', J(subj), 'teaching', J(set), '', J(Object.assign({ job_id: id }, f))];
  const rows = [H.things,
    ['PO', 'person', J('Olly'), 'own', J(['PO', '']), '', J({ role: 'admin', last_name: 'Made', handle: 'olly_calm2', email: 'owner@x.invalid' })],
    ['PK', 'person', J('Kit'), 'own', J(['PK', 'PO']), '', J({ role: 'student', last_name: 'Made', handle: 'kit_kind3' })],
    booking('J-1', 'Maths', ['PK', 'PO'], { level: 'GCSE', price_total: 120.5, tutor_pay: 80, admin_profit: 30.25, venue_cost: 10.25, card_fees: 0, made_by: 'PO' }),
    booking('J-2', 'English', ['Kit Made', null], { price_total: 60, tutor_pay: 40, net_profit: 20 }),
    ['R-1', 'receipt', '', '', '', '', J({ receipt_id: 'R-1', job_id: 'J-1', person_id: 'PK', total_pence: 12050 })],
    ['T-9', 'task', J('Bring the book'), 'again', J(['PK']), '', J({ task_id: 'T-9', booking_id: 'J-2' })]];
  mk('things', rows.concat([['J-2', 'task', J('Clash'), 'again', J(['PK']), '', J({ task_id: 'J-2' })]]));
  mk('events_log', [H.events_log]); mk('items', [H.items]);
  if (plant && plant.code) $(plant.code);
  const job = 'return migrate_(Object.assign({ id: "booking-task-10dec", backup: "backup_booking_task_10dec" }, bookingTaskJob_()));';
  const clash = $(job);
  if (String(clash).indexOf('share an id with a task') < 0) out.push('a booking sharing an id with a task was not refused: ' + clash);
  if (bk.tabs.things.v.filter(r => r[1] === 'booking').length !== 2) out.push('the refused job changed a row');
  mk('things', rows);
  if (!$('return proofBookingTask_();')) out.push('the proof was clear before the job');
  const said = $(job);
  if (/threw/.test(String(said)) || !/2 booking\(s\) written/.test(String(said))) { out.push('the job: ' + said); return out; }
  const T = bk.tabs.things.v.slice(1), kinds = T.map(r => r[0] + ':' + r[1]).join(' ');
  if (kinds !== 'PO:person PK:person J-1:task J-2:task R-1:receipt T-9:task') out.push('things after the job: ' + kinds);
  const got = id => { const r = T.find(x => x[0] === id) || []; let f = {}; try { f = JSON.parse(r[6]); } catch (e) { f = {}; } return { r, f }; };
  const a = got('J-1'), b = got('J-2');
  if (a.f.activity !== 'booking' || b.f.activity !== 'booking') out.push('a booking task has no activity booking');
  if (a.f.task_id !== 'J-1' || a.f.job_id !== 'J-1') out.push('the booking\'s id is not kept as its task id: ' + a.r[6]);
  if (a.r[2] !== J('Maths')) out.push('its subject is not its title: ' + a.r[2]);
  if (a.f.price_total !== 120.5 || a.f.tutor_pay !== 80 || a.f.admin_profit !== 30.25 || a.f.venue_cost !== 10.25 || a.f.level !== 'GCSE') out.push('a field changed on the way: ' + a.r[6]);
  if (a.r[4] !== J(['PK']) || a.f.shared_with !== 'PK' || a.f.made_by !== 'PO') out.push('the one who booked it and those on it are not its person and shared_with: ' + a.r[4] + ' ' + a.f.shared_with);
  if (b.r[4] !== J(['PK']) || b.f.shared_with !== 'PK') out.push('a booker named by name is not their id: ' + b.r[4] + ' ' + b.f.shared_with);
  const bkp = bk.tabs.backup_booking_task_10dec;
  if (!bkp || !bkp.v.some(r => r[1] === 'R-1' && r[2] === '*') || !bkp.v.some(r => r[1] === 'J-1' && r[2] === 'kind' && r[3] === 'booking')) out.push('the backup does not hold the receipt whole and the old cells');
  const seen = $('clearCache(); return storeRead_(TAB.tasks || "tasks", ["task"]).rows.filter(r => r.activity === "booking").map(r => r.task_id).sort().join(" ");');
  if (seen !== 'J-1 J-2') out.push('the bookings do not read back as tasks: ' + seen);
  const proof = $('return proofBookingTask_();');
  if (proof !== '') out.push('the proof does not hold after the job: ' + proof);
  bk.tabs.things.v.find(r => r[0] === 'J-1')[6] = JSON.stringify(Object.assign({}, a.f, { tutor_pay: 81 }));
  if (!/money differs/.test(String($('return proofBookingTask_();')))) out.push('the proof does not see money that differs');
  bk.tabs.things.v.find(r => r[0] === 'J-1')[6] = a.r[6];
  if ($(job) !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  return out;
}
module.exports = { fail: 'every booking must become a task with activity booking, the same id and money, seen by those on it, backup first and proven',
  pass: 'bookings into tasks on a book(): clash refused, backup first (the receipts whole), activity booking, the same id, title and money, its person and shared_with ids, proven, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the money changed on the way', code: 'const __c = bookingTaskCellsPure_; bookingTaskCellsPure_ = (r, w) => { const c = __c(r, w), f = JSON.parse(c.fields); if (f.tutor_pay) f.tutor_pay += 1; return Object.assign(c, { fields: JSON.stringify(f) }); };' },
    { what: 'a booking\'s id not kept', code: 'const __c = bookingTaskCellsPure_; bookingTaskCellsPure_ = (r, w) => { const c = __c(r, w), f = JSON.parse(c.fields); f.task_id = "new-" + f.task_id; return Object.assign(c, { fields: JSON.stringify(f) }); };' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('booking-task: ' + y)); console.log('booking-task: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
