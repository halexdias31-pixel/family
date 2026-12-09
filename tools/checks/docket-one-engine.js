/* @family. — tools/checks/docket-one-engine.js DOCKET ON ONE ENGINE (owner's queue, 8 Dec): a task's `list` and a reading plan's passages are
   picked by the one pick (js/shared-time.js pickRank_), as food and exercise are; a plan without `loop` carries the `once` rule. Proven against
   the rule as the owner sees it, on made-up rows, at every part of nine days (Wednesday and Friday among them): the list shows item
   its count of returns (tickCount_) mod its length; a plan made rows by reading-rows-9dec (readingRowsPure_) and read by its task's selection
   (tickReading_) at n ticks is chapter n (or cut n), from the first again with `loop`, else done past the end. Pure. */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  if (plant && plant.code) $(plant.code);
  const items = [{ title: 'Chore', every: 1, unit: 'day', list: ['Hoover', 'Dust', 'Mop'], start: '2026-12-02T00:00' }, { title: 'Snack', every: 8, unit: 'hour', options: ['Nuts', 'Fruit'] },
    { title: 'Weekly', every: 1, unit: 'week', list: ['Bins', 'Oven', 'Windows', 'Fridge'] }, { title: 'Plain', every: 8, unit: 'hour' }];
  const bd = ['00:00', '08:00', '16:00'] /* an every-8-hours meal's times from 00:00 */;
  for (let d = 6; d <= 14; d++) bd.forEach(h => { const now = '2026-12-' + String(d).padStart(2, '0') + ' ' + h.slice(0, 3) + '30';
    items.forEach(it => { const L = it.list || it.options || [], want = L.length ? L[Math.floor(JSON.parse($('return JSON.stringify(tickCount_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + '));'))) % L.length] : '';
      const got = JSON.parse($('return JSON.stringify(tickOption_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + '));'));
      if (got !== want) out.push(it.title + ' at ' + now + ' shows ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); }); });
  const plans = [{ parts: [['a', 1, 4]] }, { loop: true, parts: [['a', 1, 4], ['b', 1, 2]] }, { loop: true, parts: [['c', 1, 6]], cuts: [0, 2, 5] }, { parts: [['c', 1, 6]], cuts: [0, 2, 5] }, { parts: [] }];
  plans.forEach((p, i) => { const C = [].concat(...p.parts.map(q => Array.from({ length: q[2] - q[1] + 1 }, (_, k) => [q[0], q[1] + k]))), P = p.cuts ? p.cuts.length : C.length;
    for (let n = 0; n < 14; n++) { const k = n % (P || 1), want = !P || (n >= P && !p.loop) ? { at: [], done: true } : { at: p.cuts ? C.slice(p.cuts[k], k + 1 < P ? p.cuts[k + 1] : C.length) : [C[k]], done: false };
      const got = $('const o = readingRowsPure_({ v: 1, plans: [Object.assign({ id: "p" }, ' + JSON.stringify(p) + ')], lists: [{ items: [{ id: "T", title: "Read", tracks: ["1@00:00=p"] }] }] }); tickPoolsSet_({ reading: { rows: o.rows } });'
        + ' const r = tickReading_(o.cell.lists[0].items[0], "2026-12-07 09:00", { ticks: { T: ' + n + ' } }) || { at: [], done: true }; return JSON.stringify({ at: r.at, done: r.done });');
      if (got !== JSON.stringify(want)) out.push('plan ' + i + ' passage ' + n + ' is ' + got + ', not ' + JSON.stringify(want)); } });
  return out;
}
module.exports = { fail: 'a Docket list or reading plan does not read the same on the one pick', pass: 'a task\'s list and every reading plan (loop, once, cuts) read as before, on the one pick',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the once rule ignored', code: 'const P0 = pickRank_; pickRank_ = (r, o) => P0(r, Object.assign({}, o, { rules: [] }));' },
    { what: 'a list that never turns', code: 'tickOption_ = (it, now) => { const o = it.list || it.options || []; return (pickRank_(o.map(x => ({ name: x })), { n: 0 })[0] || {}).name || ""; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-one-engine: ' + x)); console.log('docket-one-engine: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
