/* @family. — backend/ledger-move.gs THE LEDGER MOVED TO A FRESH BOOK, NOTHING LOST (22 Dec: the Ledger grew too large to edit, "This document is
   too large to continue editing"; even a small tab could not be deleted, so nothing could be freed inside it). Its every tab is read (reads
   still work) and written to a new spreadsheet, a batch of rows a run in its own trigger, each batch read back: the cells as they were, with
   their number formats, except lib_questions' pictures, which go once to the Figures book (backend/library-figs.gs) and leave a reference, a row
   so written only when it serves back byte for byte as it was. The old Ledger is never written: it stays whole, the way back. The machine
   door's two backup tabs are made empty (their rows are in the old book). Asked with the CI key (`?ledger=move&key=…`), followed
   (`?ledger=status`, counts only), and switched only when the copy is done and checked, with the new book's id's last characters as its
   confirmation (`?ledger=switch&key=…&confirm=…`): LEDGER_ID becomes the new book, LEDGER_ID_OLD keeps the old, so setting it back undoes it.
   The ids live in Script Properties only. tools/checks/ledger-move.js. because: owner+should.safe */
const LM_ = { fn: 'ledgerMoveStep', rows: 200, libRows: 60, ms: 270000, afterMs: 60000, confirm: 6, empty: ['backup_machine_rows', 'backup_machine_answers'] };
/* PHASE 2 (22 Dec): lib_questions alone, from the book it is read from into a questions book of its own, its pictures to the Figures book;
   its own state, beside phase 1's */
