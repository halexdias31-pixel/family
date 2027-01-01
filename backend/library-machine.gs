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
  FIGS_BY_DRIVE_ = true; /* (its new figures through DriveApp: library-figs.gs) */
  const began = Date.now(); /* (the door's whole time, said with the steps': what the steps do not hold is the door's own) */
  return jsonTry_(() => {
    const want = typeof CI_KEY_HASH === 'string' ? CI_KEY_HASH : '';
    if (!want) return { error: text_('msg-no-ci-key-deployed') };
    const got = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(body.ciKey || ''), Utilities.Charset.UTF_8)
      .map(b => ('0' + (b & PUSH_.byte).toString(TEXT_.hex)).slice(-2)).join('');
    if (got !== want) return { error: 'refused' };
    if (body.genKeys || body.genKeysHashes) return genKeysDoor_(body); /* a generated set's keys, kept where only the backend reads (gen-keys.gs) */
    const pack = body.pack || {}, files = pack.files || {}, rows = files.questions || [];
    const vouch = pack.cards ? pack.cards.questions : [], carded = {};
    rows.forEach(r => { if (r && r.card != null) carded[String(r.id)] = 1; });
    const cardsOk = (!pack.cards || (Object.keys(pack.cards).join() === 'questions' && Array.isArray(vouch))) &&
      (vouch || []).every(c => c && Object.keys(c).join() === 'id' && carded[String(c.id)]) &&
      Object.keys(carded).every(id => (vouch || []).some(c => String(c.id) === id));
    if (!cardsOk) return { error: text_('msg-cards-vouch-for-exactly-the-ids') };
    /* ANOTHER IMPORT HOLDS THE LEDGER, SAID AT ONCE (30 Dec: live, a pack's tries each ran the never-worse read and the backup, ~20-40 s, only
       to find the import held, often by a run cancelled mid-pack whose hold lapses after LIB_IMPORT_HOLD_MS): the hold read first, and how
       long it has left said, so the sender waits that once */
    libImportWant_(); /* (a papers run sending: the Drive press stands aside while its packs come, libImportHold_) */
    { const h = libImportHeld_(); if (h.until > Date.now()) { return Object.assign(errOf_('err-busy', 'busy'), { retryMs: h.until - Date.now(), holder: h.who, since: h.since }); } }
    /* a pack as many rows as the parser writes; its size is bounded by what one Apps Script request carries, not by a count of ours (owner, 2 Dec). because: world:standards */
    /* A READING PAPER'S BOOKLET, in a pack of its own (`inserts`: the booklet's text under the id of its card in data/inserts.json) */
    const ins = files.inserts || [], keys = Object.keys(files).filter(k => k !== 'inserts');
    const only = (!keys.length || keys.join() === 'questions') && rows.length + ins.length > 0 && Array.isArray(ins) && ins.every(libMachineInsertOk_) &&
      rows.every(r => r && Object.keys(r).every(libMachineKeyOk_) && libMachineRowOk_(r));
    /* (the first row it does not take named, with its details, so the reader's fault is found from the run's log: never its words) */
    if (!only) { const odd = rows.find(r => !(r && Object.keys(r).every(libMachineKeyOk_) && libMachineRowOk_(r)));
      return { error: text_('msg-this-door-takes-question-words-id') + (odd ? ' (' + S(odd && odd.id).slice(0, NOTE_MAX) + ': ' + Object.keys(odd || {}).map(k => k + (odd[k] === null ? '=null' : ':' + typeof odd[k])).join(' ') + ')'
        : ' (files ' + keys.concat(ins.length ? ['inserts'] : []).join(',') + ', ' + rows.length + ' rows, ' + ins.length + ' booklets' + (ins.every(libMachineInsertOk_) ? '' : ', a booklet refused') + ')') }; }
    /* A QUESTION NOW KEYED BY ITS PRINTED OPTIONS DROPS ITS HELD TYPED KEY (1 Jan, live: AQA 8464C 1806-1F 03.1 held "accept" from its
       earlier read beside the new choice_right, two keys on one part, tools/lib/shape.js two-keys): its accept set to null, which the import
       deletes. tools/checks/door-choices.js */
    libMachineOneKey_(rows);
    /* a booklet whose card the site has not got is left out and named, never the whole pack refused over it (owner, 8 Dec) */
    const known = ins.length ? libPublicIds_(LIB_FILES.inserts, {}) : {}, skipped = ins.filter(r => !known[String(r.id)]).map(r => String(r.id));
    const insIn = ins.filter(r => known[String(r.id)]);
    if (!rows.length && !insIn.length) return { counts: {}, skipped: skipped };
    /* NEVER A WORSE RE-READ (owner, 21 Dec): a row whose new words would be withheld (js/shared-lost.js lostTokens_: a placeholder, a lost glyph,
       flattened maths, several questions in one) where the held words are not keeps the held words; it is named in `kept`, never written */
    const H = rows.length ? libTook_('held', () => libMachineHeld_(rows)) : {}; /* the held rows read once, for the three steps below */
    const worse = libTook_('worse', () => libMachineWorse_(rows, H)); if (worse.length) { const w = {}; worse.forEach(id => { w[id] = 1; }); for (let i = rows.length - 1; i >= 0; i--) if (w[String(rows[i].id)] && rows[i].card == null) rows.splice(i, 1); }
    if (!rows.length && !insIn.length) return { counts: {}, skipped: skipped, kept: worse };
    /* ONE ROW WITH NO CARD ANYWHERE IS LEFT OUT, NEVER THE PACK (1 Jan, papers runs 53101420135 and 53122754310: "Q-1MA1-SAM-3H-7c is not a
       card in data/questions.json", and the four papers packed with it never landed): a row with no card of its own that is neither held nor
       public is named in `skipped` and the rest go in. tools/checks/door-row-alone.js */
    { const loose = rows.filter(r => r.card == null && !H[String(r.id)]);
      if (loose.length) { const pub = libPublicIds_(LIB_FILES.questions, {}), out_ = {}; if (pub.unread) return Object.assign(errOf_('err-busy', 'busy'), { why: 'data/questions.json could not be read: ' + S(pub.unread).slice(0, NOTE_MAX) }); loose.forEach(r => { if (!pub[String(r.id)]) out_[String(r.id)] = 1; });
        for (let i = rows.length - 1; i >= 0; i--) if (out_[String(rows[i].id)]) { skipped.push(String(rows[i].id)); rows.splice(i, 1); } } }
    if (!rows.length && !insIn.length) return { counts: {}, skipped: skipped, kept: worse };
    /* EVERY HELD ROW THIS PACK REPLACES IS KEPT WHOLE FIRST (owner, 13 Dec: back up before re-deriving marks); a backup that fails stops the pack */
    /* NO BOOK PAST ITS SIZE (backend/book-room.gs): a pack is refused while a book it writes to is over storeLimits.bookBytes */
    const books = bookIds_(); delete books.Figures; /* (no figure is written to the book now: figsFileOut_) */
    /* (of the questions books, only those this pack's rows are written to: each row goes to its own, backend/question-books.gs) */
    { const mine = {}; rows.forEach(r => { const k = qBookOf_(String(r.id)); mine[k === QB_().home ? 'Questions' : 'Questions ' + k] = 1; });
      Object.keys(books).forEach(k => { if (/^Questions\b/.test(k) && !mine[k]) delete books[k]; }); }
    const full = bookRoom_(books); if (full) return { error: full };
    const saved = rows.length ? libMachineBackup_(rows, H) : { kept: 0 };
    if (saved.error) return { error: saved.error };
    const dropped = rows.length ? libTook_('drops', () => libMachineDrops_(rows, H)) : { kept: 0 };
    if (dropped.error) return { error: dropped.error };
    const take = {}; if (rows.length) take.questions = rows; if (insIn.length) take.inserts = insIn;
    /* the note kept short in the log. because: should.now (the log needs no more) */
    const out = libImport_({ version: 1, note: text_('msg-machine-papers', { v1: String(pack.note || '').slice(0, NOTE_MAX) }), files: take, cards: { questions: vouch || [] } }, null, 'machine');
    if (skipped.length && out && typeof out === 'object' && !out.error) out.skipped = skipped;
    if (out && typeof out === 'object' && !out.error && dropped.kept) out.dropped = dropped.kept;
    if (out && typeof out === 'object' && !out.error && worse.length) out.kept = worse;
    if (out && typeof out === 'object') out.took = libTookSaid_() + ', door ' + ((Date.now() - began) / 1000).toFixed(1);
    return out;
  });
}

