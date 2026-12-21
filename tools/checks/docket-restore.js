/* @family. — tools/checks/docket-restore.js THE OWNER'S LOST TASKS BACK, PROVEN ON A BOOK() (backend/access-job-docketRestore21Dec.gs): made-up
   tasks only. A staged task missing from the owner's Docket goes back after the task it followed, through the one Docket write; every other
   task kept in its place, none twice; the whole Docket in the backup first; its proof holds; a re-run is "nothing to do".
   Planted: a restored task put at the end, and a task already there added twice. because: should.safe */
'use strict';
const L = () => require('../lib/docket-rows.js');
const OWN = { v: 1, cycle: 'owner', lists: [{ name: 'Docket', tasks: [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Beta', repeat: { every: 8, unit: 'hour' } }, { id: 'c', title: 'Gamma' }] }] };
function faults(plant) {
  const out = [], x = L().book(OWN), $ = x.$;
  const f = L().on($); if (f) return [f];
  if (plant && plant.code) $(plant.code);
  const H = require('../lib/backend-vm.js').HEAD.tasks;
  const staged = [[{ id: 'w', title: 'Water', repeat: { every: 8, unit: 'hour' }, length: 1, notes: 'a glass' }, 'Alpha'], [{ id: 'b', title: 'Beta', repeat: { every: 8, unit: 'hour' } }, 'Alpha']];
  const rows = staged.map(([it, after]) => JSON.parse($('const c = Object.assign({ id: "docket-POWN-x", kind: "task" }, taskCells_(storeTaskShape_("task"), docketDetailsOf_("POWN", ' + JSON.stringify(it) + ', 0))); return JSON.stringify(' + JSON.stringify(H) + '.map(h => (c[h] === undefined ? "" : c[h])));'))
    .concat([after]));
  x.mk('restore_docket_21dec', [H.concat(['after'])].concat(rows));
  const said = $('const m = MIGRATIONS.find(m => m.id === "docket-restore-21dec"); return m.run();');
  if (/threw|not made/.test(String(said))) out.push('the job failed: ' + said);
  const titles = () => JSON.parse($('clearCache(); return JSON.stringify(cellTasks_(cellOf_(ownerMe_().todo)).map(t => t.title));'));
  const got = titles();
  if (JSON.stringify(got) !== JSON.stringify(['Alpha', 'Water', 'Beta', 'Gamma'])) out.push('the Docket after: ' + JSON.stringify(got));
  const w = JSON.parse($('return JSON.stringify(cellTasks_(cellOf_(ownerMe_().todo)).find(t => t.title === "Water") || null);'));
  if (!w || w.notes !== 'a glass' || !w.repeat || w.repeat.every !== 8) out.push('Water did not come back as it was: ' + JSON.stringify(w));
  if ($('return proofDocketRestore_();')) out.push('the proof does not hold: ' + $('return proofDocketRestore_();'));
  if (!x.bk.tabs.backup_docket_restore_21dec || x.bk.tabs.backup_docket_restore_21dec.v.length < 2) out.push('no backup of the Docket first');
  if ($('const m = MIGRATIONS.find(m => m.id === "docket-restore-21dec"); return m.run();') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a restored task put at the end', code: 'docketRestorePlace_ = (got, s) => { got.lists[got.lists.length - 1].tasks.push(s.task); };' },
    { what: 'a task already there added twice', code: 'docketRestoreCount_ = () => 0;' }],
  fail: "the owner's lost tasks do not come back as they were", pass: "the owner's lost tasks come back, each after the task it followed, nothing else changed"
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('docket-restore: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0);
  if (!caught) console.error('docket-restore: a planted break was not caught');
  process.exit(f.length || !caught ? 1 : 0);
}
