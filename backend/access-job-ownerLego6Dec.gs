/* THE OWNER'S FIRST LEGO SET, 6 DEC (owner-lego-6dec): one migrate_ job on his todo cell alone, backup first. One item added to his Docket
   only if no item there holds the same `set_number`: the set's number is its one root (kinds.json `derive`); its name, its Instructions link
   (LEGO's official building-instructions page) and its pills are derived from it on the site, never typed here. The title kept with it is that
   root said ("LEGO set 42212"), the words a Docket row needs. A re-run is "nothing to do". Proven on a book() by tools/checks/owner-lego.js. because: owner */
const OWNER_LEGO_SETS_ = ['42212'];
const ownerLegoItem_ = n => ({ title: 'LEGO set ' + n, set_number: n });
/* pure: the cell changed, or null when already so. */
function ownerLegoPure_(got) {
  const all = ownerTaxDocsAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const have = {}; all.forEach(a => { if (a.x && a.x.set_number != null) have[String(a.x.set_number).trim()] = true; });
  const add = OWNER_LEGO_SETS_.filter(n => !have[n]);
  if (!add.length) return null;
  add.forEach(n => all[0].L.items.push(ownerLegoItem_(n)));
  return got;
}
const ownerLegoDone_ = got => { const all = ownerTaxDocsAll_(got);
  return OWNER_LEGO_SETS_.every(n => all.some(a => a.x && String(a.x.set_number == null ? '' : a.x.set_number).trim() === n)); };
function proofOwnerLego_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerLegoDone_(g) ? '' : 'the owner\'s LEGO set 42212 (6 Dec) is not on his Docket yet'; }
const ownerLegoJob_ = () => Object.assign(ownerTodoJob_(got => ownerLegoPure_(got)), { said: l => l.length + ' todo cell changed (LEGO set 42212 added)' });
