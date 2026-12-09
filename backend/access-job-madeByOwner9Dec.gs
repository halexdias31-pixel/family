/* MADE BY ON EVERY ROW THE OWNER CREATED (owner, 9 Dec: one `made_by` and one `shared_with` for every stored kind, no per-kind owner field).
   The owner made every account and every business record, so each booking, record, setting, lesson, place, task and fact row with no
   `made_by` is given the owner's account (found as profile-share-owner3-9dec finds it: any people row, by address or owner role word).
   Each old value kept in backup_made_by_owner_9dec first; a re-run is "nothing to do". tools/checks/made-by-all.js. because: should.once+should.safe */
const MADE_BY_OWNER_KINDS_ = ['booking', 'record', 'setting', 'lesson', 'place', 'task', 'fact'];
const madeByOwnerId_ = () => { const r = readKind_('person').rows.find(profileShareIsOwner_); return r ? pidOf_(r) : ''; };
const madeByOwnerRows_ = t => (t.rows || []).filter(r => MADE_BY_OWNER_KINDS_.indexOf(S(r.kind)) >= 0 && S(r.id) && S(r.id)[0] !== '~' && !S(r[colName_('madeBy')]));
function madeByOwnerJob_() {
  const me = madeByOwnerId_();
  if (!me) throw new Error('no owner account found - nothing changed');
  return { parts: [{ tab: TAB.things, kinds: MADE_BY_OWNER_KINDS_, from: madeByOwnerRows_, to: () => ({ [colName_('madeBy')]: me }) }],
    said: l => l.length + ' row(s) given made_by: the owner\'s account (each old value kept in the backup first)' };
}
function proofMadeByOwner_() {
  const n = madeByOwnerRows_(storeImg_(TAB.things, MADE_BY_OWNER_KINDS_)).length;
  return n ? n + ' row(s) the owner created have no made_by' : '';
}
