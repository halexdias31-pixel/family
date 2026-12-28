/* @family. — tools/checks/task-deadline.js A TASK HAS TWO DATES (owner, 13 Dec, as Google Tasks): `when` (its due, what orders the list and makes it
   overdue) and `deadline` (the last possible day). js/learn.js tickDetailMore_, run on a made-up task, says its deadline by the same date rule
   (dateTags_) as its when; schema.json declares the task field `deadline` of the date type; the card order puts it right after the due; and the
   order/overdue code (tickSort_, tickDueOf_) never reads it. Its break says the deadline by another rule. A rule of tools/ci.js. */
'use strict';
const vm = require('vm');
function run(text, tracked, plant) {
  const out = []; let L = text('js/learn.js'); if (plant && plant.other) L = L.replace("deadline: dl == null ? '' : [dateTags_(dl, x, t0, d0)", "deadline: dl == null ? '' : [String(x.deadline)");
  const grab = re => (re.exec(L) || [''])[0];
  const c = { fmtWhen_: (ms, o) => new Intl.DateTimeFormat('en-GB', o).format(new Date(ms)), dayOrd_: n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th') };
  try { vm.runInNewContext(grab(require('../lib/date-tags.js').LINE) + '\nthis.f = dateTags_;', c); } catch (e) { return ['dateTags_ does not run: ' + e.message]; }
  const want = 'Thu \u00b7 7th \u00b7 Jan'; let got = ''; try { got = c.f(Date.UTC(2027, 0, 7) / 6e4); } catch (e) { got = e.message; }
  if (got !== want) out.push('the date rule says "' + got + '", not "' + want + '"');
  /* RUN tickDetailMore_ on a made-up task (when 7 Jan 2027, deadline 9 Jan 2027 09:30): its when and its deadline are the date rule's words, the deadline with its time */
  { const i = L.indexOf('function tickDetailMore_('), src = i < 0 ? '' : L.slice(i, L.indexOf('\n/* A PLACE SAID CLEARLY', i));
    const mins = v => { const t = Date.parse(String(v || '')); return isNaN(t) ? null : Math.round(t / 6e4); };
    Object.assign(c, { localMinIso_: () => '2026-12-15T10:00', tickMin_: mins, TICK_DAY_MIN: 1440, tickDueAt_: x => mins(x.when), tickAt_: () => '', taskLen_: () => 0,
      LEARN_: { hmAt: 11, hmEnd: 16 }, USER: null, tickDayWord_: (x, m) => 'W' + (m % 7), sharePeople_: () => [], tickDur_: () => '', tickMeetOf_: () => '', sayRaw_: () => '', tickPlaceSay_: () => '' });
    let o; try { vm.runInContext(src + '\nthis.o = tickDetailMore_({ title: "Mend", when: "2027-01-07", deadline: "2027-01-09T09:30" });', vm.isContext(c) ? c : vm.createContext(c)); o = c.o; } catch (e) { o = { error: e.message }; }
    const t0 = mins('2026-12-15T10:00'), d0 = Math.floor(t0 / 1440), x = { title: 'Mend', when: '2027-01-07', deadline: '2027-01-09T09:30' };
    const wantWhen = c.f(mins('2027-01-07'), x, t0, d0), wantDl = c.f(mins('2027-01-09T09:30'), x, t0, d0) + ' \u00b7 09:30';
    if (!o || o.error || o.when !== wantWhen) out.push('tickDetailMore_ does not say the when by the date rule: ' + JSON.stringify(o && (o.error || o.when)) + ' not ' + JSON.stringify(wantWhen));
    if (o && !o.error && o.deadline !== wantDl) out.push('tickDetailMore_ does not say the deadline by the date rule (dateTags_) and its time: ' + JSON.stringify(o.deadline) + ' not ' + JSON.stringify(wantDl)); }
  const S = JSON.parse(text('data/settings/schema.json')), f = (S.kinds && S.kinds.task && S.kinds.task.details || {}).deadline || ((S.task || {}).details || {}).deadline;
  if (!/deadline/.test(text('data/settings/schema.json'))) out.push('schema.json declares no task field deadline');
  if (!(w => w.indexOf('whenDue') >= 0 && w[w.indexOf('whenDue') + 1] === 'deadlineOn')([].concat((((JSON.parse(require('../lib/kinds-text.js').text(text)).details || {}).cardOrder || {}).of || {}).when || []))) out.push('the card order does not put the deadline right after the due');
  ['tickSort_', 'tickDueOf_'].forEach(n => { const m = new RegExp('(?:const ' + n + ' = |function ' + n + '\\()[\\s\\S]*?\\n}', 'm').exec(L + text('js/shell.js')); if (m && /deadline/.test(m[0])) out.push(n + ' reads the deadline (it is shown, never what orders)'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'the deadline said by another rule', other: true }],
  fail: 'a task deadline is not said by the one date rule', pass: 'a task deadline is said by the date rule after its due, and never orders' };
if (require.main === module) { const fs = require('fs'), read = p => fs.readFileSync(require('path').join(__dirname, '../..', p), 'utf8');
  const o = run(read); o.forEach(x => console.error('task-deadline: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('task-deadline: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
