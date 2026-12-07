/* @family. — tools/checks/task-schema.js ONE TASK SCHEMA, ONE VALIDATOR (refactor 3a, 7 Dec): run as the backend runs (tools/lib/backend-vm.js),
   the Docket save (items.gs ITEM_HOOKS_.todo `pre`, post-account.gs taskCellFaults_) refuses a cell that adds an item with no title or one
   that is not an object, and saves one whose odd old items were already stored (flagged, never lost); taskFlags_ names a bad date and a key
   the schema (kinds.json docket.list fields) does not hold, and not a good number or repeat word; taskRead_ is the one migration on read
   (`options` read as `list`, nested steps flat). because: should.once */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  if (plant && plant.code) $(plant.code);
  const cell = items => JSON.stringify({ v: 1, lists: [{ name: 'Docket', items }] });
  const pre = (now, was) => $('return JSON.stringify(ITEM_HOOKS_.todo.pre({ todo: ' + JSON.stringify(cell(now)) + ' }, { base: taskBase_(' + JSON.stringify(cell(was)) + ') }, { todo: ' + JSON.stringify(cell(was)) + ' }));');
  if (pre([{ title: 'Walk' }, { title: '' }], [{ title: 'Walk' }]) === '""') out.push('an item with no title was saved');
  if (pre([{ title: 'Walk' }, 'junk'], [{ title: 'Walk' }]) === '""') out.push('an item that is not an object was saved');
  if (pre([{ title: 'Walk', every: '8h' }, { title: '', note: 'old' }], [{ title: '', note: 'old' }]) !== '""') out.push('a save was blocked by an old item already stored: ' + pre([{ title: 'Walk' }, { title: '', note: 'old' }], [{ title: '', note: 'old' }]));
  const F = 'LIST_KINDS.docket.fields, (LIST_KINDS.docket.kept || {}).fields';
  const fl = JSON.parse($('return JSON.stringify(taskFlags_({ title: "A", date: "7 Dec", every: 3, repeat: "8h", zzz: 1 }, ' + F + '));'));
  if (!fl.some(x => /^date/.test(x)) || !fl.some(x => /^zzz/.test(x)) || fl.some(x => /^(every|repeat)/.test(x))) out.push('the flags are ' + JSON.stringify(fl));
  const rd = JSON.parse($('return JSON.stringify(taskRead_([{ title: "Pick", options: ["a", "b"] }]));'));
  if (!rd[0] || JSON.stringify(rd[0].list) !== '["a","b"]' || 'options' in rd[0]) out.push('taskRead_ gives ' + JSON.stringify(rd));
  return out;
}
module.exports = { fail: 'the Docket save does not use the one task validator, or the one read migration is wrong', pass: 'an invalid item refused on write, old ones kept and flagged, options read as list',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'no validation on write', code: 'taskCellFaults_ = () => "";' }, { what: 'options not migrated', code: 'TASK_OLD_.options = "options";' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('task-schema: ' + x)); console.log('task-schema: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
