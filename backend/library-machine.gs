/* @family. — backend/library-machine.gs THE MACHINE'S PAST PAPERS INTO THE LEDGER (L11, owner 30 Nov: nothing waits on a person).
   The papers workflow (.github/workflows/papers.yml) reads each public paper and its mark scheme (tools/gen.js, shape paper-pdfs, --words) and posts
   the words of every paper that came through whole here. This door takes only that: question words (html, answer) under ids the Ledger
   already holds, and a new paper's cards (`card`: the public card as JSON text, minted by the parser) under ids the pack vouches for in
   `cards.questions`. THE LEDGER IS THE MINTED CARDS' SOURCE (said once, here): `?cards=machine` (libMachineCards_) serves them, and the
   deploy and the papers run read them from it into the build (tools/machine-cards.js). Nothing else, and only from a caller holding the CI
   key. The key is never stored: the deploy writes only its hash (CI_KEY_HASH, backend/ci-key.gs, made from the deploy's own credentials and
   never committed), so it changes whenever those do. The rows then go in through the one importer (libImport_: checked, written, read
   back, all or nothing), which replaces the hand-made words; `accept` and every detail not sent are kept. */
function postLibImportMachine_(body) {
  return jsonTry_(() => {
    const want = typeof CI_KEY_HASH === 'string' ? CI_KEY_HASH : '';
    if (!want) return { error: text_('msg-no-ci-key-deployed') };
    const got = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(body.ciKey || ''), Utilities.Charset.UTF_8)
      .map(b => ('0' + (b & PUSH_.byte).toString(TEXT_.hex)).slice(-2)).join('');
    if (got !== want) return { error: 'refused' };
    const pack = body.pack || {}, files = pack.files || {}, rows = files.questions || [];
    const vouch = pack.cards ? pack.cards.questions : [], carded = {};
    rows.forEach(r => { if (r && r.card != null) carded[String(r.id)] = 1; });
    const cardsOk = (!pack.cards || (Object.keys(pack.cards).join() === 'questions' && Array.isArray(vouch))) &&
      (vouch || []).every(c => c && Object.keys(c).join() === 'id' && carded[String(c.id)]) &&
      Object.keys(carded).every(id => (vouch || []).some(c => String(c.id) === id));
    if (!cardsOk) return { error: text_('msg-cards-vouch-for-exactly-the-ids') };
    /* a pack as many rows as the parser writes; its size is bounded by what one Apps Script request carries, not by a count of ours (owner, 2 Dec). because: world:standards */
    /* A READING PAPER'S BOOKLET, in a pack of its own (`inserts`: the booklet's text under the id of its card in data/inserts.json) */
    const ins = files.inserts || [], keys = Object.keys(files).filter(k => k !== 'inserts');
    const only = (!keys.length || keys.join() === 'questions') && rows.length + ins.length > 0 && Array.isArray(ins) && ins.every(libMachineInsertOk_) &&
      rows.every(r => r && Object.keys(r).every(k => k === 'id' || k === 'html' || k === 'answer' || k === 'accept' || k === 'card') && libMachineRowOk_(r));
    if (!only) return { error: text_('msg-this-door-takes-question-words-id') };
    /* a booklet whose card the site has not got is left out and named, never the whole pack refused over it (owner, 8 Dec) */
    const known = ins.length ? libPublicIds_(LIB_FILES.inserts, {}) : {}, skipped = ins.filter(r => !known[String(r.id)]).map(r => String(r.id));
    const insIn = ins.filter(r => known[String(r.id)]);
    if (!rows.length && !insIn.length) return { counts: {}, skipped: skipped };
    /* NEVER A WORSE RE-READ (owner, 21 Dec): a row whose new words would be withheld (js/shared-lost.js lostTokens_: a placeholder, a lost glyph,
       flattened maths, several questions in one) where the held words are not keeps the held words; it is named in `kept`, never written */
    const worse = libMachineWorse_(rows); if (worse.length) { const w = {}; worse.forEach(id => { w[id] = 1; }); for (let i = rows.length - 1; i >= 0; i--) if (w[String(rows[i].id)] && rows[i].card == null) rows.splice(i, 1); }
    if (!rows.length && !insIn.length) return { counts: {}, skipped: skipped, kept: worse };
    /* EVERY HELD ROW THIS PACK REPLACES IS KEPT WHOLE FIRST (owner, 13 Dec: back up before re-deriving marks); a backup that fails stops the pack */
    const saved = rows.length ? libMachineBackup_(rows) : { kept: 0 };
    if (saved.error) return { error: saved.error };
    const dropped = rows.length ? libMachineDrops_(rows) : { kept: 0 };
    if (dropped.error) return { error: dropped.error };
    const take = {}; if (rows.length) take.questions = rows; if (insIn.length) take.inserts = insIn;
    /* the note kept short in the log. because: should.now (the log needs no more) */
    const out = libImport_({ version: 1, note: text_('msg-machine-papers', { v1: String(pack.note || '').slice(0, NOTE_MAX) }), files: take, cards: { questions: vouch || [] } }, null);
    if (skipped.length && out && typeof out === 'object' && !out.error) out.skipped = skipped;
    if (out && typeof out === 'object' && !out.error && dropped.kept) out.dropped = dropped.kept;
    if (out && typeof out === 'object' && !out.error && worse.length) out.kept = worse;
    return out;
  });
}

