/* @family. — tools/checks/lesson-dates.js A LESSON'S DATES ARE A DOCKET TASK'S (owner, 6 Dec: lessons as Docket tasks, only if their dates come
   out byte-identical): backend/booking.gs lessonOccurPure_ expands a lesson's rule with the Docket's one expander (js/shared-time.js
   tickOccur_), its EXDATE, moves and RDATE applied as before. Over a made-up set of lessons (every rule shape a lesson holds: one-off, daily,
   weekly, INTERVAL, BYDAY, COUNT, UNTIL, other FREQs said as one-offs, starts with seconds or a zone, removed, moved and added dates, each up
   to a day, a far day or no day), the dates must hash to tools/fixtures/lesson-dates.sha256, worked out by the old expander before the change,
   so no lesson date moves (and with it no amount: tools/checks/price-one.js). `--lines` prints them. because: should.once+owner */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HASH = path.join(__dirname, '..', 'fixtures', 'lesson-dates.sha256');
function lines(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true });
  if (plant && plant.code) B.$(plant.code);
  const occ = B.$('lessonOccurPure_'), out = [];
  let seed = 7; const R = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const day = () => '2026-' + String(1 + R(12)).padStart(2, '0') + '-' + String(1 + R(28)).padStart(2, '0');
  const tm = () => String(R(24)).padStart(2, '0') + ':' + ['00', '30', '15'][R(3)];
  for (let i = 0; i < (plant ? 400 : 6000); i++) {
    const start = day() + 'T' + tm() + ['', ':00', ':00Z'][R(3)], parts = [];
    const f = ['', 'FREQ=WEEKLY', 'FREQ=DAILY', 'FREQ=WEEKLY', 'FREQ=MONTHLY', 'FREQ=HOURLY', 'RRULE:FREQ=WEEKLY', 'freq=daily'][R(8)];
    if (f) { parts.push(f); if (R(3) === 0) parts.push('INTERVAL=' + (1 + R(3)));
      if (/WEEKLY/.test(f) && R(3) === 0) parts.push('BYDAY=' + ['MO', 'WE', 'MO,TH', 'SA,SU'][R(4)]);
      if (R(4) === 0) parts.push('COUNT=' + (1 + R(20))); else if (R(4) === 0) parts.push('UNTIL=' + day().replace(/-/g, '')); }
    const it = { when: start, rrule: parts.join(';') }; /* its start as its one when (whenRead_) */
    if (R(4) === 0) it.exdate = start.slice(0, 16) + ',' + day() + 'T' + start.slice(11, 16);
    if (R(5) === 0) it.moved = [start.slice(0, 16) + '=' + day() + 'T' + tm()];
    if (R(6) === 0) it.rdate = [day() + 'T' + tm()];
    const until = R(10) === 0 ? '' : ['2026-12-31', '2027-06-30', day()][R(3)];
    out.push(JSON.stringify(it).replace('"when":', '"start":') + ' ' + until + ' ' + JSON.stringify(occ(it, until)));
  }
  return out;
}
const hashOf = L => crypto.createHash('sha256').update(L.join('\n')).digest('hex') + ' ' + L.length;
function faults(plant) {
  const want = fs.readFileSync(HASH, 'utf8').trim(), L = lines(plant), got = hashOf(L);
  if (plant) return got.split(' ')[0] === hashOf(lines(null).slice(0, L.length)).split(' ')[0] ? [] : ['the dates moved'];
  return got === want ? [] : ['the lesson dates hash to ' + got + ', not ' + want + ' (worked out before lessons were Docket tasks)'];
}
module.exports = {
  fail: 'a lesson date moved',
  pass: 'every lesson date as it was, by the Docket\'s one expander',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'an EXDATE ignored', code: 'const __o = lessonOccurPure_; lessonOccurPure_ = (it, u) => __o(Object.assign({}, it, { exdate: [] }), u);' }],
};
if (require.main === module) {
  if (process.argv[2] === '--lines') { lines(null).forEach(l => console.log(l)); process.exit(0); }
  if (process.argv[2] === '--hash') { console.log(hashOf(lines(null))); process.exit(0); }
  const f = faults(null); f.forEach(x => console.error('lesson-dates: ' + x)); console.log('lesson-dates: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