/* the ids of a pack's rows whose new words are withheld where the held words were not (the same tokens the deploy reads, `?cards=has`) */
/* THE HELD ROWS A PACK NAMES, READ ONCE (push run 52205302923, 28 Dec: a pack of 70 rows all unchanged took 160 s, 100 rows up to 345 s:
   the worse-words, dropped-answer and backup steps each indexed every Questions book afresh and read each held row with a call of its own,
   three indexes and two calls a row): one index of the rows' own books (libWhere_ with their ids: their book and the home book), each run
   of neighbouring rows read in one call; id -> its stored JSON. tools/checks/cs-keys.js */
function libMachineHeld_(rows) {
  const ids = rows.map(r => r && String(r.id)).filter(Boolean), out = {}; if (!ids.length) return out;
  const W = libWhere_(LIB_FILES.questions, '', null, true, ids), by = {}; LIB_WHERE_KEPT_ = { def: LIB_FILES.questions, ids: ids, W: W }; /* (used once more by the import, below: libWhereKept_) */
  ids.forEach(id => { const x = W.at[id]; if (x) (by[x.key] = by[x.key] || []).push([id, x.row]); });
  Object.keys(by).forEach(k => { const L = by[k].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < L.length;) { let j = i; while (j + 1 < L.length && L[j + 1][1] - L[j][1] <= 1) j++;
      const top = L[i][1], vals = W.sheets[k].getRange(top, 1, L[j][1] - top + 1, 3 + LIB_PARTS).getValues();
      for (let t = i; t <= j; t++) out[L[t][0]] = libRowIn_(vals[L[t][1] - top]).json;
      i = j + 1; } });
  return out;
}
function libMachineWorse_(rows, H) {
  const bad = w => lostIds_([{ row_id: 'w', paper_id: '', question: '' }], { w: lostTokens_(w).join(' ') }).length; /* the deploy's own withholding rule, on these words alone */
  return rows.filter(r => { const j = r && typeof r.html === 'string' && H[String(r.id)]; if (j == null || j === false) return false;
    let held = {}; try { held = JSON.parse(j) || {}; } catch (err) { return false; }
    return typeof held.html === 'string' && bad({ html: r.html }) > bad({ html: held.html }); }).map(r => String(r.id));
}

