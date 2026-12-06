/* THE OWNER'S BUTTER, 6 DEC (owner-butter-6dec): one migrate_ job on his todo cell alone, backup first. "Feed Butter" added every 8 hours, 5 min, at
   home (Butter is his cat), only if missing: titles matched on their first line, trimmed, case and spaces aside, so a re-run is
   "nothing to do". Proven on a book() by tools/checks/owner-butter.js. because: keeper */
const OWNER_BUTTER_ADD_ = { title: 'Feed Butter', every: 1, minutes: 5, place: 'home' };
/* pure: the cell changed, or null when already so. */
function ownerButterPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  if (all.some(a => H(a.x && a.x.title) === H(OWNER_BUTTER_ADD_.title))) return null;
  all[0].L.items.push(Object.assign({}, OWNER_BUTTER_ADD_));
  return got;
}
const ownerButterDone_ = got => ownerTaxDocsAll_(got).some(a => ownerCarHead_(a.x && a.x.title) === ownerCarHead_(OWNER_BUTTER_ADD_.title));
function proofOwnerButter_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerButterDone_(g) ? '' : 'the owner\'s "Feed Butter" (every 8 hours, 5 min, home) is not in place yet'; }
const ownerButterJob_ = () => Object.assign(ownerTodoJob_(got => ownerButterPure_(got)), { said: l => l.length + ' todo cell changed ("Feed Butter" added, every 8 hours, 5 min, home)' });
