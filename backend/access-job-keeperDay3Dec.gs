/* HIS DAY PARTS ARE THE KEEPER SETTING'S (owner, 3 Dec: three equal parts from 05:00, replacing 06:00, 12:00, 18:00): his todo cell's `cycle`
   becomes the id 'keeper', a pointer to SHARED_SETTINGS.keeperDay.bounds (derived by tools/keeper-day.js), so no bound is stored twice.
   Backup tab first, read back; the cell read back; already there is "nothing to do". because: keeper+should.once */
const KEEPER_DAY_BACKUP = 'backup_keeper_day_3dec';
function proofKeeperDay_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && Array.isArray(g.lists) && g.cycle !== 'keeper' ? 'the owner\'s day parts are not the keeper setting\'s' : ''; }
function keeperDay3DecRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo); let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.cycle === 'keeper') return 'nothing to do'; /* the job's own report. because: should.auto */
  got.cycle = 'keeper';
  const cell = JSON.stringify(got), ss = t.sheet.getParent(), bk = ss.getSheetByName(KEEPER_DAY_BACKUP) || ss.insertSheet(KEEPER_DAY_BACKUP);
  bk.appendRow([new Date(), was, 'cycle keeper']); /* the backup row: when, the old cell, what changed. because: should.safe */
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over the size cap - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return 'his day parts now the keeper setting\'s (the old cell in ' + KEEPER_DAY_BACKUP + ')';
}
