/* THE TAB MOVE FINISHED (owner, 5 Dec, refactor round 1 A): every kind a plain things row. A things `~moved` marker row goes only when its
   tab's columns are kept without it (storeBase_ and the rows hold every column the marker named), so every read is the same after. The
   events tab's marks are left. A migrate_ job (access-migrate.gs): every row in its backup tab first; a re-run a no-op. because: should.once+should.safe */
function marksTabs_() {
  const K = ITEM_STORE_KINDS, out = {};
  (K.moved || []).forEach(k => { const s = K.kinds[k] && K.kinds[k].sheet; if (s && s.tab && !s.blob && s.to !== 'events' && !out[s.tab]) out[s.tab] = storeMoved_(s.tab); });
  return out;
}
/* the marker rows whose every column the tab keeps without them. */
function marksGonePure_(rows, tabs) {
  const out = [];
  Object.keys(tabs).forEach(name => {
    const kinds = tabs[name], mine = rows.filter(r => kinds.indexOf(S(r.kind)) !== -1);
    const marks = mine.filter(r => S(r.id) === STORE_MARK);
    if (!marks.length) return;
    const keep = {};
    storeBase_(name, kinds).forEach(h => { keep[h] = 1; });
    mine.filter(r => S(r.id) !== STORE_MARK).forEach(r => Object.keys(itemFields_(storeItemShape_(S(r.kind)), r)).forEach(h => { keep[h] = 1; }));
    const lost = [].concat(...marks.map(r => itemFields_(storeItemShape_(S(r.kind)), r)._headers || [])).filter(h => h && !keep[h]);
    if (!lost.length) out.push(...marks);
  });
  return out;
}
const marksKinds_ = () => [].concat(...Object.values(marksTabs_())).filter((k, i, a) => a.indexOf(k) === i);
function proofMarksGone_() { clearCache(); const n = marksGonePure_(storeImg_(TAB.things, marksKinds_()).rows, marksTabs_()).length; return n ? n + ' marker row(s) still in things' : ''; }
const marksGoneJob_ = () => ({ tab: TAB.things, kinds: marksKinds_(),
  from: t => marksGonePure_(t.rows, marksTabs_()),
  to: () => null,
  said: l => l.length + ' marker row(s) gone' });
