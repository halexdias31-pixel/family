/* @family. — library.gs THE LIBRARY'S PRIVATE HALF: ledger tabs, the copy, the cache, the export and import */

/* ======================== THE LIBRARY'S PRIVATE HALF, IN THE LEDGER (397) ========================
   The repo keeps card metadata; words, answers and figures are rows of the Ledger's lib_ tabs, or of the tasks store (LIB_FILES `store`, library-tasks.gs), served a few at a time. */

/* EVERY TEXT CELL STARTS `~`, so the sheet never reads a JSON chunk, an id or a checksum as a number, date or formula. */
/* A RIGHT ANSWER'S KEYS: letters A.. as 1.., numbers as they are; `|` between the ways that are all right. */
function choiceKeys_(raw) {
  return String(raw == null ? '' : raw).split('|').map(w => w.split(',').map(t => (t = t.trim(), /^[A-Z]$/.test(t) ? t.charCodeAt(0) - 'A'.charCodeAt(0) + 1 : /^\d+$/.test(t) ? +t : 0))
    .filter(n => n > 0)).filter(w => w.length);
}
const LIB_MARK = '~';
const libCellOut_ = v => LIB_MARK + String(v);
const libCellIn_ = v => { const s = String(v == null ? '' : v); return s.charAt(0) === LIB_MARK ? s.slice(1) : s; };

/* WHICH FILE AN ID ON THE WIRE BELONGS TO: `q:` a question row, `ct:` a content card, `pr:` a practical, `pj:` a project. */
function libDefOf_(typed) {
  const m = /^([a-z]{1,3}):(.+)$/.exec(S(typed));
  if (!m) return null;
  const key = Object.keys(LIB_FILES).filter(k => LIB_FILES[k].prefix === m[1])[0];
  return key ? { key: key, def: LIB_FILES[key], id: m[2] } : null;
}
/* A TASK'S ID IN ITS FILE: the id columns joined by `#` (a content card is `TB-GCSE-STATS#3`). */
function libIdOf_(def, row) {
  const parts = def.id.map(c => S(row && row[c]));
  return parts.every(p => p !== '') ? parts.join('#') : '';
}
/* THE PRIVATE DETAILS A ROW HAS, in LIB_FILES order — an empty cell kept as one, so the copy is the row exactly. Null when it has none. */
function libPrivateOf_(def, row) {
  if (!row || (def.skip && S(row[def.skip]))) return null;
  const out = {};
  let any = false;
  def.private.forEach(f => { if (Object.prototype.hasOwnProperty.call(row, f)) { out[f] = row[f]; any = true; } });
  return any ? out : null;
}
/* SHA-256 OF THE JSON, base64 — written beside it, and asked again of what the cells give back. */
function libSum_(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8));
}
function libCells_(json) {
  const parts = [];
  for (let i = 0; i < json.length; i += LIB_CELL) parts.push(json.slice(i, i + LIB_CELL));
  if (!parts.length) parts.push('');
  if (parts.length > LIB_PARTS) throw new Error('an item is ' + json.length + ' characters, more than ' + LIB_PARTS + ' cells hold');
  return parts;
}
/* ONE SHEET ROW FOR ONE TASK, and back. */
function libRowOut_(task) {
  const parts = libCells_(task.json);
  const row = [libCellOut_(task.id), libCellOut_(task.sum), parts.length];
  for (let i = 0; i < LIB_PARTS; i++) row.push(i < parts.length ? libCellOut_(parts[i]) : '');
  return row;
}
function libRowIn_(cells) {
  const n = Math.max(1, Math.min(LIB_PARTS, Number(cells[2]) || 1));
  let json = '';
  for (let i = 0; i < n; i++) json += libCellIn_(cells[3 + i]);
  return { id: libCellIn_(cells[0]), sum: libCellIn_(cells[1]), json: json };
}
/* THE TAB, MADE WITH ITS HEADER IF IT IS NOT THERE YET — and as tall as `rows` needs, because a range past the grid throws. */
function libSheet_(def, rows) {
  return libSheetIn_(SpreadsheetApp.openById(WHERE[def.tab] ? FILES[WHERE[def.tab].file] : ledgerId_()), def, rows); /* (its own book where it has one: constants.gs WHERE) */
}
/* (the same in a given book: a questions book of its own, backend/question-books.gs) */
function libSheetIn_(ss, def, rows) {
  let sh = storeSheetIn_(ss, def.tab);
  if (!sh) {
    sh = ss.insertSheet(def.tab);
    sh.appendRow(SCHEMA[def.tab]);
    sh.setFrozenRows(1);
  }
  const need = (rows || 0) + 1;
  if (sh.getMaxRows() < need && typeof sh.insertRowsAfter === 'function') sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
  const wide = 3 + LIB_PARTS;
  if (sh.getMaxColumns() < wide) sh.insertColumnsAfter(sh.getMaxColumns(), wide - sh.getMaxColumns());
  return sh;
}

