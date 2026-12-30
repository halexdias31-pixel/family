/* @family. — backend/book-room.gs NO BOOK GROWS WITHOUT BOUND (23 Dec: the new Ledger grew 40 MB in a day, every papers pack backing up each
   lib_questions row it replaced, whole, into the Ledger's backup_machine_rows; the old Ledger had locked the same way, "The document cannot be
   modified. Perhaps it has grown too large?", and the Figures book refused writes at 95 MB). Three rules, each kept here:
   - bulk backups are Drive files, never Ledger rows (backupFile_): one JSON file a write, read back before anything is replaced, files older
     than safety.backupKeepDays trashed by the next write of their kind;
   - pictures are Drive files, one a figure by its hash (backend/library-figs.gs figsFileOut_), never cell text in one book;
   - a book is measured (its Drive size) before a bulk write, and the write is refused while the book is over storeLimits.bookBytes, so no book
     reaches Google's limit (bookRoom_); the nightly copy reports every book's size. because: should.safe+should.once */
const BOOK_ROOM_ = { folderProp: 'ROW_BACKUP_FOLDER_ID', folderName: '@family. Row backups', cacheS: 600 };

/* A BOOK'S SIZE IN BYTES, as Drive reports it (cached a few minutes: one read a pack, not one a row); -1 when it cannot be read */
function bookBytes_(id) {
  if (!id) return -1;
  const cache = CacheService.getScriptCache(), key = 'bb:' + id, hit = cache.get(key);
  if (hit != null) return Number(hit);
  let n = -1;
  try {
    const res = urlFetch_(DRIVE_FILES_API + '/' + encodeURIComponent(id) + '?fields=size', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    n = Number(JSON.parse(res.getContentText()).size) || 0;
  } catch (err) { n = -1; }
  if (n >= 0) cache.put(key, String(n), BOOK_ROOM_.cacheS);
  return n;
}
/* '' when every book named has room, else why not (a book whose size cannot be read is let through: Google's own refusal still stands) */
function bookRoom_(books) { return typeof libTook_ === 'function' ? libTook_('room', () => bookRoom_Of_(books)) : bookRoom_Of_(books); }
function bookRoom_Of_(books) {
  const cap = SHARED_SETTINGS.storeLimits.bookBytes;
  for (const name of Object.keys(books)) {
    const n = bookBytes_(books[name]);
    if (n > cap) return 'the ' + name + ' book is ' + n + ' bytes, over the ' + cap + ' it may grow to (storeLimits.bookBytes) - nothing written';
  }
  return '';
}
/* every book the backend writes, by name -> id (ids from Script Properties, never the repository) */
function bookIds_() {
  const p = scriptProps_(), out = { Ledger: ledgerId_() };
  const f = p.getProperty(FIGS_.prop);
  /* (every questions book, by board: backend/question-books.gs) */
  const qs = qBookIds_(); Object.keys(qs).forEach(k => { if (qs[k] !== out.Ledger) out[k] = qs[k]; });
  if (f) out.Figures = f;
  return out;
}
/* every book's size, for the nightly report, as a share of what it may grow to: "Ledger 69%, Questions 64%, ..." */
function bookSizes_() {
  const ids = bookIds_(), cap = SHARED_SETTINGS.storeLimits.bookBytes;
  return Object.keys(ids).map(k => { const n = bookBytes_(ids[k]); return k + ' ' + (n < 0 ? '?' : Math.round(n / cap * 100) + '%'); }).join(', ');
}

/* THE ROW BACKUPS' FOLDER, made once (its id a Script Property) */
function bookBackupFolder_() {
  const props = scriptProps_(); let folder = null;
  try { folder = DriveApp.getFolderById(S(props.getProperty(BOOK_ROOM_.folderProp))); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; }
  if (!folder) { folder = DriveApp.createFolder(BOOK_ROOM_.folderName); props.setProperty(BOOK_ROOM_.folderProp, folder.getId()); }
  return folder;
}
/* PURE: a backup file's name, "<kind> <ISO time>.json", and the time read back from one (NaN for any other name) */
const bookBackupName_ = (kind, when) => kind + ' ' + when + '.json';
function bookBackupWhen_(kind, name) {
  const m = String(name).match(/^(.+) (\d{4}-\d{2}-\d{2}T[\d:.]+Z)\.json$/);
  return m && m[1] === kind ? new Date(m[2]).getTime() : NaN;
}
/* ROWS KEPT AS ONE DRIVE FILE (kind: e.g. 'machine-rows'; rows: any JSON), read back whole before it counts; throws if it does not read back.
   Files of the same kind older than safety.backupKeepDays go to the bin first. */
function backupFile_(kind, rows) {
  const folder = bookBackupFolder_(), cut = Date.now() - SHARED_SETTINGS.safety.backupKeepDays * DAY_MS_, it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(), t = bookBackupWhen_(kind, f.getName()); if (t < cut) f.setTrashed(true); }
  const text = JSON.stringify(rows), file = folder.createFile(bookBackupName_(kind, new Date().toISOString()), text, 'application/json');
  if (DriveApp.getFileById(file.getId()).getBlob().getDataAsString() !== text) throw new Error('the backup did not read back');
  return file.getId();
}
