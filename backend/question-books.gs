/* @family. — backend/question-books.gs THE QUESTIONS IN MORE THAN ONE BOOK, BY EXAM BOARD (owner, 26 Dec: "split the questions spreadsheet
   into more spreadsheets by exam board"; the one book was 70 MB against storeLimits.bookBytes, and every papers pack was refused). Which book a
   lib_questions row lives in falls out of its id, never chosen by hand: its board (qBoardOf_: the first segment past its one-letter kind marks,
   Q-AQA-…, S-Q-AQA-…, D-P-CBM-…, R-P-OCR-…) looked up in settings.json questionBooks.books, else the home book (LIB_QUESTIONS_ID). A book the
   rule names and nobody has made yet is made the first time a row is written to it (its id a Script Property, never the repository).
   Every reader and writer of lib_questions asks here (libShelves_, libShelfFor_, libWhere_, libEachRow_, qHomeSheet_); nothing else knows
   there are books (tools/checks/question-books.js). The rows already in the home book move to their own by the ledger-move door
   (`?ledger=split`, qSplitBatch_), each moved row served back identical from its new book before its old cells are emptied. because: owner+should.once */
const QB_ = () => SHARED_SETTINGS.questionBooks;
const qIsQuestions_ = def => !!def && def.tab === LIB_FILES.questions.tab;
/* PURE: an id's board ('' when it has none) and the book it belongs in */
function qBoardOf_(id) {
  const s = String(id || '').split('-'); let i = 0;
  while (i < s.length - 1 && s[i].length === 1) i++;
  return i > 0 ? s[i] : '';
}
const qBookOf_ = id => QB_().books[qBoardOf_(id)] || QB_().home;
const qProp_ = key => QB_().prop + String(key).toUpperCase();
/* a book's id: the home book's is LIB_QUESTIONS_ID; another's its own Script Property, made (a new spreadsheet) when `make` and none yet */
function qBookId_(key, make) {
  if (key === QB_().home) return libBookId_();
  const props = scriptProps_();
  let id = props.getProperty(qProp_(key));
  if (id || !make) return id || '';
  id = SpreadsheetApp.create(QB_().name + ' ' + key).getId(); props.setProperty(qProp_(key), id);
  return id;
}
/* every book there is: those the rule names and any made before (a Script Property under the prefix), the home book last */
function qBookKeys_() {
  const pre = QB_().prop, keys = {};
  Object.keys(QB_().books).forEach(b => { keys[QB_().books[b]] = 1; });
  Object.keys(scriptProps_().getProperties()).forEach(p => { if (p.indexOf(pre) === 0) keys[p.slice(pre.length).toLowerCase()] = 1; });
  delete keys[QB_().home];
  return Object.keys(keys).sort().concat([QB_().home]);
}
/* the home book's tab: only the one-off jobs that walk it by row number (the drawings' move, library-figs.gs) and the move itself */
const qHomeSheet_ = () => storeSheetIn_(SpreadsheetApp.openById(libBookId_()), LIB_FILES.questions.tab);
/* EVERY BOOK A FILE'S ROWS ARE IN: [{key, sh}] (a file not split is its one tab) */
function libShelves_(def, ids) {
  if (!qIsQuestions_(def)) { const sh = storeSheet_(def.tab); return sh ? [{ key: '', sh: sh }] : []; }
  /* (asked for some ids alone: only their own books and the home book are opened) */
  const keys = ids ? qBookKeys_().filter(k => k === QB_().home || ids.some(id => qBookOf_(id) === k)) : qBookKeys_();
  return keys.map(k => { const id = qBookId_(k, false); const sh = id ? storeSheetIn_(SpreadsheetApp.openById(id), def.tab) : null; return sh ? { key: k, sh: sh } : null; }).filter(x => x);
}
/* THE BOOK A ROW IS WRITTEN TO: its own, made with its tab when it has none */
function libShelfFor_(def, id, rows) {
  if (!qIsQuestions_(def)) return { key: '', sh: libSheet_(def, rows) };
  const k = qBookOf_(id);
  return { key: k, sh: libSheetIn_(SpreadsheetApp.openById(qBookId_(k, true)), def, rows) };
}
/* WHERE EACH ID IS: { at: {id: {key, row}}, sheets: {key: sh}, shelves }: a row in its own book before a copy left in another (mid-move) */
function libWhere_(def, gen, cache, fresh, ids) {
  const shelves = libTook_('open', () => libShelves_(def, ids)), at = {}, sheets = {};
  shelves.forEach(s => { sheets[s.key] = s.sh;
    const ix = libTook_('index', () => libIndex_(def, s.sh, gen, cache, fresh, s.key));
    Object.keys(ix).forEach(id => { const own = !qIsQuestions_(def) || qBookOf_(id) === s.key; if (!at[id] || (own && !at[id].own)) at[id] = { key: s.key, row: ix[id], own: own }; }); });
  return { at: at, sheets: sheets, shelves: shelves };
}
/* EVERY ROW ONCE, from the book libWhere_ chooses for it: fn(cells, sh, row, key) */
function libEachRow_(def, width, fn) {
  const w = libWhere_(def, '', null, true);
  w.shelves.forEach(s => { const last = s.sh.getLastRow(); if (last < 2) return;
    s.sh.getRange(2, 1, last - 1, width).getValues().forEach((cells, i) => { const id = libCellIn_(cells[0]), x = id && w.at[id];
      if (x && x.key === s.key && x.row === i + 2) fn(cells, s.sh, i + 2, s.key); }); });
}
/* every questions book by name -> id, for the size rule (book-room.gs bookIds_) */
function qBookIds_() {
  const out = {};
  qBookKeys_().forEach(k => { const id = qBookId_(k, false); if (id) out[k === QB_().home ? 'Questions' : 'Questions ' + k] = id; });
  return out;
}

