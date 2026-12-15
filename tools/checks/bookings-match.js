/* @family. — tools/checks/bookings-match.js WHO IS ON A BOOKING, TWO WAYS, COMPARED (owner's model, 15 Dec: a booking is a task shared with
   people): backend booking.gs bookingsMatch_ (`?bookings=match`, counts only) on the backend's own code (tools/lib/backend-vm.js), a made-up
   book: a booking whose book rows name its task's own people matches; one whose log puts on someone its task does not name is counted
   "only in the log"; log rows for a booking with no task are counted too. Planted: the comparison blind. because: should.private (who sees whom is the owner's) */
'use strict';
function counts(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows); bk.tabs[n].getName = () => n; };
  const row = (id, f) => [id, 'task', JSON.stringify('Booking ' + id), '', '', '', JSON.stringify(Object.assign({ id, activity: 'booking', job_id: id }, f))];
  const ev = (job, actor, action, role) => ['2026-11-01', actor, 'booking_event', action, job, JSON.stringify({ job_id: job, actor, action, role })];
  const ST = Object.keys(V.HEAD).find(k => /^th/.test(k));
  mk(ST, [V.HEAD[ST], row('J1', { made_by: 'P0', people: ['P1', 'P2'] }), row('J2', { made_by: 'P0', people: ['P1'] })]);
  mk('events_log', [V.HEAD.events_log, ev('J1', 'P1', 'Book', 'tutor'), ev('J1', 'P2', 'Book', 'client'), ev('J2', 'P1', 'Book', 'tutor'), ev('J2', 'P9', 'Book', 'client'), ev('J3', 'P5', 'Book', 'client')]);
  if (plant) B.$('bookingsMatch_ = () => ({ bookings: 2, withLog: 2, matched: 2, onlyInLog: 0, peopleOnlyInLog: 0, logJobsWithoutTask: 0 })');
  return JSON.parse(B.$('JSON.stringify(bookingsMatch_())'));
}
function faults(plant) {
  const c = counts(plant), out = [];
  if (c.bookings !== 2 || c.withLog !== 2) out.push('the made-up bookings were not both read with their log rows: ' + JSON.stringify(c));
  if (c.matched !== 1 || c.onlyInLog !== 1 || c.peopleOnlyInLog !== 1) out.push('a booking whose log names someone its task does not was not counted: ' + JSON.stringify(c));
  if (c.makerOnlyInTask !== 2 || c.namedOnlyInTask !== 0) out.push('a task\'s maker was not told apart from its other people: ' + JSON.stringify(c));
  if (c.logJobsWithoutTask !== 1) out.push('log rows of a booking with no task were not counted: ' + JSON.stringify(c));
  return out;
}
module.exports = { fail: 'the bookings comparison miscounts', pass: 'who is on a booking by its log and by its task are compared, counts only',
  run: (text, tracked, plant) => faults(!!plant), breaks: [{ what: 'the comparison blind', p: 'blind' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('bookings-match: ' + x)); console.log('bookings-match: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
