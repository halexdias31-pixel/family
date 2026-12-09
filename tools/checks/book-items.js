/* @family. — tools/checks/book-items.js BOOKING A PLACE BEFORE A LESSON IS A DOCKET ITEM (owner, 6 Dec, round 2): over made-up lessons, backend/
   post-account.gs bookItemsPure_ gives exactly the items below, byte for byte: `book_days` before the next lesson at a place whose fields hold
   it; none for a place without it, a blank or zero, or a lesson with no next one; each falls once on its own day (tickOccur_). because: persons+word:time */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true });
  if (plant && plant.code) B.$(plant.code);
  const L = [{ id: 'L1', place: 'Hall', days: 7, next: '2026-12-10' }, { id: 'L2', place: 'Pool', days: '2', next: '2027-01-01' }, { id: 'L3', place: 'Home', days: '', next: '2026-12-08' },
    { id: 'L4', place: 'Gym', days: 0, next: '2026-12-08' }, { id: 'L5', place: 'Barn', days: 3, next: '' }, { id: 'L6', place: 'Old', days: 3, next: '2026-11-01' }];
  const got = B.bookItemsPure_(L, '2026-12-06'), out = [];
  const want = [{ id: 'book-L1-2026-12-10', title: 'Book Hall for Thu 10 Dec', when: { start: '2026-12-03' } }, { id: 'book-L2-2027-01-01', title: 'Book Pool for Fri 1 Jan 2027', when: { start: '2026-12-30' } }];
  if (JSON.stringify(got) !== JSON.stringify(want)) out.push('the booking items are ' + JSON.stringify(got));
  if (!/^Book Hall for /.test((got[0] || {}).title || '')) out.push('a title does not say the place: ' + JSON.stringify(got[0]));
  got.forEach(x => { const o = B.$('tickOccur_')(x, 0, B.$('tickMin_')('2030-01-01')).map(B.$('tickIso_'));
    if (o.length !== 1 || o[0] !== x.when.start + 'T00:00') out.push(x.id + ' does not fall once on its day: ' + JSON.stringify(o)); });
  return out;
}
module.exports = {
  fail: 'a booking item moved', pass: 'each place with book_days booked that many days before its next lesson, byte for byte',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'one day too few', code: 'const __b = bookItemsPure_; bookItemsPure_ = (l, t) => __b((l || []).map(x => Object.assign({}, x, { days: +x.days - 1 })), t);' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('book-items: ' + x)); console.log('book-items: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
