/* A TASK HAS NO PARTS (owner, 3 Dec: "each prayer its own item"): the owner's todo cell written flat, each step its own task straight after its
   item, in order, with its text, the item's repeat and when, and the readings at its number (js/shared-time.js dkFlat_). Backup tab first, read
   back; the cell read back; nothing nested is "nothing to do". Done-state is never in the cell (owner, 1 Dec), so none is lost. because: should.safe+persons */
const dkNested_ = g => !!(g && Array.isArray(g.lists) && g.lists.some(L => L && Array.isArray(L.items) && L.items.some(x => x && Array.isArray(x.steps))));
function proofDocketFlat_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return dkNested_(g) ? 'a task on the owner\'s Docket still holds steps' : ''; } /* because: persons (the owner reads what the job did) */
const docketFlatJob_ = () => ownerTodoJob_(got => { if (!dkNested_(got)) return null;
  got.lists.forEach(L => { if (L && Array.isArray(L.items)) L.items = dkFlat_(L.items); }); return got; }); /* a migrate_ job. because: should.oneway */