/* A HELD ANSWER DROPPED ONLY WHERE IT IS NO KEY (owner, 9 Dec: AQA 8525's whole scheme pages stayed as keys): a row sent with `answer: null`
   (its cell read, no sure key: tools/gen/paper-pdfs.js rowOf) drops the answer it holds only where that answer is not firm (js/shared-marking.js
   markKeyFirm_: a scheme page, never a short key a person or an older read gave); a firm one, or none, is kept as it is (the null taken off).
   Each answer dropped is kept whole in a backup file first (backend/book-room.gs) (id, when, the answer in pieces) and read back; if that fails nothing is dropped. */
/* (The two backups' old tab names: kept only so the backup pruner, backend/setup.gs, leaves the tabs written before 23 Dec alone.) */
const LIB_MACHINE_BACKUP = 'backup_machine_answers', LIB_MACHINE_PIECE = () => SHARED_SETTINGS.storeLimits.libCell; /* a cell's JSON cut, as the library's; read when written */
function libMachineDrops_(rows, H) {
  const clears = rows.filter(r => r && r.answer === null); if (!clears.length) return { kept: 0 };
  const when = new Date().toISOString(), out = [];
  clears.forEach(r => { const j = H[String(r.id)]; let held = {};
    if (j != null) { try { held = JSON.parse(j) || {}; } catch (err) { held = { answer: 'unreadable' }; } }
    const a = held.answer == null ? '' : String(held.answer);
    if (!a.trim() || markKeyFirm_(a, held.accept)) { delete r.answer; return; }
    const cells = [String(r.id), when]; for (let i = 0; i < a.length; i += LIB_MACHINE_PIECE()) cells.push(a.slice(i, i + LIB_MACHINE_PIECE())); out.push({ r: r, cells: cells }); });
  if (!out.length) return { kept: 0 };
  /* kept as a Drive file, never Ledger rows (backend/book-room.gs) */
  try { backupFile_('machine-answers', out.map(o => ({ id: o.cells[0], when: o.cells[1], answer: o.cells.slice(2).join('') }))); }
  catch (err) { out.forEach(o => { delete o.r.answer; }); return { kept: 0, error: 'no answer dropped: ' + S(err && err.message || err).slice(0, NOTE_MAX) }; }
  return { kept: out.length };
}

