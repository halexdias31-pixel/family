/* @family. — tools/checks/repeat-until.js A REPEAT MAY END (owner, 9 Dec, data/settings/owner.json decisions): every repeat form the one
   reader reads (js/shared-time.js repeatRead_: every N hours, days, weeks; weekdays; a day of the month; yearly; the one add-task form's
   daily, weekly, monthly, yearly) is read as a repeat, keeps its `end` (the until date) through repeatWrite_, has an occurrence before it and
   none after it (tickOccur_), and is past its end after it (tickEnded_); the one add-task form offers the repeat and the end (kinds.json task
   list.details); an ended repeat stays on the Docket (tickSort_: past items stay). Made-up tasks only.
   Planted: the end ignored; monthly unread. because: word:time+should.once */
'use strict';
let B;
const FORMS = [{ every: 5, unit: 'hour' }, { every: 1, unit: 'day' }, { every: 2, unit: 'week' }, { unit: 'week', on: 'MO,TH' }, { unit: 'month', on: '5' },
  { rrule: 'FREQ=YEARLY' }, { rrule: 'FREQ=WEEKLY;BYDAY=TU' }, { repeat: 'daily' }, { repeat: 'weekly' }, { repeat: 'monthly' }, { repeat: 'yearly' }];
function faults(plant) {
  plant = plant || {};
  B = B || require('../lib/backend-vm.js').load();
  const $ = c => B.$('(() => {' + c + '})()'), out = [];
  if (plant.code) $(plant.code);
  const K = require('../lib/kinds-src.js').kindsJson(), F = ((K.kinds.task.list || {}).details || []).map(x => x.f);
  ['repeat', 'end'].forEach(f => { if (F.indexOf(f) < 0) out.push('the one add-task form does not offer ' + f); });
  const got = JSON.parse($('return JSON.stringify(' + JSON.stringify(FORMS) + '.map(f => { const x = Object.assign({ title: "Made up", when: "2026-01-05T09:00", end: "2027-01-10" }, f);'
    + ' const r = repeatRead_(x), y = repeatWrite_(Object.assign({}, x), r), o = tickOccur_(x, tickMin_("2026-01-01"), tickMin_("2029-01-01")), e = tickEnd_(x);'
    + ' return { f: JSON.stringify(f), rep: !!r, kept: y.end === x.end && JSON.stringify(repeatRead_(y)) === JSON.stringify(r), before: o.filter(m => m <= e).length, after: o.filter(m => m > e).length,'
    + ' ended: tickEnded_(x, "2027-01-11T00:00") && !tickEnded_(x, "2027-01-10T23:00"), stays: tickSort_([x], "2027-06-01 09:00", []).open.length === 1 }; }));'));
  got.forEach(g => {
    if (!g.rep) out.push(g.f + ' is not read as a repeat');
    if (!g.kept) out.push(g.f + ' does not keep its end and repeat through repeatWrite_');
    if (!g.before) out.push(g.f + ' has no occurrence before its end');
    if (g.after) out.push(g.f + ' has ' + g.after + ' occurrence(s) after its end');
    if (!g.ended) out.push(g.f + ' is not past its end the day after');
    if (!g.stays) out.push(g.f + ' drops off the Docket after its end');
  });
  return out;
}
module.exports = { fail: 'a repeat does not stop at its end, or the form cannot say it', pass: 'every repeat form stops after its end (until), kept by the one writer, offered on the one form; ended ones stay',
  run: (t, tr, p) => { B = null; const f = faults(p); B = null; return f; },
  breaks: [{ what: 'the end ignored', code: 'const __o = tickOccur_; tickOccur_ = (it, a, b, o) => __o(Object.assign({}, it, { end: "" }), a, b, o);' }, { what: 'monthly unread', code: 'const __r = repeatRead_; repeatRead_ = i => (i && i.repeat === "monthly" ? null : __r(i));' }] };
if (require.main === module) { const f = module.exports.run(); f.forEach(x => console.error('repeat-until: ' + x));
  module.exports.breaks.forEach(b => { if (!module.exports.run(null, null, b).length) console.error('repeat-until: break not caught: ' + b.what); });
  console.log('repeat-until: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
