/* THE ENTRIES TAB (owner, 20 Dec: the stored names say the glossary word): the old answers tab copied whole as entries,
   then its rows counted on both; readers and writers take entries first (core.gs tabNames_), so nothing reads a half-made tab. The old tab
   is kept. because: should.once+should.safe */
const ENTRIES_NEW_TAB_ = 'entries';
const entriesBook_ = () => openCached_(ledgerId_());
function entriesTabOld_() { return inboxTabsRead_(TAB.submissions); }
function entriesTabMade_() { return !!tabFind_(entriesBook_(), [ENTRIES_NEW_TAB_]); }
function entriesTabMake_() {
  const old = tabFind_(entriesBook_(), [TAB.submissions]);
  if (!old) return 'no old answers tab';
  tabCopyAs_(old, ENTRIES_NEW_TAB_);
  return '';
}
/* THE COUNT PROOF: every old row is on the new tab (the new one may have more, written since). */
function proofEntriesTab_() {
  if (!entriesTabMade_() && !tabFind_(entriesBook_(), [ENTRIES_OLD_TAB_()])) return ''; /* no old tab: nothing to copy (20 Dec, live) */
  if (!entriesTabMade_()) return 'no ' + ENTRIES_NEW_TAB_ + ' tab yet';
  const a = entriesTabOld_().rows.length, b = inboxTabsRead_(ENTRIES_NEW_TAB_).rows.length;
  return b >= a ? '' : ENTRIES_NEW_TAB_ + ' has ' + b + ' row(s), the old tab had ' + a;
}
/* every old row backed up; the copy made once, from the first. */
const entriesTabJob_ = () => ({ parts: [{ tab: TAB.submissions, read: entriesTabOld_, from: t => (entriesTabMade_() ? [] : t.rows),
  make: r => (r._row === 2 ? entriesTabMake_() : '') }],
  said: list => list.length + ' row(s) now on the ' + ENTRIES_NEW_TAB_ + ' tab (the old tab kept)' });
