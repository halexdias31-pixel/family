/* ONE WORD PER CATEGORY, 20 DEC (category-one-20dec; owner, 20 Dec: Film, Video and Media stood as three answers to one question): each task
   whose `category` is a synonym in CATEGORY_ONE_ takes its one word, case kept as the standard keeps it (lower case); nothing else in the row
   changes. Backup first; a re-run is "nothing to do"; the proof counts what is left. Unmerged until the owner says which word each keeps.
   because: should.once+should.safe */
const CATEGORY_ONE_ = { video: 'film', media: 'film' };
/* pure: the task's one word, or null when its category is no synonym. */
function categoryOnePure_(c) { const k = S(c).trim().toLowerCase(); return Object.prototype.hasOwnProperty.call(CATEGORY_ONE_, k) ? CATEGORY_ONE_[k] : null; }
const categoryOneRows_ = t => (t.rows || []).filter(r => categoryOnePure_(r.category) !== null);
function categoryOneJob_() {
  return { parts: [{ tab: TAB.tasks, read: () => readKind_('task'), from: categoryOneRows_, to: r => ({ category: categoryOnePure_(r.category) }) }],
    said: l => l.length + ' task(s) renamed to one category word (' + Object.keys(CATEGORY_ONE_).map(k => k + ' -> ' + CATEGORY_ONE_[k]).join(', ') + '; each old word kept in the backup first)' };
}
function proofCategoryOne_() { clearCache(); const n = categoryOneRows_(readKind_('task')).length; return n ? n + ' task(s) still hold a synonym category' : ''; }
