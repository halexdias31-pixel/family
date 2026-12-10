/* A PLACE IS A PERSON ROW (owner, 10 Dec: everything is a task or a person; a place is an account no one signs into): every things row
   stored as kind `place` written again as kind `person`, the same id (PL-..., V...), so every lesson's and Docket item's placeId still
   resolves; its words (its name), goal (`place`, what makes it one), time and fields kept as they are; its set, [the owner] before, written as
   a person's [person_id, shared_with]: [its own id, the owner] (store-lessons.gs placeItemPure_). A person row already holding the same id
   stops the job, nothing changed. Each old cell kept in backup_place_person_10dec first; a re-run is "nothing to do". Proven when no place
   row is left and every lesson's placeId resolves. tools/checks/place-person.js. because: should.once+should.safe */
const PLACE_PERSON_KINDS_ = ['place', 'person'];
const placePersonRows_ = t => (t.rows || []).filter(r => S(r.kind) === 'place' && S(r.id) && S(r.id)[0] !== '~');
/* pure: the cells a place row is written with: kind person, its set [its id, the owner who kept it]. */
function placePersonCellsPure_(r) {
  const s = jsonOr_(r.set, []), owner = Array.isArray(s) ? s.map(S).find(Boolean) || null : null;
  return { kind: 'person', set: JSON.stringify([S(r.id), owner]) };
}
function placePersonJob_() {
  return { parts: [{ tab: TAB.things, kinds: PLACE_PERSON_KINDS_, from: t => {
      const rows = placePersonRows_(t), have = {};
      t.rows.filter(r => S(r.kind) === 'person').forEach(r => { have[S(r.id)] = true; });
      const both = rows.filter(r => have[S(r.id)]);
      if (both.length) throw new Error(both.length + ' place row(s) share an id with a person row - nothing changed');
      return rows; },
    to: r => placePersonCellsPure_(r) }],
    said: l => l.length + ' place row(s) written as kind person, the same id and values (each old cell kept in the backup first); every lesson\'s place still found' };
}
/* PROVEN when no things row is of kind place and every lesson's placeId is a place. */
function proofPlacePerson_() {
  clearCache();
  const n = placePersonRows_(storeImg_(TAB.things, PLACE_PERSON_KINDS_)).length;
  if (n) return n + ' place row(s) not yet person rows';
  const ids = {}; allPlaces_().forEach(p => { ids[S(p.id)] = true; });
  const lost = allLessons_().filter(x => S(x.ls.placeId) && !ids[S(x.ls.placeId)]).map(x => S(x.ls.id));
  return lost.length ? lost.length + ' lesson(s) whose place is not found: ' + lost.slice(0, 5).join(', ') : '';
}
