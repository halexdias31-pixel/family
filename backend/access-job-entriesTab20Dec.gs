/* THE ENTRIES TAB (owner, 20 Dec: the stored names say the glossary word): the old submissions tab copied whole as entries, then its rows
   counted on both; readers and writers take entries first (core.gs tabNames_), so nothing reads a half-made tab. The old tab is kept. because: should.once+should.safe */
const ENTRIES_OLD_TAB_ = 'submissions', ENTRIES_NEW_TAB_ = 'entries';
function entriesTabOld_() { return inboxTabsRead_(ENTRIES_OLD_TAB_); }
function entriesTabMade_() { return !!readKind_('person').sheet.getParent().getSheetByName(ENTRIES_NEW_TAB_); }
function entriesTabMake_() {
  const ss = readKind_('person').sheet.getParent(), old = ss.getSheetByName(ENTRIES_OLD_TAB_);
  if (!old) return 'no ' + ENTRIES_OLD_TAB_ + ' tab';
  tabCopyAs_(old, ENTRIES_NEW_TAB_);
  return '';
}
/* THE COUNT PROOF: every old row is on the new tab (the new one may have more, written since). */
function proofEntriesTab_() {
  if (!entriesTabMade_()) return 'no ' + ENTRIES_NEW_TAB_ + ' tab yet';
  const a = entriesTabOld_().rows.length, b = inboxTabsRead_(ENTRIES_NEW_TAB_).rows.length;
  return b >= a ? '' : ENTRIES_NEW_TAB_ + ' has ' + b + ' row(s), ' + ENTRIES_OLD_TAB_ + ' had ' + a;
}
let entriesTabDone_ = false;
const entriesTabJob_ = () => ({ parts: [{ tab: ENTRIES_OLD_TAB_, read: entriesTabOld_, from: t => (entriesTabMade_() ? [] : t.rows),
  make: () => { if (entriesTabDone_) return ''; entriesTabDone_ = true; return entriesTabMake_(); } }],
  said: list => list.length + ' row(s) now on the ' + ENTRIES_NEW_TAB_ + ' tab (the old tab kept)' });
