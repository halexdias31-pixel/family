/* @family. — tools/checks/price-one.js ONE PRICE, PROVEN (refactor S4a): every price the backend works out, over the made-up grid
   (tools/fixtures/made-up.js PRICE: every tutor, place, setting, subject set, discount, seat count and run of dates, levels, days, times and
   lengths in turn), run as the backend runs it (tools/lib/backend-vm.js): serverPrice_ (a booking), lessonPrice_ (a lesson's pence) and
   lessonMoneyOf_ (a lesson priced seat by seat). The lines must hash to tools/fixtures/prices.sha256, worked out on the path before S4a, so no
   amount moves. And no backend file works pounds into pence or splits a price itself: js/core-price.js does (lessonPence_, seatPence_).
   `node tools/checks/price-one.js --lines` prints the lines, to compare two trees. because: keeper (one formula, the owner's, 5 Dec) */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PRICE } = require('../fixtures/made-up.js');
const ROOT = path.join(__dirname, '..', '..');
let B;

/* THE GRID'S SITE DATA, in the shape priceData_ gives it: every tutor teaches every subject, is free and is happy at every place. */
function siteData(set) {
  const subjects = [].concat(...PRICE.subjects).filter((x, i, a) => a.indexOf(x) === i);
  return {
    tutors: PRICE.tutors.map(t => Object.assign({ role: 'Tutor', keeper: false, teaches: subjects, avail: {}, lengths: [], busy: {}, venues: PRICE.venues.map(v => v.title) }, t)),
    venues: PRICE.venues, multipliers: { levels: { GCSE: 1.05 }, subjects: { Physics: 1.1 }, subjectsEta: { Physics: 1.1 }, days: { Saturday: 1.2 }, times: { '09:00': 1.1 } },
    constants: { vars: set }, promotions: [],
  };
}

function lines(plant) {
  /* a planted break gets a backend of its own, so it never leaks into the real run */
  const V = plant ? require('../lib/backend-vm.js').load({ at: true }) : (B = B || require('../lib/backend-vm.js').load({ at: true }));
  const $ = n => V.$(n), out = [];
  let data = null;
  V.__price = () => data;
  $('priceData_ = () => __price()');
  if (plant && plant.code) $(plant.code);
  const serverPrice = $('serverPrice_'), lessonPrice = $('lessonPrice_'), lessonMoneyOf = $('lessonMoneyOf_');
  /* a planted break needs only a slice to show it is caught */
  const tutors = PRICE.tutors.concat([{ title: '' }]).slice(0, plant ? 1 : 99);
  let i = 0;
  PRICE.settings.slice(0, plant ? 1 : 99).forEach((set, si) => {
    data = siteData(set);
    tutors.forEach(t => PRICE.venues.forEach(v => PRICE.subjects.forEach(subj => PRICE.discounts.forEach(d => PRICE.seats.forEach(n => PRICE.dates.forEach(ds => {
      const level = PRICE.levels[i % 2], day = PRICE.days[(i >> 1) % 2], time = PRICE.times[(i >> 2) % 2], hours = PRICE.hours[(i >> 3) % 2];
      i++;
      const body = { requestedTutor: t.title || 'No preference', subject: subj.join(', '), level, n, location: v.title, hosting: v.takesAllSeats ? 'TRUE' : '',
        day, time, hours, slots: 'x', dates: ds.join(','), discountType: d ? d.type : '', discountValue: d ? d.value : '', discountCode: d ? 'X' : '' };
      const key = [si, t.title || '-', v.title, subj.join('+'), d ? d.type + d.value : '0', n, ds.length, level, day, time, hours].join('|');
      let a;
      try { a = JSON.stringify(serverPrice(body, data)); } catch (e) { a = 'error ' + e.message; }
      out.push(key + ' booking ' + a);
      if (!t.title) return;
      const row = { person_id: t.personId, first_name: t.title.split(' ')[0], last_name: t.title.split(' ')[1], role: 'tutor' };
      const iso = ds.map(x => x.split('/').reverse().join('-') + 'T' + time);
      const b = { subject: subj.join(', '), level, venue: v.title === 'Online' ? '' : v.title, meet: v.title === 'Online' ? 'https://meet.invalid/x' : '' };
      let c;
      try { c = JSON.stringify(lessonPrice(b, row, iso, hours * 60, n)); } catch (e) { c = 'error ' + e.message; }
      out.push(key + ' lesson ' + c);
      if (n < 2) return;
      V.__row = row;
      $('findPerson = () => __row; allPlaces_ = () => []');
      let m;
      try { m = JSON.stringify(lessonMoneyOf({ tutorId: t.personId, dates: iso, minutes: hours * 60, subject: b.subject, level, venue: b.venue, meet: b.meet,
        varies: true, learners: Array.from({ length: n }, (_, j) => 'L' + j) })); } catch (e) { m = 'error ' + e.message; }
      out.push(key + ' seats ' + m);
    }))))));
  });
  return out;
}
const hash = ls => crypto.createHash('sha256').update(ls.join('\n')).digest('hex');
const FIX = path.join(ROOT, 'tools', 'fixtures', 'prices.sha256');

/* NO SECOND SUM IN THE BACKEND: pounds to pence, or a price split by its lessons, is core-price.js's (lessonPence_, seatPence_). */
const SPLIT = /N\(P\.(price|tutorPay)\)\s*\*\s*100|PayPence\)?\s*\/\s*(dates|booked)\.length|total\s*\/\s*dates\.length/;
function source(read) {
  return fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && !/^access-job-/.test(f))
    .filter(f => SPLIT.test(read('backend/' + f))).map(f => 'backend/' + f + ' works out pence itself; call lessonPence_ / seatPence_ (js/core-price.js)');
}

function faults(read, plant) {
  const out = source(plant && plant.text ? (f => read(f) + (f === 'backend/booking.gs' ? '\n' + plant.text : '')) : read);
  if (plant && plant.text) return out;
  const ls = lines(plant), want = fs.readFileSync(FIX, 'utf8').trim().split(/\s+/);
  if (String(ls.length) !== want[1] || hash(ls) !== want[0]) out.push('the prices moved: ' + ls.length + ' lines hash ' + hash(ls).slice(0, 12) + ', proven ' + want[1] + ' hash ' + want[0].slice(0, 12)
    + ' (node tools/checks/price-one.js --lines on both trees, then diff)');
  return out;
}
const readRoot = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
module.exports = {
  run: (read, tracked, plant) => faults(readRoot, plant),
  breaks: [
    { what: 'an extra seat a penny dearer', code: 'const seats0_ = priceSeats_; priceSeats_ = (t, n) => Object.assign(seats0_(t, n), { fSeats: seats0_(t, n).fSeats + 0.01 })' },
    { what: 'a pence sum in the backend', text: 'const x = N(P.price) * 100;' },
  ],
};
if (require.main === module) {
  if (process.argv.includes('--lines')) { process.stdout.write(lines().join('\n') + '\n'); process.exit(0); }
  if (process.argv.includes('--hash')) { const ls = lines(); console.log(hash(ls) + ' ' + ls.length); process.exit(0); }
  const f = faults(readRoot); f.forEach(x => console.error('price-one: ' + x));
  console.log('price-one: ' + (f.length ? 'FAIL' : 'ok'));
  process.exit(f.length ? 1 : 0);
}