/* ---------- THE COPY: `library-to-ledger`, a trigger's few minutes at a time ---------- */
const LIB_MIG_KEY = 'LIB_MIGRATION';
/* THE TRIGGER'S HANDLER — public, so a trigger can call it; running it by hand does one more safe step. */
const LIB_STEP_FN = 'libraryCopyStep';
/* A STEP STOPS STARTING NEW WORK AFTER THIS LONG, inside Apps Script's six minutes. */
const LIB_STEP_MS = 4 * 60 * 1000;
/* THE LIBRARY'S OWN SIZES, ONE TABLE (owner, 14 Dec: a module's numbers named once): rows a batch holds (`batch`), rows checked a pass
   (`checkPass`), a cache piece (`cacheChunk`) and its life (`cacheS`, the cache's six hours), rows an export and an import hold at most
   (`exportMax`, `importMax`), how far a Drive walk goes (`walkFolders`, `walkFiles`), the hot rows kept (`hotMax`) and how long a warm-up
   lasts (`warmHours`). */
const LIB_ = { batch: 200, checkPass: 500, cacheChunk: 30000, cacheS: CORE_.cacheS, exportMax: 500, importMax: 300, walkFolders: 20, walkFiles: 2000, hotMax: 3000, warmHours: 5 };
const LIB_BATCH = LIB_.batch;
/* A COPY THAT FAILS ITS CHECK THREE TIMES STOPS AND SAYS SO, rather than copying for ever. */
const LIB_TRIES = 3;

/* THE FILES THE COPY FILLS: those still on a tab of their own (a file kept in tasks, library-tasks.gs, is filled by its move job and by import). */
const libCopyKeys_ = () => Object.keys(LIB_FILES).filter(k => !libInTasks_(LIB_FILES[k]));
function libMigState_() {
  try { const st = JSON.parse(scriptProps_().getProperty(LIB_MIG_KEY) || 'null'); if (st && st.files) return st; } catch (err) { /* a malformed stored value counts as absent */ }
  return { files: {} };
}
function libMigSave_(st) { scriptProps_().setProperty(LIB_MIG_KEY, JSON.stringify(st)); }
/* READY TO SERVE: every file copied and checked. Until then `libItems` says the copy is still going. */
function libReady_() { return !!libMigState_().done; }
function libProgress_(st) {
  return libCopyKeys_().map(k => {
    const f = st.files[k] || {};
    return k + ' ' + (f.verified ? 'checked (' + (f.rows || 0) + ')' : f.total ? (f.next || 0) + ' of ' + f.total + (f.next >= f.total ? ', checking' : '') : 'waiting');
  }).join('; ');
}

function libStepUnbook_() {
  try { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === LIB_STEP_FN) ScriptApp.deleteTrigger(t); }); } catch (err) { /* a trigger left behind fires once more and does nothing */ }
}
function libStepBook_() {
  libStepUnbook_();
  ScriptApp.newTrigger(LIB_STEP_FN).timeBased().after(60 * 1000).create();
}

