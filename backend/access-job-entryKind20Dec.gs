/* THE ENTRY KIND, 20 DEC (entry-kind-20dec; owner, 20 Dec: the stored names say the glossary's words): every events_log row whose kind cell
   still holds the old name (core.gs kindNow_ reads it as entry meanwhile) has that one cell written as `entry`, under the write lock; no other
   cell moves. Each old cell in the backup first; the count proof: no old kind cell left (a rewrite in place adds or drops no row). because: should.once+should.safe */
const ENTRY_KIND_ = 'entry';
const entryKindOld_ = () => tabKindsRaw_(TAB.events_log).filter(x => x.kind !== ENTRY_KIND_ && kindNow_(x.kind) === ENTRY_KIND_);
const entryKindRows_ = () => entryKindOld_().map(x => ({ id: 'events_log!' + x.row, row: x.row, was: x.kind }));
function proofEntryKind_() { const n = entryKindOld_().length; return n ? n + ' events_log row(s) still hold the old kind' : ''; }
const entryKindJob_ = () => ({ parts: [{ tab: TAB.events_log, read: () => ({ headers: ['id', 'row', 'was'], rows: entryKindRows_() }), from: t => t.rows,
  make: r => { tabKindSet_(TAB.events_log, r.row, ENTRY_KIND_); return ''; } }],
  said: list => list.length + ' events_log row(s) now of kind entry' });
