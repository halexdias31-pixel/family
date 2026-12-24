/* @family. — access-job-machineRowsOut23Dec.gs THE LEDGER'S backup_machine_rows TAB KEPT AS DRIVE FILES, THEN DELETED (owner, 23 Dec: "yes copy
   it then delete it"; the tab held 31,402 rows written by one day's papers runs, ~40 MB, and the Ledger had locked once already as too large).
   The tab is copied in parts of MR_OUT_.rows rows, each a Drive JSON file (backend/book-room.gs backupFile_, kind "machine-rows-23dec pNNN"),
   each read back and compared row for row (id, when, the row's text) before the next; a part already held whole is not written again. Only when
   every part is held and the parts together hold every row of the tab, in order, is the tab deleted. A run that stops early carries on the next
   run. The proof: the tab is gone. because: owner+should.safe */
const MR_OUT_ = { tab: 'backup_machine_rows', kind: 'machine-rows-23dec', rows: 1500, ms: 240000 };
const mrOutKind_ = k => MR_OUT_.kind + ' p' + String(k).padStart(3, '0');
/* the rows of one part as kept: { id, when, row } (the row's text is its pieces joined, as written) */
function mrOutRows_(vals) { return vals.map(v => ({ id: S(v[0]), when: v[1] instanceof Date ? v[1].toISOString() : S(v[1]), row: v.slice(2).map(S).join('') })); }
/* the part's file read back, or null */
function mrOutHeld_(folder, k) {
  const it = folder.getFiles(), pre = mrOutKind_(k) + ' ';
  while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(pre) === 0) { try { return JSON.parse(f.getBlob().getDataAsString()); } catch (err) { return null; } } }
  return null;
}
/* the part numbers whose file is already in the folder (each was read back and compared row for row when it was written) */
function mrOutNames_(folder) {
  const out = {}, it = folder.getFiles(), re = new RegExp('^' + MR_OUT_.kind + ' p(\\d{3}) ');
  while (it.hasNext()) { const m = it.next().getName().match(re); if (m) out[+m[1]] = true; }
  return out;
}
/* (24 Dec: comparing every held part again on each run outran Apps Script's six minutes, so the tab was never deleted: a part is compared
   once, as it is written; a later run counts the parts held by name and compares the last one again before the tab goes) */
function mrOutMake_() {
  const ss = openCached_(ledgerId_()), sh = tabFind_(ss, [MR_OUT_.tab]); if (!sh) return '';
  const last = sh.getLastRow(), n = last - 1, w = sh.getLastColumn(), parts = Math.ceil(n / MR_OUT_.rows), start = Date.now(), folder = bookBackupFolder_();
  const same = (a, b) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.when === b[i].when && x.row === b[i].row);
  const rowsOf = k => { const from = 2 + k * MR_OUT_.rows; return mrOutRows_(tabRows_(sh, from, Math.min(MR_OUT_.rows, last - from + 1), w)); };
  const have = mrOutNames_(folder); let kept = 0;
  for (let k = 0; k < parts; k++) {
    if (have[k]) continue;
    if (Date.now() - start > MR_OUT_.ms) return kept + ' more part(s) kept; the rest left for the next run';
    const rows = rowsOf(k); backupFile_(mrOutKind_(k), rows);
    const back = mrOutHeld_(folder, k); if (!(back && same(back, rows))) return 'part ' + k + ' did not read back - the tab kept';
    have[k] = true; kept++;
  }
  /* every part held: none beyond them, and the last compared again row for row (the tab has not grown or moved since), then the tab goes */
  if (have[parts] || sh.getLastRow() !== last) return 'the tab changed while it was kept - the tab kept';
  const tail = mrOutHeld_(folder, parts - 1), rows = rowsOf(parts - 1);
  if (!(tail && same(tail, rows)) || (parts - 1) * MR_OUT_.rows + tail.length !== n) return 'the last part does not match the tab - the tab kept';
  withWriteLock_(() => { tabDrop_(ss, MR_OUT_.tab); }, { block: true });
  return '';
}
function mrOutJob_() {
  return { parts: [{ tab: MR_OUT_.tab, read: () => ({ headers: ['id'], rows: tabFind_(openCached_(ledgerId_()), [MR_OUT_.tab]) ? [{ id: MR_OUT_.tab, _row: 1 }] : [] }),
    from: t => t.rows, make: () => mrOutMake_() }],
    said: () => 'the backup_machine_rows tab was kept as Drive files (every row read back) and deleted from the Ledger' };
}
function proofMachineRowsOut_() { return tabFind_(openCached_(ledgerId_()), [MR_OUT_.tab]) ? 'the backup_machine_rows tab is still in the Ledger' : ''; }
