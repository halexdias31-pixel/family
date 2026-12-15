/* @family. — tools/checks/made-by.js MADE BY ON EVERY TASK (owner, 9 Dec: "made by" is recorded automatically on every task, and the Finder can
   step on it). The task kind keeps a `made_by` column and a Finder facet on it (kinds.json task `facets`, `find`); the one save
   (backend/items.gs taskWrite_) stamps a new row's `made_by` with its writer, whatever was sent, and never changes an existing row's. Each
   break is planted and must be caught. because: should.once+persons */
'use strict';
function faults(read, plant) {
  const out = [];
  let K = {}; try { K = JSON.parse(plant && plant.kinds != null ? plant.kinds : require('../lib/kinds-text.js').text(read)); } catch (e) { return ['kinds.json does not parse']; }
  const it = plant && plant.items != null ? plant.items : read('backend/items.gs');
  const t = plant && plant.kinds != null ? ((K.kinds || {}).task || {}) : (require('../lib/kinds-src.js').kindsJson().kinds.task || {}); /* the task as every tool reads it: its columns are the schema's (tools/lib/schema.js columnsInto) */
  if (((t.sheet || {}).columns || []).indexOf('made_by') < 0) out.push('the task kind has no made_by column');
  if (!(plant && plant.kinds != null ? (t.facets || []) : require('../lib/site-data.js').facets()).some(f => f.active !== false && /^(made_by|madeByName_\.say)$/.test((f.read || {}).col || '') /* read as it is, or said by name (js/access.js madeByName_) */)) out.push('the Finder cannot step on made by (no task facet on made_by)');
  /* RUN (backend/items.gs taskWrite_ on the made-up tasks tab, tools/fixtures/task-store.js): a new task sent with someone else's made_by is its
     writer's; an existing task's made_by stays, whatever is sent */
  { const r = require('../fixtures/task-store.js').load({ 'items.gs': it }).$('taskWrite_({ kind: "task", item: { task_id: "T9", title: "New one", made_by: "P9" } }, __as("P2")); taskWrite_({ kind: "task", item: { task_id: "T1", title: "Mend it", made_by: "P2" } }, __as("P1")); return [__row("T9") && __row("T9").made_by, __row("T1").made_by];');
    if (!Array.isArray(r) || r.join() !== 'P2,P1') out.push('taskWrite_ does not stamp a new task\'s made_by with its writer (or lets one be sent or changed): ' + JSON.stringify(r)); }
  return out;
}
module.exports = {
  fail: 'made by is not recorded on every new task, or the Finder cannot step on it',
  pass: 'every new task is stamped made_by its writer by the one save, never changed after; the Finder steps on it',
  run: (read, tracked, plant) => faults(read, plant),
  breaks: [
    { what: 'made-by sent kept on a new task', items: require('fs').readFileSync(require('path').join(__dirname, '../../backend/items.gs'), 'utf8').replace('delete given[MADE_BY_F_()]; if (!have && v.id) given[MADE_BY_F_()] = v.id;', 'if (!have && v.id && !given[MADE_BY_F_()]) given[MADE_BY_F_()] = v.id;') },
    { what: 'no made_by column', kinds: JSON.stringify({ kinds: { task: { sheet: { columns: ['task_id'] }, facets: [], find: {} } } }) }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('made-by: ' + x));
  const caught = module.exports.breaks.every(b => faults(R, b).length); if (!caught) console.error('made-by: a planted break was not caught');
  console.log('made-by: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
