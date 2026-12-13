/* @family. — tools/checks/past-stays.js NOTHING DROPS OUT BY TIME (owner, 9 Dec, data/settings/owner.json): a made-up event whose last
   occurrence has passed, and a repeat past its end, stay in the plan (js/shared-time.js tickSort_), open like an overdue task; a made-up
   lesson that ended stays on the Docket as its last occurrence (js/learn.js listRows_, read from source). because: word:time+persons */
'use strict';
const fs = require('fs'), path = require('path');
let B;
function faults(plant) {
  B = B || require('../lib/backend-vm.js').load();
  const sort = (plant && plant.sort) || B.$('tickSort_'), now = '2026-12-09 09:00', out = [];
  const its = [{ title: 'Fair', start: '2026-11-01T10:00', minutes: 60 }, { title: 'Stretch', every: 3, end: '2026-12-04' },
    { title: 'Club', start: '2026-10-01T16:00', rrule: 'FREQ=WEEKLY;COUNT=3' }];
  const g = sort(its, now, []);
  its.forEach((x, i) => { if (g.open.indexOf(i) < 0) out.push('a past ' + x.title + ' is not open on the Docket'); });
  const learn = (plant && plant.learn) || ['js/learn.js', 'js/shared-time.js'].map(f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')).join('\n'); /* tickDueOfNow_ is shared-time.js's */
  if (/endM != null && endM < lo\) return/.test(learn)) out.push('js/learn.js drops an ended lesson from the Docket');
  if (/tickEnded_\(x, now\)\) return null/.test(learn)) out.push('js/learn.js stops asking a repeat past its end, so it leaves the Docket');
  if (!/next != null \? next : at\.length \? at\[at.length - 1\]/.test(learn)) out.push('js/learn.js does not keep an ended task\'s last occurrence (tickDueOf_)');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  fail: 'a past event, lesson or ended repeat drops off the Docket',
  pass: 'past events, lessons and ended repeats stay, open',
  breaks: [{ what: 'a passed event drops out', sort: (its, now, l) => { const g = B.$('tickSort_')(its, now, l); return Object.assign({}, g, { open: g.open.filter(i => i !== 0) }); } },
    { what: 'an ended lesson dropped', learn: 'if (endM != null && endM < lo) return; its last one stays' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('past-stays: ' + x)); const c = module.exports.breaks.every(b => faults(b).length > 0);
  console.log('past-stays: ' + (f.length || !c ? 'FAIL' : 'ok')); process.exit(f.length || !c ? 1 : 0); }
