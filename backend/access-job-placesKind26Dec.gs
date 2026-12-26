/* PLACES MARKED AS PLACES, 26 DEC (places-kind-26dec; owner, 26 Dec: everybody is listed, so a place shown as a person put private homes on the
   public Person step): the venues and homes kept in the tasks tab as kind person with goal `own` (no sign-in on them) take the place goal
   (store-places.gs PLACE_GOAL_), so the one place reader finds them (allPlaces_, the venues list) and the Person step never shows them
   (get-people.gs). Only the goal cell moves; each old cell in the backup first; the count proof: no such row left. because: should.once+should.safe */
const PLACES_KIND_OLD_ = 'own';
const placesKindRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === 'person' && S(r.goal) === PLACES_KIND_OLD_
  && (d => !S(d.email) && !S(d.pin))(migrateTaskDetails_(r)));
const placesKindJob_ = () => ({ parts: [{ tab: TAB.tasks, read: migrateTasksImg_, from: placesKindRows_, to: () => ({ goal: PLACE_GOAL_ }) }],
  said: l => l.length + ' place(s) kept as people now marked as places (each old goal in the backup first)' });
function proofPlacesKind_() { clearCache(); const n = placesKindRows_(migrateTasksImg_()).length; return n ? n + ' place(s) still kept as people' : ''; }
