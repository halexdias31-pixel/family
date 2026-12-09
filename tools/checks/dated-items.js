/* @family. — tools/checks/dated-items.js A PERSON'S AND A LESSON'S DATES ARE DOCKET ITEMS (owner, 6 Dec, round 2; birthdays the model): over
   made-up tutors and lessons, backend/post-account.gs datedItemsPure_ gives exactly the items below, byte for byte: a DBS renewal three years
   (settings dbsYears) after the check, 29 February to 1 March; no item for a blank or placeholder date; a lesson's last day only from today
   on; and each one-off falls on its own day by the Docket's one expander (tickOccur_). No money in any. because: persons+word:time */
'use strict';
const WANT = '[{"id":"dbs-T1","title":"Renew Ann\'s DBS check","when":{"start":"2027-03-10"}},{"id":"dbs-T3","title":"Renew Cy\'s DBS check","when":{"start":"2027-03-01"}},'
  + '{"id":"ends-L1","title":"Dee — Maths: last lesson","when":{"start":"2026-12-18"}}]';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true });
  if (plant && plant.code) B.$(plant.code);
  const tutors = [{ id: 'T1', first: 'Ann', dbs: '2024-03-10' }, { id: 'T2', first: 'Bo', dbs: '' }, { id: 'T3', first: 'Cy', dbs: '2024-02-29' }, { id: 'T4', first: 'Di', dbs: '2000-01-01' }];
  const lessons = [{ id: 'L1', end: '2026-12-18', what: 'Dee — Maths' }, { id: 'L2', end: '2026-07-17', what: 'Ed — Physics' }, { id: 'L3', end: '', what: 'Fi — Art' }];
  const got = JSON.stringify(B.datedItemsPure_(tutors, lessons, '2026-12-06')), out = [];
  if (got !== WANT) out.push('the dated items are ' + got);
  JSON.parse(got).forEach(x => { const o = B.$('tickOccur_')(x, 0, B.$('tickMin_')('2030-01-01')).map(B.$('tickIso_'));
    if (o.length !== 1 || o[0] !== x.when.start + 'T00:00') out.push(x.id + ' does not fall once on its day: ' + JSON.stringify(o)); });
  if (/pence|price|£/i.test(got)) out.push('money in a dated item');
  return out;
}
module.exports = {
  fail: 'a dated Docket item moved', pass: 'DBS renewals and lessons\' last days, byte for byte, each on its own day',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'two years, not three', code: 'SHARED_SETTINGS.dbsYears = 2;' }, { what: 'a past last day kept', code: 'const __d = datedItemsPure_; datedItemsPure_ = (t, l, d) => __d(t, l, "2000-01-02");' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('dated-items: ' + x)); console.log('dated-items: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