/* the ids of a pack's rows whose new words are withheld where the held words were not (the same tokens the deploy reads, `?cards=has`) */
function libMachineWorse_(rows) {
  const def = LIB_FILES.questions, sh = tabSheet_(def.tab), at = sh ? libIndex_(def, sh, '', null) : {}, bad = w => lostIds_([{ row_id: 'w', paper_id: '', question: '' }], { w: lostTokens_(w).join(' ') }).length; /* the deploy's own withholding rule, on these words alone */
  return rows.filter(r => { const row = r && typeof r.html === 'string' && at[String(r.id)]; if (!row) return false;
    let held = {}; try { held = JSON.parse(libRowIn_(sh.getRange(row, 1, 1, 3 + LIB_PARTS).getValues()[0]).json) || {}; } catch (err) { return false; }
    return typeof held.html === 'string' && bad({ html: r.html }) > bad({ html: held.html }); }).map(r => String(r.id));
}

/* A HELD ANSWER DROPPED ONLY WHERE IT IS NO KEY (owner, 9 Dec: AQA 8525's whole scheme pages stayed as keys): a row sent with `answer: null`
   (its cell read, no sure key: tools/gen/paper-pdfs.js rowOf) drops the answer it holds only where that answer is not firm (js/shared-marking.js
   markKeyFirm_: a scheme page, never a short key a person or an older read gave); a firm one, or none, is kept as it is (the null taken off).
   Each answer dropped is kept whole in the backup tab first (id, when, the answer in pieces) and read back; if that fails nothing is dropped. */
/* The two backup tabs' headers. § */
const LIB_MACHINE_ = { answerHeads: ['id', 'when', 'answer'], rowHeads: ['id', 'when', 'row'] };
/* A BACKUP TAB WRITTEN BY ITS NAME, looked up afresh (22 Dec: a tab deleted while a pack was read left its handle pointing at nothing, "Sheet
   1654258354 not found", and the pack was refused): write(sheet) runs on the tab as it is now, and once more, on the tab found or made again by
   name from a fresh open of the Ledger, if the first sheet was gone */
function libMachineTab_(name, head, write) {
  try { return write(libMachineTrim_(tabSheet_(name, head))); } catch (err) {
    if (!/sheet\b.*\bnot found/i.test(S(err && err.message || err))) throw err;
    return write(libMachineTrim_(tabSheetFresh_(name, head))); }
}
/* ITS OLD ROWS GO BY THEMSELVES (22 Dec: kept live, the backups would grow the Ledger without end; "The document cannot be modified. Perhaps it
   has grown too large?"): a row older than safety.backupKeepDays (its `when`, column 2, rows in the order written) is deleted before more are
   written, so a backup lasts as long as every other backup and no longer */
