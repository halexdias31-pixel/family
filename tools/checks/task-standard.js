/* @family. — tools/checks/task-standard.js ONE TASK STANDARD (owner, 11 Dec: core fields when, length, price, place and people; place is a
   venue's person card; a title carries no prefix; one repeat rule), run as the backend runs (tools/lib/backend-vm.js):
   - js/shared-time.js taskStd_ brings every old shape to the standard (made-up rows: an every-8-hours line at home, an errand out, a dated
     one-off with its time, a weekly rule on a weekday, a prefixed title, a film whose notes open with its year and maker, a booking with its
     hours, listed dates, venue, children and costs), and taskStdFaults_ finds nothing left in any of them;
   - the anonymised owner Docket (tools/fixtures/owner-docket.js) repeats, counts, occurs and picks (tickNth_) the same before and after;
   - a booking's money worked out (taskMoney_) is what was stored, and the machine reads a standard booking by its standard names as it read the old (booking.gs
     bookingDatesOf_, bookingAt_, bookingPlace_, bookingHours_, bookingCost_);
   - the one save (post-account.gs listTidy_) stores no old key, and backend items.gs itemWrite_ refuses a task still not standard.
   Planted: a converter that changes nothing; a repeat reader blind to `repeat` { every, unit }. because: should.once+should.safe */
'use strict';
const NOWS = ['2026-12-07 07:30', '2026-12-07 15:00', '2026-12-08 23:30', '2026-12-14 09:00', '2026-12-28 13:00'];
const NAMES = { 'Made Up Library': 'V1', 'Kid One': 'K1', 'KidOne': 'K1', 'Kid Two': 'K2' };
const OLD = [
  { id: 'a', title: 'Floss', minutes: 2, place: 'home', every: 8, unit: 'hour' },
  { id: 'b', title: 'Shopping', minutes: 20, place: 'out', every: 8, unit: 'hour' },
  { id: 'c', title: 'Assignment', when: '2027-01-07', at: '23:59' },
  { id: 'd', title: 'Class', when: '2026-12-08T19:30', every: 1, unit: 'week', on: ['TU'] },
  { id: 'e', title: 'Car: book the service', place: 'out' },
  { id: 'f', title: 'Watch: A Film', notes: '2014, Some Maker. Not watched yet.', category: 'Movie' },
  { id: 'g', title: 'Food · Protein', minutes: 30, every: 8, unit: 'hour', notes: '- Eggs' },
  { id: 'h', title: 'Maths', activity: 'booking', hours_per_session: 2, venue: 'Made Up Library', room: 'na', price_total: 302.4, tutor_pay: 600, travel_paid: 0,
    admin_profit: 72, gross: 302.4, tutor_payout: 600, venue_cost: 0, card_fees: 0, discount_type: '%', discount_value: 55, net_profit: -297.6,
    session_dates: '10/11/26, 14/11/26, 17/11/26', weekday: 'Tuesday, Saturday', start_time: { $d: 0.708333333333333 }, max_students: 4,
    open_to_others: true, for_children: 'Kid One, Kid Two, Someone else' }];
