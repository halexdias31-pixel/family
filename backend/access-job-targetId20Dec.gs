/* A TASK'S TARGET UNDER ITS NEW NAME, 20 DEC (target-id-20dec; owner, 20 Dec: the stored names say the glossary's words): a task's link to
   the record it is for (a shared task's, a print order's) was held under the old key; it is `target_id` now (core.gs rowTaskIdOf_ reads both).
   Every task row holding the old key and not the new has it written under the new one, and the old goes; one holding both loses only the old.
   Nothing else in the row changes. Each old cell in backup_target_id_20dec first; the count proof: no task holds the old key. because: should.once+should.safe */
const TARGET_OLD_ = 'item_id';
function targetIdPure_(d) {
  if (!d || d[TARGET_OLD_] == null || d[TARGET_OLD_] === '') return null;
  const o = Object.assign({}, d); if (o.target_id == null || o.target_id === '') o.target_id = d[TARGET_OLD_]; delete o[TARGET_OLD_];
  return o;
}
const targetIdRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === 'task' && targetIdPure_(migrateTaskDetails_(r)));
function targetIdJob_() {
  return { parts: [migrateTaskPart_(d => targetIdPure_(d), targetIdRows_)],
    said: l => l.length + ' task(s) whose old key is now target_id (each old cell kept in the backup first)' };
}
function proofTargetId_() { clearCache(); const n = targetIdRows_(migrateTasksImg_()).length; return n ? n + ' task(s) still hold the old key' : ''; }
