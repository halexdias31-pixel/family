#!/usr/bin/env node
/* @family. — tools/open-request.js A NO-PREFERENCE BOOKING NOBODY FITS GOES AS A REQUEST (rule 1.75, owner 28 Nov).
   What a parent notices: they book No preference for a subject no tutor can take, and it is sent (a job, unpriced, price 0 until a tutor
   takes it) rather than refused; the same booking naming a tutor with no price is still refused, and a priced one keeps its price.
   backend/post-booking.gs postCreateJob_ in the backend vm, its writes and mail stubbed; each break is made in the served source and caught. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const STUB = 'config = () => ({}); findPerson = () => null; read = () => ({ rows: [], headers: [] }); createJobCapRefusal_ = () => "";'
  + 'tutorPending_ = () => false; seatCapFor_ = () => 0; takesAllSeats_ = () => false; discountRefusal_ = () => "";'
  + 'withWriteLock_ = f => f(); clearCache = () => {}; roomClashRefusal_ = () => ""; globalThis.__rows = []; addRow = (t, r) => __rows.push(r);'
  + 'logEvent = () => {}; createJobNotify_ = () => {}; createJobReceipt_ = () => ({}); jsonOut = o => o;';
function check(be, priced) {
  const bad = [];
  be.$('serverPrice_ = () => (' + JSON.stringify(priced || null) + '); __rows = [];');
  const ask = tutor => be.postCreateJob_({ name: 'Fam', subject: 'Physics', requestedTutor: tutor, dates: '01/12/2026', slots: 'm16', hours: 1 });
  const r = ask('No preference');
  if (priced) {
    if (!r.success || be.$('__rows')[0].price_total !== 30) bad.push('a priced booking was not kept at its price (' + JSON.stringify(r) + ')');
    return bad;
  }
  if (!r.success || be.$('__rows').length !== 1) bad.push('a No preference booking nobody fits was refused, not sent as a request (' + JSON.stringify(r) + ')');
  else if (be.$('__rows')[0].price_total) bad.push('an unpriced request carries a price of ' + be.$('__rows')[0].price_total);
  be.$('__rows = [];');
  const n = ask('Tutor A');
  if (n.success || be.$('__rows').length) bad.push('a booking naming a tutor with no price was sent');
  return bad;
}
const all = be => check(be, null).concat(check(be, { price: '30', profit: '5', tutorPay: '25' }));
const MUTS = [
  ['still refused', "  if (!priced && !openAsk) return", '  if (!priced) return'],
  ['named tutor let through', '  const openAsk = !priced && !(', '  const openAsk = !priced && !!('],
];
function run() {
  const fresh = src => { const be = load({ at: true }); if (src) be.$(src); be.$(STUB); return be; };
  const bad = all(fresh());
  const src = fs.readFileSync(path.join(ROOT, 'backend/post-booking.gs'), 'utf8');
  const fn = /\nfunction postCreateJob_\([\s\S]*?\n\}\n/.exec(src);
  MUTS.forEach(([name, from, to]) => {
    if (!fn || !fn[0].includes(from)) return bad.push('--prove: "' + name + '" finds no ' + JSON.stringify(from) + ' in postCreateJob_');
    if (!all(fresh(fn[0].replace(from, to))).length) bad.push('--prove: the break "' + name + '" was not caught');
  });
  console.log('open-request: No preference nobody fits goes as an unpriced request; named and priced unchanged; ' + MUTS.length + ' breaks tried');
  report('open-request', bad);
}
module.exports = { run };
main(module, run);
