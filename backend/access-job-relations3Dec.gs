/* RELATIONS, NOT ROLES (owner, 3 Dec): each person's relations as the records hold them, and the rank they give (relRank_,
   data/settings/roles.js). Until every people row's relations give the rank its role cell gives, the site still reads the cell; the
   job below proves they agree (nothing written) and names each row that differs by its id, so the switch changes nobody's permissions. because: should.safe+persons */
/* THE ROWS WHOSE RELATIONS AND ROLE CELL GIVE DIFFERENT RANKS, as `id: cell→relations`. because: should.once (all shown is true now: one person, one rank) */
/* NO RANKS (owner, 9 Dec: no roles): once proven, a row's rank and its relations were one reading, so only the money half is left to ask. */
const relationsDiffer_ = () => moneyUnproven_().map(id => id + ': in a set of money, not known to be an adult'); /* because: owner+persons */
/* THE IDS IN SOME LESSON'S SET OF MONEY WHO ARE NOT KNOWN TO BE ADULTS (owner, 4 Dec): none, or the switch would show one a price. because: owner+persons */
const moneyUnproven_ = () => [...new Set([].concat(...allLessons_().map(x => (x.ls.agreement && x.ls.agreement.set) || [])).map(S))]
  .filter(id => id && (p => !!p && moneyBarred_(p))(findPerson('', id)));

/* THE ROLE CELL AS IT WAS WRITTEN, read only here and only until relations-same-3dec is proven (people.gs rolesOf); then never. A job file:
   it goes when the job is retired. because: should.once (the switch changes nobody's permissions) */
function roleCellOf_(row) {
  return S(row && row.role).split(/[,\n]/).map(x => norm(x)).filter(Boolean).map(x => roleIdOf_(x) || (ROLE_IDS.indexOf(x) !== -1 ? '' : x)).filter(Boolean);
}