/* THE HELD ROWS A PACK REPLACES, KEPT WHOLE (id, when, the row's stored text) as one Drive file, read back before anything is written
   (23 Dec: kept as Ledger rows they grew the Ledger 40 MB in a day; backend/book-room.gs); a row the pack leaves as it was is not kept twice
   in a day's files only because its file expires with the rest; nothing held, nothing kept. */
const LIB_MACHINE_ROWS_BACKUP = 'backup_machine_rows';
function libMachineBackup_(rows, H) { return libTook_('backup', () => libMachineBackupOf_(rows, H)); }
function libMachineBackupOf_(rows, H) {
  const when = new Date().toISOString(), out = [];
  rows.forEach(r => { const j = r && H[String(r.id)]; if (j == null) return;
    out.push({ id: String(r.id), when: when, row: String(j || '') }); });
  if (!out.length) return { kept: 0 };
  try { backupFile_('machine-rows', out); } catch (err) { return { error: 'nothing replaced: ' + S(err && err.message || err).slice(0, NOTE_MAX) }; }
  return { kept: out.length };
}

/* ONE ROW THE DOOR TAKES: a question's words (and its card, when new), or a new paper's document card alone. A card is the public card
   only: its own id, a P- paper, values text or numbers, no private detail (no words ride in on a card). */
function libMachineChoicesOk_(r, id, words) {
  if (!words || !/^Q-/.test(id) || r.accept != null || typeof r.choices !== 'string' || typeof r.choice_right !== 'string') return false;
  const o = r.choices.split(' | '), L = 'ABCDEFGH';
  if (o.length < 2 || o.length > L.length || o.some(x => !x.trim() || /[<>]/.test(x))) return false;
  const picks = r.choice_right.split(',');
  return picks.length > 0 && picks.every(p => p.length === 1 && L.indexOf(p) !== -1 && L.indexOf(p) < o.length);
}
function libMachineOneKey_(rows) {
  rows.forEach(r => { if (r && typeof r.choice_right === 'string' && r.choice_right) r.accept = null; });
}
/* THE DETAILS A ROW MAY CARRY through this door (its words, key, card, drawn key and grid, and printed options with their letter) */
function libMachineKeyOk_(k) {
  return k === 'id' || k === 'html' || k === 'answer' || k === 'accept' || k === 'card' || k === 'draw_answer' || k === 'diagram' || k === 'choices' || k === 'choice_right';
}
function libMachineRowOk_(r) {
  /* the answer rides when its mark scheme was read; without one (owner, 7 Dec) the words come alone and the answer attaches later, by id */
  const id = String(r.id), words = typeof r.html === 'string' && r.html && (r.answer == null || (typeof r.answer === 'string' && !!r.answer));
  /* a rule given at import (tools/lib/mark-import.js: "rule: ..." alone, with the question's words) rides as its `accept` */
  if (r.accept != null && !(typeof r.accept === 'string' && /^rule:[^|<>]{1,400}$/i.test(r.accept) && words && /^Q-/.test(id))) return false;
  /* A GRAPH ON THE PAPER'S OWN GRID (tools/gen/paper-pdfs.js graphKey, owner 25 Dec): its drawn key in the one form and the redrawn grid it is
     drawn on, the two together or neither, with its words */
  if ((r.draw_answer != null || r.diagram != null) && !libMachineDrawnOk_(r, id, words)) return false;
  /* PRINTED OPTIONS, KEYED BY LETTER (tools/lib/shape.js lineOptions, 1 Jan: AQA 8464C's "Tick one box" options, every pack holding one
     refused, papers run 53153511641): two to eight options " | " apart and the letter(s) of the right one(s) among them, the two together,
     with the question's words and no typed key beside them. tools/checks/door-choices.js */
  if ((r.choices != null || r.choice_right != null) && !libMachineChoicesOk_(r, id, words)) return false;
  /* AN EXAMINER REPORT, PER QUESTION (owner, 25 Dec: its own kind of record beside papers, inserts and schemes; tools/gen/paper-reports.js):
     R-<paper_id>-<question> (R-<paper_id> its words on the whole paper), its words alone: no answer, no rule, no card */
  if (/^R-P-[A-Z0-9]+(?:-[A-Za-z0-9]+)+$/.test(id)) return !!words && r.answer == null && r.card == null && r.accept == null;
  /* A HELD SHARED START (S-Q-…, kind preamble, data/questions.json): its words alone, never a card, an answer or a rule (tools/gen/paper-pdfs.js stemRows) */
  /* ...or its retirement, an empty start the paper does not print (tools/gen/paper-pdfs.js heldEmptyStems, retireRows): its card alone, set
     inactive, no words (1 Jan, papers runs 53090081813 and 53101420135: refused as no card a start may carry, and with it every paper packed
     beside it, AQA 7152, 7672 and STA KS2 2018 among them. tools/checks/stem-retire-door.js) */
  if (/^S-Q-/.test(id) && r.card != null) { let c = null; try { c = JSON.parse(String(r.card)); } catch (err) { return false; }
    return !!c && typeof c === 'object' && !Array.isArray(c) && c.row_id === id && c.active === 'False' && /^P-/.test(String(c[colName_('paperId')])) &&
      r.html == null && r.answer == null && r.accept == null && r.draw_answer == null && r.diagram == null &&
      !Object.keys(c).some(k => LIB_FILES.questions.private.indexOf(k) !== -1 || (c[k] !== null && typeof c[k] === 'object')); }
  if (/^S-Q-/.test(id)) return !!words && r.card == null && r.answer == null && r.accept == null && r.draw_answer == null && r.diagram == null;
  if (r.card == null) return /^Q-/.test(id) && !!words;
  let c = null;
  try { c = JSON.parse(String(r.card)); } catch (err) { return false; }
  if (!c || typeof c !== 'object' || Array.isArray(c) || c.row_id !== id || !/^[PW]-/.test(String(c[colName_('paperId')]))) return false;
  const priv = LIB_FILES.questions.private;
  if (Object.keys(c).some(k => priv.indexOf(k) !== -1 || (c[k] !== null && typeof c[k] === 'object'))) return false;
  return /^Q-/.test(id) ? !!words : (id === 'D-' + c[colName_('paperId')] && r.html == null && r.answer == null);
}