/* THE ROWS ALREADY IN THE HOME BOOK MOVE TO THEIR OWN (`?ledger=split&n=…`, the ledger-move door; the workflow asks again until none is left,
   never a clock). A batch, under the write lock: up to n home rows whose own book is another are kept whole in a backup file (book-room.gs),
   written to their own book (over a copy an earlier batch left there), read back from it and served (figsIn_) identical to the home row read
   again just now; only then are the home cells emptied (never a row deleted: row numbers stay, so a job walking the home book by number, the
   drawings' move, is not shifted). A row that does not serve back stays where it was, named. Counts and ids only, never words. */
function qSplitBatch_(n) {
  const def = LIB_FILES.questions, W = 3 + LIB_PARTS, want = Math.max(1, Math.min(QB_().batch, Number(n) || QB_().batch));
  /* (no import meanwhile: an import plans by row number before it writes) */
  if (!libImportHold_(LIB_DRIVE_.holdMs, 'book split')) return { error: 'busy', busy: true };
  try { return libRowsLocked_(() => {
    const home = qHomeSheet_(), last = home ? home.getLastRow() : 0, ids = last > 1 ? home.getRange(2, 1, last - 1, 1).getValues() : [];
    const todo = []; let left = 0;
    ids.forEach((r, i) => { const id = libCellIn_(r[0]); if (id && qBookOf_(id) !== QB_().home) { left++; if (todo.length < want) todo.push({ id: id, row: i + 2 }); } });
    const out = { moved: 0, left: left, differ: [], books: {} };
    if (!todo.length) return Object.assign(out, { bytes: bookBytes_(libBookId_()) });
    const before = todo.map(t => home.getRange(t.row, 1, 1, W).getValues()[0]);
    backupFile_('question-split', todo.map((t, i) => ({ id: t.id, row: libRowIn_(before[i]).json })));
    const byBook = {};
    todo.forEach((t, i) => { const k = qBookOf_(t.id); (byBook[k] = byBook[k] || []).push({ t: t, cells: before[i] }); });
    Object.keys(byBook).forEach(k => {
      const sh = libShelfFor_(def, byBook[k][0].t.id, 0).sh, ix = libIndex_(def, sh, '', null, true, k); let foot = Math.max(1, sh.getLastRow());
      byBook[k].forEach(x => { x.at = ix[x.t.id] || ++foot; });
      if (sh.getMaxRows() < foot) sh.insertRowsAfter(sh.getMaxRows(), foot - sh.getMaxRows());
      byBook[k].forEach(x => { const c = x.cells.slice(0, W), f = sh.getRange(x.at, 1, 1, W); f.setNumberFormats([c.map(v => (typeof v === 'string' && v !== '' ? '@' : 'General'))]); f.setValues([c]); });
      SpreadsheetApp.flush();
      byBook[k].forEach(x => {
        const got = libRowIn_(sh.getRange(x.at, 1, 1, W).getValues()[0]), now = libRowIn_(home.getRange(x.t.row, 1, 1, W).getValues()[0]);
        if (qSplitSame_(got, now)) { home.getRange(x.t.row, 1, 1, W).setValues([new Array(W).fill('')]); out.moved++; out.books[k] = (out.books[k] || 0) + 1; }
        else out.differ.push(x.t.id);
      });
    });
    SpreadsheetApp.flush(); libGenBump_();
    out.left = left - out.moved;
    return Object.assign(out, { bytes: bookBytes_(libBookId_()) });
  }); } finally { libImportLetGo_(); }
}
/* PURE: a moved row serves back as the row it left (the same id, the same sum, the same words as the site serves them) */
const qSplitSame_ = (got, was) => !!got.id && got.id === was.id && got.sum === was.sum && libSum_(got.json) === got.sum && figsIn_(got.json) === figsIn_(was.json);
