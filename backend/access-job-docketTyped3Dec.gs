/* ONE TASK KIND, TYPED FIELDS (owner, 3 Dec): the owner's todo cell written in the typed fields (js/shared-time.js dkTyped_): repeat, again and
   simple rrules become `every`; a date's time, until and from become `time`; options become `list`; a URL becomes `link`; note, course, before
   and what does not parse join the words, each named in the backup row and the answer. Flattened first (dkFlat_). Backup tab first, read back;
   the cell read back; nothing in the old form is "nothing to do". The old form stays readable for each person (dkEvery_, dkOption_ read it). because: site.holds+persons */
const DK_TYPED_BACKUP = 'backup_docket_typed_3dec';
const DK_OLD_FIELDS = ['repeat', 'again', 'options', 'note', 'course', 'until', 'from', 'before', 'steps']; /* because: site.holds+persons (each person's thing, its words and time) */
const dkOldForm_ = g => !!(g && Array.isArray(g.lists) && g.lists.some(L => L && Array.isArray(L.items) && L.items.some(x => x && (DK_OLD_FIELDS.some(f => x[f] != null && x[f] !== '' && !(Array.isArray(x[f]) && !x[f].length)) || /^\d{4}-\d\d-\d\dT/.test(S(x.date)) || dkTypeBad_(x).length)))); /* because: site.holds+persons (each person's thing, its words and time) */
function proofDocketTyped_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return dkOldForm_(g) ? 'a task on the owner\'s Docket is still in the old form' : ''; } /* because: persons (the owner reads what the job did) */
function docketTyped3DecRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found'); /* because: persons (the owner reads what the job did) */
  const was = S(me.todo); let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!dkOldForm_(got)) return 'nothing to do'; /* because: persons (the owner reads what the job did) */
  const left = []; let n = 0;
  got.lists.forEach(L => { if (L && Array.isArray(L.items)) L.items = dkFlat_(L.items).map(x => { if (!x || typeof x !== 'object') return x; const r = dkTyped_(x); n++;
    if (r.left.length) left.push(S(r.task.title).slice(0, 60) + ': ' + r.left.join(', ')); return r.task; }); });
  const cell = JSON.stringify(got), ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_TYPED_BACKUP) || ss.insertSheet(DK_TYPED_BACKUP);
  const said = n + ' tasks typed; kept as words (' + left.length + '): ' + left.join(' / ');
  bk.appendRow([new Date(), was, said]); /* because: persons (the owner reads what the job did) */
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed'); /* because: persons (the owner reads what the job did) */
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over the size cap - nothing was saved'); /* because: persons (the owner reads what the job did) */
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved'); /* because: persons (the owner reads what the job did) */
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back'); /* because: persons (the owner reads what the job did) */
  return said + ' (the old cell in ' + DK_TYPED_BACKUP + ')'; /* because: persons (the owner reads what the job did) */
}
