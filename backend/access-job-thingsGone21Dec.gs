/* THE OLD STORE TAB GONE (owner, 21 Dec: clutter): the tab the store had before tasks-tab-20dec copied it whole as tasks. No reader takes it
   (core.gs tabNames_ names tasks alone); every row backed up first, then the tab deleted once tasks holds at least as many rows. because: should.once+should.safe */
const THINGS_GONE_TAB_ = () => 'things'; /* the old name, read by this job alone */
function thingsGoneDrop_() {
  const a = inboxTabsRead_(THINGS_GONE_TAB_()).rows.length, b = inboxTabsRead_(TASKS_NEW_TAB_).rows.length;
  if (b < a) return TASKS_NEW_TAB_ + ' has ' + b + ' row(s), the old tab ' + a + ': kept';
  withWriteLock_(() => { tabDrop_(tasksBook_(), THINGS_GONE_TAB_()); }, { block: true });
  clearCache();
  return '';
}
function proofThingsGone_() { return tabFind_(tasksBook_(), [THINGS_GONE_TAB_()]) ? 'the old store tab is still there' : ''; }
const thingsGoneJob_ = () => ({ parts: [{ tab: THINGS_GONE_TAB_(), read: () => inboxTabsRead_(THINGS_GONE_TAB_()),
  from: t => t.rows, make: r => (r._row === 2 ? thingsGoneDrop_() : '') }],
  said: list => list.length + ' row(s) backed up; the old store tab deleted' });
