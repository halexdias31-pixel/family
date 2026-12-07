/* LEFTOVER TABS ARCHIVED (owner-approved SSOT merge, 7 Dec): docket_inbox and booking_inbox (read by nothing since inbox-tabs-5dec moved their
   rows into things) and docket_seed_28nov (read by nothing) are copied whole into one backup tab, row by row as [tab, row, cells], read back,
   then deleted; the backup expires as every job's does (setup.gs backupsExpire_). claude_notes is not a leftover (suggestions and flags still
   write and read it: content.gs), so it stays. A re-run is "nothing to do". Proven on a book() by tools/checks/tabs-archive.js. because: should.once+should.safe */
const TABS_ARCHIVE_ = ['docket_inbox', 'booking_inbox', 'docket_seed_28nov'], TABS_ARCHIVE_BACKUP_ = 'backup_tabs_archive_7dec';
function tabsArchiveRun_() {
  const ss = read(TAB.people).sheet.getParent(), here = TABS_ARCHIVE_.filter(n => tabFind_(ss, [n]));
  if (!here.length) return 'nothing to do';
  const H = ['tab', 'row', 'cells'], bk = tabSheet_(TABS_ARCHIVE_BACKUP_, H);
  here.forEach(n => {
    const sh = tabFind_(ss, [n]), lr = sh.getLastRow(), lc = sh.getLastColumn(), vals = lr && lc ? sh.getRange(1, 1, lr, lc).getValues() : [];
    const lines = vals.map((r, i) => [n, i + 1, JSON.stringify(r.map(v => (v instanceof Date ? v.toISOString() : v)))]);
    const before = bk.getLastRow();
    if (lines.length) tabPut_(bk, before + 1, 1, lines);
    const back = lines.length ? tabRows_(bk, before + 1, lines.length, H.length) : [];
    if (back.length !== lines.length || back.some((r, i) => S(r[0]) !== n || S(r[2]) !== lines[i][2])) throw new Error('the copy of ' + n + ' did not read back - nothing deleted');
    tabDrop_(ss, n);
  });
  return here.length + ' leftover tab(s) archived and deleted: ' + here.join(', ') + ' (each row in ' + TABS_ARCHIVE_BACKUP_ + ')';
}
function proofTabsArchive_() { const ss = read(TAB.people).sheet.getParent(), left = TABS_ARCHIVE_.filter(n => tabFind_(ss, [n])); return left.length ? 'still here: ' + left.join(', ') : ''; }
