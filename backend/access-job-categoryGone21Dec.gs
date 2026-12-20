/* NO FREE-TYPED LABEL, 21 DEC (category-gone-21dec; owner, 21 Dec: "the label has to come from something real"): a task no longer has a
   `category`; what it is is said from its activity alone (js/view.js categorySay_). Each Docket task still holding the old film or tool word
   loses it, through the one Docket write (store-docket.gs docketWrite_, by position, never by row id); every other detail and every task's
   place kept. Per person, the count proof: the same number of tasks, in the same order, each the same but for that one detail. The person's
   whole Docket kept in the backup first; a re-run is "nothing to do". because: should.once+should.safe */
const CATEGORY_GONE_ = ['film', 'tool'];
const categoryGoneOld_ = it => !!it && typeof it === 'object' && CATEGORY_GONE_.indexOf(S(it.category).trim().toLowerCase()) !== -1;
/* pure: the task without its old word, every other detail kept. */
function categoryGonePure_(it) { if (!categoryGoneOld_(it)) return it; const o = Object.assign({}, it); delete o.category; return o; }
/* one row per person whose Docket still holds a task with the old word: their whole Docket as it reads now. */
function categoryGoneLeft_() {
  const all = docketAll_(docketImg_());
  return Object.keys(all).filter(pid => all[pid].head && all[pid].rows.some(x => categoryGoneOld_(docketTaskOf_(x.d))))
    .map(pid => ({ id: pid, person_id: pid, todo: docketCellOf_(all[pid].head.d, all[pid].rows.map(x => x.d)) }));
}
function categoryGoneMake_(r) {
  const was = cellOf_(r.todo); if (!was || !Array.isArray(was.lists)) return 'not a Docket';
  const want = JSON.parse(JSON.stringify(was)), n = [];
  want.lists.forEach(L => { if (L && Array.isArray(L.tasks)) { L.tasks = L.tasks.map(categoryGonePure_); n.push(L.tasks.length); } });
  withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(want)); }, { block: true });
  clearCache();
  const b = docketAll_(docketImg_())[r.person_id];
  if (!b || !b.head) return 'the Docket is gone';
  const after = cellOf_(docketCellOf_(b.head.d, b.rows.map(x => x.d)));
  if (!after || !docketSameCell_(JSON.stringify(after), JSON.stringify(want))) return 'the Docket did not read the same after (count ' + n.join('+') + ')';
  return '';
}
function proofCategoryGone_() { clearCache(); const n = categoryGoneLeft_().length; return n ? n + ' Docket(s) still hold a task with a film or tool category' : ''; }
const categoryGoneJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: categoryGoneLeft_() }), from: t => t.rows, make: categoryGoneMake_ }],
  said: list => list.length + ' Docket(s) had the film or tool word taken off their tasks; every task kept, in its place (each whole Docket in the backup first)' });
