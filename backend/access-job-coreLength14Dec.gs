/* A TASK'S LENGTH UNDER ITS ONE NAME, 14 DEC (core-length-14dec; owner, 11 Dec: when, length, price, place and people are core details): a
   task's hands-on minutes were once `minutes`; the one name is `length` (data/settings/schema.json task length, whole minutes). Every task row
   holding `minutes` and no `length` has it written as `length`, and `minutes` goes; one holding both keeps its `length` and loses
   only `minutes`; nothing else in the row changes. Each old cell kept in backup_core_length_14dec first; a re-run is "nothing to do". Proven
   on a book() by tools/checks/core-length.js. because: should.once+should.safe */
/* pure: the row's details with its minutes under length, or null when it holds no minutes. */
function coreLengthPure_(d) {
  if (!d || d.minutes == null || d.minutes === '') return null;
  const o = Object.assign({}, d); if (o.length == null || o.length === '') o.length = d.minutes; delete o.minutes;
  return o;
}
const coreLengthRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === 'task' && coreLengthPure_(migrateTaskDetails_(r)));
function coreLengthJob_() {
  return { parts: [migrateTaskPart_(d => coreLengthPure_(d), coreLengthRows_)],
    said: l => l.length + ' task(s) whose minutes are now their length (each old cell kept in the backup first)' };
}
function proofCoreLength_() { clearCache(); const n = coreLengthRows_(migrateTasksImg_()).length; return n ? n + ' task(s) still hold minutes' : ''; }
