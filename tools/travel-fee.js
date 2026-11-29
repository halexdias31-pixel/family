#!/usr/bin/env node
/* @family. — tools/travel-fee.js THE TRAVEL FEE (rule 1.75, owner 28 Nov: a flat £5 per whole in-person lesson, £0 online, all of it the tutor's).
   What a parent notices: an online lesson costs `travel_fee` less per lesson than the same lesson in person, no more for a second child,
   and the tutor is paid exactly that much more. Asked of the one price as the backend runs it (backend/cards-gen.gs `priceCore_`, the
   site's js/core-price.js copied whole) over made-up rows, with the config row unset (default 5) and set. Each break is made in the served source and caught every run. Run by tools/build.js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');

const DATES = ['01/12/2026', '08/12/2026', '15/12/2026'];
const data = fee => ({ tutors: [{ title: 'Tutor A', rate: 20, personId: 'p1' }], multipliers: {},
  venues: [{ title: 'Hall', bestRate: 0 }, { title: 'Online', bestRate: 0 }],
  constants: { vars: fee == null ? {} : { travel_fee: fee } } });
function priceOf(be, fee, loc, n) {
  const P = be.priceCore_(data(fee), be.$('askProps_'));
  const L = P.priceFrom({ loc, n, tutor: 'Tutor A', hours: 1, hoursPerWeek: 1, sessionDates: DATES.map(P.parseDMY) });
  return { pays: L.earn.charged, tutor: L.earn.tutorPayout, admin: (P.bookShares_(L) || {}).admin };
}
function check(price) {
  const bad = [], off = (a, b) => Math.abs(a - b) > 0.005;
  [[undefined, 5], [7, 7]].forEach(([fee, each]) => {
    const want = each * DATES.length, say = 'travel_fee ' + (fee == null ? 'unset (default 5)' : fee) + ': ';
    const inP = price(fee, 'Hall', 1), on = price(fee, 'Online', 1), two = price(fee, 'Hall', 2), on2 = price(fee, 'Online', 2);
    if (off(inP.pays - on.pays, want)) bad.push(say + 'in person ' + inP.pays + ' vs online ' + on.pays + ', not £' + want + ' more for ' + DATES.length + ' lessons');
    if (off(inP.tutor - on.tutor, want)) bad.push(say + 'the tutor is paid ' + inP.tutor + ' in person vs ' + on.tutor + ' online, not the whole £' + want + ' more');
    if (off(inP.admin, on.admin)) bad.push(say + '@family. takes a cut of the travel (' + inP.admin + ' vs ' + on.admin + ')');
    if (off(two.pays - on2.pays, want)) bad.push(say + 'two children pay ' + (two.pays - on2.pays) + ' travel, not the one per-lesson £' + want);
  });
  return bad;
}
/* EACH BREAK, made in the served source (backend/cards-gen.gs priceCore_) and caught every run. */
const MUTS = [
  ['charged per child', 'money_(knobs.travelFee() * lessons)', 'money_(knobs.travelFee() * lessons * (p.rows.n || 1))'],
  ['charged online too', '(hoursTotal && !p.online && rate > 0)', '(hoursTotal && rate > 0)'],
  ['@family. takes a cut', '(tutor * scale + travel)', '(tutor * scale + travel * 0.8)'],
  ['a fixed £5, not the config row', "cvD('travel_fee', 5)", '5'],
];
/* THE QUOTE CARD (js/price-rows.js): an in-person quote has a Travel row saying the lessons, the fee each and the total; online has none. */
function cardOf(rowsSrc) {
  const s = rowsSrc.slice(0, rowsSrc.indexOf('\n/* ---------- WHAT A TUTOR WROTE'));
  return new Function('text_', 'fmtMoney_', 'dash_', 'plural_', 'money_', 'runningAfter', 'cardBlock_', 'esc',
    s + '\nreturn { PRICE_ROWS, priceCells };')(k => k, n => '£' + Number(n).toFixed(2), v => (v == null || v === '' ? '—' : v),
    (n, one) => (n === 1 ? one : one + 's'), x => Math.round(x * 100) / 100, () => 0, () => '', x => x);
}
function cardCheck(be, card) {
  const bad = [], row = card.PRICE_ROWS.find(r => r.key === 'travel');
  if (!row) return ['the quote card has no Travel row'];
  const P = be.priceCore_(data(), be.$('askProps_'));
  const L = loc => P.priceFrom({ loc, n: 1, tutor: 'Tutor A', hours: 1, hoursPerWeek: 1, sessionDates: DATES.map(P.parseDMY) });
  const hall = L('Hall'), online = L('Online');
  if (row.show && !row.show(hall)) bad.push('an in-person quote hides its Travel row');
  if (!row.show || row.show(online)) bad.push('an online quote shows a Travel row');
  const c = card.priceCells(row, hall, { esc: x => x });
  if (c.mul !== '× ' + DATES.length || !/£5\.00/.test(c.rate) || c.total !== '£' + hall.wholeTotal.toFixed(2) || row.value(hall) !== DATES.length + ' lessons')
    bad.push('the Travel row says ' + JSON.stringify([row.value(hall), c.mul, c.rate, c.total]) + ', not ' + DATES.length + ' lessons × £5.00 and the total');
  return bad;
}
function run() {
  const be = load({ at: true });
  const bad = check((fee, loc, n) => priceOf(be, fee, loc, n));
  const rowsSrc = fs.readFileSync(path.join(ROOT, 'js/price-rows.js'), 'utf8');
  bad.push(...cardCheck(be, cardOf(rowsSrc)));
  [['no Travel row', "{ key: 'travel',", "{ key: 'travelx',"], ['Travel row shown online', 'show:  L => L.travel > 0 },', 'show:  L => true },'],
   ['Travel row says no lessons', "out.mul = '× ' + L.lessons;", "out.mul = '';"]].forEach(([name, from, to]) => {
    if (!rowsSrc.includes(from)) return bad.push('--prove: "' + name + '" finds no ' + from + ' in js/price-rows.js');
    if (!cardCheck(be, cardOf(rowsSrc.replace(from, to))).length) bad.push('--prove: the card break "' + name + '" was not caught');
  });
  const src = fs.readFileSync(path.join(ROOT, 'backend/cards-gen.gs'), 'utf8');
  const fn = /\nfunction priceCore_\([\s\S]*?\nreturn \{ priceFrom[^\n]*\n\}\n/.exec(src);
  if (!fn) bad.push('backend/cards-gen.gs has no priceCore_');
  else MUTS.forEach(([name, from, to]) => {
    if (!fn[0].includes(from)) return bad.push('--prove: "' + name + '" finds no ' + from + ' in priceCore_');
    const m = load({ at: true });
    m.$(fn[0].replace(from, to));
    if (!check((fee, loc, n) => priceOf(m, fee, loc, n)).length) bad.push('--prove: the break "' + name + '" was not caught');
  });
  console.log('travel-fee: in person vs online, one and two children, travel_fee unset and set, through priceCore_; ' + MUTS.length + ' breaks tried');
  report('travel-fee', bad);
}
module.exports = { run };
main(module, run);
