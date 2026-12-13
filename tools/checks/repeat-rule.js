/* @family. — tools/checks/repeat-rule.js THE REPEAT RULE IS DATA (refactor round 1 c, 6 Dec): js/shared-time.js every_ reads kinds.json
   details.task.repeatRule (every list of tasks with a when); here it answers exactly as the code it replaced (kept below as the reference) for every old word, `again`, RRULE
   shape, INTERVAL and lesson flag, in hours (owner, 9 Dec: no parts of the day). because: should.once */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let IV; /* js/shared-time.js RRULE_INTERVAL_, read in faults() */
/* the reference, in hours (owner, 9 Dec: no parts of the day): every N alone is N hours; again and daily a day; weekly a week; a simple
   RRULE's FREQ an hour, day or week times its INTERVAL, never with BYDAY, UNTIL or COUNT, nor for a lesson. */
const old = i => { if (!i) return null; const n = +i.every; if (n > 0) return n;
  const r = String(i.repeat || '').toLowerCase(); if (i.again === true) return 24; if (r === 'daily') return 24; if (r === 'weekly') return 168;
  const R = String(i.rrule || '').toUpperCase(), f = /FREQ=(HOURLY|DAILY|WEEKLY)/.exec(R), k = Math.max(1, +((IV.exec(R) || [])[1]) || 1);
  return f && !/BYDAY|UNTIL|COUNT/.test(R) && !i.learners && !i.tutorId ? ({ HOURLY: 1, DAILY: 24, WEEKLY: 168 })[f[1]] * k : null; };
function faults(plant) {
  const out = [], K = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/kinds.json'), 'utf8'));
  const list = JSON.parse(JSON.stringify(Object.assign({}, K.details.task, K.kinds.task.list))); if (plant && plant.rule) Object.assign(list.repeatRule, plant.rule);
  const src = fs.readFileSync(path.join(ROOT, 'js/shared-time.js'), 'utf8');
  const body = src.slice(src.indexOf('const tickListKind_'), src.indexOf('const tickRep_ ='));
  const cases = [];
  ['', '8h', 'daily', 'weekly', 'Daily', 'monthly', 'x'].forEach(rep => [undefined, true, false].forEach(again => [undefined, 0, 2, '3', 'x'].forEach(every =>
    ['', 'FREQ=HOURLY', 'FREQ=DAILY;INTERVAL=2', 'freq=weekly;interval=3', 'FREQ=WEEKLY;BYDAY=MO', 'FREQ=DAILY;COUNT=3', 'FREQ=MONTHLY;BYMONTHDAY=25', 'FREQ=YEARLY'].forEach(rrule =>
      [{}, { learners: ['P1'] }, { tutorId: 'P2' }].forEach(x => cases.push(Object.assign({ repeat: rep, again, every, rrule }, x)))))));
  cases.push(null, undefined);
  const c = { TICK_DAY_MIN: 1440, ITEM_KINDS: { kinds: { task: { list } } } }; vm.createContext(c);
  vm.runInContext(body + ';this.every_ = every_; this.IV = RRULE_INTERVAL_;', c); IV = c.IV; /* the code's own INTERVAL reading */
  const bad = cases.filter(i => c.every_(i) !== old(i));
  if (bad.length) out.push(bad.length + ' case(s) differ, e.g. ' + JSON.stringify(bad[0]));
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'weekly read as six days', rule: { words: { daily: 24, weekly: 144 } } }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('repeat-rule: ' + x));
  console.log('repeat-rule: ' + (f.length ? 'FAIL' : 'every_ from the data answers as the old code for every case'));
  process.exit(f.length ? 1 : 0);
}
