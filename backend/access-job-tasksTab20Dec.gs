/* THE TASKS TAB (owner, 20 Dec: the stored names say the glossary word): the store's old tab copied whole as tasks under the write lock, so
   no save lands between the copy and the switch; readers and writers take tasks first (core.gs tabNames_). The old tab is kept. because: should.once+should.safe */
const TASKS_NEW_TAB_ = 'tasks';
const TASKS_OLD_TAB_ = () => Object.keys(TAB_NEW_NAME_).find(k => TAB_NEW_NAME_[k] === TASKS_NEW_TAB_);
const tasksBook_ = () => openCached_(ledgerId_());
function tasksTabOld_() { return inboxTabsRead_(TASKS_OLD_TAB_()); }
function tasksTabMade_() { return !!tabFind_(tasksBook_(), [TASKS_NEW_TAB_]); }
function tasksTabMake_() {
  let why = '';
  withWriteLock_(() => { const old = tabFind_(tasksBook_(), [TASKS_OLD_TAB_()]); if (!old) { why = 'no old store tab'; return; } tabCopyAs_(old, TASKS_NEW_TAB_); }, { block: true });
  clearCache();
  return why;
}
/* THE COUNT PROOF: every old row is on the new tab (the new one may have more, written since). */
function proofTasksTab_() {
  if (!tasksTabMade_()) return 'no ' + TASKS_NEW_TAB_ + ' tab yet';
  const a = tasksTabOld_().rows.length, b = inboxTabsRead_(TASKS_NEW_TAB_).rows.length;
  return b >= a ? '' : TASKS_NEW_TAB_ + ' has ' + b + ' row(s), the old tab had ' + a;
}
/* every old row backed up; the copy made once, from the first. */
const tasksTabJob_ = () => ({ parts: [{ tab: TASKS_OLD_TAB_(), read: tasksTabOld_, from: t => (tasksTabMade_() ? [] : t.rows),
  make: r => (r._row === 2 ? tasksTabMake_() : '') }],
  said: list => list.length + ' row(s) now on the ' + TASKS_NEW_TAB_ + ' tab (the old tab kept)' });
