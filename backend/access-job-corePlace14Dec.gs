/* A TASK'S PLACE UNDER ITS ONE NAME, 14 DEC (core-place-14dec; owner, 11 Dec: when, length, price, place and people are core details; a
   place is a venue's person card): a lesson or Docket task once named its place record by `place_id`; the one detail is `place` (its card's
   id, data/settings/schema.json task place). A task row holding place_id and no place has it written as place, and place_id goes; one whose
   place already says the same loses only place_id; one whose place says something else is left as it is (nothing is lost; the proof names
   it). Each old cell kept in backup_core_place_14dec first; a re-run is "nothing to do". Proven on a book() by tools/checks/core-place.js.
   because: should.once+should.safe */
/* pure: the row's details with its place_id under place, or null when it holds none, or its place says another. */
function corePlacePure_(d) {
  if (!d || d.place_id == null || S(d.place_id) === '') return null;
  if (S(d.place) !== '' && S(d.place) !== S(d.place_id)) return null;
  const o = Object.assign({}, d); o.place = S(d.place_id); delete o.place_id;
  return o;
}
const corePlaceRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === 'task' && corePlacePure_(migrateTaskDetails_(r)));
function corePlaceJob_() {
  return { parts: [migrateTaskPart_(d => corePlacePure_(d), corePlaceRows_)],
    said: l => l.length + ' task(s) whose place_id is now their place (each old cell kept in the backup first)' };
}
function proofCorePlace_() { clearCache(); const n = corePlaceRows_(migrateTasksImg_()).length; return n ? n + ' task(s) still hold place_id' : ''; }
