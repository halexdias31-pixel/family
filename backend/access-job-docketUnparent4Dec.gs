/* NO PARENT, NO COPIES, NO ORDERING KEYS AS WORDS (owner, 4 Dec): the owner's todo cell with each leftover parent task gone, the fields the old
   flatten copied from it out of each step, and each ordering key out of every task's words (js/shared-time.js dkUnparent_). Backup tab first, read
   back; the cell read back; nothing left is "nothing to do". because: site.holds+persons (each person's thing, its words and time) */
const dkParented_ = g => !!(g && Array.isArray(g.lists) && g.lists.some(L => L && Array.isArray(L.items) && JSON.stringify(dkUnparent_(L.items)) !== JSON.stringify(L.items)));
function proofDocketUnparent_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return dkParented_(g) ? 'the owner\'s Docket still has a parent task, a copied field or an ordering key in its words' : ''; } /* because: persons (the owner reads what the job did) */
const docketUnparentJob_ = () => ownerTodoJob_(got => { if (!dkParented_(got)) return null;
  got.lists.forEach(L => { if (L && Array.isArray(L.items)) L.items = dkUnparent_(L.items); }); return got; }); /* a migrate_ job. */
