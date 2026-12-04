/* post-admin.gs: doPost's handlers for phone notifications, the inbox, records, errors, staff, the digest and site words (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* checker ticks (1050) */


/* ONE WRAPPER FOR A HANDLER THAT MAY THROW: its reply as JSON, or the error said after `said`. */
function jsonTry_(run, said) {
  try { return jsonOut(run()); } catch (err) { return jsonOut({ error: S(said) + S(err && err.message || err) }); }
}











/* ---------- EDIT WORDS IN PLACE (497): `set: {key: text}` and `reset: [key]` merged into config's one `words` row ---------- */
/* `postWordsSave_` WAS HERE: saved by the one generic save (items.gs itemSave_, kinds.json `cells`.words). */


/* THE BUSINESS PROFILE'S ROWS (owner, 28 Nov): admin only, by the item table and here; `set` writes POLICY_KEYS only, an empty one reads. */
/* The answer is the rows themselves (the address whole), for the admin's form; the payload carries only `policyContacts_`. */
/* `postBusinessSave_` WAS HERE: saved by the one generic save (items.gs itemSave_, kinds.json `cells`.business). */

/* A PERSON FACT (kinds.json person.facts): admin only by PERMISSIONS; one row appended, `what` from PERSON_FACT_KEYS, as_of today unless given. */
/* `postFactSet_` WAS HERE: a fact is the one generic save, appended (items.gs itemSave_, kinds.json stored.fact). */
