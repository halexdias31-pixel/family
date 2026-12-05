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
   up, or one whose date of birth puts them under that age, or, with no date of birth, one who said at sign-up they are learning (said_child). */
function relOfRow_(row, id, listed, age) {
  return {
    keeper: !!S(row && row.email) && norm(S(row.email)) === norm(S((config() || {})[OWNER_EMAIL_KEY])),
    teaches: !!listed && listed !== norm(LISTED_PENDING),
    cares: !!id && acceptedChildren(id).length > 0,
    cared: (!!id && acceptedParents(id).length > 0) || !!S(row && row.parent_email) || (age !== null ? age < adultAge_(row.country) : norm(row && row.said_child) === 'yes'),
    adultAge: age !== null && age >= adultAge_(row.country),
    /* AN EMAIL, OR A HANDLE WITH A PIN (register makes those: handle and PIN, no address), signs in; a contact has neither. because: persons */
    signsIn: !!S(row && row.email) || (!!S(row && row.handle) && !!S(row && row.pin))
  };
}
/* THE ROWS WHOSE RELATIONS AND ROLE CELL GIVE DIFFERENT RANKS, as `id: cell→relations`. because: should.once (all shown is true now: one person, one rank) */
const relationsDiffer_ = () => read(TAB.people).rows.filter(r => S(r.person_id))
  .map(r => ({ id: S(r.person_id), was: rankOf(r), now: relRank_(relationsOf_(r)) })).filter(x => x.was !== x.now)
  .map(x => x.id + ': ' + x.was + '→' + x.now)
  .concat(moneyUnproven_().map(id => id + ': in a set of money, not known to be an adult')); /* because: keeper+persons */
/* THE IDS IN SOME LESSON'S SET OF MONEY WHO ARE NOT KNOWN TO BE ADULTS (owner, 4 Dec): none, or the switch would show one a price. because: keeper+persons */
const moneyUnproven_ = () => [...new Set([].concat(...read(TAB.people).rows.map(r => [].concat(...lessonsCellOf_(r).map(ls => (ls.agreement && ls.agreement.set) || [])))).map(S))]
  .filter(id => id && (p => !!p && moneyBarred_(p))(findPerson('', id)));

/* THE ROLE CELL AS IT WAS WRITTEN, read only here and only until relations-same-3dec is proven (people.gs rolesOf); then never. A job file:
   it goes when the job is retired. because: should.once (the switch changes nobody's permissions) */
function roleCellOf_(row) {
  return S(row && row.role).split(/[,\n]/).map(x => norm(x)).filter(Boolean).map(x => roleIdOf_(x) || (ROLE_IDS.indexOf(x) !== -1 ? '' : x)).filter(Boolean);
}
