/* A TASK'S PEOPLE A REAL LIST, 13 DEC (person-list-13dec): a task's `person_id` (the people it is theirs: a shared task, a booking) is
   declared a list (data/settings/schema.json), so every things row of a task kind whose person_id is still a string has it written as the
   array of its ids (trimmed, empty parts dropped; listLegacy_), in the same cell it was in; nothing else in the row changes. Only kind task: a person's own id,
   a Docket header, are not touched. Each old cell kept in backup_person_list_13dec first; a re-run is "nothing to do". Proven on a book() by
   tools/checks/person-list.js. because: should.once+should.safe */
/* the old comma-joined cell as its parts: read here alone, once, by the job that ends it. */
const listLegacy_ = v => S(v).split(',').map(S).filter(Boolean);
/* pure: the row's details with person_id made its array, or null when it is no string. */
function personListPure_(d) {
  if (typeof d.person_id !== 'string') return null;
  const o = Object.assign({}, d); o.person_id = listLegacy_(d.person_id); if (!o.person_id.length) delete o.person_id;
  return o;
}
const personListRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === 'task' && personListPure_(migrateTaskDetails_(r)));
function personListJob_() {
  return { parts: [migrateTaskPart_(d => personListPure_(d), personListRows_)],
    said: l => l.length + ' task(s) whose people (person_id) are written as a real list (each old cell kept in the backup first)' };
}
function proofPersonList_() { clearCache(); const n = personListRows_(migrateTasksImg_()).length; return n ? n + ' task(s) still hold their people as a comma-joined string' : ''; }
