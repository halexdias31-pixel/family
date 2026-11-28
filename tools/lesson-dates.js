#!/usr/bin/env node
/* @family. — tools/lesson-dates.js LESSONS RUN FROM A START DATE TO AN END DATE (rule 1.75, owner 28 Nov: every week from start to end, no holiday skipped, in any country; not per term).
   What a parent notices: Mondays from 1 Feb to 1 Mar 2027 are every Monday in that span, February half term included,
   and they pay for exactly those lessons; a waiting list is opened for its own start and end too (postOpenWaitlist_ refuses none). Asked of the one price as the backend runs it (backend/cards-gen.gs
   `priceCore_`); the booking form asks a start and an end (data/settings/kinds.json), not a term. Each break is made in the served source and caught. */
'use strict';
const fs = require('fs'), path = require('path');
const SD = require('./lib/site-data.js');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const WANT = ['01/02/2027', '08/02/2027', '15/02/2027', '22/02/2027', '01/03/2027'];
const data = () => ({ multipliers: {}, constants: { vars: {} },
  tutors: [{ title: 'Tutor A', rate: 20, personId: 'p1' }], venues: [{ title: 'Online', bestRate: 0 }] });
function check(be) {
  const bad = [], P = be.priceCore_(data(), be.$('askProps_'));
  const L = P.priceFrom({ loc: 'Online', n: 1, tutor: 'Tutor A', hours: 1, hoursPerWeek: 1, day: 'Monday', runs: [{ dayName: 'Monday', day: 'm', hours: 1 }],
    startDate: '01/02/2027', endDate: '01/03/2027', lastSun: '01/03/2027' });
  const got = (L.sessionDates || []).map(d => be.fmtDate(d));
  if (got.join(',') !== WANT.join(',')) bad.push('Mondays 1 Feb to 1 Mar 2027 are ' + (got.join(', ') || 'none') + ', not ' + WANT.join(', ') + ' (every week, half term included)');
  if (Math.abs(L.total - 20 * WANT.length) > 0.005) bad.push('they pay £' + L.total + ', not £' + 20 * WANT.length + ' for ' + WANT.length + ' lessons');
  return bad;
}
const MUTS = [
  ['half term skipped', '    out.push(new Date(d));', '    if (d.getDate() !== 15) out.push(new Date(d));'],
  ['a term window, not the dates', 'const windows = [{ startDate: q.startDate, lastSun: q.lastSun }];', "const windows = [{ startDate: q.startDate, lastSun: '15/03/2027' }];"],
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
  /* THE FORM ASKS A START AND AN END, NOT A TERM. */
  const rows = (SD.kinds().bookform.forms.booking.fields || []).map(x => x.f);
  if (rows.includes('interval') || !rows.includes('startDate') || !rows.includes('endDate')) bad.push('the booking form asks ' + rows.join(', ') + ', not a start and an end date');
  /* A WAITING LIST BY ITS OWN DATES: `waitSpan_` (post-booking.gs) reads the start and end, shutting three weeks before the start; no term reader is left. */
  const be = load({ at: true }), w = be.waitSpan_({ startDate: '01/02/2027', endDate: '01/03/2027' });
  if (!w || w.say !== '01/02/2027 \u2013 01/03/2027' || be.fmtDate(w.shuts) !== '11/01/2027') bad.push('a waiting list from 1 Feb to 1 Mar 2027 is ' + JSON.stringify(w) + ', not those dates shutting 11 Jan');
  if (be.waitSpan_({ startDate: '01/03/2027', endDate: '01/02/2027' })) bad.push('a waiting list ending before it starts is taken');
  ['termForNow', 'termsFor', 'intervals_', 'waitTerm_'].forEach(n => { if (new RegExp('\\bfunction ' + n + '\\(').test(src + fs.readFileSync(path.join(ROOT, 'js/book-steps.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8'))) bad.push(n + ' is still there: terms are gone'); });
  console.log('lesson-dates: Mondays 1 Feb – 1 Mar 2027 are every Monday, priced as those lessons; the form and the waiting list take a start and an end, no term; ' + MUTS.length + ' breaks tried');
  report('lesson-dates', bad);
}
module.exports = { run };
main(module, run);
