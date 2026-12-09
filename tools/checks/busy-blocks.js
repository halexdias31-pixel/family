/* @family. — tools/checks/busy-blocks.js A TASK'S LENGTH BLOCKS TIME (owner, 9 Dec, data/settings/owner.json decisions): a made-up 3-hour
   lesson at 13:00 makes its person busy until 16:00; the plan (js/shared-time.js tickSort_) fits an untimed task at 16:00, not inside it; a
   timed task with no length blocks nothing; any kind alike. because: word:time+persons */
'use strict';
let B;
function faults(plant) {
  B = B || require('../lib/backend-vm.js').load();
  const sort = (plant && plant.sort) || B.$('tickSort_'), out = [];
  const its = [{ title: 'Lesson', when: '2026-12-09T13:00', minutes: 180 }, { title: 'Read', minutes: 30 }];
  const g = sort(its, '2026-12-09 13:30', []);
  if (g.open.indexOf(1) >= 0 || g.when[1] !== 16 * 60) out.push('an untimed task is fitted inside a 3-hour lesson (want 16:00, got ' + (g.open.indexOf(1) >= 0 ? 'now' : g.when[1]) + ')');
  const free = sort([{ title: 'Lesson', when: '2026-12-09T13:00' }, { title: 'Read', minutes: 30 }], '2026-12-09 13:30', []);
  if (free.open.indexOf(1) < 0) out.push('a timed task with no length blocks time');
  const after = sort(its, '2026-12-09 16:10', []);
  if (after.open.indexOf(1) < 0) out.push('the untimed task is not open once the lesson is over');
  return out;
}
module.exports = {
  run: (read, tracked, plant) => faults(plant),
  fail: 'a task\'s length does not block time on the Docket',
  pass: 'a timed task\'s length blocks time; untimed tasks fit after it',
  breaks: [{ what: 'length ignored', sort: (its, now, l) => B.$('tickSort_')(its.map(x => x.when ? Object.assign({}, x, { minutes: '' }) : x), now, l) }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('busy-blocks: ' + x)); const c = module.exports.breaks.every(b => faults(b).length > 0);
  console.log('busy-blocks: ' + (f.length || !c ? 'FAIL' : 'ok')); process.exit(f.length || !c ? 1 : 0); }
