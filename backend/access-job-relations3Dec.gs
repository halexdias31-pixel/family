/* RELATIONS, NOT ROLES (owner, 3 Dec): each person's relations as the records hold them, and the rank they give (relRank_,
   data/settings/roles.js). Until every people row's relations give the rank its role cell gives, the site still reads the cell; the
   job below proves they agree (nothing written) and names each row that differs by its id, so the switch changes nobody's permissions. because: should.safe+persons */
function relationsOf_(row) {
  const id = S(row && row.person_id), listed = norm(row && row.listed);
  return {
    keeper: !!S(row && row.email) && norm(S(row.email)) === norm(S((config() || {})[OWNER_EMAIL_KEY])),
    teaches: !!listed && listed !== norm(LISTED_PENDING),
    cares: !!id && acceptedChildren(id).length > 0,
    cared: !!id && acceptedParents(id).length > 0,
    signsIn: !!S(row && row.email)
  };
}
/* THE ROWS WHOSE RELATIONS AND ROLE CELL GIVE DIFFERENT RANKS, as `id: cell→relations`. because: should.true (all shown is true now: one person, one rank) */
const relationsDiffer_ = () => read(TAB.people).rows.filter(r => S(r.person_id))
  .map(r => ({ id: S(r.person_id), was: rankOf(r), now: relRank_(relationsOf_(r)) })).filter(x => x.was !== x.now)
  .map(x => x.id + ': ' + x.was + '→' + x.now);
