/* @family. — tools/checks/task-select.js A TASK PICKS FROM A FINDER SELECTION (owner, 9 Dec: his special lists become ordinary tasks picked
   through the Finder): run as the shared code runs, on made-up rows of a made-up kind, a task's `select` (`kind?detail=value&by=..&once&from=..`)
   shows at every part of nine days the row at (from + its occurrences, or its ticks) mod the selection's length, the rows only those whose
   details match, in `by` order (numbers by value), and with `once` nothing past the last; a bare kind takes every row; a kind with no rows,
   nothing. Pure. */
'use strict';
const ROWS = [['Step c', 'a', '3'], ['Step a', 'a', '1'], ['Other', 'b', '1'], ['Step b', 'a', '2'], ['Step d', 'a', '10']].map(([name, set, n]) => ({ name, set, n }));
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  $('tickPoolsSet_(' + JSON.stringify({ steps: { rows: ROWS } }) + ');');
  if (plant && plant.code) $(plant.code);
  const show = (it, now, ticks) => JSON.parse($('return JSON.stringify(' + (ticks == null ? 'tickOption_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + ')'
    : '((tickSelect_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + ', { ticks: { T: ' + ticks + ' } }) || {}).name || "")') + ');'));
  const count = (it, now) => JSON.parse($('return JSON.stringify(tickCount_(' + JSON.stringify(it) + ', ' + JSON.stringify(now) + '));'));
  const sorted = ['Step a', 'Step b', 'Step c', 'Step d'], all = ROWS.map(r => r.name);
  const cases = [{ it: { id: 'T', title: 'Steps', every: 8, unit: 'hour', select: 'steps?set=a&by=n', when: { start: '2026-12-02T00:00' } }, L: sorted, from: 0, once: false },
    { it: { id: 'T', title: 'Steps', every: 1, unit: 'day', select: 'steps?set=a&by=n&from=2', when: { start: '2026-12-01T00:00' } }, L: sorted, from: 2, once: false },
    { it: { id: 'T', title: 'Steps', every: 1, unit: 'day', select: 'steps?set=a&by=n&once', when: { start: '2026-12-03T00:00' } }, L: sorted, from: 0, once: true },
    { it: { id: 'T', title: 'All', every: 1, unit: 'day', select: 'steps' }, L: all, from: 0, once: false },
    { it: { id: 'T', title: 'None', every: 1, unit: 'day', select: 'nothing?set=a' }, L: [], from: 0, once: false }];
  for (let d = 6; d <= 14; d++) ['00:30', '08:30', '16:30'].forEach(h => { const now = '2026-12-' + String(d).padStart(2, '0') + ' ' + h;
    cases.forEach(c => { const k = c.from + count(c.it, now), want = !c.L.length || (c.once && k >= c.L.length) ? '' : c.L[k % c.L.length], got = show(c.it, now);
      if (got !== want) out.push(c.it.select + ' at ' + now + ' shows ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); }); });
  for (let t = 0; t < 6; t++) { const got = show(cases[0].it, '2026-12-06 08:30', t); if (got !== sorted[t % 4]) out.push('ticked ' + t + ' times it shows ' + JSON.stringify(got) + ', not ' + JSON.stringify(sorted[t % 4])); }
  return out;
}
module.exports = { fail: 'a task does not show the next row of its Finder selection', pass: 'a task\'s Finder selection shows its next row each time it comes back (match, order, once, from, ticks)',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the details ignored', code: 'TICK_POOLS.steps.rows.forEach(r => { r.set = "a"; });' },
    { what: 'rows in their stored order', code: 'TICK_POOLS.steps.rows.forEach(r => { r.n = "1"; });' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('task-select: ' + x)); console.log('task-select: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
