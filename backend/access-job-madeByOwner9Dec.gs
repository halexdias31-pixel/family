/* MADE BY ON EVERY ROW THE OWNER CREATED (owner, 9 Dec: one `made_by` and one `shared_with` for every stored kind, no per-kind owner field).
   The owner made every account and every business record, so each booking, record, setting, lesson, place, task and fact row with no
   `made_by` is given the owner's account (found as profile-share-owner3-9dec finds it: any people row, by address or owner role word).
   Each old value kept in backup_made_by_owner_9dec first; a re-run is "nothing to do". tools/checks/made-by-all.js. because: should.once+should.safe */
const MADE_BY_OWNER_KINDS_ = ['booking', 'record', 'setting', 'lesson', 'place', 'task', 'fact'];
const madeByOwnerId_ = () => { const r = readKind_('person').rows.find(profileShareIsOwner_); return r ? pidOf_(r) : ''; };
/* a things row's made_by: its own column if the image has one, else inside its fields cell (where a things row keeps its other fields). */
const madeByOwnerOf_ = r => S(r[colName_('madeBy')]) || S((jsonOr_(r.fields, {}) || {})[colName_('madeBy')]);
const madeByOwnerRows_ = t => (t.rows || []).filter(r => MADE_BY_OWNER_KINDS_.indexOf(S(r.kind)) >= 0 && S(r.id) && S(r.id)[0] !== '~' && !madeByOwnerOf_(r));
function madeByOwnerJob_() {
  const me = madeByOwnerId_();
  if (!me) throw new Error('no owner account found - nothing changed');
  /* WRITTEN INTO THE FIELDS CELL: a things row keeps its other fields there, not a column of their own (made-by-owner-9dec failed live on
     "no made_by column"); the backup holds the whole old fields cell. */
  return { parts: [{ tab: TAB.things, kinds: MADE_BY_OWNER_KINDS_, from: madeByOwnerRows_,
    to: r => ({ fields: JSON.stringify(Object.assign({}, jsonOr_(r.fields, {}) || {}, { [colName_('madeBy')]: me })) }) }],
    said: l => l.length + ' row(s) given made_by: the owner\'s account (each old value kept in the backup first)' };
}
function proofMadeByOwner_() {
  const n = madeByOwnerRows_(storeImg_(TAB.things, MADE_BY_OWNER_KINDS_)).length;
  return n ? n + ' row(s) the owner created have no made_by' : '';
}
