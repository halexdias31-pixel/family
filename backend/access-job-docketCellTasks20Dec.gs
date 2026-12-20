/* THE DOCKET HEADER'S LISTS SAY tasks, 20 DEC (docket-cell-tasks-20dec): a stored docket header row (store-docket.gs) whose lists still hold
   the old key is written again through docketWrite_, which stores the new one; the Docket each person reads is the same before and after,
   checked per person (the count proof: every task row still there, in the same order). Backup first; a re-run is "nothing to do". because: should.once+should.safe */
const docketCellOld_ = d => ((d && d.cell && d.cell.lists) || []).some(L => L && typeof L === 'object' && L.items !== undefined);
/* one row per header still holding the old key. */
function docketCellTasksLeft_() {
  const all = docketAll_(docketImg_());
  return Object.keys(all).filter(pid => all[pid].head && docketCellOld_(all[pid].head.d)).map(pid => Object.assign({ id: pid, pid: pid }, all[pid].head.r));
}
function docketCellTasksMake_(r) {
  const b = docketAll_(docketImg_())[r.pid];
  if (!b || !b.head) return 'no header';
  const was = docketCellOf_(b.head.d, b.rows.map(x => x.d)), n = b.rows.length;
  withWriteLock_(() => { docketWrite_(r.pid, was); }, { block: true });
  clearCache();
  const after = docketAll_(docketImg_())[r.pid];
  if (!after || after.rows.length !== n || !docketSameCell_(docketCellOf_(after.head.d, after.rows.map(x => x.d)), was)) return 'the Docket did not read the same after';
  return '';
}
function proofDocketCellTasks_() { const n = docketCellTasksLeft_().length; return n ? n + ' docket header(s) still hold the old key' : ''; }
const docketCellTasksJob_ = () => ({ parts: [{ tab: 'docket headers', read: () => ({ headers: docketImg_().headers, rows: docketCellTasksLeft_() }), from: t => t.rows, make: docketCellTasksMake_ }],
  said: list => list.length + ' docket header(s) now say tasks' });
