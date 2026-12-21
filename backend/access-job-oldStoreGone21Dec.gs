/* THE OLD STORE TAB GONE (owner, 21 Dec: clutter): the tab the store had before tasks-tab-20dec copied it whole as tasks. No reader takes it The old name is TASKS_OLD_TAB_ (access-job-tasksTab20Dec.gs).
   (core.gs tabNames_ names tasks alone); every row backed up first, then the tab deleted once tasks holds at least as many rows. because: should.once+should.safe */
function oldStoreGoneDrop_() {
  const a = inboxTabsRead_(TASKS_OLD_TAB_()).rows.length, b = inboxTabsRead_(TASKS_NEW_TAB_).rows.length;
  if (b < a) return TASKS_NEW_TAB_ + ' has ' + b + ' row(s), the old tab ' + a + ': kept';
  withWriteLock_(() => { tabDrop_(tasksBook_(), TASKS_OLD_TAB_()); }, { block: true });
  clearCache();
  return '';
}
function proofOldStoreGone_() { return tabFind_(tasksBook_(), [TASKS_OLD_TAB_()]) ? 'the old store tab is still there' : ''; }
const oldStoreGoneJob_ = () => ({ parts: [{ tab: TASKS_OLD_TAB_(), read: () => inboxTabsRead_(TASKS_OLD_TAB_()),
  from: t => t.rows, make: r => (r._row === 2 ? oldStoreGoneDrop_() : '') }],
  said: list => list.length + ' row(s) backed up; the old store tab deleted' });
