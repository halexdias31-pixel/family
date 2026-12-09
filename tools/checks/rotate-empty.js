/* @family. — tools/checks/rotate-empty.js AN EMPTY ROTATION IS NOT SHOWN (owner, 9 Dec: a Food card with no fasting-safe food is hidden, not
   "Food · Protein"). Run as the shared code runs (tools/lib/backend-vm.js), on a made-up list with an `only` rule (days 3, 5; field fast): on a
   Wednesday the one order (tickSort_) leaves out a rotating line whose group has no row after the rules, and keeps one that has; on a Thursday
   both are there. Nothing food-specific: the list is called `kit`. Pure. */
'use strict';
const ROWS = [{ name: 'Lentils', group: 'Main', fast: 'true' }, { name: 'Beef', group: 'Main', fast: 'false' }, { name: 'Cheese', group: 'Dairy', fast: 'false' }];
const SPEC = { list: 'kit', by: 'group', rules: [{ kind: 'only', days: [3, 5], field: 'fast', is: true }] };
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  $('tickPoolsSet_(' + JSON.stringify({ kit: { spec: SPEC, rows: ROWS } }) + ');');
  $('tickCycleSet_({ cycle: "owner" });');
  const bd = JSON.parse($('return JSON.stringify(TICK_CYCLE);')), at = d => d + ' ' + bd[1].slice(0, 2) + ':30';
  if (plant && plant.code) $(plant.code);
  const shown = now => JSON.parse($('const L = [{ id: "M", title: "Kit", rotate: "kit", of: "Main", every: 1, start: "2026-12-01T00:00" }, { id: "D", title: "Kit", rotate: "kit", of: "Dairy", every: 1, start: "2026-12-01T00:00" }];'
    + ' const g = tickSort_(L, ' + JSON.stringify(now) + ', []); return JSON.stringify(g.standing.concat(g.open, g.later).map(i => L[i].of).sort());'));
  ['2026-12-09', '2026-12-11'].forEach(d => { const s = shown(at(d)); if (JSON.stringify(s) !== '["Main"]') out.push(d + ' (a fast day) shows ' + JSON.stringify(s) + ', not only Main'); });
  const thu = shown(at('2026-12-10'));
  if (JSON.stringify(thu) !== '["Dairy","Main"]') out.push('a Thursday shows ' + JSON.stringify(thu) + ', not both lines');
  return out;
}
module.exports = { fail: 'a rotating line with no row left after its rules is shown (empty), or a full one is hidden', pass: 'an empty rotation is hidden on a fast day; both lines on a Thursday',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'an empty pool read as no pool (shown)', code: 'const __r = tickRot_; tickRot_ = (a, b, c, d) => { const r = __r(a, b, c, d); return r && !r.row ? null : r; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('rotate-empty: ' + x)); console.log('rotate-empty: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
