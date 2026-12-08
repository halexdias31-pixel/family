/* @family. — tools/checks/docket-one-engine.js DOCKET ON ONE ENGINE (owner's queue, 8 Dec): a task's `list` and a reading plan's passages are
   picked by the one pick (js/shared-time.js pickRank_), as food and exercise are; a plan without `loop` carries the `once` rule. Proven against
   the rule as the owner sees it, on made-up rows, at every part of nine days (Wednesday and Friday among them): the list shows item
   floor(count / every) mod its length; passage n is chapter n (or cut n), from the first again with `loop`, else done past the end. Pure. */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  $('tickCycleSet_({ cycle: "owner" });');
  if (plant && plant.code) $(plant.code);
  const items = [{ title: 'Chore', every: 3, list: ['Hoover', 'Dust', 'Mop'], start: '2026-12-02T00:00' }, { title: 'Snack', every: 1, options: ['Nuts', 'Fruit'] },
    { title: 'Weekly', every: 21, list: ['Bins', 'Oven', 'Windows', 'Fridge'] }, { title: 'Plain', every: 1 }];
  const bd = JSON.parse($('return JSON.stringify(TICK_CYCLE);'));
  for (let d = 6; d <= 14; d++) bd.forEach(h => { const now = '2026-12-' + String(d).padStart(2, '0') + ' ' + h.slice(0, 3) + '30';
    items.forEach(it => { const L = it.list || it.options || [], want = L.length ? L[Math.floor(JSON.parse($('return JSON.stringify(tickCount_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + '));')) / it.every) % L.length] : '';
      const got = JSON.parse($('return JSON.stringify(tickOption_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + '));'));
      if (got !== want) out.push(it.title + ' at ' + now + ' shows ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); }); });
  const plans = [{ parts: [['a', 1, 4]] }, { loop: true, parts: [['a', 1, 4], ['b', 1, 2]] }, { loop: true, parts: [['c', 1, 6]], cuts: [0, 2, 5] }, { parts: [['c', 1, 6]], cuts: [0, 2, 5] }, { parts: [] }];
  plans.forEach((p, i) => { const C = [].concat(...p.parts.map(q => Array.from({ length: q[2] - q[1] + 1 }, (_, k) => [q[0], q[1] + k]))), P = p.cuts ? p.cuts.length : C.length;
    for (let n = 0; n < 14; n++) { const k = n % (P || 1), want = !P || (n >= P && !p.loop) ? { at: [], done: true } : { at: p.cuts ? C.slice(p.cuts[k], k + 1 < P ? p.cuts[k + 1] : C.length) : [C[k]], done: false };
      const got = $('return JSON.stringify(tickPassage_(' + JSON.stringify(p) + ', ' + n + '));');
      if (got !== JSON.stringify(want)) out.push('plan ' + i + ' passage ' + n + ' is ' + got + ', not ' + JSON.stringify(want)); } });
  return out;
}
module.exports = { fail: 'a Docket list or reading plan does not read the same on the one pick', pass: 'a task\'s list and every reading plan (loop, once, cuts) read as before, on the one pick',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the once rule ignored', code: 'const P0 = pickRank_; pickRank_ = (r, o) => P0(r, Object.assign({}, o, { rules: [] }));' },
    { what: 'a list turned by every count, not every return', code: 'const C0 = tickCount_; tickOption_ = (it, now) => { const o = it.list || it.options || []; return (pickRank_(o.map(x => ({ name: x })), { n: C0(it, now) })[0] || {}).name || ""; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-one-engine: ' + x)); console.log('docket-one-engine: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
