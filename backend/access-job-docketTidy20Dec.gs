/* THE OWNER'S OWN TASKS TIDIED (owner, 20 Dec): four tasks gone for good (named by their task-row ids, no text in the repo) and the hand-typed
   `category` off every one of his tasks but film and tool (those still draw Finder sections). Through his Docket, the one write (docketWrite_,
   fresh image), so no stale image puts a row back: a direct sheet edit was undone minutes later. Backup tab first; a re-run is "nothing to do". */
const DOCKET_TIDY_GONE_ = ['docket-P001-8ab4123e30f9', 'docket-P001-5d5b2fe121fd', 'docket-P001-92117ab56086', 'docket-P001-f1d3b183ee65'];
const DOCKET_TIDY_KEEP_ = ['film', 'tool'];
/* the owner's task-row ids in his cell's order (docketAll_ orders the rows as docketCellOf_ builds the cell). */
function docketTidyIds_(pid) { clearCache(); const b = docketAll_(docketImg_())[S(pid)]; return b ? b.rows.map(x => S(x.r.id)) : []; }
const docketTidyCatOff_ = x => !!x && typeof x === 'object' && x.category != null && DOCKET_TIDY_KEEP_.indexOf(S(x.category).trim().toLowerCase()) < 0;
function proofDocketTidy_() {
  const me = ownerMe_(); if (!me) return 'no owner found';
  const left = docketTidyIds_(me.person_id).filter(id => DOCKET_TIDY_GONE_.indexOf(id) >= 0).length, cats = cellPairs_(ownerCell_()).map(p => p.x).filter(docketTidyCatOff_).length;
  return left || cats ? left + ' task(s) still to delete, ' + cats + ' hand-typed category(ies) left' : '';
}
const docketTidyJob_ = () => ownerTodoJob_(got => {
  const me = ownerMe_(), ids = me ? docketTidyIds_(me.person_id) : [], tasks = cellPairs_(got).map(p => p.x);
  if (tasks.length !== ids.length) return null; /* the cell is not what the rows give: change nothing */
  const gone = tasks.filter((x, i) => DOCKET_TIDY_GONE_.indexOf(ids[i]) >= 0), cats = tasks.filter(docketTidyCatOff_);
  if (!gone.length && !cats.length) return null;
  got.lists.forEach(L => Object.keys(L || {}).forEach(k => { if (Array.isArray(L[k])) L[k] = L[k].filter(x => gone.indexOf(x) < 0); })); /* each list's tasks */
  cats.forEach(x => { delete x.category; });
  return got;
});
