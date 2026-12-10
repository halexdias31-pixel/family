/* EVERY ACCOUNT IS THE OWNER'S MAKING (owner, 9 Dec: nobody signs up; no roles, so made_by and shared_with decide who changes a row):
   each person row with no `made_by` is given the owner's account (madeByOwnerId_, as made-by-owner2-9dec finds him), so who is listed is
   changed only by the owner. Written into the fields cell, as made-by-owner2-9dec does; each old fields cell kept in
   backup_people_made_by_10dec first; a re-run is "nothing to do". tools/checks/no-roles.js. because: should.once+should.safe */
const PEOPLE_MADE_BY_KINDS_ = ['person'];
const peopleMadeByRows_ = t => (t.rows || []).filter(r => PEOPLE_MADE_BY_KINDS_.indexOf(S(r.kind)) >= 0 && S(r.id) && S(r.id)[0] !== '~' && !madeByOwnerOf_(r));
function peopleMadeByJob_() {
  const me = madeByOwnerId_();
  if (!me) throw new Error('no owner account found - nothing changed');
  return { parts: [{ tab: TAB.things, kinds: PEOPLE_MADE_BY_KINDS_, from: peopleMadeByRows_,
    to: r => ({ fields: JSON.stringify(Object.assign({}, jsonOr_(r.fields, {}) || {}, { [colName_('madeBy')]: me })) }) }],
    said: l => l.length + ' person row(s) given made_by: the owner\'s account (each old fields cell kept in the backup first)' };
}
function proofPeopleMadeBy_() {
  const n = peopleMadeByRows_(storeImg_(TAB.things, PEOPLE_MADE_BY_KINDS_)).length;
  return n ? n + ' person row(s) have no made_by' : '';
}
