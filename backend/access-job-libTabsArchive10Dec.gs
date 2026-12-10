/* THE OLD LIBRARY TABS ARCHIVED (owner, 10 Dec; after step 3a): lib_content, lib_practicals and lib_inserts hold nothing any code reads, since
   content-things-10dec, practicals-things-10dec and inserts-things-9dec wrote every row into things and were proven live. Once all three are
   proven, each tab is renamed, whole and untouched, backup_<tab>_10dec, so it expires as every job's backup does (setup.gs backupsExpire_).
   A move not yet proven stops it with nothing changed; a tab already gone is passed by. No schema line names them, so setup never makes them
   again. Proven on a book() by tools/checks/lib-tabs-archive.js. because: should.once+should.safe */
const LIB_TABS_ARCHIVE_ = { lib_content: 'content-things-10dec', lib_practicals: 'practicals-things-10dec', lib_inserts: 'inserts-things-9dec' };
const libTabArchiveName_ = tab => 'backup_' + tab + '_10dec';
function libTabsArchiveRun_() {
  const ss = readKind_('person').sheet.getParent(), tabs = Object.keys(LIB_TABS_ARCHIVE_).filter(t => tabFind_(ss, [t]));
  if (!tabs.length) return 'nothing to do';
  const all = PropertiesService.getScriptProperties().getProperties(), open = tabs.map(t => LIB_TABS_ARCHIVE_[t]).filter(id => !(all['MIGRATED_' + id] && all['PROVEN_' + id]));
  if (open.length) throw new Error('moves not yet proven: ' + open.join(', ') + ' - nothing changed');
  const clash = tabs.filter(t => tabFind_(ss, [libTabArchiveName_(t)]));
  if (clash.length) throw new Error('an archive tab is already there for ' + clash.join(', ') + ' - nothing changed');
  tabs.forEach(t => { if (!tabRename_(ss, t, libTabArchiveName_(t))) throw new Error(t + ' could not be renamed'); });
  clearCache();
  return tabs.length + ' old library tab(s) archived whole: ' + tabs.map(libTabArchiveName_).join(', ');
}
function proofLibTabsArchive_() {
  const ss = readKind_('person').sheet.getParent(), left = Object.keys(LIB_TABS_ARCHIVE_).filter(t => tabFind_(ss, [t]));
  return left.length ? left.join(', ') + ' still there' : '';
}
