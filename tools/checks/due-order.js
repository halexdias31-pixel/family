/* @family. — tools/checks/due-order.js THE TASK LIST BY DUE TIME ONLY (owner, 22 Dec, owner.json task-list order): in the backend VM,
   tickSiteOrder_ (js/shared-time.js; the site's listRows_ and Siri's read share it) puts made-up tasks in due-time order alone: an overdue
   one-off stays at the top; a repeat whose time today has passed rolls to its next due time (tomorrow), so nothing piles up; the undated last.
   Siri's read names the next tasks and says NO LENGTH TOTAL. Planted: a missed repeat kept at today's time; the undated first; a total said.
   because: owner */
'use strict';
const NOW = '2026-12-12T10:00';
const T = [{ id: 'a', title: 'Later today', when: '2026-12-12', time: '15:00', length: 10 },
  { id: 'b', title: 'Undated' },
  { id: 'c', title: 'Overdue one-off', when: '2026-12-08', length: 5 },
  { id: 'd', title: 'Missed repeat', when: '2026-12-01T08:00', repeat: { every: 1, unit: 'day' }, length: 20 },
  { id: 'e', title: 'Tomorrow early', when: '2026-12-13', time: '07:00' }];
function run(read, tracked, plant) {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), src = {};
  if (plant) src[plant.file.replace(/^backend\//, '').replace(/^js\//, '../js/')] = plant.edit(fs.readFileSync(path.join(R, plant.file), 'utf8'));
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 12, 10, 0), src }), out = [];
  const got = JSON.parse(B.$('JSON.stringify(tickSiteOrder_(' + JSON.stringify(T) + ', ' + JSON.stringify(NOW) + ').map(i => ' + JSON.stringify(T.map(x => x.id)) + '[i]))'));
  const want = 'c,a,e,d,b';
  if (got.join() !== want) out.push('the list is not by due time only (overdue one-off, later today, tomorrow 07:00, the missed repeat at tomorrow 08:00, undated): ' + got.join());
  const say = B.$('docketSayNext_(' + JSON.stringify(T) + ', "2026-12-12 10:00", [])');
  if (/\d+\s*(minute|hour)/i.test(say)) out.push('Siri says a length total: ' + say);
  return out;
}
module.exports = { run, fail: 'the task list is not ordered by due time only, a missed repeat piles up, or a length total is said', pass: 'the task list is by due time only; a missed repeat rolls on; no length totals',
  breaks: [{ what: 'missed repeat kept today', file: 'js/shared-time.js', edit: t => t.replace('at.find(m => m >= (tickRep_(x) ? t : d0))', 'at.find(m => m >= d0)') },
    { what: 'undated first', file: 'js/shared-time.js', edit: t => t.replace('(a[0].m == null) - (b[0].m == null)', '(b[0].m == null) - (a[0].m == null)') },
    { what: 'a total said', file: 'backend/post-account.gs', edit: t => t.replace("return text_('dk-say-next', { list: due.slice(0, 3).map(name).join(text_('dk-say-then')) });", "return text_('dk-say-next', { list: due.slice(0, 3).map(name).join(text_('dk-say-then')) }) + ' 35 minutes';") }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('due-order: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]);
  console.log('due-order: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