/* THE SOURCE: the file as it was at LIB_SOURCE_COMMIT — every row with a private detail, as {id, json, sum}. */
function libSource_(def, fetchText) {
  /* A FILE WITH NO PRIVATE ROW AT THE PINNED COMMIT (`newer`) is copied as nothing; its tab is filled by import. */
  if (def.newer) return { tasks: [] };
  let text = '';
  try {
    if (fetchText) text = fetchText(def.file);
    else {
      const res = urlFetch_(LIB_SOURCE_RAW + def.file, { muteHttpExceptions: true, followRedirects: true });
      if (!urlFetchOk_(res.getResponseCode())) return { error: def.file + ' at ' + LIB_SOURCE_COMMIT.slice(0, 7) + ' answered ' + res.getResponseCode() };
      text = String(res.getContentText('UTF-8'));
    }
  } catch (err) { return { error: def.file + ' could not be fetched (' + S(err && err.message || err).slice(0, NOTE_MAX) + ')' }; }
  let rows;
  try { rows = JSON.parse(text); } catch (err) { return { error: def.file + ' at ' + LIB_SOURCE_COMMIT.slice(0, 7) + ' is not whole JSON' }; }
  if (!Array.isArray(rows) || !rows.length) return { error: def.file + ' at ' + LIB_SOURCE_COMMIT.slice(0, 7) + ' has no rows' };
  const tasks = [], seen = {};
  for (let i = 0; i < rows.length; i++) {
    const content = libPrivateOf_(def, rows[i]);
    if (!content) continue;
    const id = libIdOf_(def, rows[i]);
    if (!id) return { error: def.file + ' row ' + (i + 1) + ' has private fields and no id' };
    if (seen[id]) return { error: def.file + ' has ' + id + ' twice' };
    seen[id] = 1;
    const json = JSON.stringify(content);
    tasks.push({ id: id, json: json, sum: libSum_(json) });
  }
  return { tasks: tasks };
}

/* ONE STEP. Writes from where the last step stopped (row 2 + n is task n, always, so writing a row twice writes it the
   same), then reads every row back and checks its id and checksum against the source before the file counts as done. */
