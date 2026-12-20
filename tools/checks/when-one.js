/* @family. — tools/checks/when-one.js ONE WHEN (owner, 9 Dec: a task's due date and a lesson's time are the same field): whenWrite_ writes
   each form (a time, a day, a start with a rule or a cycle, a lesson's dates) in its shortest `when`, and whenRead_ reads it back the same.
   Planted: a reader that drops the dates. because: should.once */
'use strict';
const L = () => require('../lib/docket-rows.js');
/* EACH FORM ROUND-TRIPS: whenWrite_ writes the shortest form, whenRead_ reads it back the same. */
function forms(plant) {
  const $ = L().book({ v: 1, lists: [{ name: 'Docket', tasks: [{ title: 'Start' }] }] }).$;
  if (plant && plant.code) $(plant.code);
  const r = $('return JSON.stringify(' + JSON.stringify([
    [{}, { start: '2026-12-10T09:00' }, '"2026-12-10T09:00"'], [{}, { day: '2026-12-10' }, '"2026-12-10"'], [{}, { start: '2026-12-10' }, '{"start":"2026-12-10"}'],
    [{ rrule: 'FREQ=YEARLY' }, { start: '2000-05-01' }, '"2000-05-01"'], [{ every: 3 }, { start: '2026-12-01' }, '{"start":"2026-12-01"}'],
    [{ learners: ['P1'] }, { dates: ['2026-12-12T10:00'] }, '["2026-12-12T10:00"]'], [{ learners: ['P1'], rrule: 'FREQ=WEEKLY' }, { start: '2026-12-12T10:00', dates: ['2026-12-12T10:00'] }, '{"start":"2026-12-12T10:00","dates":["2026-12-12T10:00"]}']])
    + '.map(([x, w, want]) => { const y = whenWrite_(Object.assign({}, x), Object.assign({ start: null, dates: [], day: null }, w)), back = whenRead_(y);'
    + ' return JSON.stringify(y.when) === want && JSON.stringify(back) === JSON.stringify(Object.assign({ start: null, dates: [], day: null }, w)) ? "" : JSON.stringify([x, w, y.when, back]); }).filter(Boolean));');
  return r === '[]' ? [] : ['a form does not round-trip: ' + r];
}
module.exports = { fail: 'a task or lesson time does not round-trip through the one `when`', pass: 'every form of a time is written in the one `when` and read back the same',
  run: (t, tr, p) => forms(p),
  breaks: [{ what: 'a reader that drops the dates', code: 'const __r = whenRead_; whenRead_ = x => Object.assign(__r(x), { dates: [] });' }] };
if (require.main === module) { const f = module.exports.run(); f.forEach(x => console.error('when-one: ' + x)); console.log('when-one: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