function libMachineTrim_(sh) {
  const last = sh.getLastRow(); if (last < 2) return sh;
  const cut = Date.now() - SHARED_SETTINGS.safety.backupKeepDays * DAY_MS_, when = sh.getRange(2, 2, last - 1, 1).getValues();
  let n = 0; while (n < when.length && new Date(when[n][0]).getTime() < cut) n++;
  if (n) sh.deleteRows(2, n);
  return sh;
}
const LIB_MACHINE_BACKUP = 'backup_machine_answers', LIB_MACHINE_PIECE = () => SHARED_SETTINGS.storeLimits.libCell; /* a cell's JSON cut, as the library's; read when written */
function libMachineDrops_(rows) {
  const clears = rows.filter(r => r && r.answer === null); if (!clears.length) return { kept: 0 };
  const def = LIB_FILES.questions, sh = tabSheet_(def.tab), at = sh ? libIndex_(def, sh, '', null) : {}, when = new Date().toISOString(), out = [];
  clears.forEach(r => { const row = at[String(r.id)]; let held = {};
    if (row) { try { held = JSON.parse(libRowIn_(sh.getRange(row, 1, 1, 3 + LIB_PARTS).getValues()[0]).json) || {}; } catch (err) { held = { answer: 'unreadable' }; } }
    const a = held.answer == null ? '' : String(held.answer);
    if (!a.trim() || markKeyFirm_(a, held.accept)) { delete r.answer; return; }
    const cells = [String(r.id), when]; for (let i = 0; i < a.length; i += LIB_MACHINE_PIECE()) cells.push(a.slice(i, i + LIB_MACHINE_PIECE())); out.push({ r: r, cells: cells }); });
  if (!out.length) return { kept: 0 };
  try {
    const width = Math.max.apply(null, out.map(o => o.cells.length)), vals = out.map(o => o.cells.concat(new Array(width - o.cells.length).fill('')));
    libMachineTab_(LIB_MACHINE_BACKUP, LIB_MACHINE_.answerHeads, bk => { const from = bk.getLastRow() + 1;
      if (bk.getMaxColumns() < width) bk.insertColumnsAfter(bk.getMaxColumns(), width - bk.getMaxColumns());
      bk.getRange(from, 1, vals.length, width).setValues(vals); SpreadsheetApp.flush();
      const back = bk.getRange(from, 1, vals.length, width).getValues();
      if (back.some((row, i) => row.map(String).join('') !== vals[i].join(''))) throw new Error('the backup did not read back'); });
  } catch (err) { out.forEach(o => { delete o.r.answer; }); return { kept: 0, error: 'no answer dropped: ' + S(err && err.message || err).slice(0, NOTE_MAX) }; }
  return { kept: out.length };
}

/* THE HELD ROWS A PACK REPLACES, KEPT WHOLE (id, when, the row's stored text in pieces) in their own backup tab and read back before
   anything is written; nothing held, nothing kept. */
const LIB_MACHINE_ROWS_BACKUP = 'backup_machine_rows';
function libMachineBackup_(rows) {
  const def = LIB_FILES.questions, sh = tabSheet_(def.tab), at = sh ? libIndex_(def, sh, '', null) : {}, when = new Date().toISOString(), out = [];
  rows.forEach(r => { const row = r && at[String(r.id)]; if (!row) return;
    const j = String(libRowIn_(sh.getRange(row, 1, 1, 3 + LIB_PARTS).getValues()[0]).json || ''), cells = [String(r.id), when];
    for (let i = 0; i < j.length; i += LIB_MACHINE_PIECE()) cells.push(j.slice(i, i + LIB_MACHINE_PIECE())); out.push(cells); });
  if (!out.length) return { kept: 0 };
  try {
    const width = Math.max.apply(null, out.map(c => c.length)), vals = out.map(c => c.concat(new Array(width - c.length).fill('')));
    libMachineTab_(LIB_MACHINE_ROWS_BACKUP, LIB_MACHINE_.rowHeads, bk => { const from = bk.getLastRow() + 1;
      if (bk.getMaxColumns() < width) bk.insertColumnsAfter(bk.getMaxColumns(), width - bk.getMaxColumns());
      bk.getRange(from, 1, vals.length, width).setValues(vals); SpreadsheetApp.flush();
      const back = bk.getRange(from, 1, vals.length, width).getValues();
      if (back.some((row, i) => row.map(String).join('') !== vals[i].join(''))) throw new Error('the backup did not read back'); });
  } catch (err) { return { error: 'nothing replaced: ' + S(err && err.message || err).slice(0, NOTE_MAX) }; }
  return { kept: out.length };
}

