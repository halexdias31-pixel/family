/* @family. — tools/checks/repeat-rule.js THE REPEAT RULE IS DATA (refactor round 1 c, 6 Dec): js/shared-time.js every_ reads kinds.json
   details.task.repeatRule (every list of tasks with a when); here it answers exactly as the code it replaced (kept below as the reference) for every old word, `again`, RRULE
   shape, INTERVAL and lesson flag, at one, three and four parts a day. because: should.once */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const old = (i, L) => { if (!i) return null; const n = Math.floor(+i.every); if (n >= 1) return n;
  const r = String(i.repeat || '').toLowerCase(); if (r === '8h' || i.again === true) return 1; if (r === 'daily') return L; if (r === 'weekly') return 7 * L;
  const R = String(i.rrule || '').toUpperCase(), f = /FREQ=(HOURLY|DAILY|WEEKLY)/.exec(R), k = Math.max(1, +((/INTERVAL=(\d+)/.exec(R) || [])[1]) || 1);
  return f && !/BYDAY|UNTIL|COUNT/.test(R) && !i.learners && !i.tutorId ? ({ HOURLY: 1, DAILY: L, WEEKLY: 7 * L })[f[1]] * k : null; };
function faults(plant) {
  const out = [], K = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/kinds.json'), 'utf8'));
  const list = JSON.parse(JSON.stringify(Object.assign({}, K.details.task, K.kinds.docket.list))); if (plant && plant.rule) Object.assign(list.repeatRule, plant.rule);
  const src = fs.readFileSync(path.join(ROOT, 'js/shared-time.js'), 'utf8');
  const body = src.slice(src.indexOf('const tickListKind_'), src.indexOf('const tickRep_ ='));
  const cases = [];
  ['', '8h', 'daily', 'weekly', 'Daily', 'monthly', 'x'].forEach(rep => [undefined, true, false].forEach(again => [undefined, 0, 2, '3', 'x'].forEach(every =>
    ['', 'FREQ=HOURLY', 'FREQ=DAILY;INTERVAL=2', 'freq=weekly;interval=3', 'FREQ=WEEKLY;BYDAY=MO', 'FREQ=DAILY;COUNT=3', 'FREQ=MONTHLY;BYMONTHDAY=25', 'FREQ=YEARLY'].forEach(rrule =>
      [{}, { learners: ['P1'] }, { tutorId: 'P2' }].forEach(x => cases.push(Object.assign({ repeat: rep, again, every, rrule }, x)))))));
  cases.push(null, undefined);
  [['00:00'], ['06:00', '12:00', '18:00'], ['00:00', '06:00', '12:00', '18:00']].forEach(cyc => {
    const c = { TICK_DAY_MIN: 1440, TICK_CYCLE: cyc, ITEM_KINDS: { kinds: { docket: { list } } } }; vm.createContext(c);
    vm.runInContext(body + ';this.every_ = every_;', c);
    const bad = cases.filter(i => c.every_(i) !== old(i, cyc.length));
    if (bad.length) out.push(bad.length + ' case(s) differ at ' + cyc.length + ' part(s) a day, e.g. ' + JSON.stringify(bad[0]));
  });
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'weekly read as six days', rule: { units: { part: { parts: 1 }, day: { days: 1 }, week: { days: 6 } } } }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('repeat-rule: ' + x));
  console.log('repeat-rule: ' + (f.length ? 'FAIL' : 'every_ from the data answers as the old code for every case'));
  process.exit(f.length ? 1 : 0);
}
