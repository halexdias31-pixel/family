/* RELATIONS' OLD ROWS ARCHIVED (owner, 9 Dec: every account is the same; no roles, no relationships): every family_link, report and
   application row (and their `~moved` markers) copied whole to backup_rel_gone_9dec, read back, then cut. No live code reads them since
   family links stopped granting anything (tools/checks/rel-gone.js). A re-run is "nothing to do". because: should.once+should.safe */
const REL_GONE_KINDS_ = ['family_link', 'report', 'application'];
const relGoneRows_ = t => (t.rows || []).filter(r => REL_GONE_KINDS_.indexOf(S(r.kind)) >= 0);
function relGoneJob_() {
  const parts = [{ tab: TAB.things, kinds: REL_GONE_KINDS_, from: relGoneRows_, to: () => null }];
  if (tabSheet_(TAB.items)) parts.push({ tab: TAB.items, kinds: REL_GONE_KINDS_, from: relGoneRows_, to: () => null });
  return { parts, said: l => l.length + ' old row(s) archived: ' + REL_GONE_KINDS_.map(k => k + ' ' + l.filter(x => S(x.row.kind) === k).length).join(', ') + ' (each kept whole in the backup first)' };
}
function proofRelGone_() {
  clearCache();
  const n = [TAB.things, TAB.items].filter(t => tabSheet_(t)).map(t => relGoneRows_(storeImg_(t, REL_GONE_KINDS_)).length).reduce((a, b) => a + b, 0);
  return n ? n + ' family_link, report or application row(s) left' : '';
}
