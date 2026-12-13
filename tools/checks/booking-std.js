/* @family. — tools/checks/booking-std.js A BOOKING IS READ BY ITS STANDARD NAMES (owner, 11 Dec: one task standard; 13 Dec: no reader maps a
   booking back to its retired names). A booking is a task (activity booking): its price `price`, its length `length`, its seats `people_max`,
   its openness `open`, its place `place` (a person card), its people `people`, its dates `when` and its costs under `costs`. No backend code
   reads a booking row (`j`) by a retired name (price_total, hours_per_session, max_students, open_to_others, for_children, session_dates,
   start_time, weekday, venue, room, a cost at the top level), nor puts back the old read-as-old map (bookingOldPure_). Comments aside.
   Planted: a booking's venue read again. because: should.once */
'use strict';
const OLD_ = /\bj\[colName_\('(?:priceTotal|hoursPerSession|maxStudents|openToOthers|forChildren|sessionDates|startTime|tutorPay|adminProfit|venueCost|cardFees)'\)\]|\bj\.(?:venue|room|weekday|price_total|max_students|open_to_others|for_children|session_dates|start_time)\b|\bbookingOldPure_\b|\blessonDatesOf\b/;
function faults(read, tracked, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  (tracked || require('child_process').execSync('git ls-files', { cwd: require('path').join(__dirname, '../..') }).toString().split('\n'))
    .filter(f => /^backend\/[^/]+\.gs$/.test(f) && f !== 'backend/constants.gs').forEach(f => { let t; try { t = read(f); } catch (e) { return; }
      if (plant && plant.file === f) t = t.replace(plant.find, plant.put);
      const m = strip(t).match(OLD_); if (m) out.push(f + ' reads a booking by a retired name: ' + m[0]); });
  return out;
}
module.exports = { fail: 'a booking is read by a retired name', pass: 'every booking read by its standard names (price, length, people_max, open, place, people, when, costs)',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'a booking\'s venue read again', file: 'backend/get-shop.gs', find: "location: bookingPlace_(j) || 'Online',", put: "location: S(j.venue) || 'Online'," }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), f = faults(rd);
  f.forEach(x => console.error('booking-std: ' + x)); console.log('booking-std: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
