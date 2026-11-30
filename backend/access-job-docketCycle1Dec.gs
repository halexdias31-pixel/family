/* HIS DAY'S DIVISIONS (owner, 30 Nov: "06:00, 12:00 and 18:00", a fact he gave): written once into his own todo cell as `cycle`, which the
   Docket reads (js/shared.js dkCycleSet_); the code holds none. Backup tab first, read back; the cell read back; already there is "nothing to do". */
const DK_CYCLE_BACKUP = 'backup_docket_cycle_1dec', DK_CYCLE_GIVEN = ['06:00', '12:00', '18:00'];
function proofDocketCycle_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && Array.isArray(g.lists) && !(Array.isArray(g.cycle) && g.cycle.length) ? 'the owner\'s day divisions are not on his record' : ''; }
function docketCycle1DecRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo); let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || (Array.isArray(got.cycle) && got.cycle.length)) return 'nothing to do';
  got.cycle = DK_CYCLE_GIVEN.slice();
  const cell = JSON.stringify(got), ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_CYCLE_BACKUP) || ss.insertSheet(DK_CYCLE_BACKUP);
  bk.appendRow([new Date(), was, 'cycle ' + DK_CYCLE_GIVEN.join(', ')]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over the size cap - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return 'his day divisions ' + DK_CYCLE_GIVEN.join(', ') + ' on his own record (the old cell in ' + DK_CYCLE_BACKUP + ')';
}
