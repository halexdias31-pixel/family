/* RELATIONS, NOT ROLES (owner, 3 Dec): each person's relations as the records hold them, and the rank they give (relRank_,
   data/settings/roles.js). Until every people row's relations give the rank its role cell gives, the site still reads the cell; the
   job below proves they agree (nothing written) and names each row that differs by its id, so the switch changes nobody's permissions. because: should.safe+persons */
const REL_SEEN_ = {};
function relationsOf_(row) {
  const id = S(row && row.person_id), listed = norm(row && row.listed);
  if (id && REL_SEEN_[id]) return REL_SEEN_[id];
  const age = row ? personAge_(row) : null;
  return (id ? (REL_SEEN_[id] = relOfRow_(row, id, listed, age)) : relOfRow_(row, id, listed, age));
}
/* A CHILD (fact `persons`: under the age the law where they are says) is one a carer looks after, one who named a grown-up when signing
   up, or one whose date of birth puts them under that age. */
function relOfRow_(row, id, listed, age) {
  return {
    keeper: !!S(row && row.email) && norm(S(row.email)) === norm(S((config() || {})[OWNER_EMAIL_KEY])),
    teaches: !!listed && listed !== norm(LISTED_PENDING),
    cares: !!id && acceptedChildren(id).length > 0,
    cared: (!!id && acceptedParents(id).length > 0) || !!S(row && row.parent_email) || (age !== null && age < adultAge_(row.country)),
    signsIn: !!S(row && row.email)
  };
}
/* THE ROWS WHOSE RELATIONS AND ROLE CELL GIVE DIFFERENT RANKS, as `id: cell→relations`. because: should.true (all shown is true now: one person, one rank) */
const relationsDiffer_ = () => read(TAB.people).rows.filter(r => S(r.person_id))
  .map(r => ({ id: S(r.person_id), was: rankOf(r), now: relRank_(relationsOf_(r)) })).filter(x => x.was !== x.now)
  .map(x => x.id + ': ' + x.was + '→' + x.now);

/* THE ROLE CELL AS IT WAS WRITTEN, read only here and only until relations-same-3dec is proven (people.gs rolesOf); then never. A job file:
   it goes when the job is retired. because: should.true (the switch changes nobody's permissions) */
function roleCellOf_(row) {
  return S(row && row.role).split(/[,\n]/).map(x => norm(x)).filter(Boolean).map(x => roleIdOf_(x) || (ROLE_IDS.indexOf(x) !== -1 ? '' : x)).filter(Boolean);
}
