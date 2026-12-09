/* THE ITEMS TAB ARCHIVED (owner-approved SSOT merge, 7 Dec; docs/derive.md): every kind it held has moved to things, each by its proven
   things-<kind> job, and no code reads it (core.gs storeRead_ reads things only). Once every move is proven it is renamed, whole and untouched,
   backup_items_archive_7dec, so it expires as every job's backup does (setup.gs backupsExpire_). A move not yet proven stops it with nothing
   changed. The tab is not made again: no schema line names it (kinds.json ledger.columns). Proven on a book() by tools/checks/items-archive.js.
   because: should.once+should.safe */
const ITEMS_ARCHIVE_ = 'backup_items_archive_7dec';
function itemsArchiveRun_() {
  const ss = readKind_('person').sheet.getParent();
  if (!tabFind_(ss, [TAB.items])) return 'nothing to do';
  const all = PropertiesService.getScriptProperties().getProperties(), open = itemsMove_().filter(k => !(all['MIGRATED_' + itemsJob_(k)] && all['PROVEN_' + itemsJob_(k)]));
  if (open.length) throw new Error('kinds not yet moved and proven: ' + open.join(', ') + ' - nothing changed');
  if (!tabRename_(ss, TAB.items, ITEMS_ARCHIVE_)) throw new Error('the items tab could not be renamed - nothing changed');
  clearCache();
  return 'the items tab archived whole as ' + ITEMS_ARCHIVE_;
}
function proofItemsArchive_() { const ss = readKind_('person').sheet.getParent(); return tabFind_(ss, [TAB.items]) ? 'the items tab is still there' : ''; }
