/* A TUTOR IS A PERSON (owner, 10 Dec: everything is a task or a person; the tutor kind folded into person): every things row stored as kind
   `tutor` (a person who teaches, written so by the old kindBy rule) written again as kind `person`, its fields read by the old tutor shape
   (kinds.json stored.tutor `thing`) and written by the person shape, so every value reads the same; the same id, so every link to it holds.
   A person row already holding the same id stops the job, nothing changed. Each old row kept whole in backup_tutor_person_10dec first; a
   re-run is "nothing to do". tools/checks/tutor-person.js. because: should.once+should.safe */
const TUTOR_PERSON_KINDS_ = ['tutor', 'person'];
const tutorPersonRows_ = t => (t.rows || []).filter(r => S(r.kind) === 'tutor' && S(r.id) && S(r.id)[0] !== '~');
/* pure: the things cells a tutor row is written as: kind person, its fields (read by `from`, the tutor shape) split by `to` (the person shape). */
function tutorPersonCellsPure_(r, from, to) { return Object.assign({ kind: 'person' }, itemCells_(to, itemFields_(from, r))); }
function tutorPersonJob_() {
  const from = storeItemShape_('tutor'), to = storeItemShape_('person');
  return { parts: [{ tab: TAB.things, kinds: TUTOR_PERSON_KINDS_, from: t => {
      const rows = tutorPersonRows_(t), have = {};
      t.rows.filter(r => S(r.kind) === 'person').forEach(r => { have[S(r.id)] = true; });
      const both = rows.filter(r => have[S(r.id)]);
      if (both.length) throw new Error(both.length + ' tutor row(s) share an id with a person row - nothing changed');
      return rows; },
    to: r => tutorPersonCellsPure_(r, from, to) }],
    said: l => l.length + ' tutor row(s) written as kind person, every value the same (each old cell kept in the backup first)' };
}
/* PROVEN when no things row is of kind tutor. */
function proofTutorPerson_() {
  clearCache();
  const n = tutorPersonRows_(storeImg_(TAB.things, TUTOR_PERSON_KINDS_)).length;
  return n ? n + ' tutor row(s) not yet person rows' : '';
}
