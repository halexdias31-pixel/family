/* THE COLUMNS UNDER THEIR NEW NAMES (owner, 20 Dec): every header cell holding an old name renamed to its new one (core.gs colOldName_ reads
   the new as the old), in place, so no cell moves. A tab already holding the new name is left as it is (never two columns of one name). because: should.once+should.safe */
const COL_RENAMES_ = () => ['target_id', 'target_task', 'extras'].reduce((o, n) => Object.assign(o, { [colOldName_(n)]: n }), {});
/* one row per old header: { id, tab, col, was }. */
function colNamesLeft_() {
  const m = COL_RENAMES_(), out = [];
  tabHeadsRaw_().forEach(t => t.headers.forEach((h, i) => { if (m[h] && t.headers.indexOf(m[h]) === -1) out.push({ id: t.tab + '!' + (i + 1), tab: t.tab, col: i + 1, was: h }); }));
  return out;
}
/* THE COUNT PROOF: no old header left where its new one could go (a header rename moves no cell). */
function proofColNames_() { const n = colNamesLeft_().length; return n ? n + ' old column header(s) left' : ''; }
const colNamesJob_ = () => ({ parts: [{ tab: 'headers', read: () => ({ headers: ['id', 'tab', 'col', 'was'], rows: colNamesLeft_() }), from: t => t.rows,
  make: r => { tabHeadRename_(r.tab, r.col, COL_RENAMES_()[r.was]); return ''; } }],
  said: list => list.length + ' column header(s) renamed in place' });
