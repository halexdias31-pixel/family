/* @family. — tools/checks/docket-one-engine.js DOCKET ON ONE ENGINE (owner's queue, 8 Dec): a task's `list` is
   turned by the one rule (js/shared-time.js tickTurn_); reading plans are gone (owner, 11 Dec: reading stops cycling). Proven against
   the rule as the owner sees it, on made-up rows, at every part of nine days (Wednesday and Friday among them): the list shows item
   its count of returns (tickCount_) mod its length. Pure. */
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
  return out;
}
module.exports = { fail: 'a Docket list does not read the same on the one turn', pass: 'a task\'s list reads as before, on the one turn',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a list that never turns', code: 'tickOption_ = (it, now) => { const o = it.list || it.options || []; return o[0] || ""; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-one-engine: ' + x)); console.log('docket-one-engine: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
