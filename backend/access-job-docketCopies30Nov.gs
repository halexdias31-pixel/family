/* A LESSON IS ITS BOOKING, NEVER A TYPED COPY (owner, 30 Nov: "an automated week"): a timed Docket event every one of whose occurrences in the
   next two weeks, from now, is the start of a lesson the owner teaches (same moment; 1 Dec: past ones today count for nothing) is that lesson typed by hand, so it goes; and a note's "was: …" paragraphs
   (old wordings kept as copies) go. Nothing else touched. Backup tab first (the old cell), read back; the size cap; the cell read back; none to
   change is "nothing to do", so a re-run is a no-op. Pure part: docketCopiesPure_. */
const DK_COPIES_BACKUP = 'backup_docket_copies_30nov';
function docketCopiesPure_(items, lessonStarts, now) {
  const at = {}, until = lsIso_(lsMin_(S(now).slice(0, ISO_DAY_LEN) + 'T00:00') + 14 * 1440).slice(0, ISO_DAY_LEN), gone = []; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  (lessonStarts || []).forEach(d => { at[S(d).slice(0, ISO_MIN_LEN)] = true; }); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const kept = (items || []).filter(it => {
    if (!it || !S(it.start) || !/T\d\d:\d\d/.test(S(it.start))) return true;
    const occ = lessonOccurPure_(it, until).filter(o => S(o).slice(0, ISO_MIN_LEN) > now);
    if (occ.length && occ.every(o => at[S(o).slice(0, ISO_MIN_LEN)])) { gone.push(S(it.title)); return false; } // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    return true; });
  let notes = 0;
  kept.forEach(it => { if (!it || !S(it.note)) return;
    const n = S(it.note).split(/\n\s*\n/).filter(p => !/^\s*was:/i.test(p)).join('\n\n').trim();
    if (n !== S(it.note)) { notes++; if (n) it.note = n; else delete it.note; } });
  return { items: kept, gone, notes };
}
function docketCopiesPlan_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  let got = null; try { got = JSON.parse(S(me.todo)); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return { t, me, cell: null };
  const id = S(me.person_id), starts = [].concat(...allLessons_().filter(x => S(x.ls.tutorId) === id).map(x => {
    const off = [].concat(x.ls.exdate || [], x.ls.cancelled || []); return (x.ls.dates || []).filter(d => off.indexOf(d) < 0); }));
  const now = lsIso_(Math.floor(Date.now() / 6e4)).slice(0, ISO_MIN_LEN);
  let gone = [], notes = 0;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; const p = docketCopiesPure_(L.items, starts, now); L.items = p.items; gone = gone.concat(p.gone); notes += p.notes; });
  return { t, me, cell: gone.length || notes ? JSON.stringify(got) : null, gone, notes };
}
function proofDocketCopies_() { const p = docketCopiesPlan_(); return p.cell ? p.gone.length + ' typed lesson copy(ies), ' + p.notes + ' note(s) with old wordings' : ''; }
function docketCopies30NovRun_() {
  const p = docketCopiesPlan_(), was = S(p.me.todo);
  if (!p.cell) return 'nothing to do';
  const cell = todoTidy_(p.cell), said = 'removed ' + p.gone.length + ' typed lesson copy(ies) (' + p.gone.join(', ') + ') and old wordings from ' + p.notes + ' note(s)';
  const ss = p.t.sheet.getParent(), bk = ss.getSheetByName(DK_COPIES_BACKUP) || ss.insertSheet(DK_COPIES_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over ' + DOCKET_CELL_MAX + ' characters - nothing was saved');
  if (!setCell(p.t, p.me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_COPIES_BACKUP + ')';
}
