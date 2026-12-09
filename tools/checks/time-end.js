/* @family. — tools/checks/time-end.js ONE TIME MODEL FOR TASKS, WITH AN END (Mark 2, items 5 and 7): a task's occurrences come only from
   js/shared-time.js tickOccur_ (start, minutes, repeat, exceptions, end). Run in the backend as it runs (tools/lib/backend-vm.js), made-up items:
   no occurrence after a task's `end`; nothing before it changes; an exception still drops its day; a repeat past its end stays on the
   Docket, open (owner, 9 Dec: nothing drops out by time); a lesson's `end` bounds it the same (owner, 7 Dec: one end; billing passes its own bound, booking.gs lessonOccurPure_). because: word:time */
'use strict';
let B;
function faults(plant) {
  B = B || require('../lib/backend-vm.js').load();
  const occ = plant && plant.occur || ((it, a, b) => B.tickOccur_ ? B.tickOccur_(it, a, b) : B.$('tickOccur_')(it, a, b));
  const $ = n => B.$(n), M = $('tickMin_'), iso = $('tickIso_'), out = [];
  /* on rows: each made-up item first written to a person's Docket rows on a book() and read back (tools/lib/docket-rows.js). */
  const via = it => (plant && plant.rows ? require('../lib/docket-rows.js').trip(it) : it);
  const list = (it, a, b) => [...occ(via(it), M(a), M(b))].map(iso).join(' ');
  const wk = { title: 'Bins', when: '2026-12-01T07:00', rrule: 'FREQ=WEEKLY', minutes: 5 };
  const all = list(wk, '2026-11-01', '2027-02-01'), cut = list(Object.assign({ end: '2026-12-22' }, wk), '2026-11-01', '2027-02-01');
  if (all !== '2026-12-01T07:00 2026-12-08T07:00 2026-12-15T07:00 2026-12-22T07:00 2026-12-29T07:00 2027-01-05T07:00 2027-01-12T07:00 2027-01-19T07:00 2027-01-26T07:00') out.push('a weekly task with no end: ' + all);
  if (cut !== '2026-12-01T07:00 2026-12-08T07:00 2026-12-15T07:00 2026-12-22T07:00') out.push('a weekly task ending 2026-12-22 (that day kept): ' + cut);
  const ex = list(Object.assign({ end: '2026-12-22', exdate: ['2026-12-08T07:00'] }, wk), '2026-11-01', '2027-02-01');
  if (ex !== '2026-12-01T07:00 2026-12-15T07:00 2026-12-22T07:00') out.push('an exception with an end: ' + ex);
  const at = list(Object.assign({ end: '2026-12-15T06:00' }, wk), '2026-11-01', '2027-02-01');
  if (at !== '2026-12-01T07:00 2026-12-08T07:00') out.push('an end at a moment: ' + at);
  const ev = { title: 'Water', when: '2026-12-01T00:00', every: 1, unit: 'day' }, evEnd = list(Object.assign({ end: '2026-12-02' }, ev), '2026-12-01', '2026-12-10');
  if (evEnd !== '2026-12-01T00:00 2026-12-02T00:00') out.push('every day, ending 2026-12-02: ' + evEnd);
  const ls = { kind: 'lesson', learners: ['P1'], when: '2026-12-01T16:00', rrule: 'FREQ=WEEKLY', end: '2026-12-08' };
  const lsAt = list(ls, '2026-11-01', '2027-01-01'); if (lsAt !== '2026-12-01T16:00 2026-12-08T16:00') out.push('a lesson\'s end not read by the one time model: ' + lsAt);
  const ended = $('tickEnded_'), rep = { title: 'Stretch', every: 3, end: '2026-12-04' };
  if (!ended(rep, '2026-12-05 09:00') || ended(rep, '2026-12-04 23:59') || ended({ every: 3 }, '2030-01-01 00:00')) out.push('tickEnded_: wrong side of the end');
  const g = $('tickSort_')([rep, { title: 'Read', every: 3 }], '2026-12-05 09:00', []);
  if (g.open.indexOf(0) < 0 || g.open.concat(g.later).indexOf(1) < 0) out.push('tickSort_: a repeat past its end dropped off the Docket (it stays, open)');
  /* MONTHLY ON A DAY OF THE MONTH (owner, 5 Dec): the 25th every month; the last day, February's 28th or 29th; the 31st only where it exists. */
  const bills = list({ title: 'Bills', when: '2026-12-25T09:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=25' }, '2026-12-01', '2027-04-30');
  if (bills !== '2026-12-25T09:00 2027-01-25T09:00 2027-02-25T09:00 2027-03-25T09:00 2027-04-25T09:00') out.push('monthly on the 25th: ' + bills);
  const rent = list({ title: 'Rent', when: '2026-12-31T09:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1' }, '2026-12-01', '2027-05-01');
  if (rent !== '2026-12-31T09:00 2027-01-31T09:00 2027-02-28T09:00 2027-03-31T09:00 2027-04-30T09:00') out.push('monthly on the last day: ' + rent);
  const leap = list({ title: 'Rent', when: '2028-01-31T09:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1' }, '2028-02-01', '2028-03-01');
  if (leap !== '2028-02-29T09:00') out.push('the last day of a leap February: ' + leap);
  const d31 = list({ title: 'X', when: '2027-01-31T09:00', rrule: 'FREQ=MONTHLY' }, '2027-01-01', '2027-06-01');
  if (d31 !== '2027-01-31T09:00 2027-03-31T09:00 2027-05-31T09:00') out.push('monthly on the 31st (no 31st, no occurrence): ' + d31);
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'end ignored', occur: (it, a, b) => B.$('tickOccur_')(Object.assign({}, it, { end: '' }), a, b) }],
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('time-end: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0);
  if (!caught) console.error('time-end: a planted break was not caught');
  console.log('time-end: ' + (f.length || !caught ? 'FAIL' : 'ok'));
  process.exit(f.length || !caught ? 1 : 0);
}
