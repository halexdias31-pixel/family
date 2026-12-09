/* @family. — tools/checks/food-fit.js FOOD FITS ITS MEAL (owner, 7 Dec: breakfast has no beef or fish; owner, 9 Dec: no parts of the day, the meal is which of the day's occurrences, the first breakfast).
   Run as the shared code runs (tools/lib/backend-vm.js loads js/shared*.js), on a made-up food list with constraints as data (`meals`, `buy`):
   at breakfast the one pick (pickRank_, through tickRot_) never names a row whose `meals` leave out 1, at every place in the turn; at lunch it may;
   a row bought lately comes first, perishable before bulk, so bulk food is used up; the place comes from the item's ticks (the same ticks, the
   same row; one more tick, the next), as a reading's (a `ticked` selection, tickSelect_). Pure; nothing stored. */
'use strict';
const ROWS = [{ name: 'Oats', group: 'Main', meals: '1', buy: 'bulk' }, { name: 'Beef', group: 'Main', meals: '2,3', buy: 'perishable' },
  { name: 'Eggs', group: 'Main', meals: '1,2,3', buy: 'perishable' }, { name: 'Salmon', group: 'Main', meals: '2,3', buy: 'perishable' },
  { name: 'Rice', group: 'Main', meals: '2,3', buy: 'bulk' }, { name: 'Yoghurt', group: 'Main', buy: 'perishable' }];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec: { list: 'food', by: 'group' }, rows: ROWS } }) + ');');
  const bd = ['00:00', '08:00', '16:00'] /* an every-8-hours meal's times from 00:00 */, at = k => '2026-12-05 ' + bd[k].slice(0, 2) + ':30';
  if (bd.length !== 3) out.push('the owner\'s day is not three meals: ' + JSON.stringify(bd));
  if (plant && plant.code) $(plant.code);
  const pick = (now, ticks, recent) => JSON.parse($('const L = [{ id: "F", title: "Food", rotate: "food", of: "Main", every: 8, unit: "hour", start: "2026-12-01T00:00" }];'
    + ' const r = tickRot_(L, 0, ' + JSON.stringify(now) + ', ' + JSON.stringify({ ticks: { F: ticks }, recent }) + '); return JSON.stringify(r && r.row ? r.row.name : null);'));
  const bad = ['Beef', 'Salmon', 'Rice'];
  for (let n = 0; n < 12; n++) { const b = pick(at(0), n, []); if (!b || bad.indexOf(b) >= 0) out.push('breakfast at place ' + n + ' names ' + b); }
  const lunch = new Set(); for (let n = 0; n < 12; n++) lunch.add(pick(at(1), n, []));
  if (!lunch.has('Beef') || lunch.has('Oats')) out.push('lunch names ' + JSON.stringify([...lunch]));
  if (pick(at(1), 3, []) !== pick(at(1), 3, [])) out.push('the same ticks give different rows');
  if (pick(at(1), 3, []) === pick(at(1), 4, [])) out.push('one more tick does not move it on');
  if (pick(at(1), 0, ['Rice']) !== 'Rice') out.push('bulk rice bought lately is not used first');
  if (pick(at(1), 0, ['Rice', 'Salmon']) !== 'Salmon') out.push('of two bought lately, the perishable one is not first');
  /* THE PAGE'S TICKS (js/learn.js tickTicksN_): with no ctx, the place is the page's tick count, not the time. */
  const viaPage = n => JSON.parse($('globalThis.tickTicksN_ = () => ' + n + '; const L = [{ id: "F", title: "Food", rotate: "food", of: "Main", every: 8, unit: "hour", start: "2026-12-01T00:00" }];'
    + ' const r = tickRot_(L, 0, ' + JSON.stringify(at(1)) + '); delete globalThis.tickTicksN_; return JSON.stringify(r && r.row ? r.row.name : null);'));
  [0, 1, 2, 3].forEach(n => { if (viaPage(n) !== pick(at(1), n, [])) out.push('with the page\'s ' + n + ' ticks the pick is ' + viaPage(n) + ', not ' + pick(at(1), n, [])); });
  return out;
}
module.exports = { fail: 'a food pick does not fit its meal, or bought food is not used first', pass: 'breakfast never beef or fish; bought first, perishable before bulk; the place from ticks',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the page\'s ticks ignored', code: 'globalThis.__tt = 1; Object.defineProperty(globalThis, "tickTicksN_", { get: () => undefined, set() {}, configurable: true });' }, { what: 'meals ignored', code: 'const __p = pickRank_; pickRank_ = (r, o) => __p(r, Object.assign({}, o, { meal: "" }));' },
    { what: 'bought ignored', code: 'const __q = pickRank_; pickRank_ = (r, o) => __q(r, Object.assign({}, o, { recent: [] }));' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('food-fit: ' + x)); console.log('food-fit: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
