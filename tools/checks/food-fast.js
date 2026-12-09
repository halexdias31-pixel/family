/* @family. — tools/checks/food-fast.js FAST DAYS (owner, 8 Dec: Wednesdays and Fridays are fast days, effectively vegan).
   Run as the shared code runs (tools/lib/backend-vm.js), on a made-up food list with an `only` rule (days 3, 5; field fast) as data
   (kinds.json details.task.rotate.food): on a Wednesday the one pick (tickRot_) never names a row whose `fast` is not true, at every place in the
   turn, and a group with no fast row shows nothing; on a Thursday non-fast rows are picked; an unknown group (Sauce) is just another line. Pure. */
'use strict';
const ROWS = [{ name: 'Beef', group: 'Main', fast: 'false' }, { name: 'Lentils', group: 'Main', fast: 'true' }, { name: 'Salmon', group: 'Main', fast: '' },
  { name: 'Beans', group: 'Main', fast: true }, { name: 'Cheese', group: 'Dairy', fast: 'false' }, { name: 'Tahini', group: 'Sauce', fast: 'true' }, { name: 'Pesto', group: 'Sauce' }];
const SPEC = { list: 'food', by: 'group', rules: [{ kind: 'only', days: [3, 5], field: 'fast', is: true }] };
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  $('tickPoolsSet_(' + JSON.stringify({ food: { spec: SPEC, rows: ROWS } }) + ');');
  $('tickCycleSet_({ cycle: "owner" });');
  const bd = JSON.parse($('return JSON.stringify(TICK_CYCLE);')), at = d => d + ' ' + bd[1].slice(0, 2) + ':30';
  if (plant && plant.code) $(plant.code);
  const pick = (now, of, n) => JSON.parse($('const L = [{ id: "F", title: "Food", rotate: "food", of: ' + JSON.stringify(of) + ', every: 1, start: "2026-12-01T00:00" }];'
    + ' const r = tickRot_(L, 0, ' + JSON.stringify(now) + ', ' + JSON.stringify({ ticks: { F: n } }) + '); return JSON.stringify(r && r.row ? r.row.name : null);'));
  const fast = new Set(ROWS.filter(r => r.fast === true || r.fast === 'true').map(r => r.name));
  ['2026-12-09', '2026-12-11'].forEach(d => { for (let n = 0; n < 8; n++) ['Main', 'Sauce', 'Dairy'].forEach(g => { const p = pick(at(d), g, n); if (p && !fast.has(p)) out.push(d + ' (a fast day) ' + g + ' at ' + n + ' names ' + p); }); });
  if (pick(at('2026-12-09'), 'Dairy', 0) !== null) out.push('a group with no fast row shows something on a Wednesday');
  if (pick(at('2026-12-09'), 'Sauce', 0) !== 'Tahini') out.push('Sauce on a Wednesday is not Tahini');
  const thu = new Set(); for (let n = 0; n < 8; n++) thu.add(pick(at('2026-12-10'), 'Main', n));
  if (!thu.has('Beef') || !thu.has('Salmon')) out.push('on a Thursday non-fast foods are not picked: ' + JSON.stringify([...thu]));
  const sauce = new Set(); for (let n = 0; n < 4; n++) sauce.add(pick(at('2026-12-10'), 'Sauce', n));
  if (!sauce.has('Pesto') || !sauce.has('Tahini')) out.push('Sauce on a Thursday is not its two rows: ' + JSON.stringify([...sauce]));
  const all = JSON.parse($('const L = [{ id: "A", title: "Food", rotate: "food", of: "*", every: 1, start: "2026-12-01T00:00" }]; const r = tickRot_(L, 0, ' + JSON.stringify(at('2026-12-10')) + '); return JSON.stringify(r && r.rows ? r.rows.length : 0);'));
  if (all !== 3) out.push('every group (Main, Dairy, Sauce) is not one line each on a Thursday: ' + all);
  return out;
}
module.exports = { fail: 'a non-fast food is picked on a fast day, or fast days hide food on other days', pass: 'Wednesday and Friday only fast food; Thursday any; Sauce just another line',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'fast days ignored', code: 'TICK_POOLS.food.spec.rules[0].days = [];' },
    { what: 'fast every day', code: 'TICK_POOLS.food.spec.rules[0].days = [0, 1, 2, 3, 4, 5, 6];' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('food-fast: ' + x)); console.log('food-fast: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