const WANT = {
  a: { id: 'a', title: 'Floss', length: 2, place: 'POWN', repeat: { every: 8, unit: 'hour' } },
  b: { id: 'b', title: 'Shopping', length: 20, repeat: { every: 8, unit: 'hour' } },
  c: { id: 'c', title: 'Assignment', when: '2027-01-07T23:59' },
  d: { id: 'd', title: 'Class', when: '2026-12-08T19:30', repeat: { every: 1, unit: 'week', on: ['TU'] } },
  e: { id: 'e', title: 'book the service', category: 'car' },
  f: { id: 'f', title: 'A Film', notes: 'Not watched yet.', category: 'film', year: 2014, by: 'Some Maker' },
  g: { id: 'g', title: 'Protein', length: 30, repeat: { every: 8, unit: 'hour' }, notes: '- Eggs', category: 'food' } };
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), out = [];
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const ctx = 'const N = ' + JSON.stringify(NAMES) + ', ctx = { home: "POWN", nameToId: n => N[n] || "" };';
  const got = JSON.parse($(ctx + ' return JSON.stringify(' + JSON.stringify(OLD) + '.map(x => taskStd_(x, ctx).task));'));
  got.forEach(x => { const w = WANT[x.id]; if (w && JSON.stringify(x, Object.keys(x).sort()) !== JSON.stringify(w, Object.keys(w).sort())) out.push('taskStd_ gives ' + JSON.stringify(x) + ', not ' + JSON.stringify(w)); });
  const bk = got.find(x => x.id === 'h') || {};
  if (bk.length !== 120 || bk.price !== 302.4 || bk.place !== 'V1' || JSON.stringify(bk.people) !== '["K1","K2"]' || bk.people_max !== 4 || bk.open !== true
    || JSON.stringify(bk.when) !== '["2026-11-10T17:00","2026-11-14T17:00","2026-11-17T17:00"]' || !bk.costs || bk.costs.tutor_pay !== 600 || bk.costs.admin_profit !== 72
    || 'gross' in bk || 'net_profit' in bk || !/Someone else/.test(bk.notes || '')) out.push('the booking is ' + JSON.stringify(bk));
  const left = JSON.parse($('return JSON.stringify(' + JSON.stringify(got) + '.map(taskStdFaults_).filter(f => f.length));'));
  if (left.length) out.push('still not standard: ' + JSON.stringify(left));
  const old = JSON.parse($('return JSON.stringify(taskStdFaults_(' + JSON.stringify(OLD[0]) + ').concat(taskStdFaults_(' + JSON.stringify(OLD[4]) + ')));'));
  if (!old.some(f => /minutes/.test(f)) || !old.some(f => /title starts/.test(f)) || !old.some(f => /place/.test(f))) out.push('taskStdFaults_ misses the old: ' + JSON.stringify(old));
  /* THE MONEY, worked out, the same as was stored; the machine reads the standard booking as the old. */
  const m = JSON.parse($('return JSON.stringify(taskMoney_(' + JSON.stringify(bk) + '));'));
  if (m.gross !== 302.4 || m.tutor_payout !== 600 || m.net_profit !== -297.6) out.push('taskMoney_ gives ' + JSON.stringify(m));
  const rd = JSON.parse($('const W = { V1: "Made Up Library", K1: "Kid One", K2: "Kid Two" }, nm = v => W[v] || v, j = ' + JSON.stringify(bk) + ', at = bookingAt_(j);'
    + ' return JSON.stringify({ price: j.price, hours: bookingHours_(j), place: bookingPlace_(j, nm), dates: bookingDatesOf_(j).join(", "), time: at.time, day: at.day, max: j.people_max, open: j.open, tutor_pay: bookingCost_(j, "tutor_pay") });'));
  [['price', 302.4], ['hours', 2], ['place', 'Made Up Library'], ['dates', '10/11/26, 14/11/26, 17/11/26'], ['time', '17:00:00'],
    ['day', 'Tuesday, Saturday'], ['max', 4], ['open', true], ['tutor_pay', 600]].forEach(([k, v]) => { if (rd[k] !== v) out.push('the machine reads ' + k + ' as ' + JSON.stringify(rd[k]) + ', not ' + JSON.stringify(v)); });
  /* THE OWNER'S DOCKET, BEFORE AND AFTER: every repeat, count, occurrence and pick the same. */
  const items = require('../fixtures/owner-docket.js').CELL().lists[0].items;
  const look = it => $('const it = ' + JSON.stringify(it) + '; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => { const t = tickMin_(now.replace(" ", "T"));'
    + ' return it.map(x => [x.title, every_(x), rruleOf_(x), tickCount_(x, now), tickNth_(x, now.replace(" ", "T")), tickOccur_(x, t, t + 40 * TICK_DAY_MIN).slice(0, 5)]); }));');
  const std = JSON.parse($('return JSON.stringify(' + JSON.stringify(items) + '.map(x => taskStd_(x, { home: "POWN" }).task));'));
  const tt = x => String(x.title || '');
  const a = JSON.parse(look(items.filter(x => !x.at))), b = JSON.parse(look(std.filter((x, i) => !items[i].at)));
  a.forEach((r, n) => r.forEach((x, i) => { const y = b[n][i]; x[0] = y[0] = ''; if (JSON.stringify(x) !== JSON.stringify(y)) out.push('the Docket\'s "' + tt(items.filter(z => !z.at)[i]) + '" at ' + NOWS[n] + ' reads ' + JSON.stringify(y) + ', was ' + JSON.stringify(x)); }));
  /* THE ONE SAVE stores nothing old. */
  const saved = JSON.parse($('return JSON.stringify(listTidy_("task", ' + JSON.stringify(OLD.slice(0, 7).map(x => Object.assign({ made_by: 'POWN' }, x))) + ', "as-is").map(taskStdFaults_).filter(f => f.length));'));
  if (saved.length) out.push('the one save stores the old: ' + JSON.stringify(saved));
  if (!/taskStdFaults_\(given\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'backend', 'items.gs'), 'utf8'))) out.push('itemWrite_ does not refuse a task still not standard');
  return out.slice(0, 12);
}
module.exports = { fail: 'a task is not brought to the one standard, or reads differently once it is', pass: 'every old task shape brought to the standard, read the same, and no save stores the old',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a converter that changes nothing', code: 'taskStd_ = x => ({ task: x, changed: [], left: [] });' },
    { what: 'a repeat reader blind to repeat { every, unit }', code: 'repeatSrc_ = i => i;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('task-standard: ' + x)); console.log('task-standard: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
