/* THE OWNER'S LOST TASKS BACK (owner, 21 Dec): docket-tidy-20dec deleted by row id after the one Docket write had moved those ids onto other
   tasks, and cut his repeating tasks (water, floss, exercise, ...). Each task to restore, exactly as a read of the tab before the loss held
   it (its hand-typed category off), is staged in the Ledger tab below (the words are his, never in the repo), with `after`: the title of the
   task it followed. Through the one Docket write (store-docket.gs docketWrite_, by position), never by row id: each staged task not in his
   Docket now goes back after the task it followed (else at the end); every other task kept, in its place. His whole Docket backed up first.
   Proof: each staged title in his Docket exactly once. A re-run is "nothing to do". because: should.safe */
const DOCKET_RESTORE_TAB_ = 'restore_docket_21dec';
function docketRestoreStaged_() {
  const sh = tabSheet_(DOCKET_RESTORE_TAB_); if (!sh || sh.getLastRow() < 2) return [];
  const v = tabRows_(sh, 1, sh.getLastRow(), sh.getLastColumn()), H = v[0].map(h => S(h).trim()), T = storeTaskShape_('task');
  return v.slice(1).filter(r => S(r[0])).map(r => { const o = {}; H.forEach((h, i) => { if (h) o[h] = r[i]; });
    return { task: docketTaskOf_(taskDetails_(T, o)), after: S(o.after) }; });
}
function docketRestoreNow_() {
  clearCache(); const me = ownerMe_(); if (!me) return null;
  const b = docketAll_(docketImg_())[S(me.person_id)];
  return b && b.head ? { pid: S(me.person_id), todo: docketCellOf_(b.head.d, b.rows.map(x => x.d)) } : null;
}
function docketRestoreCount_(got, title) { return cellTasks_(got).filter(x => x && titleKey_(x.title) === titleKey_(title)).length; }
/* the task goes back straight after the one it followed, else at the end of the last list. */
function docketRestorePlace_(got, s) {
  const p = cellPairs_(got).find(q => q.x && s.after && titleKey_(q.x.title) === titleKey_(s.after));
  if (p) { p.L.tasks.splice(p.L.tasks.indexOf(p.x) + 1, 0, s.task); return; }
  const L = got.lists.filter(L => L && Array.isArray(L.tasks)).pop(); if (!L) throw new Error('no list to restore into'); L.tasks.push(s.task);
}
function docketRestoreLeft_() {
  const now = docketRestoreNow_(), st = docketRestoreStaged_(); if (!now || !st.length) return [];
  const got = cellOf_(now.todo); return st.some(s => !docketRestoreCount_(got, s.task.title)) ? [{ id: now.pid, person_id: now.pid, todo: now.todo }] : [];
}
function docketRestoreMake_(r) {
  const got = cellOf_(r.todo); if (!got || !Array.isArray(got.lists)) return 'not a Docket';
  const st = docketRestoreStaged_(), n0 = cellTasks_(got).length;
  const add = st.filter(s => !docketRestoreCount_(got, s.task.title));
  add.forEach(s => docketRestorePlace_(got, s));
  withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(got)); }, { block: true });
  const after = docketRestoreNow_(), back = after && cellOf_(after.todo);
  if (!back) return 'the Docket is gone';
  if (cellTasks_(back).length !== n0 + add.length) return 'count after ' + cellTasks_(back).length + ', want ' + (n0 + add.length);
  const bad = st.filter(s => docketRestoreCount_(back, s.task.title) !== 1).length;
  return bad ? bad + ' restored title(s) not there exactly once' : '';
}
function proofDocketRestore_() {
  const now = docketRestoreNow_(), st = docketRestoreStaged_(); if (!now) return 'no owner Docket';
  if (!st.length) return 'nothing staged';
  const got = cellOf_(now.todo), bad = st.filter(s => docketRestoreCount_(got, s.task.title) !== 1).length;
  return bad ? bad + ' of ' + st.length + ' restored task(s) not in the Docket exactly once' : '';
}
const docketRestoreJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: docketRestoreLeft_() }), from: t => t.rows, make: docketRestoreMake_ }],
  said: list => list.length + " owner's Docket had its lost tasks put back, each after the task it followed; every other task kept (his whole Docket in the backup first)" });
