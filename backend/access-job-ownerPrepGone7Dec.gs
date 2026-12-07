/* THE OWNER'S LESSON PREP GONE, 7 DEC (owner-prepgone-7dec): one migrate_ job on his todo cell alone, backup first. His task "Prep next week's
   lessons" deleted from his Docket wherever it is: matched on its first line, trimmed, case, spaces and the apostrophe's form aside, so a
   re-run is "nothing to do"; nothing else changes. Proven on a book() by tools/checks/owner-prepgone.js. because: owner */
const OWNER_PREPGONE_ = "Prep next week's lessons";
const ownerPrepHead_ = t => ownerCarHead_(String(t == null ? '' : t).replace(/[‘’]/g, "'"));
const ownerPrepGoes_ = x => !!x && ownerPrepHead_(x.title) === ownerPrepHead_(OWNER_PREPGONE_);
/* pure: the cell changed, or null when already so. */
function ownerPrepGonePure_(got) {
  const all = ownerTaxDocsAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const go = all.filter(a => ownerPrepGoes_(a.x));
  if (!go.length) return null;
  go.forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1));
  return got;
}
function proofOwnerPrepGone_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const all = ownerTaxDocsAll_(g); return all.length > 0 && !all.some(a => ownerPrepGoes_(a.x)) ? '' : 'the owner\'s "' + OWNER_PREPGONE_ + '" is still on his Docket'; }
const ownerPrepGoneJob_ = () => Object.assign(ownerTodoJob_(got => ownerPrepGonePure_(got)), { said: l => l.length + ' todo cell changed ("' + OWNER_PREPGONE_ + '" deleted)' });
