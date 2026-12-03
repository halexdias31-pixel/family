/* A TASK HAS NO PARTS (owner, 3 Dec: "each prayer its own item"): the owner's todo cell written flat, each step its own task straight after its
   item, in order, with its text, the item's repeat and when, and the readings at its number (js/shared-time.js dkFlat_). Backup tab first, read
   back; the cell read back; nothing nested is "nothing to do". Done-state is never in the cell (owner, 1 Dec), so none is lost. because: should.safe+persons */
const DK_FLAT_BACKUP = 'backup_docket_flat_3dec';
const dkNested_ = g => !!(g && Array.isArray(g.lists) && g.lists.some(L => L && Array.isArray(L.items) && L.items.some(x => x && Array.isArray(x.steps))));
function proofDocketFlat_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return dkNested_(g) ? 'a task on the owner\'s Docket still holds steps' : ''; } /* because: persons (the owner reads what the job did) */
function docketFlat3DecRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found'); /* because: persons (the owner reads what the job did) */
  const was = S(me.todo); let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!dkNested_(got)) return 'nothing to do'; /* because: persons (the owner reads what the job did) */
  let n0 = 0, n1 = 0;
  got.lists.forEach(L => { if (L && Array.isArray(L.items)) { n0 += L.items.length; L.items = dkFlat_(L.items); n1 += L.items.length; } });
  const cell = JSON.stringify(got), ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_FLAT_BACKUP) || ss.insertSheet(DK_FLAT_BACKUP);
  bk.appendRow([new Date(), was, n0 + ' items became ' + n1 + ' tasks']); /* because: persons (the owner reads what the job did) */
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed'); /* because: persons (the owner reads what the job did) */
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over the size cap - nothing was saved'); /* because: persons (the owner reads what the job did) */
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved'); /* because: persons (the owner reads what the job did) */
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back'); /* because: persons (the owner reads what the job did) */
  return n0 + ' items became ' + n1 + ' tasks, each its own (the old cell in ' + DK_FLAT_BACKUP + ')'; /* because: persons (the owner reads what the job did) */
}