function libMachineDrawnOk_(r, id, words) {
  if (!/^Q-/.test(id) || !words || typeof r.draw_answer !== 'string' || typeof r.diagram !== 'string') return false;
  if (!/^<svg\b[^>]*>[\s\S]*<\/svg>$/.test(r.diagram) || /<script|\bon\w+\s*=|javascript:/i.test(r.diagram)) return false;
  let k = null; try { k = JSON.parse(r.draw_answer); } catch (err) { return false; }
  return !!k && k.one === 1 && Array.isArray(k.pieces) && k.pieces.length > 0;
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
  const def = LIB_FILES.questions, priv = def.private, out = {};
  libEachRow_(def, 3 + LIB_PARTS, cells => {
    const row = libRowIn_(cells); if (!row.id) return;
    try { const w = JSON.parse(row.json) || {}; out[row.id] = priv.filter(f => w[f] != null && String(w[f]).trim() !== '').concat(lostTokens_(w)).join(' '); /* and what its words say of being shown whole (js/shared-lost.js) */ } catch (err) { /* an unreadable row is left out */ }
  });
  return out;
}

/* EACH ROW'S CHECKSUM, as written with its words (library.gs libSum_): { id: sum }. A row whose sum moved has new words, so the static copy of
   them (tools/public-words.js, data/q/w) is fetched again on the next deploy whatever the library's generation says. Two cells a row, no JSON read. */
function libMachineSums_() {
  const out = {};
  libEachRow_(LIB_FILES.questions, 2, c => { const id = libCellIn_(c[0]); if (id) out[id] = libCellIn_(c[1]); });
  return out;
}

/* THE MINTED CARDS, from their source: every Ledger question row carrying a `card`, as the public rows (no words). Public by nature. */
function libMachineCards_() {
  const def = LIB_FILES.questions, out = [];
  libEachRow_(def, 3 + LIB_PARTS, cells => { /* below the header, the row as libRowOut_ writes it. because: word:derive (least work: code does it, not a person) */
    const row = libRowIn_(cells);
    if (!row.id || row.json.indexOf('"card"') === -1) return;
    try { const c = JSON.parse(JSON.parse(row.json).card); if (c && c.row_id === row.id) out.push(c); } catch (err) { /* an unreadable card is left out */ }
  });
  return out;
}