function libraryCopyStep() { requestFresh_(); return libCopy_({}); }
function libCopy_(o) {
  o = o || {};
  const budget = o.budgetMs || LIB_STEP_MS;
  /* `o.clock`, `o.batch`, `o.fetchText`, `o.afterWrite`, `o.noBook`: a check's (check-library-ledger.js) — never a trigger's. */
  const clock = o.clock || (() => Date.now());
  const t0 = clock();
  const st = libMigState_();
  if (st.done) { libStepUnbook_(); return st; }
  /* ONE STEP AT A TIME — a heartbeat younger than a step is a step still running. */
  if (st.running && Date.now() - Number(st.running) < LIB_STEP_MS + 60 * 1000 && !o.force) return { skipped: 'a step is already running' };
  libStepUnbook_();
  st.running = Date.now(); st.beat = Date.now(); delete st.error;
  libMigSave_(st);
  const late = () => clock() - t0 > budget;
  try {
    const keys = libCopyKeys_();
    for (let k = 0; k < keys.length && !late(); k++) {
      const key = keys[k], def = LIB_FILES[key];
      const f = st.files[key] || (st.files[key] = { next: 0, checked: 0 });
      if (f.verified) continue;
      const src = libSource_(def, o.fetchText);
      if (src.error) { st.error = src.error; break; }
      /* THE SOURCE CHANGED SHAPE SINCE THE LAST STEP (it cannot at a pinned commit, but a count is cheap to ask). */
      if (f.total && f.total !== src.tasks.length) { f.next = 0; f.checked = 0; }
      f.total = src.tasks.length;
      const sh = libSheet_(def, f.total);
      while (f.next < f.total && !late()) {
        const batch = src.tasks.slice(f.next, f.next + (o.batch || LIB_BATCH));
        sh.getRange(2 + f.next, 1, batch.length, 3 + LIB_PARTS).setValues(batch.map(libRowOut_));
        f.next += batch.length;
        st.beat = Date.now();
        libMigSave_(st);
      }
      if (f.next < f.total) break;
      if (o.afterWrite) o.afterWrite(key);
      /* ROWS UNDER THE COPY, from a longer attempt or a hand, are cleared — the tab is the source's rows and nothing else. */
      const last = sh.getLastRow();
      if (last > 1 + f.total) sh.getRange(2 + f.total, 1, last - 1 - f.total, 3 + LIB_PARTS).clearContent();
      /* THE CHECK, A BATCH AT A TIME AND RESUMABLE: every row's id, its checksum, and the checksum of what its cells hold. */
      let bad = '';
      while (f.checked < f.total && !late() && !bad) {
        const n = Math.min(LIB_.checkPass, f.total - f.checked);
        const got = sh.getRange(2 + f.checked, 1, n, 3 + LIB_PARTS).getValues();
        for (let i = 0; i < n && !bad; i++) {
          const want = src.tasks[f.checked + i], have = libRowIn_(got[i]);
          if (have.id !== want.id) bad = 'row ' + (2 + f.checked + i) + ' is ' + have.id + ', not ' + want.id;
          else if (have.sum !== want.sum) bad = want.id + ' has the wrong checksum';
          else if (libSum_(have.json) !== want.sum) bad = want.id + ' does not read back as it was written';
        }
        if (!bad) { f.checked += n; st.beat = Date.now(); libMigSave_(st); }
      }
      if (bad) {
        f.tries = (f.tries || 0) + 1;
        f.next = 0; f.checked = 0;
        st.error = key + ': ' + bad;
        if (f.tries >= LIB_TRIES) st.stuck = true;
        break;
      }
      if (f.checked < f.total) break;
      f.verified = new Date().toISOString();
      f.rows = f.total;
      delete f.tries;
      libMigSave_(st);
    }
    if (keys.every(key => st.files[key] && st.files[key].verified)) {
      st.done = new Date().toISOString();
      st.commit = LIB_SOURCE_COMMIT;
      delete st.error;
      libGenBump_();
      /* WHAT THE SETUP CARD SAYS UNDER THE JOB once it is done (`SAID_<id>`, 379's note). */
      try { scriptProps_().setProperty('SAID_library-to-ledger', JSON.stringify({ said: text_('msg-copied-from-and-checked', { v1: LIB_SOURCE_COMMIT.slice(0, 7), v2: libProgress_(st) })})); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
    }
    return st;
  } finally {
    delete st.running;
    libMigSave_(st);
    if (!st.done && !st.stuck && !o.noBook) { try { libStepBook_(); } catch (err) { st.error = 'the next step could not be booked: ' + S(err && err.message || err); libMigSave_(st); } }
  }
}

/* ---------- SERVING: a task's private details, by id, from the cache or the tab ---------- */
/* THE GENERATION: bumped when the copy finishes and on every import, so no cache outlives an edit. */
let LIB_GEN_NOW_ = null; /* read once a request (the payload's head and its fresh half both say it), put back by requestFresh_ and by a bump */
const LIB_GEN_KEPT_ = 'LIB_GEN', LIB_GEN_KEPT_S_ = 60; /* also in the script cache a minute, put and read with the Ledger stamp (core.gs ledgerStamp_), and put at a bump */
function libGenKeep_(v) { try { const c = payloadCache_(); if (c) c.put(LIB_GEN_KEPT_, v, LIB_GEN_KEPT_S_); } catch (err) { /* read from the property next time */ } return v; }
function libGen_() { return LIB_GEN_NOW_ || (LIB_GEN_NOW_ = S(scriptProps_().getProperty('LIB_GEN')) || '0'); }
function libGenBump_() { const v = String(Date.now()); scriptProps_().setProperty('LIB_GEN', v); LIB_GEN_NOW_ = libGenKeep_(v); }
/* A VALUE IS 100KB AT MOST, so anything longer is cut — 30,000 characters is under it even at three bytes a character. */
const LIB_CACHE_CHUNK = LIB_.cacheChunk;
const LIB_CACHE_S = LIB_.cacheS;
/* a value's chunks, added to `o` (one write for many: libContent_) */
function libCacheChunks_(o, key, text) {
  const n = Math.max(1, Math.ceil(text.length / LIB_CACHE_CHUNK));
  o[key] = String(n);
  for (let i = 0; i < n; i++) o[key + '#' + i] = text.slice(i * LIB_CACHE_CHUNK, (i + 1) * LIB_CACHE_CHUNK);
  return o;
}
function libCachePut_(cache, key, text) { libCacheWrite_(cache, libCacheChunks_({}, key, text)); }
function libCacheWrite_(cache, o) { if (!Object.keys(o).length) return; try { cache.putAll(o, LIB_CACHE_S); } catch (err) { /* a full cache costs speed, never an answer */ } }
function libCacheGet_(cache, keys) {
  const out = {};
  let heads = {};
  try { heads = cache.getAll(keys) || {}; } catch (err) { heads = {}; }
  const parts = [];
  keys.forEach(k => { const n = Number(heads[k]) || 0; for (let i = 0; i < n; i++) parts.push(k + '#' + i); });
  let got = {};
  try { got = parts.length ? cache.getAll(parts) || {} : {}; } catch (err) { got = {}; }
  keys.forEach(k => {
    const n = Number(heads[k]) || 0;
    if (!n) return;
    let text = '';
    for (let i = 0; i < n; i++) { const p = got[k + '#' + i]; if (p == null) return; text += p; }
    out[k] = text;
  });
  return out;
}
/* WHERE EACH ID IS: column A read once, kept as {id: row}. */
const libIndexKey_ = (def, book) => 'lbi:' + def.tab + (book ? ':' + book : '');
/* THE KEPT INDEX FOLLOWS EACH WRITE (1 Jan: a row written by an import was not in the kept index, so the next ask for it read the book's whole
   id column, ~12 s, once after every write, and imports write all day): each row written and read back whole has its place put in its book's
   kept index, where one is kept; none kept, the next ask builds it. tools/checks/lib-index-write.js */
function libIndexNote_(writes) {
  const cache = rowCache_(), by = {};
  (writes || []).filter(w => !w.th && w.book != null && LIB_FILES[w.key]).forEach(w => { const k = libIndexKey_(LIB_FILES[w.key], w.book); (by[k] = by[k] || []).push(w); });
  Object.keys(by).forEach(k => { const had = libCacheGet_(cache, [k])[k]; if (!had) return; let ix; try { ix = JSON.parse(had); } catch (err) { return; }
    by[k].forEach(w => { ix[w.item.id] = w.row; }); libCachePut_(cache, k, JSON.stringify(ix)); });
}
function libIndex_(def, sh, gen, cache, fresh, book) {
  /* KEPT ACROSS GENERATIONS (live, 31 Dec, `took`: a cold get of 20 spent up to 11.8 s rebuilding a book's whole id column, every library write
     forgetting it): a place is checked against its id when read (a moved row is read again with the index fresh), and an id the kept index
     lacks is asked again fresh too (libContent_), so no generation is needed. tools/checks/lib-index-kept.js */
  const key = libIndexKey_(def, book);
  const had = cache && !fresh ? libCacheGet_(cache, [key])[key] : null;
  if (had) { try { return JSON.parse(had); } catch (err) { /* a malformed stored value counts as absent */ } }
  const last = sh.getLastRow();
  const at = {};
  if (last > 1) sh.getRange(2, 1, last - 1, 1).getValues().forEach((r, i) => { const id = libCellIn_(r[0]); if (id && !at[id]) at[id] = i + 2; });
  if (cache) libCachePut_(cache, key, JSON.stringify(at));
  return at;
}
/* `ids` ARE TYPED (`q:Q-1a`). Returns { tasks: {typed: content}, missing: [typed] } — missing is an id the tab has no row for. */
function libContent_(ids, fresh) {
  const gen = libGen_();
  const cache = rowCache_();
  const tasks = {}, missing = [], moved = [];
  /* ONE CACHE WRITE A CALL (live, 30 Dec: a mark scheme ask of six ids took 27-46 s, 24-25 s of it four or five cache writes of 2-10 s each,
     one a row read and one for the hot list; asks past the page's 60 s cut, deploys red on "opened to nothing"): what this call learnt is
     gathered in `put` and written once at the end. tools/checks/lib-one-put.js */
  const put = {};
  /* because: should.once (a fact from another place is had again from that place: a cache keyed by the library generation) */
  const keyOf = t => 'lb' + gen + ':' + t;
  if (!fresh) libTook_('hot', () => libHotAdd_(cache, ids, put));
  /* AN ID FOUND NOWHERE IS LOOKED FOR ONCE A GENERATION (31 Dec: a kept index that lacks an id has it asked again with the index fresh, a whole
     id column read; an id no book holds would pay that at every ask): its miss is kept by the generation (`lbm`), so a library write looks again. */
  const missOf = t => 'lbm' + gen + ':' + t;
  const hit = fresh ? {} : libTook_('cache-get', () => libCacheGet_(cache, ids.map(keyOf).concat(ids.map(missOf))));
  const need = {};
  figsWarm_(ids.map(t => hit[keyOf(t)])); /* every held row's pictures in one round */
  ids.forEach(t => {
    const text = hit[keyOf(t)];
    if (text != null) { try { tasks[t] = JSON.parse(figsIn_(text)); return; } catch (err) { /* a malformed stored value counts as absent */ } }
    const d = libDefOf_(t);
    if (!d) { missing.push(t); return; }
    (need[d.key] = need[d.key] || []).push(d);
  });
  Object.keys(need).forEach(key => {
    const def = LIB_FILES[key];
    if (libInTasks_(def)) {
      const all = libTasks_(def, need[key].map(d => d.id));
      need[key].forEach(d => {
        const t = def.prefix + ':' + d.id, h = all[d.id];
        let content = null;
        try { content = h && libSum_(h.json) === h.sum ? JSON.parse(h.json) : null; } catch (err) { content = null; }
        if (!content) { missing.push(t); return; }
        tasks[t] = content;
        libCacheChunks_(put, keyOf(t), h.json);
      });
      return;
    }
    /* (each id from the book that holds it: backend/question-books.gs) */
    const where = libTook_('where', () => libWhere_(def, gen, cache, fresh, need[key].map(d => d.id))), byBook = {};
    need[key].forEach(d => { const x = where.at[d.id]; if (x) (byBook[x.key] = byBook[x.key] || []).push({ row: x.row, d: d }); else (fresh || hit[missOf(def.prefix + ':' + d.id)] ? missing : moved).push(def.prefix + ':' + d.id); }); /* (not in a kept index: asked again with it fresh) */
    Object.keys(byBook).forEach(bk => { const sh = where.sheets[bk], rows = byBook[bk];
    rows.sort((a, b) => a.row - b.row);
    /* NEIGHBOURS IN ONE READ: a question's parts are rows side by side, so a run of rows is one range. */
    for (let i = 0; i < rows.length; ) {
      let j = i;
      while (j + 1 < rows.length && rows[j + 1].row - rows[j].row <= 3) j++;
      const lo = rows[i].row, hi = rows[j].row;
      const got = libTook_('rows', () => sh.getRange(lo, 1, hi - lo + 1, 3 + LIB_PARTS).getValues());
      figsWarm_(got.map(v => libRowIn_(v).json)); /* the run's pictures in one round */
      for (let k = i; k <= j; k++) {
        const t = def.prefix + ':' + rows[k].d.id;
        const have = libRowIn_(got[rows[k].row - lo]);
        let content = null;
        /* (its pictures put back from the Figures book: what is served is what was written) */
        try { content = have.id === rows[k].d.id ? JSON.parse(figsIn_(have.json)) : null; } catch (err) { content = null; }
        if (!content && have.id !== rows[k].d.id && !fresh) { moved.push(t); continue; }
        if (!content) { missing.push(t); continue; }
        tasks[t] = content;
        libCacheChunks_(put, keyOf(t), have.json);
      }
      i = j + 1;
    }
    });
  });
  /* A KEPT INDEX THAT POINTS AT ANOTHER ROW IS STALE, NOT A MISSING ROW (deploy walk, 28 Dec: AQA 8145 June 2022 1AD's Mark scheme "opened to
     nothing" once and opened when walked again: rows moved under a kept index while an import ran, and the id read where its row had been was
     another's, so it was said missing and the page kept it empty). Those ids are read again once, the index fresh. tools/checks/lib-index-stale.js */
  libTook_('cache-put', () => libCacheWrite_(cache, put));
  if (moved.length) { const again = libTook_('again', () => libContent_(moved, true)); Object.assign(tasks, again.tasks); again.missing.forEach(t => missing.push(t));
    const lost = {}; again.missing.forEach(t => libCacheChunks_(lost, missOf(t), '1')); libCacheWrite_(cache, lost); }
  return { tasks: tasks, missing: missing };
}

/* ---------- THE TOOLS' COPY: out a page at a time, and back in (an admin's, from tools/content.js library) ---------- */
const LIB_EXPORT_MAX = LIB_.exportMax;
/* ONE PACK, AT MOST THIS MANY ROWS, whichever door it comes by (libPackCheck_). */
const LIB_IMPORT_MAX = LIB_.importMax;
function libExport_(fileKey, from, count) {
  const def = LIB_FILES[S(fileKey)];
  if (!def) return { error: text_('msg-which-file-one-of', { v1: Object.keys(LIB_FILES).join(', ') }) };
  if (libInTasks_(def)) {
    const all = libTasks_(def), ids = Object.keys(all), a0 = Math.max(0, Math.floor(Number(from) || 0));
    const n0 = Math.max(0, Math.min(LIB_EXPORT_MAX, Math.floor(Number(count) || LIB_EXPORT_MAX), ids.length - a0));
    return { success: true, file: S(fileKey), total: ids.length, from: a0, rows: ids.slice(a0, a0 + n0).map(id => {
      let content = null; try { content = JSON.parse(all[id].json); } catch (err) { content = null; }
      return { id: id, sum: all[id].sum, content: content }; }) };
  }
  /* (every book's rows one after another, a row counted once, from the book that holds it: backend/question-books.gs) */
  const where = libWhere_(def, '', null, true);
  if (!where.shelves.length) return { error: text_('msg-there-is-no-tab-yet', { v1: def.tab }) };
  const total = where.shelves.reduce((t, x) => t + Math.max(0, x.sh.getLastRow() - 1), 0);
  const a = Math.max(0, Math.floor(Number(from) || 0));
  const n = Math.max(0, Math.min(LIB_EXPORT_MAX, Math.floor(Number(count) || LIB_EXPORT_MAX), total - a));
  const rows = [];
  let skip = a, take = n;
  where.shelves.forEach(x => { const m = Math.max(0, x.sh.getLastRow() - 1); if (!take || skip >= m) { skip = Math.max(0, skip - m); return; }
    const k = Math.min(take, m - skip), r0 = 2 + skip; skip = 0; take -= k;
    x.sh.getRange(r0, 1, k, 3 + LIB_PARTS).getValues().forEach((c, i) => {
    const have = libRowIn_(c), w = have.id && where.at[have.id];
    if (!w || w.key !== x.key || w.row !== r0 + i) return;
    let content = null;
    try { content = JSON.parse(figsIn_(have.json)); } catch (err) { content = null; }
    rows.push({ id: have.id, sum: have.sum, content: content });
    }); });
  return { success: true, file: S(fileKey), total: total, from: a, rows: rows };
}
/* A TASK'S OWN ANSWER AGAINST ITS OWN SHAPE (457): § */
function libSelfTest_(fileKey, c) {
  if (S(fileKey) !== 'questions' || !c) return null;
  const choices = S(c.choices).split('|').filter(o => S(o));
  const right = S(c.choice_right).split('|')[0];
  if (choices.length >= 2) {
    if (!right) return { flag: 'it has ' + choices.length + ' options and no choice_right' };
    /* letters on a pick ("A,C"), numbers on an ordering (UNIFY AFTER 7, `choiceKeys_`) */
    const picks = right.split(',').map(v => S(v)).filter(v => v), ks = choiceKeys_(right)[0] || [];
    if (!picks.length || ks.length !== picks.length || ks.some(k => k > choices.length)) {
      return { refuse: 'its choice_right ' + right + ' is not among its ' + choices.length + ' options' };
    }
  }
  if (S(c.cells) && !S(c.cells).split(/(?<!&#?\w+);/).some(cell => { const w = S(cell.replace(/^[^=|]{1,60}?=/, '')); return w && w !== '-'; })) {
    return { refuse: 'its cells hold no answer to mark by' };
  }
  if (S(c.accept) && !S(c.accept).split('|').some(w => S(w))) return { refuse: 'its accept has no way in it' };
  if (S(c.draw_answer)) {
    let d = null;
    try { d = JSON.parse(S(c.draw_answer)); } catch (err) { d = null; }
    /* (an old key, or the one form with its pieces: js/mark-draw.js drawOne_) */
    if (!d || !((Array.isArray(d.items) && d.items.length) || (d.one === 1 && Array.isArray(d.pieces) && d.pieces.length))) return { refuse: 'its draw_answer is not a drawing to mark by' };
  }
  return null;
}

/* ---------- LIBRARY UPDATES FROM DRIVE (407): a session leaves lib-import-*.json in the owner's Drive; an admin's tile imports them ----------
   A session reaches Drive, not this script. docs/library.md. */
const LIB_DRIVE_FOLDER = 'family-library-imports';
const LIB_DRIVE_DONE = 'imported';
const LIB_DRIVE_NAME = /^lib-import-[A-Za-z0-9._:-]{1,80}\.json$/;
/* A PRESS STOPS STARTING FILES after this long, inside Apps Script's six minutes (a pack is at most LIB_IMPORT_MAX rows). */
const LIB_DRIVE_MS = 4 * 60 * 1000;
const LIB_DRIVE_LAST = 'LIB_IMPORT_LAST';
/* THE HOURLY RUN (443): its handler, and the property holding what the last automatic import that found files did. */
const LIB_DRIVE_HOURLY = 'libImportHourly';
const LIB_DRIVE_AUTO = 'LIB_IMPORT_AUTO';
/* THE WALK DOWN (a subfolder of packs): at most this many folders and files looked at a run; the rest wait for the next. */
const LIB_DRIVE_WALK_FOLDERS = LIB_.walkFolders;
const LIB_DRIVE_WALK_FILES = LIB_.walkFiles;

/* WHO OWNS IT, '' WHEN DRIVE WILL NOT SAY — only this account's own folder and files are read, never one shared with it. */
const libDriveOwner_ = f => { try { const o = f.getOwner && f.getOwner(); return o ? norm(o.getEmail()) : ''; } catch (err) { return ''; } };
function libDriveMine_(f) {
  if (f.isTrashed && f.isTrashed()) return false;
  let me = '';
  try { me = norm(Session.getEffectiveUser().getEmail()); } catch (err) { me = ''; }
  const owner = libDriveOwner_(f);
  return !me || !owner || owner === me;
}
function libDriveFind_(it) { while (it && it.hasNext()) { const f = it.next(); if (libDriveMine_(f)) return f; } return null; }
/* THE FOLDER, MADE IF IT IS MISSING (so a session finds it the first time), and its `imported` subfolder. */
function libDriveFolder_() {
  return libDriveFind_(DriveApp.getFoldersByName(LIB_DRIVE_FOLDER)) || DriveApp.createFolder(LIB_DRIVE_FOLDER);
}
function libDriveDone_(folder) {
  return libDriveFind_(folder.getFoldersByName(LIB_DRIVE_DONE)) || folder.createFolder(LIB_DRIVE_DONE);
}

/* A PAPER'S WORDS AT ONCE (owner, 5 Dec, Mark 2 step 24: a guest waited 4.5 s): the ids people asked for lately are kept (`lb-hot`, newest
   first, LIB_HOT_MAX), and every LIB_WARM_S the keep-awake reads them afresh into the cache, so a paper people use is never cold. The words stay
   in the script's own cache, never public. because: should.now+should.private */
const LIB_HOT_KEY = 'lb-hot', LIB_HOT_MAX = LIB_.hotMax, LIB_WARM_S = LIB_.warmHours * 60 * 60, LIB_WARM_AT = 'libWarmAt';
function libHotAdd_(cache, ids, put) {
  try {
    const had = libCacheGet_(cache, [LIB_HOT_KEY])[LIB_HOT_KEY], old = had ? JSON.parse(had) : [];
    const now = ids.map(S).filter(Boolean), seen = new Set(now), v = JSON.stringify(now.concat(old.filter(t => !seen.has(t))).slice(0, LIB_HOT_MAX));
    /* NOTHING NEW, NO WRITE (live, 31 Dec: a guest's mark took 3-15 s, 2-10 s of it this list rewritten only to move an id it already held to
       the front; the list is for the warm-up, which reads every id in it, so its order is no news). tools/checks/lib-hot-write.js */
    if (now.every(t => old.indexOf(t) !== -1)) return;
    if (put) libCacheChunks_(put, LIB_HOT_KEY, v); else libCachePut_(cache, LIB_HOT_KEY, v);
  } catch (err) { /* the list is extra; the answer stands */ }
}
function libWarm_() {
  const P = scriptProps_(), last = Number(P.getProperty(LIB_WARM_AT)) || 0;
  if (Date.now() - last < LIB_WARM_S * 1000 || !libReady_()) return 'lib warm: not due';
  const cache = rowCache_(), had = libCacheGet_(cache, [LIB_HOT_KEY])[LIB_HOT_KEY];
  let hot = []; try { hot = had ? JSON.parse(had) : []; } catch (err) { hot = []; }
  for (let i = 0; i < hot.length; i += LIB_PER_CALL) libContent_(hot.slice(i, i + LIB_PER_CALL), true);
  if (hot.length) libCachePut_(cache, LIB_HOT_KEY, JSON.stringify(hot));
  P.setProperty(LIB_WARM_AT, String(Date.now()));
  return 'lib warm: ' + hot.length;
}
