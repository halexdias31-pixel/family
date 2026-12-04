#!/usr/bin/env node
/* @family. — tools/booking-inbox.js THE BOOKING INBOX CHECK (owner, 3 Dec: one way in): backend/access-job-bookingInbox.gs in the backend vm, on
   made-up people. No tab is made (the inbox is things); an old tab's row books through postAddLesson_ (subject and level from the learner's facts; the learner's cell holds it, the row goes,
   a backup row is kept); a second row at the same time clashes, stays, and says why in `result`; an unknown learner is refused; nothing is sent to
   anyone (tutor, learner, carer): the keeper tells them himself. because: should.once (one write path; shown only to those who need it) */
'use strict';
const { load, book } = require('./lib/backend-vm.js');
const { main } = require('./lib/gen.js');

function run() {
  const props = {};
  const PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) };
  const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {}, tryLock: () => true }) };
  const ctx = load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { PropertiesService, LockService } }), B = book();
  const people = [
    { person_id: 'P-K', first_name: 'Kee', last_name: 'Per', role: 'admin', email: 'keeper@example.test', lessons: JSON.stringify({ v: 1, lessons: [], places: [{ id: 'PL-1', name: 'Online' }] }) },
    { person_id: 'P-T', first_name: 'Tu', last_name: 'Tor', role: 'tutor', email: 'tutor@example.test', lessons: JSON.stringify({ v: 1, lessons: [], places: [{ id: 'PL-2', name: 'Online' }] }) },
    { person_id: 'P-T2', first_name: 'Two', last_name: 'Teach', role: 'tutor', email: 'tutor2@example.test' },
    { person_id: 'P-C', first_name: 'Carer', last_name: 'One', role: 'client', email: 'carer@example.test' },
    { person_id: 'P-L', first_name: 'Lea', last_name: 'Rner', handle: 'lea', role: 'student', email: 'learner@example.test' },
  ];
  B.tabs.items = B.sheet('items', [['id', 'kind', 'data_1']].concat(people.map(p => [p.person_id, 'person', JSON.stringify(p)]))
    .concat([['F-1', 'fact', JSON.stringify({ who: 'P-L', what: 'subjects', value: 'Maths' })], ['F-2', 'fact', JSON.stringify({ who: 'P-L', what: 'course', value: 'GCSE' })]]));
  B.tabs.items.getParent = () => B.ss;
  B.tabs.things = B.sheet('things', B.tabs.items.v.map((r, i) => (i ? [r[0], r[1], '', '', '', '', r[2]] : ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields']))); /* the store reads things only (4 Dec) */
  B.tabs.things.getParent = () => B.ss;
  /* THE KEPT PLACES ARE PLACE THINGS (owner, 4 Dec): each in the set of the one who keeps it. */
  B.tabs.things.v.push(['PL-1', 'place', '"Online"', 'place', '["P-K"]', '', '{"id":"PL-1"}'], ['PL-2', 'place', '"Online"', 'place', '["P-T"]', '', '{"id":"PL-2"}']);
  ctx.findSheet_ = at => B.tabs[at.names[0]] || null;
  const sent = [];
  ctx.notify = (to, subject) => { sent.push(S(to)); return true; };
  ctx.deliver_ = (to) => { sent.push(S(to)); return {}; };
  ctx.ownerEmail_ = () => 'keeper@example.test';
  ctx.acceptedParents = id => (id === 'P-L' ? [ctx.findPerson('', 'P-C')] : []);
  ctx.jsonOut = o => o;
  ctx.serverPrice_ = () => ({ price: 40, tutorPay: 25 });
  const S = v => (v == null ? '' : String(v));
  const fail = [];
  /* NO TAB IS MADE (owner, 4 Dec: the inbox is things); an old tab still in the Ledger is read while it has rows. */
  const r0 = ctx.bookingInboxRun_();
  if (B.tabs.booking_inbox) fail.push('a booking_inbox tab was made (' + r0 + ')');
  const ib = B.tabs.booking_inbox = B.sheet('booking_inbox', [ctx.$('BOOKING_INBOX_COLS')]);
  const row = (learner, start) => ['learner', 'tutor', 'subject', 'level', 'place', 'start', 'minutes', 'repeat', 'end', 'delete', 'result']
    .map(k => ({ learner, tutor: 'Tu Tor', place: 'Online', start, minutes: '60' })[k] || '');
  ib.v.push(row('lea', '2026-11-27 16:00'));
  const r1 = ctx.bookingInboxRun_();
  ctx.clearCache();
  const got = ctx.allLessons_().map(x => x.ls).filter(l => l.learnerId === 'P-L');
  if (got.length !== 1) fail.push('a row did not book: ' + r1);
  else if (got[0].tutorId !== 'P-T') fail.push('the tutor column was not used');
  if (ib.v.length !== 2 || S(ib.v[1][10]) !== 'done') fail.push('the booked row was not kept and marked done');
  if (!B.tabs.backup_booking_inbox || B.tabs.backup_booking_inbox.v.length !== 1) fail.push('no backup row');
  ib.v.push(row('Lea Rner', '2026-11-27 16:30'), row('Nobody Here', '2026-11-28 10:00'));
  const r2 = ctx.bookingInboxRun_();
  ctx.clearCache();
  const res = ib.v.slice(2).map(r => S(r[10]));
  if (ib.v.length !== 4 || !/clash|already teaches/i.test(res[0]) || S(ib.v[2][0]) !== 'Lea Rner' || S(ib.v[2][5]) !== '2026-11-27 16:30') fail.push('a clash was not refused and left with its cells: ' + r2);
  if (!/no learner/.test(res[1] || '')) fail.push('an unknown learner was not refused: ' + r2);
  if (ctx.allLessons_().map(x => x.ls).filter(l => l.learnerId === 'P-L').length !== 1) fail.push('a refused row wrote');
  ib.v.push(['lea', 'Two Teach', '', '', 'Online', '2026-11-29 10:00', '60', '', '', '', '']);
  const r3 = ctx.bookingInboxRun_();
  ctx.clearCache();
  const got3 = ctx.allLessons_().map(x => x.ls).filter(l => l.learnerId === 'P-L').filter(x => x.tutorId === 'P-T2');
  if (got3.length !== 1 || got3[0].placeId !== 'PL-1') fail.push('a tutor with no places did not book at the keeper\'s "Online": ' + r3);
  ib.v.push(['lea', 'Two Teach', '', '', 'Online', '2026-11-30 03:00', '60', '', '', '', '']);
  const r4 = ctx.bookingInboxRun_();
  ctx.clearCache();
  if (ctx.allLessons_().map(x => x.ls).filter(l => l.learnerId === 'P-L').filter(x => x.tutorId === 'P-T2').length !== 2) fail.push('a tutor with no timetable was refused at a time agreed outside the site: ' + r4);
  /* AN INBOX THING (owner, 4 Dec): a things row of kind inbox, to booking, not yet applied, books by the same run and is marked applied. */
  B.tabs.things.v.push(['', 'inbox', '', '', '', '', JSON.stringify({ to: 'booking', learner: 'lea', tutor: 'Tu Tor', place: 'Online', start: '2026-12-01 10:00', minutes: '60', status: 'not yet applied' })]);
  ctx.clearCache();
  const r5 = ctx.bookingInboxRun_();
  ctx.clearCache();
  const d5 = JSON.parse(S((B.tabs.things.v.find(r => r[1] === 'inbox') || [])[6]) || '{}');
  if (d5.status !== 'applied' || ctx.allLessons_().map(x => x.ls).filter(l => l.learnerId === 'P-L').filter(x => x.tutorId === 'P-T').length !== 2) fail.push('an inbox thing was not booked and marked applied: ' + r5);
  const r6 = ctx.bookingInboxRun_();
  if (!/nothing to do/.test(r6) && !/0 row/.test(r6)) fail.push('an applied inbox thing ran again: ' + r6);
  if (sent.length) fail.push('an inbox booking sent something (the keeper tells them himself): ' + sent.join(', '));
  return fail;
}
main(module, () => {
  const fail = run();
  if (fail.length) { console.error('booking-inbox: FAIL\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('booking-inbox: ok (a row books, a clash and an unknown learner are refused and left, nothing sent)');
});
// @check (tools/check.js runs it in CI)
