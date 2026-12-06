/* THE OWNER'S CGP-ACCOUNT ONE-OFF, 6 DEC (owner-cgp-6dec): one migrate_ job on his todo cell alone, backup first. One one-off task
   added to his Docket only if missing: titles matched on their first line, trimmed, case and spaces aside, so a re-run is "nothing to do".
   Proven on a book() by tools/checks/owner-cgp.js. because: owner */
const OWNER_CGP_ADD_ = [
  { title: 'Recover my CGP account' }
];
/* pure: the cell changed, or null when already so. */
function ownerCgpPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const have = {}; all.forEach(a => { have[H(a.x && a.x.title)] = true; });
  const add = OWNER_CGP_ADD_.filter(t => !have[H(t.title)]);
  if (!add.length) return null;
  add.forEach(t => all[0].L.items.push(Object.assign({}, t)));
  return got;
}
const ownerCgpDone_ = got => { const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  return OWNER_CGP_ADD_.every(t => all.some(a => H(a.x && a.x.title) === H(t.title))); };
function proofOwnerCgp_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerCgpDone_(g) ? '' : 'the owner\'s CGP-account one-off (6 Dec) is not on his Docket yet'; }
const ownerCgpJob_ = () => Object.assign(ownerTodoJob_(got => ownerCgpPure_(got)), { said: l => l.length + ' todo cell changed (the CGP-account one-off added)' });
