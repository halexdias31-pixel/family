/* THE OWNER'S BINS, 6 DEC (owner-bins-6dec): one migrate_ job on his todo cell alone, backup first. "Clear bins" added every 8 hours, 5 min, at
   home (the shape of "10-minute tidy"), only if missing: titles matched on their first line, trimmed, case and spaces aside, so a re-run is
   "nothing to do". Proven on a book() by tools/checks/owner-bins.js. because: keeper */
const OWNER_BINS_ADD_ = { title: 'Clear bins', every: 1, minutes: 5, place: 'home' };
/* pure: the cell changed, or null when already so. */
function ownerBinsPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  if (all.some(a => H(a.x && a.x.title) === H(OWNER_BINS_ADD_.title))) return null;
  all[0].L.items.push(Object.assign({}, OWNER_BINS_ADD_));
  return got;
}
const ownerBinsDone_ = got => ownerTaxDocsAll_(got).some(a => ownerCarHead_(a.x && a.x.title) === ownerCarHead_(OWNER_BINS_ADD_.title));
function proofOwnerBins_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerBinsDone_(g) ? '' : 'the owner\'s "Clear bins" (every 8 hours, 5 min, home) is not in place yet'; }
const ownerBinsJob_ = () => Object.assign(ownerTodoJob_(got => ownerBinsPure_(got)), { said: l => l.length + ' todo cell changed ("Clear bins" added, every 8 hours, 5 min, home)' });