const LM_PHASE_ = { 1: { prop: 'LEDGER_MOVE', name: '@family. Ledger' }, 2: { prop: 'LEDGER_MOVE_2', get name() { return SHARED_SETTINGS.questionBooks.name; } } };
const lmPhase_ = p => (S(p) === '2' ? 2 : 1);
function lmState_(ph) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(LM_PHASE_[ph || 1].prop) || 'null'); } catch (err) { return null; } }
function lmSave_(st) { PropertiesService.getScriptProperties().setProperty(LM_PHASE_[st.phase === 2 ? 2 : 1].prop, JSON.stringify(st)); }
function lmKeyOk_(key) {
  const want = typeof CI_KEY_HASH === 'string' ? CI_KEY_HASH : '';
  const got = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(key || ''), Utilities.Charset.UTF_8).map(b => ('0' + (b & PUSH_.byte).toString(TEXT_.hex)).slice(-2)).join('');
  return !!want && got === want;
}
function lmBook_() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === LM_.fn).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(LM_.fn).timeBased().after(LM_.afterMs).create();
}
/* what anyone may see: where the copy is, never an id */
function lmStatus_(st) {
  if (!st) return { move: 'not started' };
  return { move: st.done ? (st.switched ? 'switched' : 'copied and checked') : 'copying', phase: st.phase || 2, write: st.write || '', counts: st.counts || {}, tab: st.tabs[st.tab] || '', tabOf: st.tab + 1 + ' of ' + st.tabs.length, row: st.row, rows: st.copied, pictures: st.figRows, inline: st.inline, error: st.error || '' };
}
/* when a book was last written (Drive's own time); 0 when unknown, so an unreadable time never blocks */
function lmSrcAt_(id) { try { return DriveApp.getFileById(id).getLastUpdated().getTime(); } catch (err) { return 0; } }
/* the door (doget.gs): move, status, switch */
function ledgerMoveDoor_(p) {
  const what = S(p.ledger), ph = lmPhase_(p.phase), st = lmState_(ph);
  if (what === 'status') return lmStatus_(st);
  if (!lmKeyOk_(p.key)) return { error: 'refused' };
  if (what === 'move') {
    if (st && st.switched) return lmStatus_(st);
    if (st && st.done && lmSrcAt_(st.oldId) > Date.parse(st.at)) {   /* written to since: copied again, over the same new book */
      Object.assign(st, { tab: 0, row: 1, copied: 0, figRows: 0, inline: 0, done: false, write: '', counts: {}, error: '', at: new Date().toISOString() }); lmSave_(st); }
    if (!st && ph === 2) { const old = SpreadsheetApp.openById(libBookId_());
      lmSave_({ oldId: old.getId(), newId: '', tabs: [LIB_FILES.questions.tab], phase: 2, tab: 0, row: 1, copied: 0, figRows: 0, inline: 0, done: false, at: new Date().toISOString() }); }
    if (!st && ph === 1) { const old = SpreadsheetApp.openById(ledgerId_());
      /* PHASE 1 (owner, 22 Dec: his tasks saving first): every tab but lib_questions and the backups, which stay in the old book (lib_questions
         read there, read-only, through LIB_QUESTIONS_ID, until phase 2 gives it a book of its own) */
      const tabs = old.getSheets().map(sh => sh.getName()).filter(n => n !== LIB_FILES.questions.tab && !/^backup_/.test(n));
      lmSave_({ oldId: old.getId(), newId: '', tabs: tabs, phase: 1, tab: 0, row: 1, copied: 0, figRows: 0, inline: 0, done: false, at: new Date().toISOString() }); }
    lmBook_(); return lmStatus_(lmState_(ph));
  }
  if (what === 'switch') {
    if (!st || !st.done || !st.newId) return { error: 'the copy is not done and checked' };
    if (S(p.confirm) !== st.newId.slice(-LM_.confirm)) return { error: 'confirm with the new book\'s last ' + LM_.confirm + ' characters' };
    /* NO WRITE LEFT BEHIND (23 Dec: papers imported into the old book after the copy, and the switch left them there): a source written to since
       the copy began is refused; `move` then copies it again */
    if (lmSrcAt_(st.oldId) > Date.parse(st.at)) return { error: 'the old book changed after the copy began: run move again, then compare' };
    const props = PropertiesService.getScriptProperties();
    if (st.phase === 2) { props.setProperty('LIB_QUESTIONS_ID_OLD', st.oldId); props.setProperty('LIB_QUESTIONS_ID', st.newId); }
    else { props.setProperty('LEDGER_ID_OLD', st.oldId); if (st.phase === 1) props.setProperty('LIB_QUESTIONS_ID', st.oldId); props.setProperty('LEDGER_ID', st.newId); LEDGER_ID_CACHE_ = ''; }
    st.switched = new Date().toISOString(); lmSave_(st); return lmStatus_(st);
  }
  /* AN INDEPENDENT CHECK BEFORE A SWITCH (`?ledger=compare&phase=2&from=…&n=…`): rows [from, from+n) of lib_questions read from both books, the new
     one's words served as the site serves them (figsIn_), compared byte for byte with the old one's; counts and the ids that differ, never words */
  if (what === 'compare') {
    if (!st || !st.done || !st.newId) return { error: 'the copy is not done and checked' };
    const tab = LIB_FILES.questions.tab, a = SpreadsheetApp.openById(st.oldId).getSheets().find(sh => sh.getName() === tab), b = SpreadsheetApp.openById(st.newId).getSheets().find(sh => sh.getName() === tab);
    const from = Math.max(2, Number(p.from) || 2), last = a.getLastRow(), n = Math.max(0, Math.min(Number(p.n) || LM_.rows, last - from + 1)), out = { from: from, n: n, same: 0, figs: 0, differ: [] };
    if (!n || b.getLastRow() !== last) return Object.assign(out, { error: n ? 'the books hold different row counts' : 'nothing to compare' });
    const A = a.getRange(from, 1, n, 3 + LIB_PARTS).getValues(), B = b.getRange(from, 1, n, 3 + LIB_PARTS).getValues();
    A.forEach((c, i) => { const x = libRowIn_(c), y = libRowIn_(B[i]); if (figsRefs_(y.json).length) out.figs++;
      if (x.id === y.id && figsIn_(y.json) === x.json) out.same++; else if (out.differ.length < LM_.rows) out.differ.push(x.id || 'row ' + (from + i)); });
    return out;
  }
  /* BY ID, AFTER A SWITCH (24 Dec: papers written to the old questions book after its copy were left there): `?ledger=byid&from=…&n=…` reads the
     ids and sums of both books (LIB_QUESTIONS_ID_OLD, only read, and LIB_QUESTIONS_ID); an id the new book lacks is missing; an id whose sum
     differs has rows [from, from+n) of that list read whole from both and compared as the site serves them. Ids and counts, never words */
  if (what === 'byid') {
    const props = PropertiesService.getScriptProperties(), oldId = props.getProperty('LIB_QUESTIONS_ID_OLD'), newId = props.getProperty('LIB_QUESTIONS_ID');
    if (!oldId || !newId || oldId === newId) return { error: 'no old questions book beside the new one' };
    const tab = LIB_FILES.questions.tab, sheetOf = id => SpreadsheetApp.openById(id).getSheets().find(sh => sh.getName() === tab);
    const sa = sheetOf(oldId), sb = sheetOf(newId), heads = sh => (sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues());
    const HA = heads(sa), HB = heads(sb), inB = new Map(); HB.forEach((c, i) => inB.set(libCellIn_(c[0]), { row: i + 2, sum: libCellIn_(c[1]) }));
    const inA = new Map(); HA.forEach((c, i) => { const id = libCellIn_(c[0]); if (id) inA.set(id, { row: i + 2, sum: libCellIn_(c[1]) }); });
    const missing = [], maybe = [];
    inA.forEach((x, id) => { const y = inB.get(id); if (!y) missing.push(id); else if (y.sum !== x.sum) maybe.push([id, x.row, y.row]); });
    const from = Math.max(0, Number(p.from) || 0), n = Math.max(0, Math.min(Number(p.n) || LM_.rows, maybe.length - from)), differ = []; let same = 0;
    /* (each book's rows read as one block where they lie together, as a copy leaves them; else one by one) */
    const part = maybe.slice(from, from + n), block = (sh, k) => { const rs = part.map(x => x[k]), lo = Math.min.apply(null, rs), hi = Math.max.apply(null, rs);
      if (hi - lo < LM_.rows * LIB_PARTS) { const V = sh.getRange(lo, 1, hi - lo + 1, 3 + LIB_PARTS).getValues(); return rs.map(r => V[r - lo]); }
      return rs.map(r => sh.getRange(r, 1, 1, 3 + LIB_PARTS).getValues()[0]); };
    const VA = n ? block(sa, 1) : [], VB = n ? block(sb, 2) : [];
    part.forEach(([id], i) => { const x = libRowIn_(VA[i]), y = libRowIn_(VB[i]); if (figsIn_(y.json) === x.json) same++; else differ.push(id); });
    return { old: inA.size, new: inB.size, missing: missing, sumsDiffer: maybe.length, from: from, n: n, same: same, differ: differ };
  }
  /* WHAT FILLS THE QUESTIONS BOOK (`?ledger=sizes`, 26 Dec: 70 MB, every papers pack refused): each tab's grid and characters, and in
     lib_questions the rows, distinct ids, repeated ids, inactive and empty rows, and characters by id prefix (board) — counts only, never words */
  if (what === 'sizes') {
    const ss = SpreadsheetApp.openById(libBookId_()), out = { bytes: bookBytes_(ss.getId()), tabs: [] };
    ss.getSheets().forEach(sh => { const r = sh.getLastRow(), c = sh.getLastColumn(), t = { name: sh.getName(), maxRows: sh.getMaxRows(), maxCols: sh.getMaxColumns(), rows: r, cols: c, chars: 0 };
      if (r > 0 && c > 0 && sh.getName() === LIB_FILES.questions.tab) { const V = sh.getRange(1, 1, r, c).getValues(), seen = new Map(), by = {};
        let dup = 0, dupChars = 0, inactive = 0, inactiveChars = 0, blank = 0, wideCells = 0;
        V.forEach((cells, i) => { if (!i) return; let n = 0; cells.forEach((v, j) => { const k = String(v).length; n += k; if (j >= 3 + LIB_PARTS && k) wideCells++; }); t.chars += n;
          const x = libRowIn_(cells); if (!x.id) { blank++; return; }
          if (seen.has(x.id)) { dup++; dupChars += n; } else seen.set(x.id, 1);
          if (/"active"\s*:\s*"?(?:False|false)"?/.test(x.json)) { inactive++; inactiveChars += n; }
          const pre = x.id.split('-').slice(0, 3).join('-'); by[pre] = (by[pre] || 0) + n; });
        Object.assign(t, { ids: seen.size, dup: dup, dupChars: dupChars, inactive: inactive, inactiveChars: inactiveChars, blank: blank, cellsPastParts: wideCells,
          top: Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, LM_.confirm * LM_.confirm).map(k => k + ' ' + by[k]) }); }

      out.tabs.push(t); });
    return out;
  }
  if (what === 'svgout') return svgOutBatch_(p.n);
  /* THE QUESTIONS SPLIT BY BOARD (backend/question-books.gs): a batch of home rows to their own books; `books`: every questions book's bytes */
  if (what === 'split') return qSplitBatch_(p.n);
  if (what === 'books') { const ids = qBookIds_(), out = { cap: SHARED_SETTINGS.storeLimits.bookBytes }; Object.keys(ids).forEach(k => { out[k] = bookBytes_(ids[k]); }); return out; }
  return { error: 'ledger=move|status|switch|compare|byid|sizes|svgout|split|books' };
}
/* ONE RUN: rows copied until its time is spent, then the next run booked; the old book only read */
function ledgerMoveStep() {
  requestFresh_();
  const s2 = lmState_(2), st = s2 && !s2.done ? s2 : lmState_(1); if (!st || st.done) return;
  const t0 = Date.now(); st.error = '';
  try {
    const old = SpreadsheetApp.openById(st.oldId);
    let nu = st.newId ? SpreadsheetApp.openById(st.newId) : null;
    if (!nu) { nu = SpreadsheetApp.create(LM_PHASE_[st.phase === 2 ? 2 : 1].name + ' ' + Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd')); st.newId = nu.getId(); lmSave_(st); }
    while (st.tab < st.tabs.length && Date.now() - t0 < LM_.ms) {
      const name = st.tabs[st.tab], src = old.getSheets().find(sh => sh.getName() === name);
      let dst = nu.getSheets().find(sh => sh.getName() === name);
      if (!dst) { dst = nu.insertSheet(name); const blank = nu.getSheets().find(sh => sh.getName() !== name && st.tabs.indexOf(sh.getName()) === -1); if (blank) nu.deleteSheet(blank); }
      const w = Math.max(1, src ? src.getLastColumn() : 1), last = src ? src.getLastRow() : 0, stop = LM_.empty.indexOf(name) !== -1 ? Math.min(last, 1) : last;
      if (dst.getMaxColumns() < w) dst.insertColumnsAfter(dst.getMaxColumns(), w - dst.getMaxColumns());
      if (st.row === 1 && src) dst.setFrozenRows(src.getFrozenRows());
      while (st.row <= stop && Date.now() - t0 < LM_.ms) {
        const n = Math.min(name === LIB_FILES.questions.tab ? LM_.libRows : LM_.rows, stop - st.row + 1), g = src.getRange(st.row, 1, n, w), vals = g.getValues(), fmts = g.getNumberFormats();
        if (name === LIB_FILES.questions.tab) { const rs = vals.map((cells, i) => (st.row + i === 1 ? null : libRowIn_(cells))), outs = figsOutMany_(rs.map(r => (r ? r.json : '')));
          vals.forEach((cells, i) => { if (!rs[i]) return; const out = lmLibRow_(cells, rs[i], outs[i]); if (out.moved) st.figRows++; if (out.inline) st.inline++; }); }
        if (dst.getMaxRows() < st.row + n - 1) dst.insertRowsAfter(dst.getMaxRows(), st.row + n - 1 - dst.getMaxRows());
        /* (a text cell is written as text: "=2" or "1/2" in a note stays the words it was, never a formula or a date made of it) */
        vals.forEach((r, i) => r.forEach((v, j) => { if (typeof v === 'string' && v !== '') fmts[i][j] = '@'; }));
        const d = dst.getRange(st.row, 1, n, w); d.setNumberFormats(fmts); d.setValues(vals); SpreadsheetApp.flush();
        if (JSON.stringify(lmPlain_(d.getValues())) !== JSON.stringify(lmPlain_(vals))) throw new Error(name + ' rows ' + st.row + '–' + (st.row + n - 1) + ' did not read back');
        st.row += n; st.copied += n; lmSave_(st);
      }
      if (st.row > stop) { if (dst.getLastRow() !== stop) throw new Error(name + ' holds ' + dst.getLastRow() + ' rows, not ' + stop); (st.counts = st.counts || {})[name] = stop + ' of ' + last; st.tab++; st.row = 1; lmSave_(st); }
    }
    if (st.tab >= st.tabs.length) {
      /* A WRITE PROVEN on the new book before anyone switches to it: a test row written, read back, and taken out */
      const t = nu.getSheets().find(sh => sh.getName() === st.tabs[0]), r = t.getLastRow() + 1, mark = 'ledger-move write test ' + Date.now();
      t.getRange(r, 1).setValue(mark); SpreadsheetApp.flush(); const ok = t.getRange(r, 1).getValue() === mark; t.deleteRow(r); SpreadsheetApp.flush();
      if (!ok || t.getLastRow() !== r - 1) throw new Error('a test write on the new book did not read back');
      st.write = 'proven'; st.done = new Date().toISOString(); lmSave_(st); return; }
  } catch (err) { st.error = S(err && err.message || err).slice(0, NOTE_MAX); lmSave_(st); }
  lmBook_();
}
/* a date as its time, so two reads compare */
const lmPlain_ = rows => rows.map(r => r.map(v => (v instanceof Date ? v.getTime() : v)));
/* A LIB_QUESTIONS ROW IN PLACE: its pictures to the Figures book, kept as it was unless it serves back exactly */
function lmLibRow_(cells, have, json) {
  if (!have.id || have.json.indexOf('data:image/') === -1) return {};
  if (json === have.json) return { inline: true };
  if (figsIn_(json) !== have.json) return { inline: true };
  let row; try { row = libRowOut_({ id: have.id, json: json, sum: libSum_(json) }); } catch (err) { return { inline: true }; }
  for (let i = 0; i < row.length; i++) cells[i] = row[i];
  for (let i = row.length; i < 3 + LIB_PARTS && i < cells.length; i++) cells[i] = '';
  return { moved: true };
}
