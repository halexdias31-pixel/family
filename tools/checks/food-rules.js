/* @family. — tools/checks/food-rules.js THE OWNER'S FOOD RULES (owner, 8 Dec), as data in kinds.json docket.list.rotate.food, run as the
   shared code runs (tools/lib/backend-vm.js) on a made-up food list with the real spec: a row with `use: false` is never picked; in any one week
   (Monday on) only one perishable protein is picked; non-perishable proteins (tuna) still are; quick rows (`minutes` at most `prefer.quick`) come up
   more often than slow ones, and slow ones still come up. Pure. */
'use strict';
const ROWS = [{ name: 'Chicken', group: 'Protein', buy: 'perishable', styles: 'any', minutes: '20' },
  { name: 'Salmon', group: 'Protein', buy: 'perishable', styles: 'any', minutes: '15' },
  { name: 'Eggs', group: 'Protein', buy: 'perishable', styles: 'any', minutes: '5' },
  { name: 'Tuna', group: 'Protein', buy: 'bulk', styles: 'any', minutes: '1' },
  { name: 'Lentils', group: 'Protein', buy: 'bulk', styles: 'any', minutes: '20' },
  { name: 'Broccoli', group: 'Veg', buy: 'perishable', styles: 'any', use: 'false', minutes: '5' },
  { name: 'Peas', group: 'Veg', buy: 'bulk', styles: 'any', use: 'true', minutes: '3' },
  { name: 'Squash', group: 'Veg', buy: 'perishable', styles: 'any', minutes: '30' },
  { name: 'Corn', group: 'Veg', buy: 'bulk', styles: 'any', minutes: '20' }];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const spec = Object.assign({}, require('../../data/settings/kinds.json').kinds.docket.list.rotate.food, { fastDays: [] });
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec, rows: ROWS } }) + ');');
  $('tickCycleSet_({ cycle: "owner" });');
  const bd = JSON.parse($('return JSON.stringify(TICK_CYCLE);')), at = d => d + ' ' + bd[1].slice(0, 2) + ':30';
  if (plant && plant.code) $(plant.code);
  const pick = (now, of, n) => JSON.parse($('const L = [{ id: "F", title: "Food", rotate: "food", of: ' + JSON.stringify(of) + ', every: 1, start: "2026-12-01T00:00" }];'
    + ' const r = tickRot_(L, 0, ' + JSON.stringify(now) + ', ' + JSON.stringify({ ticks: { F: n } }) + '); return JSON.stringify(r && r.row ? r.row.name : null);'));
  const perish = new Set(['Chicken', 'Salmon', 'Eggs']), seen = new Set(), count = {};
  [['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-13'], ['2026-12-14', '2026-12-16', '2026-12-20'], ['2026-12-21', '2026-12-24']].forEach(week => {
    const p = new Set();
    week.forEach(d => { for (let n = 0; n < 12; n++) ['Protein', 'Veg'].forEach(g => { const x = pick(at(d), g, n); seen.add(x); count[x] = (count[x] || 0) + 1; if (perish.has(x)) p.add(x); }); });
    if (p.size > 1) out.push('week of ' + week[0] + ' has ' + p.size + ' perishable proteins: ' + [...p].join(', '));
  });
  if (seen.has('Broccoli')) out.push('a use:false row (Broccoli) is picked');
  if (!seen.has('Tuna')) out.push('tuna (non-perishable protein) is never picked');
  if (!seen.has('Lentils') || !seen.has('Corn')) out.push('slow rows are never picked');
  if (!((count.Peas || 0) > (count.Corn || 0))) out.push('quick Peas (' + count.Peas + ') do not come up more than slow Corn (' + count.Corn + ')');
  return out;
}
module.exports = { fail: 'a food not in use is picked, more than one perishable protein in a week, tuna lost, or quick food not preferred',
  pass: 'use:false never picked; one perishable protein a week; tuna still; quick food more often',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'use ignored', code: 'TICK_POOLS.food.spec.useField = "";' },
    { what: 'no weekly limit', code: 'TICK_POOLS.food.spec.perWeek = null;' },
    { what: 'every protein cut', code: 'TICK_POOLS.food.spec.perWeek.buy = ""; TICK_POOLS.food.spec.perWeek.max = 0;' },
    { what: 'no quick preference', code: 'TICK_POOLS.food.spec.prefer = null;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('food-rules: ' + x)); console.log('food-rules: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
