/* @family. — tools/checks/task-private.js EVERY TASK IS PRIVATE TO ITS SET (owner, 9 Dec: what anyone sees comes only from made_by and
   shared_with; a person's own tasks are private; no per-kind or per-activity special case). Run on a book(): through the item door
   (itemRead_, the read every signed-in payload of tasks goes through), a task of any activity is seen by its made_by, its shared_with and its
   person, never by another signed-in account or a guest; no activity in kinds.json carries a visibility flag of its own (`shared`) and
   itemMaySee_ never reads a row's activity. Planted: another account sees an unshared task; privacy for bookings alone.
   because: should.once+should.private */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function faults(read, plant) {
  const out = [], R = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const K = JSON.parse(R('data/settings/kinds.json'));
  Object.keys(K.activities || {}).filter(a => a !== 'say' && K.activities[a] && Object.prototype.hasOwnProperty.call(K.activities[a], 'shared'))
    .forEach(a => out.push('kinds.json activities.' + a + ' carries a visibility flag of its own (`shared`): every task is seen by its set alone'));
  const items = R('backend/items.gs'), i = items.indexOf('function itemMaySee_'), body = items.slice(i, items.indexOf('\n}', i));
  if (/activity/.test(body)) out.push('itemMaySee_ reads a row\'s activity: no activity is seen differently');
  const L = require('../lib/docket-rows.js'), x = L.book(), $ = x.$, J = JSON.stringify, H = require('../lib/backend-vm.js').HEAD;
  x.mk('things', [H.things,
    ['PA', 'person', J('Ann'), 'own', J(['PA', '']), '', J({ role: 'admin', last_name: 'Made', handle: 'ann_calm1' })],
    ['PB', 'person', J('Bo'), 'own', J(['PB', 'PA']), '', J({ last_name: 'Made', handle: 'bo_kind2' })],
    ['PC', 'person', J('Cy'), 'own', J(['PC', 'PA']), '', J({ last_name: 'Made', handle: 'cy_bold3' })],
    ['T-1', 'task', J('Mine'), 'again', J(['PA']), '', J({ task_id: 'T-1', made_by: 'PA', person_id: 'PA' })],
    ['T-2', 'task', J('Ours'), 'again', J(['PA']), '', J({ task_id: 'T-2', made_by: 'PA', shared_with: 'PC' })],
    ['T-3', 'task', J('For Bo'), 'again', J(['PB']), '', J({ task_id: 'T-3', made_by: 'PA', person_id: 'PB' })],
    ['T-4', 'task', J('Read'), 'again', J(['PA']), '', J({ task_id: 'T-4', made_by: 'PA', activity: 'reading' })],
    ['J-1', 'task', J('Maths'), 'again', J(['PA']), '', J({ task_id: 'J-1', job_id: 'J-1', activity: 'booking', made_by: 'PA' })]]);
  if (plant && plant.code) $(plant.code);
  const sees = who => $('clearCache(); const v = ' + (who ? 'itemViewer_(readKind_("person").rows.find(r => r.person_id === "' + who + '"))' : 'itemViewer_(null)')
    + '; const r = itemRead_({ kind: "task" }, v); return r.items ? r.items.map(i => i.id).sort().join(" ") : "none";');
  const want = { PA: 'J-1 T-1 T-2 T-3 T-4', PB: 'T-3', PC: 'T-2', '': 'none' };
  Object.keys(want).forEach(p => { const s = sees(p); if (s !== want[p] && !(p === '' && s === '')) out.push((p || 'a guest') + ' sees tasks ' + J(s) + ', not ' + J(want[p])); });
  return out;
}
module.exports = { fail: 'every task (any activity) is seen only by its made_by, shared_with and person',
  pass: 'every task, of any activity, seen by its made_by, shared_with and person alone; no activity has a visibility flag of its own',
  run: (read, tracked, plant) => faults(read, plant),
  breaks: [{ what: 'another signed-in account sees an unshared task', code: 'const seen0 = itemMaySee_; itemMaySee_ = (s, d, v) => !!(v && v.row) || seen0(s, d, v);' },
    { what: 'privacy for bookings alone', code: 'const seen0 = itemMaySee_; itemMaySee_ = (s, d, v) => (!!(v && v.row) && S(d && d.activity) !== "booking") || seen0(s, d, v);' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('task-private: ' + y)); console.log('task-private: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
