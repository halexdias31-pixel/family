/* @family. — tools/checks/rotate-rules.js ROTATION RULES AS DATA (owner, 8 Dec: nothing list-specific). Run as the shared code runs
   (tools/lib/backend-vm.js): each rule kind (skip, only, cap, prefer) proven on a made-up chores list, and the real food rules
   (kinds.json docket.list.rotate.food.rules) on a made-up food list: a `use: false` row is never picked; one fresh protein a week (`keeps`
   under 7 days, `buy` only where `keeps` is missing); tuna still picked; quick rows more often than slow, slow still in. Pure. */
'use strict';
const CHORES = [{ name: 'Hoover', group: 'Clean', mins: '30', use: 'true' }, { name: 'Dust', group: 'Clean', mins: '5', loud: 'false' },
  { name: 'Mop', group: 'Clean', mins: '25', use: 'false' }, { name: 'Wipe', group: 'Clean', mins: '3', quiet: 'true' },
  { name: 'Windows', group: 'Clean', mins: '40', big: 'yes' }, { name: 'Oven', group: 'Clean', mins: '60', big: 'yes' }];
const CHORE_RULES = [{ kind: 'skip', field: 'use', is: false }, { kind: 'only', days: [0], field: 'quiet', is: true },
  { kind: 'cap', per: 'week', max: 1, where: { group: 'Clean', field: 'big', is: true } }, { kind: 'prefer', field: 'mins', order: 'asc' }];
const FOOD = [{ name: 'Chicken', group: 'Protein', keeps: '3', styles: 'any', minutes: '20' },
  { name: 'Salmon', group: 'Protein', keeps: '2', buy: 'bulk', styles: 'any', minutes: '15' },
  { name: 'Eggs', group: 'Protein', buy: 'perishable', styles: 'any', minutes: '5' },
  { name: 'Tuna', group: 'Protein', keeps: '730', buy: 'perishable', styles: 'any', minutes: '1' },
  { name: 'Lentils', group: 'Protein', keeps: '365', styles: 'any', minutes: '20' },
  { name: 'Broccoli', group: 'Veg', keeps: '5', styles: 'any', use: 'false', minutes: '5' },
  { name: 'Peas', group: 'Veg', keeps: '365', styles: 'any', use: 'true', minutes: '3' },
  { name: 'Squash', group: 'Veg', keeps: '30', styles: 'any', minutes: '30' }, { name: 'Corn', group: 'Veg', keeps: '365', styles: 'any', minutes: '20' }];
const WEEKS = [['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12'], ['2026-12-14', '2026-12-17', '2026-12-19'], ['2026-12-21', '2026-12-24']];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const food = Object.assign({}, require('../../data/settings/kinds.json').kinds.docket.list.rotate.food);
  food.rules = food.rules.filter(r => r.kind !== 'only'); /* fast days are tools/checks/food-fast.js's */
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec: food, rows: FOOD }, chores: { spec: { list: 'chores', by: 'group', rules: CHORE_RULES }, rows: CHORES } }) + ');');
  $('tickCycleSet_({ cycle: "owner" });');
  const bd = JSON.parse($('return JSON.stringify(TICK_CYCLE);')), at = d => d + ' ' + bd[1].slice(0, 2) + ':30';
  if (plant && plant.code) $(plant.code);
  const pick = (list, now, of, n) => JSON.parse($('const L = [{ id: "F", title: "X", rotate: ' + JSON.stringify(list) + ', of: ' + JSON.stringify(of) + ', every: 1, start: "2026-12-01T00:00" }];'
    + ' const r = tickRot_(L, 0, ' + JSON.stringify(now) + ', ' + JSON.stringify({ ticks: { F: n } }) + '); return JSON.stringify(r && r.row ? r.row.name : null);'));
  const run = (list, groups, cap, tag) => { const seen = new Set(), count = {};
    WEEKS.forEach(week => { const p = new Set();
      week.forEach(d => { for (let n = 0; n < 12; n++) groups.forEach(g => { const x = pick(list, at(d), g, n); seen.add(x); count[x] = (count[x] || 0) + 1; if (cap.has(x)) p.add(x); }); });
      if (p.size > 1) out.push(tag + ': week of ' + week[0] + ' has ' + p.size + ' capped rows: ' + [...p].join(', ')); });
    return { seen, count }; };
  /* chores: skip, only (Sundays: quiet only), cap (one big a week), prefer (quick more often) */
  const c = run('chores', ['Clean'], new Set(['Windows', 'Oven']), 'chores');
  if (c.seen.has('Mop')) out.push('chores: skip ignored (Mop, use false, picked)');
  if (!c.seen.has('Hoover') || !c.seen.has('Windows') && !c.seen.has('Oven')) out.push('chores: rows wrongly cut: ' + JSON.stringify([...c.seen]));
  const sun = new Set(); for (let n = 0; n < 6; n++) sun.add(pick('chores', at('2026-12-13'), 'Clean', n));
  if (sun.size !== 1 || !sun.has('Wipe')) out.push('chores: only ignored on Sunday: ' + JSON.stringify([...sun]));
  if (!((c.count.Dust || 0) > (c.count.Hoover || 0))) out.push('chores: prefer ignored (Dust ' + c.count.Dust + ', Hoover ' + c.count.Hoover + ')');
  /* food: its own rules from kinds.json */
  const f = run('food', ['Protein', 'Veg'], new Set(['Chicken', 'Salmon', 'Eggs']), 'food');
  if (f.seen.has('Broccoli')) out.push('food: a use:false row (Broccoli) is picked');
  if (!f.seen.has('Tuna')) out.push('food: tuna (keeps 730) is never picked');
  if (!f.seen.has('Lentils') || !f.seen.has('Corn')) out.push('food: slow rows are never picked');
  if (!((f.count.Peas || 0) > (f.count.Corn || 0))) out.push('food: quick Peas (' + f.count.Peas + ') not more often than slow Corn (' + f.count.Corn + ')');
  return out;
}
module.exports = { fail: 'a rotation rule (skip, only, cap, prefer) is not honoured, on chores or on food',
  pass: 'skip, only, cap, prefer hold on chores; food: use:false never, one fresh protein a week, tuna still, quick more often',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'skip ignored', code: 'ruleMatch_ = ((m) => (r, c) => c && c.kind === "skip" ? false : m(r, c))(ruleMatch_);' },
    { what: 'cap ignored', code: 'TICK_POOLS.chores.spec.rules = TICK_POOLS.chores.spec.rules.filter(r => r.kind !== "cap"); TICK_POOLS.food.spec.rules = TICK_POOLS.food.spec.rules.filter(r => r.kind !== "cap");' },
    { what: 'keeps ignored (buy only)', code: 'TICK_POOLS.food.spec.rules.forEach(r => { if (r.where) r.where = { group: "Protein", field: "buy", is: "perishable" }; });' },
    { what: 'only every day', code: 'TICK_POOLS.chores.spec.rules[1].days = [0, 1, 2, 3, 4, 5, 6];' },
    { what: 'prefer ignored', code: 'TICK_POOLS.chores.spec.rules.pop(); TICK_POOLS.food.spec.rules = TICK_POOLS.food.spec.rules.filter(r => r.kind !== "prefer");' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('rotate-rules: ' + x)); console.log('rotate-rules: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
