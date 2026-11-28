#!/usr/bin/env node
/* @family. — tools/open-tutor.js NO PREFERENCE IS THE CHEAPEST TUTOR WHO COULD TAKE IT (rule 1.75, owner 28 Nov).
   What a parent notices: a No preference GCSE Maths lesson on Monday at 16:00 at the Hall costs what the cheapest tutor who teaches GCSE Maths,
   is free then (not booked on another job) and is happy at the Hall would charge, their own multipliers included; a subject nobody teaches shows no price; a waitlist seat
   is the cheapest tutor happy at that place. No site-wide open rate. Asked of the one price as the backend runs it (backend/cards-gen.gs
   `priceCore_`) over made-up rows; each break is made in the served source and caught every run. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const T = (title, rate, teaches, free, venues, more) => Object.assign({ title, rate, personId: title, teaches, avail: free ? { m16: 'TRUE' } : {}, venues }, more || {});
const data = () => ({ multipliers: {}, constants: { vars: { open_tutor_rate: 1 } },
  tutors: [T('A', 20, ['Maths (GCSE)'], true, ['Hall']), T('B', 10, ['Maths (A-Level)'], true, ['Hall']),
           T('C', 11, ['Maths (GCSE)'], false, ['Hall']), T('D', 30, ['Maths'], true, ['Hall'], { levelMult: 'GCSE=0.5' }),
           T('E', 9, ['Maths (GCSE)'], true, ['Elsewhere']), T('F', 5, ['Maths (GCSE)'], true, ['Hall'], { busy: { m16: true } })],
  venues: [{ title: 'Hall', bestRate: 0 }, { title: 'Elsewhere', bestRate: 0 }] });
function check(be) {
  const bad = [], P = be.priceCore_(data(), be.$('askProps_'));
  const open = subjects => P.priceFrom({ loc: 'Hall', n: 1, subjects, level: 'GCSE', hours: 1, hoursPerWeek: 1, slotCodes: ['m16'],
    sessionDates: ['01/12/2026'].map(P.parseDMY) });
  const m = open(['Maths']);
  if (Math.abs(m.chargePerHour - 15) > 0.005) bad.push('No preference GCSE Maths at the Hall, Monday 16:00, costs £' + m.chargePerHour + '/h, not £15/h (the cheapest who could take it, D at 30 × 0.5)');
  if (m.tutor) bad.push('a No preference booking names its tutor (' + m.tutor + ')');
  const none = open(['Physics']);
  if (none.total > 0 || P.bookShares_(none)) bad.push('No preference Physics, which nobody teaches, shows a price (£' + none.total + ')');
  const w = P.priceFrom({ waitlist: true, room: 0, seats: 1, loc: 'Hall' });
  if (!w || Math.abs(w.perSeatHour - 5) > 0.005) bad.push('a waitlist seat at the Hall costs ' + (w ? '£' + w.perSeatHour : 'nothing') + '/h, not £5/h (the cheapest tutor happy there)');
  if (P.priceFrom({ waitlist: true, room: 0, seats: 1, loc: 'Nowhere' })) bad.push('a waitlist seat where no tutor is happy has a price');
  return bad;
}
const MUTS = [
  ['dearest, not cheapest', 'x.chargePerHour < lo.chargePerHour', 'x.chargePerHour > lo.chargePerHour'],
  ['availability ignored', "return v === true || v === 'TRUE';", 'return true;'],
  ['already booked ignored', '&& !codes.some(c => !!(t.busy || {})[c])', ''],
  ['level ignored', '(!lvl || !lvlOf(x) || lvlOf(x) === lvl)', 'true'],
  ['a site-wide open rate', 'const chargeRate = Math.max(0, tutorRate);', "const chargeRate = tutorRate || knobs.cvD('open_tutor_rate', 10);"],
  ['waitlist at any place', "&& (!spec.loc || (t.venues || []).some(v => norm(v) === norm(spec.loc))));", ');'],
];
function run() {
  const bad = check(load({ at: true }));
  const src = fs.readFileSync(path.join(ROOT, 'backend/cards-gen.gs'), 'utf8');
  const fn = /\nfunction priceCore_\([\s\S]*?\nreturn \{ priceFrom[^\n]*\n\}\n/.exec(src);
  if (!fn) bad.push('backend/cards-gen.gs has no priceCore_');
  else MUTS.forEach(([name, from, to]) => {
    if (!fn[0].includes(from)) return bad.push('--prove: "' + name + '" finds no ' + JSON.stringify(from) + ' in priceCore_');
    const m = load({ at: true });
    m.$(fn[0].replace(from, to));
    if (!check(m).length) bad.push('--prove: the break "' + name + '" was not caught');
  });
  console.log('open-tutor: No preference priced by the cheapest tutor who could take it, none no price, the waitlist seat too; ' + MUTS.length + ' breaks tried');
  report('open-tutor', bad);
}
module.exports = { run };
main(module, run);