/* ONE ROW THE DOOR TAKES: a question's words (and its card, when new), or a new paper's document card alone. A card is the public card
   only: its own id, a P- paper, values text or numbers, no private detail (no words ride in on a card). */
function libMachineRowOk_(r) {
  /* the answer rides when its mark scheme was read; without one (owner, 7 Dec) the words come alone and the answer attaches later, by id */
  const id = String(r.id), words = typeof r.html === 'string' && r.html && (r.answer == null || (typeof r.answer === 'string' && !!r.answer));
  /* a rule given at import (tools/lib/mark-import.js: "rule: ..." alone, with the question's words) rides as its `accept` */
  if (r.accept != null && !(typeof r.accept === 'string' && /^rule:[^|<>]{1,400}$/i.test(r.accept) && words && /^Q-/.test(id))) return false;
  if (r.card == null) return /^Q-/.test(id) && !!words;
  let c = null;
  try { c = JSON.parse(String(r.card)); } catch (err) { return false; }
  if (!c || typeof c !== 'object' || Array.isArray(c) || c.row_id !== id || !/^[PW]-/.test(String(c[colName_('paperId')]))) return false;
  const priv = LIB_FILES.questions.private;
  if (Object.keys(c).some(k => priv.indexOf(k) !== -1 || (c[k] !== null && typeof c[k] === 'object'))) return false;
  return /^Q-/.test(id) ? !!words : (id === 'D-' + c[colName_('paperId')] && r.html == null && r.answer == null);
}

/* ONE BOOKLET THE DOOR TAKES: an insert's id and its text, nothing else (its public card comes by git, data/inserts.json). */
function libMachineInsertOk_(r) {
  return !!r && typeof r === 'object' && Object.keys(r).every(k => k === 'id' || k === 'source_text') &&
    /^INS-[A-Z0-9-]+$/.test(String(r.id)) && typeof r.source_text === 'string' && !!r.source_text.trim();
}

/* WHICH WORDS EACH ROW HOLDS, from their source (`?cards=has`): { id: its details that hold words, in the library's order }, the names alone
   (the same list a card's public `lib_has` says), so the deploy brings a held card's `lib_has` up to what the Ledger holds once an import
   adds a key (tools/machine-cards.js). No words leave. because: word:derive (least work: code does it, not a person) */
function libMachineHas_() {
  const def = LIB_FILES.questions, priv = def.private, sh = storeSheet_(def.tab);
  const last = sh ? sh.getLastRow() : 0, out = {};
  if (last > 1) sh.getRange(2, 1, last - 1, 3 + LIB_PARTS).getValues().forEach(cells => {
    const row = libRowIn_(cells); if (!row.id) return;
    try { const w = JSON.parse(row.json) || {}; out[row.id] = priv.filter(f => w[f] != null && String(w[f]).trim() !== '').concat(lostTokens_(w)).join(' '); /* and what its words say of being shown whole (js/shared-lost.js) */ } catch (err) { /* an unreadable row is left out */ }
  });
  return out;
}

/* THE MINTED CARDS, from their source: every Ledger question row carrying a `card`, as the public rows (no words). Public by nature. */
function libMachineCards_() {
  const def = LIB_FILES.questions, sh = storeSheet_(def.tab);
  const last = sh ? sh.getLastRow() : 0, out = [];
  if (last > 1) sh.getRange(2, 1, last - 1, 3 + LIB_PARTS).getValues().forEach(cells => { /* below the header, the row as libRowOut_ writes it. because: word:derive (least work: code does it, not a person) */
    const row = libRowIn_(cells);
    if (!row.id || row.json.indexOf('"card"') === -1) return;
    try { const c = JSON.parse(JSON.parse(row.json).card); if (c && c.row_id === row.id) out.push(c); } catch (err) { /* an unreadable card is left out */ }
  });
  return out;
}
