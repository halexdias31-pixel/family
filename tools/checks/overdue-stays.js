/* @family. — tools/checks/overdue-stays.js OVERDUE TASKS STAY AT THE TOP FOREVER (owner's Docket order, data/settings/owner.json
   decisions, Tasks): a made-up dated one-off whose day has passed (a day, a year) is still in the plan (js/shared-time.js tickSort_), open,
   never dropped; a later one stays under Later. because: word:time+persons */
'use strict';
let B;
function faults(plant) {
  B = B || require('../lib/backend-vm.js').load();
  const sort = (plant && plant.sort) || B.$('tickSort_'), now = '2026-12-09 09:00', out = [];
  const its = [{ title: 'A', date: '2026-12-08' }, { title: 'B', date: '2025-01-02' }, { title: 'C', date: '2026-12-20' }];
  const g = sort(its, now, []), all = g.standing.concat(g.open, g.later);
  [0, 1].forEach(i => { if (g.open.indexOf(i) < 0) out.push('an overdue task (' + its[i].date + ') is not open on the Docket'); });
  if (all.indexOf(2) < 0) out.push('a later task is hidden');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  fail: 'an overdue task drops off the Docket',
  pass: 'overdue tasks stay, open, at the top; later ones stay too',
  breaks: [{ what: 'a passed day drops out', sort: (its, now, l) => { const g = B.$('tickSort_')(its, now, l), keep = i => !(its[i].date < now.slice(0, 10));
    return Object.assign({}, g, { open: g.open.filter(keep), later: g.later.filter(keep) }); } }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('overdue-stays: ' + x)); const c = module.exports.breaks.every(b => faults(b).length > 0);
  console.log('overdue-stays: ' + (f.length || !c ? 'FAIL' : 'ok')); process.exit(f.length || !c ? 1 : 0); }
