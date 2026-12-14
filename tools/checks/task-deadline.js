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
  if (!/deadline: dl == null \? '' : \[dateTags_\(dl, x, t0, d0\), dlAt\]/.test(L)) out.push('tickDetailMore_ does not say the deadline by the date rule (dateTags_) and its time');
  if (!/const day = m == null \? ''[^\n]*: dateTags_\(m, x, t0, d0\)/.test(L)) out.push('the when is not said by the same date rule');
  const S = JSON.parse(text('data/settings/schema.json')), f = (S.kinds && S.kinds.task && S.kinds.task.fields || {}).deadline || ((S.task || {}).fields || {}).deadline;
  if (!/deadline/.test(text('data/settings/schema.json'))) out.push('schema.json declares no task field deadline');
  if (!/"whenDue", "deadlineOn"/.test(require('../lib/kinds-text.js').text(text))) out.push('the card order does not put the deadline right after the due');
  ['tickSort_', 'tickDueOf_'].forEach(n => { const m = new RegExp('(?:const ' + n + ' = |function ' + n + '\\()[\\s\\S]*?\\n}', 'm').exec(L + text('js/shell.js')); if (m && /deadline/.test(m[0])) out.push(n + ' reads the deadline (it is shown, never what orders)'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'the deadline said by another rule', other: true }],
  fail: 'a task deadline is not said by the one date rule', pass: 'a task deadline is said by the date rule after its due, and never orders' };
if (require.main === module) { const fs = require('fs'), read = p => fs.readFileSync(require('path').join(__dirname, '../..', p), 'utf8');
  const o = run(read); o.forEach(x => console.error('task-deadline: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('task-deadline: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
