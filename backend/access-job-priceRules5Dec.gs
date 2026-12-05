/* THE PRICE RULES BACK (owner, 5 Dec): things-tidy-4dec deleted the price_rule things (the subject, level, day and time surcharges), but the
   price is still worked out from them (core.gs surcharges() reads TAB.pricing, which is those things), so every price since lost its
   surcharges. Each deleted price_rule row is in events_log whole (recordWrite_ keeps a deleted row's cells), so it is made again from there,
   with its own id; one already back is left. A migrate_ job: the events_log rows it reads are backed up first; a re-run a no-op. because: keeper+should.safe */
const priceRuleGone_ = r => {
  if (S(r.kind) !== 'write' || S(r.what) !== 'delete' || S(r.item).indexOf(TAB.things + ':') !== 0) return null;
  let d = null; try { d = JSON.parse(S(r.data)); } catch (err) { return null; }
  const row = d && d.row;
  return row && S(row.kind) === 'price_rule' && S(row.id) && S(row.id) !== STORE_MARK ? row : null;
};
/* the deleted rules not back yet, the latest delete of each id. */
function priceRulesLost_() {
  const ev = read(TAB.events_log).rows, have = {}, out = {};
  storeImg_(TAB.things, ['price_rule']).rows.forEach(r => { if (S(r.kind) === 'price_rule') have[S(r.id)] = 1; });
  ev.forEach(r => { const row = priceRuleGone_(r); if (row && !have[S(row.id)]) out[S(row.id)] = r; });
  return Object.keys(out).map(k => out[k]);
}
function proofPriceRules_() { clearCache(); const n = priceRulesLost_().length; return n ? n + ' price rule(s) still deleted' : ''; }
const priceRulesJob_ = () => ({ tab: TAB.events_log,
  from: () => priceRulesLost_(),
  make: ev => {
    const row = priceRuleGone_(ev), t = storeImg_(TAB.things, ['price_rule']);
    if (!t.sheet) return 'no things tab';
    t.sheet.appendRow(t.headers.map(h => (row[h] === undefined ? '' : row[h])));
    clearCache();
    return '';
  },
  said: l => l.length + ' price rule(s) made again from events_log' });
