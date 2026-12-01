/* THE "FOODS" AND "TERM DATES" KINDS ARE GONE (owner, 1 Dec): term dates are the Docket's own (the one rule, tdYear_), food its rotating Food line.
   Their stored rows in the items tab are backed up whole and read back (storeDropKinds_), then deleted; no tab is deleted. A re-run is a no-op. */
const DROP_FT_KINDS = ['term', 'fooddb'];
const DROP_FT_BACKUP = 'backup_terms_foods_1dec';
function proofDropFoodsTerms_() {
  const n = storeImg_(TAB.items, DROP_FT_KINDS).rows.filter(r => DROP_FT_KINDS.indexOf(S(r.kind)) !== -1 && S(r.id) !== STORE_MARK).length;
  return n ? n + ' term or food row(s) still in the items tab' : '';
}
const dropFoodsTerms1DecRun_ = () => storeDropKinds_(DROP_FT_KINDS, DROP_FT_BACKUP);
