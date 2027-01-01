/* @family. — 10_core.gs (2 of 8) READING AND WRITING THE SHEET, and the small helpers everything uses. § */
const WEB_ADDRESS_RE = /^https?:\/\/\S+$/i; /* a whole web address, said once */
const JS_NAME_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/; /* a plain JavaScript name, said once */


/* Drop the per-request cache. § */
function clearCache() {
  Object.keys(_cache).forEach(k => { delete _cache[k]; });
  /* The open documents go too. A handler clearing the row cache because it has just written is
     asking for the sheet as it is NOW, and a held document object is the task it would be read
     through. */
  _open = {};
}

/* EVERY REQUEST STARTS FROM NOTHING (8 Dec, found by the Worker parity test): Apps Script may reuse one instance for many requests, and
   whatever a global held from the last one (the row cache, a memoised property, a viewer, a buffer) leaked into the next: a warm instance
   skipped an events_log row a fresh one wrote. doGet and doPost call this first, so warm and fresh answer and write the same. Every
   top-level `let`/`var` (and mutable `const` object) the backend runs is put back here; tools/checks/request-fresh.js fails one left out. */
function requestFresh_() {
  clearCache();
  WRITE_MISSES = []; READ_LOG_ = null; FN_TIMED_ = null; TASKS_WITH_BY_ = null; QUAL_FACTS_BY_ = null; BUILD_BY_ = null; POST_WROTE = false; ROW_CACHE_ = null; LIB_GEN_NOW_ = null; SETUP_RUNNING_ = false; PAYLOAD_DIRTY_ = false; PAYLOAD_KEEP_DEPTH_ = 0; PROPS_FACADE_ = null; SETTINGS_KEPT_ON_ = false; NET_VIEWER_ = null; JSONP_CB = '';
  LEDGER_ID_CACHE_ = ''; SIGN_IN_WRITES_ = null; KID_MEMO_ = null; KID_ROWS_WROTE_ = false; CACHE_LAST_ERR = ''; FIRST_LESSONS_ = null; OLD_ROWS_SEEN_ = null;
  DOCKET_ON_ = null; DOCKET_RAW_ = false; DOCKET_DROPS_ = null; STORE_WHOLE_ = false; VIDEOS_LAST_OK_ = false; VIDEOS_COLD_ = false;
  DOCKET_IDS_ON_ = null; WRITE_LOCK_DEPTH_ = 0; STORE_UNLOCKED_ = false; STORE_WROTE_ = false; STORE_HOLD_WROTE_ = false; STORE_IMG_SEEN_ = null; STORE_IMG_KEPT_ = false; STORE_IMG_ASKED_ = {}; STORE_OPS_ = []; DATA = {};
  NEW_ID_N_ = 0; langAt_ = null; langPick_ = ''; FIGS_SHEET_ = null; FIGS_AT_ = null; FIGS_MEM_ = {}; FIGS_FOLDER_ = null; FIGS_IDTAB_ = null; QUOTA_HELD_ = null; FIGS_BY_DRIVE_ = false; FETCH_BY_ = 'trigger';
  PAD_GRIDS.clear(); /* js/mark-draw.js: a figure's grid, worked out again per request */
  Object.keys(REL_SEEN_).forEach(k => { delete REL_SEEN_[k]; }); Object.keys(LIB_TOOK_).forEach(k => { delete LIB_TOOK_[k]; }); LIB_WHERE_KEPT_ = null; Object.keys(FIGS_IDS_NEW_).forEach(k => { delete FIGS_IDS_NEW_[k]; });
}

/* ---------- WHICH FILE, AND WHAT IT IS CALLED IN THERE § */
const tabNames_ = name => [name]; /* every tab under its glossary name since 20 Dec (constants.gs TAB) */
function sheetFor_(name) {
  const w = WHERE[name];
  if (!w) return { id: '', names: tabNames_(name), make: name, away: '(not in WHERE)' };
  return { id: FILES[w.file] || '',
           names: tabNames_(name),
           make: name, away: w.file };
}

/* ---------- `documents_()` WAS HERE, AND THERE IS NOTHING LEFT FOR IT TO READ § */

/* ---------- ONE OPEN PER FILE PER REQUEST § */
let _open = {};
function openCached_(id) {
  if (_open[id] !== undefined) return _open[id];
  let ss = null;
  const o0 = Date.now();
  try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; }
  if (typeof READ_LOG_ !== 'undefined' && READ_LOG_) READ_LOG_.push(['(open)', Date.now() - o0]);
  return (_open[id] = ss);
}

/** The first of those names that actually exists, or null. */
function findSheet_(at) {
  if (!at.id) return null;
  const ss = openCached_(at.id);
  if (!ss) return null;
  return tabFind_(ss, at.names);
}

/* ---------- THE TAB IO (Mark 2, 37: one reader and one writer per Ledger tab). Every cell any backend file reads or writes passes through
   these few calls, here and nowhere else (tools/checks/ledger-store.js holds it): read/readCols_/storeImg_ read a tab by its header,
   setCell/setCells/addRow/delRow write one, and beneath them a sheet is found, read, written, appended to and cut only here. because: should.safe */
/* THE FIRST OF `names` IN AN OPEN BOOK, or null. */
function tabFind_(ss, names) {
  for (let i = 0; ss && i < names.length; i++) { const sh = ss.getSheetByName(names[i]); if (sh) return sh; }
  return null;
}
/* A WHOLE TAB COPIED UNDER A NEW NAME IN ITS OWN BOOK (a rename job: the old tab kept), or the tab already of that name. */
function tabCopyAs_(sh, name) { const ss = sh.getParent(); return ss.getSheetByName(name) || sh.copyTo(ss).setName(name); }
/* EVERY TAB'S HEADER AS THE SHEET SAYS IT (a column rename job): [{ tab, headers }], backups left out. */
function tabHeadsRaw_() { return openCached_(ledgerId_()).getSheets().filter(sh => !/^backup_/.test(sh.getName()) && sh.getLastColumn())
  .map(sh => ({ tab: sh.getName(), headers: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim()) })); }
/* ONE HEADER CELL RENAMED IN PLACE (its column's cells untouched), under the write lock. */
function tabHeadRename_(tab, col, name) { withWriteLock_(() => { const sh = tabFind_(openCached_(ledgerId_()), [tab]); if (sh) tabPut_(sh, 1, col, [[name]]); }, { block: true }); clearCache(); }
/* A TAB OF THE LEDGER BY NAME (one in WHERE, or a job's backup beside people), made with `head` as its header row when asked and missing;
   an empty one made so is given its header too. */
function tabSheet_(name, head) {
  let sh = WHERE[name] ? findSheet_(sheetFor_(name)) : tabFind_(openCached_(ledgerId_()), [name]);
  if (!sh && head) sh = openCached_(ledgerId_()).insertSheet(name);
  if (sh && head && head.length && !sh.getLastRow()) tabPut_(sh, 1, 1, [head]);
  return sh;
}
/* A NEW TAB IN A BOOK, its header the first row (setup). */
function tabMake_(ss, name, head) { const sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); return sh; }
/* A TAB GONE (an expired backup). */
function tabDrop_(ss, name) { const sh = tabFind_(ss, [name]); if (sh) ss.deleteSheet(sh); return !!sh; }
/* THE HEADER ROW, each trimmed. */
/* A COLUMN'S NEW NAME READ AS ITS OLD ONE (owner, 20 Dec; none of the new names is a header anywhere: schema.json): a header renamed by its job
   (col-names-20dec) is read and written under the name the code says, so both names work during the switch. */
const colOldName_ = h => h; /* every header under its own name (col-names-20dec) */
function tabHead_(sh) { const lc = sh.getLastColumn(); return lc ? (sh.getRange(1, 1, 1, lc).getValues()[0] || []).map(h => colOldName_(String(h).trim())) : []; }
/* THE HEADER WIDENED BY `missing`, at the end (never inserted: that would move data under the wrong headers). */
function tabWiden_(sh, have, missing) {
  const need = have.length + missing.length;
  if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
  tabPut_(sh, 1, have.length + 1, [missing]);
}
/* `n` ROWS FROM ROW `r`, `w` CELLS WIDE FROM COLUMN `c` (1 unless given). */
/* EVERY CELL OF A TAB WITH DATA, in one call. */
function tabAll_(sh) { return sh.getDataRange().getValues(); }
function tabRows_(sh, r, n, w, c) { return n > 0 && w > 0 ? sh.getRange(r, c || 1, n, w).getValues() : []; }
/* CELLS WRITTEN AT ROW `r`, COLUMN `c`; `text` keeps each as written (no number or date made of it). */
function tabPut_(sh, r, c, rows, text) {
  if (!rows.length) return;
  if (storeUnlocked_(sh)) return storeLocked_(() => tabPut_(sh, r, c, rows, text));
  const g = sh.getRange(r, c, rows.length, rows[0].length);
  (text ? g.setNumberFormat('@') : g).setValues(rows);
  storeOp_(sh, { at: r, n: rows.length });
  payloadWrote_(sh);
}
/* THE PAYLOAD COUNTER IS BUMPED BY THE WRITE ITSELF (owner, 28 Dec: rebuild only for changes a payload reads; the Ledger file's time moved for
   every events_log row and every library row, and every returning sign-in rebuilt): every write goes through tabPut_, tabAppend_ or tabCut_
   (tools/checks/payload-writes.js holds it), and each one to a tab a payload reads marks the payload written. The tabs no payload reads (the
   log, sent fresh; the library's) never do; a write made under keepPayload is the writer's word that no kept payload reads it. The counter
   is bumped once the write lock is let go, or at once for a write outside it. The kept payload's key is that counter alone. */
const PAYLOAD_FREE_TAB_ = n => n === TAB.events_log || /^lib_/.test(n);
/* (PAYLOAD_DIRTY_ and PAYLOAD_KEEP_DEPTH_ live beside the lock that reads them, write-lock.gs) */
function payloadWrote_(sh) {
  let n = ''; try { n = S(sh.getName()); } catch (err) { n = ''; }
  if (PAYLOAD_FREE_TAB_(n) || PAYLOAD_KEEP_DEPTH_ > 0) return;
  POST_WROTE = true;
  if (typeof WRITE_LOCK_DEPTH_ === 'number' && WRITE_LOCK_DEPTH_ > 0) { PAYLOAD_DIRTY_ = true; return; }
  clearPayloadCache();
}
/* EVERY WRITE TO THE STORE TAB IS MADE UNDER THE WRITE LOCK (instant feel, 29 Dec: two requests writing the tasks tab unlocked could each
   overwrite the other's rows, and a kept copy of the tab can only be trusted if its writers take turns): a write found outside a hold takes
   one, blocking, for itself; a hold that could not be had goes ahead as the lock's `block` always has, and says so (STORE_UNLOCKED_), so
   nothing kept is trusted from that request. tools/checks/store-locked.js */
var STORE_OPS_ = [], STORE_IMG_ASKED_ = {}, STORE_UNLOCKED_ = false, STORE_WROTE_ = false, STORE_HOLD_WROTE_ = false, STORE_IMG_SEEN_ = null, STORE_IMG_KEPT_ = false;
/* THE STORE'S IMAGE KEPT BETWEEN REQUESTS, UNDER A STAMP (instant feel, 29 Dec: live, every sign-in read the whole tasks tab, 1.0-1.8 s): every
   store write is under the lock (above), and each hold that wrote the store puts a new stamp as it is let go (write-lock.gs), as does an edit by
   hand (onSheetChange). A request reads the stamp in the same call as the kept image, before any sheet read; the image is used only while its
   stamp is still the stamp. A request that read the whole tab from the sheet, wrote none of it, and never went ahead unlocked keeps it, tagged
   with the stamp it saw before reading. A writer's stamp lands after its rows, so an image read mid-write carries an older stamp and is
   never used. No stamp yet: one is put before the sheet is read. tools/checks/store-image-kept.js */
const STORE_IMG_KEY_ = () => 'img|' + TAB.tasks + '|' + BACKEND_VERSION, STORE_STAMP_ = 'img|stamp';
function storeStampNew_() { const c = payloadCache_(); if (!c) return null; const v = Utilities.getUuid(); try { c.put(STORE_STAMP_, v, CORE_.cacheS); } catch (err) { return null; } return v; }
function storeImgFromKept_() {
  const also = {}; also[STORE_STAMP_] = null;
  const body = cacheGet_(STORE_IMG_KEY_(), also), now = also[STORE_STAMP_];
  let k = null; if (body) { try { k = JSON.parse(body); } catch (err) { k = null; }
    if (k && now && k.s === now && Array.isArray(k.h) && Array.isArray(k.v)) { if (READ_LOG_) READ_LOG_.push(['(img kept: used)', 0]); return k; } }
  if (READ_LOG_) READ_LOG_.push(['(img ' + (!body ? 'none kept' : !now ? 'no stamp' : 'stamp moved') + ')', 0]);
  /* THE OLD COPY'S KINDS KEPT TOO (live, 30 Dec: after a write, a page load kept a new image of its own kinds only, so the next sign-in read the
     family rows from the sheet, 200-330 ms): this request reads the whole store (storeImg_), so those rows are in hand at no cost. */
  (Array.isArray(k && k.a) ? k.a : []).forEach(x => { STORE_IMG_ASKED_[S(x)] = true; });
  STORE_IMG_SEEN_ = now || storeStampNew_(); /* the stamp before the sheet is read: what a kept copy of this read is tagged with */
  return null;
}
/* A KEPT IMAGE THAT HAD TO READ MORE ROWS IS KEPT AGAIN WITH THEM, its kinds and this request's (live, 30 Dec: an image kept by a page load lacked
   the family links a sign-in asks, so every sign-in read them from the sheet, opening the file). */
/* ONLY THE ROWS THIS REQUEST ASKED FOR (live, 29 Dec: the whole tab's image was 4.2 MB, the library's rows nearly all of it; a sign-in asks
   seven kinds): their rows by number, and every row's kind and key, packed in runs, so a later ask of another kind reads its own rows from the
   sheet by number while the stamp stands. */
const rle_ = a => a.reduce((o, x) => { const l = o[o.length - 1]; if (l && l[0] === x) l[1]++; else o.push([x, 1]); return o; }, []);
const unrle_ = a => [].concat(...a.map(([x, n]) => Array(n).fill(x)));
function storeImgKeep_() {
  const img = _cache['~img:' + TAB.tasks];
  if (!img || (STORE_IMG_KEPT_ && !img.grew) || !STORE_IMG_SEEN_ || STORE_WROTE_ || STORE_UNLOCKED_ || !img.kindOf.length) { if (READ_LOG_ && img && !(STORE_IMG_KEPT_ && !img.grew)) READ_LOG_.push(['(img not kept: ' + (STORE_WROTE_ ? 'the store was written' : STORE_UNLOCKED_ ? 'unlocked' : 'no stamp seen') + ')', 0]); return; }
  const v = [];
  for (let r = 2; r < img.keyOf.length + 2; r++) { if (!STORE_IMG_ASKED_[img.keyOf[r - 2]]) continue; const o = img.loaded[r];
    if (!o) { if (READ_LOG_) READ_LOG_.push(['(img not kept: a row asked for was not read)', 0]); return; }
    v.push([r].concat(img.headers.map(h => (h ? (o[h] instanceof Date ? { d: o[h].getTime() } : o[h]) : '')))); }
  const body = JSON.stringify({ s: STORE_IMG_SEEN_, h: img.headers, k: rle_(img.kindOf), y: rle_(img.keyOf), a: Object.keys(STORE_IMG_ASKED_), v });
  /* (live, 30 Dec: the kinds a sign-in asks are ~1.9 MB; past the parts asked with the head, the rest is one more call: two in all, against a
     whole-tab read of 1.0-1.4 s. A copy the cache will not take is said, and the next request reads the sheet.) */
  const err = cachePut_(STORE_IMG_KEY_(), body, CORE_.cacheS); STORE_IMG_KEPT_ = true; img.grew = false; if (READ_LOG_) READ_LOG_.push(['(img ' + (err ? 'not kept: ' + err : 'kept: ' + body.length + ' bytes') + ')', 0]);
}
function storeUnlocked_(sh) { let n = ''; try { n = S(sh.getName()); } catch (err) { n = ''; } if (n !== TAB.tasks) return false;
  STORE_WROTE_ = true; STORE_HOLD_WROTE_ = true; if (typeof BUILD_BY_ !== 'undefined' && BUILD_BY_) buildIndexDrop_(); /* (the store written: a new stamp once the hold is let go, and this request keeps no image) */
  return !(typeof WRITE_LOCK_DEPTH_ !== 'number' || WRITE_LOCK_DEPTH_ > 0); }
function storeLocked_(fn) { return withWriteLock_(fn, { block: true, brief: true }); }
/* ROWS ADDED BELOW THE LAST: one at a time as Sheets appends them (each atomic), or as one block kept as text. */
function tabAppend_(sh, rows, text) {
  if (storeUnlocked_(sh)) return storeLocked_(() => tabAppend_(sh, rows, text));
  if (text) { tabPut_(sh, sh.getLastRow() + 1, 1, rows, true); return; }
  const at = storeIs_(sh) ? sh.getLastRow() + 1 : 0;
  rows.forEach(r => sh.appendRow(r));
  if (at) storeOp_(sh, { at, n: rows.length });
  payloadWrote_(sh);
}
/* ROWS DELETED BY NUMBER, in runs from the bottom so the numbers above stay true. Only rows of `sh`: a row number is that sheet's alone. */
function tabCut_(sh, at) {
  if (storeUnlocked_(sh)) return storeLocked_(() => tabCut_(sh, at));
  const r = at.slice().sort((a, b) => b - a).filter((x, i, l) => x > 1 && l.indexOf(x) === i);
  for (let i = 0; i < r.length;) {
    let j = i;
    while (j + 1 < r.length && r[j + 1] === r[j] - 1) j++;
    sh.deleteRows(r[j], j - i + 1);
    i = j + 1;
  }
  if (r.length) storeOp_(sh, { cut: r });
  if (r.length) payloadWrote_(sh);
  return r.length;
}

/* ---------- THE ONE STORE (owner, 17 Nov): a tab whose kind kinds.json `ledger.moved` lists is read from, and written to, the tasks tab. */
/* Every reader still asks `read(tab)` and gets { sheet, headers, rows } shaped as the tab was; setCell/setCells/addRow/delRow see `t.moved`. */
/* A moved kind is the store's alone: its old tab is locked and never read or written again. */
/* the owner's settled way (data/settings/settings.json choices): choices:records. because: owner */
function storeMoved_(name) {
  const K = TASK_STORE_KINDS, out = [];
  (K.moved || []).forEach(k => { const s = K.kinds[k] && K.kinds[k].sheet; if (s && s.tab === name && !s.blob) out.push(k); });
  /* A KIND THAT RIDES ON A MOVED KIND'S TAB (tutor on people) comes with it. */
  if (out.length) Object.keys(K.kinds).forEach(k => { const s = K.kinds[k].sheet; if (s.via && out.indexOf(s.via) !== -1 && out.indexOf(k) === -1) out.push(k); });
  return out.length ? out : null;
}
/* A VALUE AS SHEETS WOULD HAVE HANDED IT OVER: {"$d": serial} is a Date in the script's time zone; numbers, ticks and text are as stored. */
function storeCell_(v) {
  if (v && typeof v === 'object' && typeof v.$d === 'number') {
    const days = Math.floor(v.$d), d = new Date(CORE_.sheetsDay0[0], CORE_.sheetsDay0[1], CORE_.sheetsDay0[2]);
    d.setDate(d.getDate() + days);
    d.setMilliseconds(Math.round((v.$d - days) * DAY_MS_));
    return d;
  }
  return v;
}
function storeCellOut_(v) {
  /* A LEADING ' MEANS "TEXT" TO SHEETS, which keeps the rest and drops the mark (`week_of` is written so); the store does the same. */
  /* AND A TYPED WORD BECOMES WHAT SHEETS MAKES OF IT: "TRUE"/"FALSE" a tick, "12" or "-0.5" a number (not "012", which cellSafe_ marks as text). */
  if (typeof v === 'string') {
    if (v.charAt(0) === "'") return v.slice(1);
    if (BOOL_WORD_RE.test(v)) return /^true$/i.test(v);
    if (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v)) return Number(v);
    return v;
  }
  if (!(v instanceof Date) || isNaN(v)) return v;
  const base = new Date(CORE_.sheetsDay0[0], CORE_.sheetsDay0[1], CORE_.sheetsDay0[2]), mid = new Date(v.getFullYear(), v.getMonth(), v.getDate());
  return { $d: Math.round((mid - base) / DAY_MS_) + (v - mid) / DAY_MS_ };
}
/* AN EVENT KIND'S ROWS ARE IN THE EVENTS TAB ({at, who, kind, what, task, data}), the old row whole in `data`; an task kind's in the tasks tab (store-tasks.gs). */
const STORE_MARK = '~moved';
function storeIsEvents_(kinds) { const s = TASK_STORE_KINDS.kinds[kinds[0]].sheet; return s.to === 'events' ? s : null; }
/* ---------- ONLY THE ROWS A REQUEST ASKS FOR (17 Nov): the tasks and events tabs are read as their `kind` column first, */
/* then just the runs of rows of the kinds asked, so a request that wants the venues never reads the health log. One image */
/* per tab per request, in the request cache (`clearCache` drops it); writes go through it as through any table. */
/* THE CORE'S OWN TIMES AND SIZES, ONE TABLE (owner, 14 Dec: a module's numbers named once): Sheets' day zero (`sheetsDay0`, 30 Dec 1899:
   a date cell's number counts days from it), the rows a stored tab leaves between kinds (`storeGap`), the cache's longest life (`cacheS`,
   six hours, its ceiling) and largest piece (`cacheChunk`, under its 100 KB), how long one's own Ledger write counts as known (`ownMs`, its
   mark kept `ownS`), a signed-in warm-up's span and most (`warmMs`, `warmMax`), the settings kept (`settingsS`), and the year a blank date
   of birth was once written as (`blankDobYear`). */
const CORE_ = { cacheFirstParts: 2, signOutMost: 100, sheetsDay0: [1899, 11, 30], storeGap: 40, cacheS: 21600, cacheChunk: 90000, ownMs: 20000, ownS: 600, warmMs: 240000, warmMax: 40, settingsS: 600, blankDobYear: 2000, uncached: ['run', 'setup', 'pages', 'receipts', 'triggers', 'debugTiming', 'health'], settingsTabs: ['config', 'options', 'pricing'], deletedHeads: ['at', 'kind', 'id', 'item'] };
const STORE_GAP_ = CORE_.storeGap;
/* A KIND'S PARTS (11 Dec): rows of one kind that only their own reader wants (the library's private halves, tasks with ids `in:...`) are a
   part, keyed `kind/prefix` by their id's prefix. The image's index is each row's key, read from the kind and id columns, so a read of a kind
   loads only its plain rows and a part is loaded only when asked for by its key (storePart_). Any module may name parts (storePartsFrom_). */
const storePart_ = (kind, prefix) => kind + '/' + prefix;
function storeParts_() {
  const out = {};
  [typeof libTaskParts_ === 'function' ? libTaskParts_() : []].forEach(l => l.forEach(p => { (out[p.kind] = out[p.kind] || {})[p.prefix] = 1; }));
  return out;
}
function storeKeyPure_(parts, kind, id) {
  const p = parts[kind], m = p && /^([a-z]{1,3}):./.exec(id);
  return m && p[m[1]] ? storePart_(kind, m[1]) : kind;
}
const storeKeyOf_ = r => storeKeyPure_(storeParts_(), S(r && r.kind), S(r && r.id));
/* A STORED KIND'S OLD NAME READ AS ITS NEW ONE (owner, 20 Dec; job entry-kind-20dec rewrites the cells): both read the same during the switch. */
const kindNow_ = k => k; /* every kind under its own name (entry-kind-20dec proven live) */
/* EVERY RAW KIND CELL OF A TAB (a kind rename job): [{ row, kind }] as the sheet holds them. */
function tabKindsRaw_(tab) { const sh = findSheet_(sheetFor_(tab)); if (!sh || sh.getLastRow() < 2) return []; const H = tabHead_(sh), kc = H.indexOf('kind'); if (kc < 0) return [];
  return tabRows_(sh, 2, sh.getLastRow() - 1, 1, kc + 1).map((r, i) => ({ row: i + 2, kind: S(r[0]) })); }
/* ONE KIND CELL WRITTEN IN PLACE, under the write lock. */
function tabKindSet_(tab, row, kind) { withWriteLock_(() => { const sh = findSheet_(sheetFor_(tab)), kc = tabHead_(sh).indexOf('kind'); if (kc >= 0) tabPut_(sh, row, kc + 1, [[kind]]); }, { block: true }); }
/* THE IMAGE FROM ITS KEPT COPY: the rows, their kinds and keys as a sheet read gives them; the sheet itself found only when a write asks for it. */
function storeImgOf_(k) {
  let sh; const img = { headers: k.h.slice(), rows: [], kindOf: unrle_(k.k), keyOf: unrle_(k.y), loaded: {}, kept: true };
  Object.defineProperty(img, 'sheet', { enumerable: true, get: () => (sh === undefined ? (sh = findSheet_(sheetFor_(TAB.tasks))) : sh), set: v => { sh = v; } });
  k.v.forEach(v => { const o = { _row: v[0] }; img.headers.forEach((h, c) => { const x = v[c + 1]; if (h) o[h] = x && typeof x === 'object' && 'd' in x ? new Date(x.d) : x; });
    img.loaded[o._row] = o; img.rows.push(o); });
  return img;
}
function storeImg_(tab, kinds) {
  const ck = '~img:' + tab;
  if (tab === TAB.tasks) (kinds || []).forEach(x => { STORE_IMG_ASKED_[x] = true; }); /* (the kinds this request asked: the rows a kept image holds) */
  let img = _cache[ck];
  /* EVERY REQUEST, NOT ONLY A PAYLOAD'S (30 Dec, live: a returning open's sign-in check and every POST read the people rows from the sheet,
     1.2-2.1 s, before the payload's own build could use the kept image): the stamp guards it for any reader, and a writer's rows are read
     inside its lock, where the stamp is the image's. */
  if (!img && tab === TAB.tasks) { const k = storeImgFromKept_(); if (k) img = storeImgOf_(k);
    if (img) { _cache[ck] = img; STORE_IMG_KEPT_ = true; STORE_IMG_SEEN_ = k.s; (k.a || []).forEach(x => { STORE_IMG_ASKED_[x] = true; }); } }
  if (!img) {
    const f0 = Date.now(), sheet = findSheet_(sheetFor_(tab));
    if (READ_LOG_) READ_LOG_.push(['(find ' + tab + ')', Date.now() - f0]);
    img = { sheet: sheet, headers: [], rows: [], kindOf: [], loaded: {} };
    const lr = sheet ? sheet.getLastRow() : 0, lc = sheet ? sheet.getLastColumn() : 0;
    /* THE LOG IN ONE READ (owner, 31 Dec: a signed-in open read the log three times, its header, its kind column, then its who column): the
       log's own columns (store-tasks.gs TAB_HEADS) say where who and kind are; those two side by side are read with the header row in one
       call, and trusted only when that row names them where the columns say (else the old three reads). tools/checks/signin-reads.js */
    const LH = tab === TAB.events_log && typeof TAB_HEADS === 'object' ? TAB_HEADS.events_log : null, lw = LH ? LH.indexOf('who') : -1, lk = LH ? LH.indexOf('kind') : -1;
    if (lr && lc && LH && lw >= 0 && lk === lw + 1 && lc === LH.length) {
      const two = tabRows_(sheet, 1, lr, 2, lw + 1);
      if (S(two[0][0]) === 'who' && S(two[0][1]) === 'kind') { img.headers = LH.slice(); img.kindOf = two.slice(1).map(r => kindNow_(S(r[1]))); img.whoOf = two.slice(1).map(r => key(r[0])); }
    }
    if (lr && lc && !img.headers.length) {
      img.headers = tabHead_(sheet);
      const kc = img.headers.indexOf('kind');
      /* THE KEYS: a kind with parts has its rows' ids read too, only where some kind has parts; the id and kind columns side by side are read
         in ONE sheet call (owner, 10 Dec: signed in was slow; every signed-in request read the whole tasks tab's kind column, then its id column). */
      const parts = storeParts_(), ic = img.headers.indexOf('id'), both = ic >= 0 && Math.abs(ic - kc) === 1 && Object.keys(parts).length;
      const lo = both ? Math.min(ic, kc) : kc, cols = lr > 1 && kc >= 0 ? tabRows_(sheet, 2, lr - 1, both ? 2 : 1, lo + 1) : [];
      if (lr > 1 && kc >= 0) img.kindOf = cols.map(r => kindNow_(S(r[kc - lo])));
      if (lr > 1 && ic >= 0 && Object.keys(parts).length && img.kindOf.some(k => parts[k])) {
        const ids = both ? cols.map(r => [r[ic - lo]]) : tabRows_(sheet, 2, lr - 1, 1, ic + 1);
        img.keyOf = img.kindOf.map((k, i) => storeKeyPure_(parts, k, S(ids[i][0])));
      }
    }
    if (!img.keyOf) img.keyOf = img.kindOf.slice();
    _cache[ck] = img;
  }
  const need = [];
  /* ONE READ OF THE STORE TAB FOR A PAYLOAD (live, 15 Dec: a sign-in read the store's people, then its tasks, then its notes, ~3 s in three sheet calls):
     a request that builds a payload (STORE_WHOLE_: a sign-in carrying one, a page load built afresh) takes every row at its first touch, in one
     call; any other request only the kinds it asks. tools/checks/signin-reads.js counts it. */
  const whole = STORE_WHOLE_ && tab !== TAB.events_log && !img.kept; /* the store, not the log; a kept image's other rows only when asked */
  img.keyOf.forEach((k, i) => { if ((whole || kinds.indexOf(k) !== -1) && !img.loaded[i + 2]) need.push(i + 2); });
  /* ONE CALL PER SPAN, NOT PER RUN (5 Dec): rows of a kind scattered by later appends (a Docket's rows) are read as one span when the */
  /* gaps between them are short, the rows between passed over, so a request pays a few sheet calls rather than one per run. */
  const wanted = {}; need.forEach(r => { wanted[r] = true; });
  for (let a = 0; a < need.length;) {
    let b = a;
    while (b + 1 < need.length && need[b + 1] - need[b] <= STORE_GAP_) b++;
    const vals = tabRows_(img.sheet, need[a], need[b] - need[a] + 1, img.headers.length);
    vals.forEach((v, j) => {
      if (!wanted[need[a] + j]) return;
      const o = { _row: need[a] + j };
      img.headers.forEach((h, c) => { if (h) o[h] = v[c]; });
      if (o.kind !== undefined && kindNow_(S(o.kind)) !== S(o.kind)) o.kind = kindNow_(S(o.kind));
      img.loaded[o._row] = o; if (img.kept) img.grew = true; /* (a kept image that needed more rows: kept again, with them, at the end) */
      /* THE IMAGE IS THE SHEET: its rows kept in the sheet's own order, whichever kinds were loaded first (no order chosen here). */
      const k = img.rows.length && img.rows[img.rows.length - 1]._row > o._row ? img.rows.findIndex(x => x._row > o._row) : -1;
      if (k < 0) img.rows.push(o); else img.rows.splice(k, 0, o);
    });
    a = b + 1;
  }
  return img;
}
/* A STORED TAB'S OWN COLUMNS: SCHEMA's, else its kind's kinds.json `sheet.columns`. */
function storeBase_(name, kinds) {
  const own = kinds.map(k => TASK_STORE_KINDS.kinds[k].sheet.columns).find(Boolean) || [];
  return (typeof SCHEMA === 'object' && SCHEMA[name]) || own;
}
function storeRead_(name, kinds) {
  const ev = storeIsEvents_(kinds), th = !ev, col = 'data';
  /* EVERY TASK KIND IS READ FROM TASKS (owner, 4 Dec: every move proven; the tasks tab is no longer read here), its details joined back from its parts. */
  /* THE TASKS WITH THE DOCKET'S OWN ROWS (sign-in profile, 10 Dec): the Docket is read as tasks and its head rows (store-docket.gs docketImg_),
     so the two are brought in the same sheet calls; the rows kept are still only the kinds asked (below). */
  const it = storeImg_(ev ? TAB.events_log : TAB.tasks, th && kinds.indexOf('task') !== -1 && typeof DOCKET_KIND === 'string' ? kinds.concat(DOCKET_KIND) : kinds);
  const dOf = r => { if (th) return taskDetails_(storeTaskShape_(S(r.kind)), r); try { return JSON.parse(S(r[col]) || '{}'); } catch (err) { return {}; } };
  /* ONLY THE ROWS OF THE KEYS ASKED (a part loaded earlier in this request is not a kind's row). */
  const all = it.rows.filter(r => kinds.indexOf(th ? storeKeyOf_(r) : S(r.kind)) !== -1);
  /* THE MARKER ROW (id `~moved`, or what `~moved` for an event kind) says the kind has moved and holds its tab's columns, */
  /* so a kind whose last row was deleted stays here (never falls back to its stale old tab) and a new row gets every column. */
  const isMark = r => S(ev ? r.what : r.id) === STORE_MARK, marks = all.filter(isMark);
  /* IN TASKS, ONE ROW PER ID (tasksOnce_): a later identical copy is passed over; a differing one stops the read rather than choose. */
  /* A DOCKET TASK IS A TASK ROW, but never one of the task list's (store-docket.gs): Find › Tasks shows what it showed. */
  /* A LIBRARY ROW IS A TASK ROW TOO (library-tasks.gs) but a part of its own (storeParts_): never loaded, never a list's. because: should.private */
  let mine = all.filter(r => !isMark(r) && !(typeof docketIsRow_ === 'function' && docketIsRow_(r)));
  if (th) {
    const once = tasksOnce_(mine, r => (S(r.id) ? S(r.kind) + '\u0001' + S(r.id) : '') /* an empty id is never merged (tasksOnce_; live 25 Dec: two id-less family links stopped every family read) */, (x, y) => taskKey_(x.id, dOf(x)) === taskKey_(y.id, dOf(y)));
    if (once.clash.length) throw new Error('things holds two different rows for ' + once.clash.length + ' id(s) of ' + kinds.join(', ') + ': nothing read'); // because: should.safe (never choose between two facts)
    mine = once.rows;
  }
  /* NO MARKER AND NO ROWS: still the store's (the fallback to the old tab is gone, 17 Nov), with SCHEMA's columns for a first row, */
  /* else the kind's own kinds.json `sheet.columns` (a kind new to the store, with no old tab: the owner's food, tasks, 17 Nov). */
  /* A KIND WITH NO MARKER (owner, 5 Dec: the marks retired, job marks-gone-5dec) starts from those same columns, so a header never hangs on a marker row. */
  const headers = marks.length ? [] : storeBase_(name, kinds).slice(), rows = [];
  marks.forEach(r => { const d = dOf(r); (d._headers || []).forEach(h => { if (h && headers.indexOf(h) < 0) headers.push(h); }); });
  mine.forEach((r, i) => {
    const d = dOf(r);
    /* ITS ROW NUMBER AS THE OLD TAB HAD IT (the migration keeps the order): ids made of `_row` stay the same. */
    const row = { _row: i + 2 };
    /* THE TASKS ROW BEHIND IT, kept out of sight so no payload carries it. */
    Object.defineProperty(row, '_item', { value: r, enumerable: false, writable: true });
    Object.keys(d).forEach(h => { if (headers.indexOf(h) < 0) headers.push(h); row[h] = storeCell_(d[h]); });
    rows.push(row);
  });
  return { sheet: it.sheet, headers, rows, moved: { name, kinds, items: it, ev, th, marks } };
}
/* `fields` named: only those change, laid over the row AS THE SHEET HOLDS IT NOW (read fresh), so two requests that each */
/* change a different detail of one row (a PIN and a photo) both land, as two cell writes on the old tab did. */
function storeSave_(t, row, fields) {
  if (typeof WRITE_LOCK_DEPTH_ === 'number' && !WRITE_LOCK_DEPTH_) return storeLocked_(() => storeSave_.apply(null, arguments)); /* one hold for the row's cells, read fresh and written */
  if (row && (S(row.task_id) === SITE_TASK || S(row.id) === SITE_TASK) && typeof siteHoldersDrop_ === 'function') siteHoldersDrop_(); /* the one store write: who holds the site asked afresh */
  const it = t.moved.items, ev = t.moved.ev, th = t.moved.th;
  let d = {};
  if (fields && th) {
    const v = tabRows_(it.sheet, row._item._row, 1, it.headers.length)[0], fresh = { kind: row._item.kind };
    it.headers.forEach((h, c) => { if (h) fresh[h] = v[c]; });
    d = taskDetails_(storeTaskShape_(S(fresh.kind)), fresh);
    fields.forEach(h => { d[h] = storeCellOut_(row[h]); });
  } else t.headers.forEach(h => { if (row[h] !== undefined) d[h] = storeCellOut_(row[h]); });
  if (th) { storeTaskPut_(it, row._item, S(row._item.kind), d); return; }
  const data = JSON.stringify(d);
  setCells(it, row._item, { at: row[ev.at] ?? '', who: row[ev.who] ?? '', what: ev.what ? row[ev.what] ?? '' : '', target_task: ev.target_task ? row[ev.target_task] ?? '' : '', data: data });
}
function storeAdd_(t, obj) {
  const K = TASK_STORE_KINDS.kinds, home = t.moved.kinds.find(k => !K[k].sheet.via), sh = K[home].sheet;
  Object.keys(obj).forEach(h => { if (t.headers.indexOf(h) < 0) t.headers.push(h); });
  const id = [].concat(sh.id || []).map(c => S(obj[c])).join(':');
  const b = sh.kindBy, kind = kindByHolds_(b, obj) ? b.kind : home;
  /* AN ID ALREADY IN TASKS IS NOT ADDED AGAIN (one row per id). because: site.holds+should.once (each fact in one place) */
  if (t.moved.th && id && t.rows.some(r => r._item && S(r._item.kind) === kind && S(r._item.id) === id)) throw new Error('that ' + kind + ' is already kept');
  const task = t.moved.ev ? addRow(t.moved.items, { at: '', who: '', kind: home, what: '', target_task: '', data: '{}' })
                          : addRow(t.moved.items, { id: id, kind: kind, extras: '{}' });
  /* AND THE IMAGE KNOWS THE NEW ROW, so a read of that kind later in this request finds it. */
  if (task && t.moved.items.kindOf) { t.moved.items.kindOf[task._row - 2] = S(task.kind); if (t.moved.items.keyOf) t.moved.items.keyOf[task._row - 2] = t.moved.th ? storeKeyOf_(task) : S(task.kind); t.moved.items.loaded[task._row] = task; }
  /* A NEW ROW HAS EVERY COLUMN, blank where not given, as an appended sheet row has. */
  const row = Object.assign({ _row: t.rows.length + 2 }, Object.fromEntries(t.headers.map(h => [h, ''])), obj);
  Object.defineProperty(row, '_item', { value: task, enumerable: false, writable: true });
  storeSave_(t, row);
  t.rows.push(row);
  return row;
}

/* ---------- THE LOGS KEEP THEIR LAST N DAYS (17 Nov): health and lens events older than settings.json safety.keepDays (the owner's keep days, 30 Nov) */
/* are deleted from the events tab, in runs, newest first so the row numbers below stay true. Run by tidyOldRows. */
/* A MOVED TAB'S COLUMNS, as ensureSchema_ asks: SCHEMA's that its marker row lacks are added to the marker. */
function storeSchema_(name, cols) {
  const t = read(name);
  if (!t.moved) return 'moved, but the items tab has none of it yet';
  const mark = (t.moved.marks || [])[0];
  if (!mark) { const gap = (cols || []).filter(c => t.headers.indexOf(c) === -1); return gap.length ? 'in the store, lacking ' + gap.join(', ') : 'in the store, up to date'; }
  const col = 'data';
  let d = {};
  if (t.moved.th) d = taskDetails_(storeTaskShape_(S(mark.kind)), mark);
  else try { d = JSON.parse(S(mark[col]) || '{}'); } catch (err) { d = {}; }
  const have = d._headers || [], missing = (cols || []).filter(c => have.indexOf(c) === -1);
  if (!missing.length) return 'in the store, up to date';
  d._headers = have.concat(missing);
  if (t.moved.th) storeTaskPut_(t.moved.items, mark, S(mark.kind), d);
  else setCell(t.moved.items, mark, col, JSON.stringify(d));
  clearCache();
  return 'in the store: added ' + missing.length + ' column(s): ' + missing.join(', ');
}
/* WHICH EVENT ROWS ARE TRIMMED, AND THE DETAIL THAT DATES EACH: data/settings/settings.json `storeTrim`. because: site.holds */
const STORE_TRIM_KINDS = Object.keys(SHARED_SETTINGS.storeTrim);
function storeTrim_(days) {
  const keep = Number(days) > 0 ? Number(days) : SHARED_SETTINGS.safety.keepDays;
  const cut = Date.now() - keep * DAY_MS_, img = storeImg_(TAB.events_log, STORE_TRIM_KINDS);
  if (!img.sheet || img.headers.indexOf('data') < 0) return { kept: keep, deleted: 0 };
  /* because: should.private (old event rows trimmed after the owner's keep days, settings.json safety.keepDays) */
  const at = r => { const v = storeCell_((() => { try { return JSON.parse(S(r.data) || '{}'); } catch (err) { return {}; } })()[STORE_TRIM_AT[S(r.kind)]]); return v instanceof Date ? v.getTime() : (Date.parse(S(v)) || 0); };
  const gone = img.rows.filter(r => STORE_TRIM_KINDS.indexOf(S(r.kind)) !== -1 && S(r.what) !== STORE_MARK && at(r) && at(r) < cut)
    .map(r => r._row).sort((a, b) => b - a);
  tabCut_(img.sheet, gone);
  if (gone.length) { POST_WROTE = true; clearCache(); }
  return { kept: keep, deleted: gone.length };
}
const STORE_TRIM_AT = SHARED_SETTINGS.storeTrim;

/* READS TIMED WHEN ASKED (`debugTiming` on a POST, dopost.gs): each tab first read in the request, and how long it took. */
var READ_LOG_ = null;
/* A REQUEST THAT BUILDS A PAYLOAD READS THE STORE TAB WHOLE, once (storeImg_); set by doPost and doGet at their start. */
var STORE_WHOLE_ = false;
/* A STEP TIMED BESIDE THE READS when `debugTiming` asks (a write, a check): its name and milliseconds. */
function timed_(name, fn) { if (!READ_LOG_) return fn(); const a = Date.now(); try { return fn(); } finally { READ_LOG_.push(['(' + name + ')', Date.now() - a]); } }
/* THE ONE READ BY KIND (owner direction, 9 Dec: one Ledger table of tasks plus details, eventually): code outside the store layer names a
   kind, never a tab; its tab is the kind's kinds.json `sheet.tab` (through `via`), so a one-table move changes only this layer.
   tools/checks/store-layer.js. because: should.once */
function storeTabOf_(kind) {
  const K = taskKind_(kind), sh = K && K.sheet ? (K.sheet.via ? (taskKind_(K.sheet.via) || {}).sheet : K.sheet) : null;
  if (!sh || !sh.tab) throw new Error('no store for the kind ' + kind);
  return sh.tab;
}
function readKind_(kind) { return read(storeTabOf_(kind)); }
/* A ROW AS A TASK, one detail at a time (the row<->task mapping): a row's person, by the store's column. */
/* THE ONE ROW<->TASK NAME RULE (owner direction, 9 Dec): a task's detail (firstName) is its store column (first_name), said here alone, so a
   one-table move changes only this. Outside the layer a column is asked for by its detail: r[colName_('firstName')] (js/shared-names.js colName_,
   the one rule both sides and the tools take). tools/checks/store-layer.js. */
const pidOf_ = r => S(r && r.person_id);
/* a task's people (its person_id, a list: settings.json oneSchema), each id once as it is. */
const pidsOf_ = r => listOf_(r && r.person_id);
const firstNameOf_ = r => S(r && r.first_name), lastNameOf_ = r => S(r && r.last_name);
const parentIdOf_ = r => S(r && r.parent_id), childIdOf_ = r => S(r && r.child_id); /* a family link's two people */
/* A LINK TAKES EFFECT ONLY ONCE ITS PARENT HAS ACCEPTED IT (owner, 22 Dec): `accepted_on` set by post-signin.gs postParentAccept_. tools/checks/parent-confirm.js. */
const linkAccepted_ = r => !!S(r && r.accepted_on);
const handleWasOf_ = r => S(r && r.handle_was), nameWasOf_ = r => S(r && r.name_was), eventIdOf_ = r => S(r && r.event_id), rowTaskIdOf_ = r => S(r && r.target_id), jobIdOf_ = r => S(r && r.job_id), questionIdOf_ = r => S(r && r.question_id); /* a person's old handles and names; a row's event, task, job and question */
/* AND THE REST OF THE LAYER'S DOORS, by kind or by the store's own name: some columns of a kind's tab; the tasks and events images (the
   tasks tab and the event log: the layer's own tabs); a Ledger sheet opened by its tab name (the library's tabs, its LIB_FILES). */
function readKindCols_(kind, cols) { return readCols_(storeTabOf_(kind), cols); }
const storeTasks_ = kinds => storeImg_(TAB.tasks, kinds);
const storeEvents_ = kinds => storeImg_(TAB.events_log, kinds);
/* ONE PERSON'S EVENT ROWS OF THESE KINDS, NOT THE WHOLE LOG (13 Dec, instant: a cold sign-in read every answer row of everyone to build one
   person's): the log's `who` column read once a request, then only the `data` cells of that person's rows, a span per run; each row's details
   as storeRead_ gives them. Never put in the image (its rows are whole rows). null when the log has no `who` or `data` column: read it all. */
function storeEventsOf_(kinds, who) {
  const img = storeImg_(TAB.events_log, []), wc = img.headers.indexOf('who'), dc = img.headers.indexOf('data');
  if (!img.sheet || wc < 0 || dc < 0) return null;
  if (!img.whoOf || img.whoOf.length !== img.keyOf.length) img.whoOf = tabRows_(img.sheet, 2, img.keyOf.length, 1, wc + 1).map(r => key(r[0]));
  const k = key(who), need = [], out = [];
  img.keyOf.forEach((x, i) => { if (k && img.whoOf[i] === k && kinds.indexOf(x) !== -1) need.push(i + 2); });
  for (let a = 0; a < need.length;) {
    let b = a; while (b + 1 < need.length && need[b + 1] - need[b] <= STORE_GAP_) b++;
    const want = {}; need.slice(a, b + 1).forEach(r => { want[r] = true; });
    tabRows_(img.sheet, need[a], need[b] - need[a] + 1, 1, dc + 1).forEach((v, j) => { if (!want[need[a] + j]) return;
      let d = {}; try { d = JSON.parse(S(v[0]) || '{}'); } catch (err) { d = {}; }
      if (d._headers) return; const row = { _row: need[a] + j }; Object.keys(d).forEach(h => { row[h] = storeCell_(d[h]); }); out.push(row); });
    a = b + 1;
  }
  return out;
}
const storeTasksTab_ = () => TAB.tasks;
const storeSheetIn_ = (ss, tab) => tabFind_(ss, tabNames_(tab));
const storeSheet_ = tab => storeSheetIn_(SpreadsheetApp.openById(WHERE[tab] ? FILES[WHERE[tab].file] : ledgerId_()), tab); /* (a tab in a book of its own read there: constants.gs WHERE) */
/* THE CALLERS OF A READ, a few names deep: only a debugTiming run asks (dopost.gs). */
const readBy_ = () => S((new Error().stack || '').split('\n').slice(3, 8).map(l => l.trim().replace(/^at /, '').split(' ')[0]).join('<'));
function read(name) {
  const hit = !!_cache[name], r0 = Date.now();
  const t = readTab_(name);
  if (READ_LOG_ && !hit) READ_LOG_.push([name, Date.now() - r0, readBy_()]); /* who asked, in a debugTiming run (instant feel, 27 Dec) */
  /* THE TAB'S NAME ON ITS RESULT, so a write knows whose rules it is under (writeGuard_). */
  if (t && !t.tab) Object.defineProperty(t, 'tab', { value: name, enumerable: false });
  /* EACH PERSON'S DOCKET FROM THEIR ROWS once they are the store (store-docket.gs). */
  if (name === TAB.people && typeof docketRowsOn_ === 'function' && docketRowsOn_()) docketRead_(t);
  return t;
}
function readTab_(name) {
  if (_cache[name]) return _cache[name];
  const moved = storeMoved_(name), fromItems = moved && storeRead_(name, moved);
  if (fromItems) return (_cache[name] = fromItems);
  /* NO FILE, OR NO TAB UNDER EITHER NAME, is answered the same way — an empty result. § */
  const sheet = findSheet_(sheetFor_(name));
  if (!sheet) return (_cache[name] = { sheet: null, headers: [], rows: [] });
  /* ---------- THE LAST ROW WITH DATA, NOT THE LAST ROW SOMETHING TOUCHED § */
  /* ONE CALL FOR THE WHOLE TAB (instant feel, 29 Dec: each tab read was three trips, its last row, its last column, then its cells; a sign-in
     reads a dozen tabs): the data range's cells at once. An empty tab answers one blank cell. tools/checks/read-one-call.js */
  const values = tabAll_(sheet);
  if (!values.length || (values.length === 1 && !values[0].some(x => String(x).trim()))) return (_cache[name] = { sheet, headers: [], rows: [] });
  const headers = (values[0] || []).map(h => String(h).trim());
  const rows = values.slice(1).map((r, i) => {
    const o = { _row: i + 2 };
    headers.forEach((h, c) => { if (h) o[h] = r[c]; });
    return o;
  }).filter(o => headers.some(h => h && String(o[h] ?? '').trim() !== ''));
  return (_cache[name] = { sheet, headers, rows });
}

/* ---------- SOME COLUMNS OF A TAB, NOT ALL OF THEM § */
function readCols_(name, cols) {
  if (storeMoved_(name)) return read(name);
  const sheet = findSheet_(sheetFor_(name));
  if (!sheet) return { sheet: null, headers: [], rows: [] };
  const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
  if (!lastRow || !lastCol) return { sheet, headers: [], rows: [] };
  const headers = tabHead_(sheet);
  const rows = [];
  for (let i = 2; i <= lastRow; i++) rows.push({ _row: i });
  const want = (cols || []).filter(c => headers.indexOf(c) !== -1);
  if (rows.length) want.forEach(c => {
    const vals = tabRows_(sheet, 2, rows.length, 1, headers.indexOf(c) + 1);
    vals.forEach((v, i) => { rows[i][c] = v[0]; });
  });
  return { sheet, headers, rows: rows.filter(o => want.some(c => String(o[c] ?? '').trim() !== '')) };
}

/* EVERY RECORD OF WHAT A PERSON CHOSE, SAID OR MADE (holds; owner, 3 Dec, step b): each write a signed-in person makes also appends one
   row to events_log: when, who, `write`, what (set, add, delete), which row (tab:id) and the details it touched (their names, never their
   values: the value stays in its one cell). each record is one more, never in place of one. because: site.holds */
/* A ROW DELETED IS KEPT AS A RECORD, WHOLE (because: site.holds: the site has every record of what a person chose, said or made for all time, but
   when the law says it must not): its cells, all but a secret's (a PIN, a token), go into the events_log row of the delete, whoever or
   whatever deletes it. Only `erase` (a person's data removed whole when asked, the law's erasure) records that a row went, never what it held. */
const RECORD_SECRET_ = /pin|token|secret|session|hash|password/i;
const recordCells_ = r => { const o = {}; Object.keys(r || {}).forEach(k => { if (k.charAt(0) !== '_' && !RECORD_SECRET_.test(k) && r[k] !== '' && r[k] != null) o[k] = r[k] instanceof Date ? r[k].toISOString() : r[k]; }); return o; };
function recordWrite_(t, row, what, fields) {
  if (t && SETTINGS_TABS_.indexOf(t.tab) !== -1) settingsTouched_();
  { const r0 = row || {}; if ((S(r0.task_id) === SITE_TASK || S(r0.id) === SITE_TASK) && typeof siteHoldersDrop_ === 'function') siteHoldersDrop_(); } /* who holds the site, asked afresh (people.gs siteHolders_) */
  const kept = what === 'delete';
  if ((!kept && what !== 'erase' && (!NET_VIEWER_ || !NET_VIEWER_.id)) || !t || !t.tab || t.tab === TAB.events_log) return;
  const r = (row && row._item) || row || {}, id = S(r.id || r[(t.headers || [])[0]] || '');
  recordEvent_((NET_VIEWER_ && NET_VIEWER_.id) || 'site', 'write', what, t.tab + ':' + id,
    kept ? { details: fields || [], row: recordCells_(r) } : { details: fields || [] });
}
/* A JOB'S RESULT IS A RECORD TOO (owner, 4 Dec): a one-off job proven (or failed) appends one events_log row: when, who `job`, kind `migrate`,
   what `migrated` or `failed`, which job (its id), and its own words, so anyone who reads the Ledger sees what moved. because: site.holds */
function recordJob_(id, what, said) { recordEvent_('job', 'migrate', what, S(id), { said: S(said).slice(0, NOTE_MAX) }); }
/* THE ONE LOG (Mark 2, step 2): every event (a write, a job, a sign-in, a lens change, an import, an error) is one events_log row of when,
   who, kind, what, task and data (ids and detail names, never a secret). Nothing else writes a log. because: should+site.holds */
/* A SIGN-IN'S ROW WRITTEN AFTER ITS ANSWER (live, 21 Dec: the events_log append took 2.1 s of a 13.6 s sign-in, the Ledger grown): `later`
   queues the row in a script property (~50 ms); the queue is written in one append when it is full (below), or by warmPayload or alarmFlush
   when run, each row with the time it happened. Nothing on a sign-in reads its own row. because: should.now */
function recordEvent_(who, kind, what, task, data, later) {
  if (later) {
    try { const row = { at: new Date().toISOString(), who: S(who) || 'site', kind: kind, what: what, target_task: S(task), data: JSON.stringify(data || {}) };
      /* (a sign-in's row goes with its session, off the request: SIGN_IN_WRITES_, sessions-cache.gs; the queue not even read) */
      if (typeof SIGN_IN_WRITES_ !== 'undefined' && SIGN_IN_WRITES_) { (SIGN_IN_WRITES_.rows = SIGN_IN_WRITES_.rows || []).push(row); return; }
      const props = scriptProps_(), q = JSON.parse(props.getProperty('EVENT_QUEUE') || '[]');
      /* A FULL QUEUE IS WRITTEN, NEVER TRIMMED (30 Dec: live, its two flushing clocks were deleted on 28 Dec, so the queue sat at the property's
         cap and every new row pushed the oldest out: sign-ins lost from the log, and each write re-measured the whole queue): the rows queued go
         to the log in one append, then this one starts the queue again. tools/checks/event-queue-kept.js */
      if (Utilities.newBlob(JSON.stringify(q.concat([row]))).getBytes().length > SHARED_SETTINGS.safety.google.propertyValueBytes && q.length && eventQueueFlush_() === q.length) q.length = 0;
      q.push(row);
      props.setProperty('EVENT_QUEUE', fitProperty_(q)); return; } catch (err) { /* the queue failed: written now, as before */ }
  }
  try {
    /* ITS HEADER ONLY (6 Dec, sign-in): an append needs the columns, not the log's whole kind column (storeImg_), 0.6 s on every sign-in. */
    const ev = _cache['~img:' + TAB.events_log] || _cache['~evhead'] || (_cache['~evhead'] = (sh => ({ sheet: sh, headers: sh ? tabHead_(sh) : [] }))(findSheet_(sheetFor_(TAB.events_log))));
    if (!ev.sheet || ev.headers.indexOf('data') < 0) return;
    const cells = { at: new Date(), who: S(who) || 'site', kind: kind, what: what, target_task: S(task), data: JSON.stringify(data || {}) };
    tabAppend_(ev.sheet, [ev.headers.map(h => (cells[h] === undefined ? '' : cells[h]))]);
  } catch (err) { /* the record is extra; what it records has happened */ }
}
/* THE QUEUED ROWS WRITTEN (recordEvent_ `later`), in one append; called by the keep-warm trigger and the hourly batch. */
function eventQueueFlush_() {
  /* THROUGH THE ONE WRITE LOCK (27 Dec: a lock taken here by hand was a holder no waiter could name; write-lock.gs notes every hold) */
  return withWriteLock_(() => { try {
    const props = scriptProps_(), q = JSON.parse(props.getProperty('EVENT_QUEUE') || '[]');
    if (!q.length) return 0;
    const sh = findSheet_(sheetFor_(TAB.events_log)), heads = sh ? tabHead_(sh) : [];
    if (heads.indexOf('data') < 0) return 0;
    tabPut_(sh, sh.getLastRow() + 1, 1, q.map(c => heads.map(h => h === 'at' ? new Date(c.at) : (c[h] === undefined ? '' : c[h]))));
    props.deleteProperty('EVENT_QUEUE'); ledgerOwnWrite_(); return q.length;
  } catch (err) { return 0; } }, { wait: CORE_.ownMs, keepPayload: true, busy: () => 0 });
}
/* ONE WAY IN (owner, 3 Dec): what the inboxes add is written as the owner, through the same write path a signed-in person uses, so each
   write lands in events_log too. `fn` runs with the owner as the viewer; the viewer before it is put back. because: should.private+site.holds */
function asOwner_(fn) {
  const was = NET_VIEWER_;
  try { const t = read(TAB.people), me = t.rows.find(r => holdsSite_(r)); if (me) netViewerSet_(me); return fn(); }
  finally { NET_VIEWER_ = was; }
}
/** Write one cell and keep the in-memory object in step. Records a column that is not there. */
function setCell(t, row, field, value) {
  if (!t.sheet || !row) return false;
  writeGuard_(t, { [field]: value });
  recordWrite_(t, row, 'set', [field]);
  /* THE DOCKET IS STORED AS ONE LIST, whoever writes it (post-account.gs taskOneList_). */
  if (field === 'todo' && typeof taskOneCell_ === 'function') value = taskOneCell_(value);
  /* ONCE THE DOCKET IS ROWS, a todo written is its rows changed (store-docket.gs); the cell is left as it was. */
  if (field === 'todo' && t.tab === TAB.people && S(row.person_id) && typeof docketRowsOn_ === 'function' && docketRowsOn_()) { row.todo = docketWrite_(S(row.person_id), value, docketHeld_(t)); return true; }
  if (t.moved) {
    if (t.headers.indexOf(field) < 0) t.headers.push(field);
    /* THE NET'S SHORTENED NAMES ARE NOT WRITTEN BACK SHORT, and the kid memo goes, as on a tab (below). */
    row[field] = kidNamesKept_(row[field], value, field); storeSave_(t, row, [field]); kidMemoDrop_(t); return true;
  }
  const c = t.headers.indexOf(field);
  if (c < 0) { missedWrite_(t, field); return false; }
  value = kidNamesKept_(row[field], value, field);
  tabPut_(t.sheet, row._row, c + 1, [[cellSafe_(value)]]);
  row[field] = value;              // read-after-write within this request now sees the truth
  POST_WROTE = true;               // the stored payload no longer matches the sheet
  kidMemoDrop_(t);                 // a name on the people tab may just have changed
  return true;
}

/* ---------- WHAT THE NET SHORTENED ON THE WAY OUT IS NOT WRITTEN BACK SHORT § */
function kidNamesKept_(have, want, field) {
  if (typeof have !== 'string' || typeof want !== 'string' || !have || have === want) return want;
  try { return kidNamesBack_(have, want, field); } catch (err) { return want; }
}

/* ---------- A STRING THAT STARTS LIKE A FORMULA IS WRITTEN AS TEXT § */
function cellSafe_(v) {
  if (typeof v !== 'string' || !v) return v;
  const c = v.charAt(0);
  if (c === '=' || c === '+' || c === '@') return "'" + v;
  if (c === '-' && !/^-\d+(\.\d+)?$/.test(v)) return "'" + v;
  if (/^0\d+$/.test(v)) return "'" + v;
  return v;
}

/* ---------- SEVERAL CELLS OF ONE ROW, IN AS FEW CALLS AS THE COLUMNS ALLOW § */
/* ONE FACT, ONE CELL, AT THE MOMENT OF WRITING (owner, 30 Nov): a detail kinds.json `ledger.refs` types as a reference takes only ids of
   records that exist in its tab; any other detail of any tab but people refuses a value that is a person's full name (a copy of the fact the
   person record owns), except the `ledger.typed` details that keep what someone typed. A refused write throws, and nothing is written. */
function writeGuard_(t, values) {
  const tab = t && t.tab;
  if (!tab || !values) return;
  const refs = (typeof LEDGER_REFS === 'object' && LEDGER_REFS[tab]) || {}, typed = (typeof LEDGER_TYPED === 'object' && LEDGER_TYPED[tab]) || [];
  let names = null;
  Object.keys(values).forEach(f => {
    const v = values[f];
    if (v === '' || v === null || v === undefined || v instanceof Date || typeof v === 'number' || typeof v === 'boolean') return;
    if (refs[f]) {
      const to = read(refs[f]), idCol = (to.headers || [])[0];
      const bad = S(v).split(',').map(x => x.trim()).filter(Boolean).filter(id => !to.rows.some(r => key(r[idCol]) === key(id)));
      if (bad.length) throw new Error(tab + '.' + f + ' holds only ' + refs[f] + ' ids; "' + bad[0].slice(0, TAG_MAX) + '" is not one (nothing was written)'); // because: should.now (a refused value only as long as a person needs)
      return;
    }
    if (tab === TAB.people || typed.indexOf(f) !== -1 || typeof v !== 'string' || v.length > NAME_MAX) return; // because: word:derive (longer than a name cannot be a copy of one)
    if (!names) { names = {}; read(TAB.people).rows.forEach(r => { const n = key(S(r.first_name) + ' ' + S(r.last_name)); if (S(r.last_name) && n) names[n] = true; }); }
    if (names[key(v)]) throw new Error(tab + '.' + f + ' would hold a copy of a person\'s name; it keeps their id (nothing was written)');
  });
}

/* because: should.once (the docket cell is folded to its one list on every write) */
function setCells(t, row, values) {
  if (!t.sheet || !row) return [];
  writeGuard_(t, values);
  recordWrite_(t, row, 'set', Object.keys(values || {}));
  if (values && values.todo !== undefined && typeof taskOneCell_ === 'function') values = Object.assign({}, values, { todo: taskOneCell_(values.todo) });
  /* ONCE THE DOCKET IS ROWS, a todo written is its rows changed (store-docket.gs); the rest of the row as before. */
  if (values && values.todo !== undefined && t.tab === TAB.people && S(row.person_id) && typeof docketRowsOn_ === 'function' && docketRowsOn_()) {
    const v = values.todo, rest = Object.assign({}, values);
    delete rest.todo;
    const changed = setCellsNow_(t, row, rest);
    if (sameCell_(row.todo, v)) return changed;
    row.todo = docketWrite_(S(row.person_id), v, docketHeld_(t));
    return changed.concat(['todo']);
  }
  return setCellsNow_(t, row, values);
}
function setCellsNow_(t, row, values) {
  if (t.moved) {
    const want = {};
    Object.keys(values || {}).forEach(f => { want[f] = kidNamesKept_(row[f], values[f], f); });
    const changed = Object.keys(want).filter(f => !sameCell_(row[f], want[f]));
    changed.forEach(f => { if (t.headers.indexOf(f) < 0) t.headers.push(f); row[f] = want[f]; });
    if (changed.length) { storeSave_(t, row, changed); kidMemoDrop_(t); }
    return changed;
  }
  const cells = [];
  Object.keys(values || {}).forEach(f => {
    const c = t.headers.indexOf(f);
    if (c < 0) { missedWrite_(t, f); return; }
    /* THE NET'S SHORTENING UNDONE FIRST (`kidNamesKept_`), so a box sent back as it was drawn is a box
       that did not change, and is skipped like one. */
    const v = kidNamesKept_(row[f], values[f], f);
    if (sameCell_(row[f], v)) return;
    cells.push({ c: c, f: f, v: v });
  });
  if (!cells.length) return [];
  cells.sort((a, b) => a.c - b.c);
  const runs = [];
  cells.forEach(x => {
    const run = runs[runs.length - 1];
    if (run && x.c === run[run.length - 1].c + 1) run.push(x); else runs.push([x]);
  });
  runs.forEach(run => {
    tabPut_(t.sheet, row._row, run[0].c + 1, [run.map(x => cellSafe_(x.v))]);
  });
  cells.forEach(x => { row[x.f] = x.v; });   // read-after-write within this request sees the truth
  POST_WROTE = true;                          // the stored payload no longer matches the sheet
  kidMemoDrop_(t);                            // a name on the people tab may just have changed
  return cells.map(x => x.f);
}

/* Is a cell already holding this value? § */
function sameCell_(have, want) {
  if (want instanceof Date) return false;
  const w = (want === undefined || want === null) ? '' : String(want);
  if (have instanceof Date) return !isNaN(have) && !!w && (w === fmtDate(have) || w === isoDate_(have) || (!!dateOf_(w) && isoDate_(dateOf_(w)) === isoDate_(have)));
  /* A TICK TYPED OR WRITTEN AS `TRUE` COMES BACK A BOOLEAN — the sheet coerces it — and the form posts the word. § */
  if (typeof have === 'boolean' && BOOL_WORD_RE.test(w)) return have === /^true$/i.test(w);
  return ((have === undefined || have === null) ? '' : String(have)) === w;
}

/** Append a record. Details not in the tab are dropped rather than shifting the row. */
function addRow(t, obj) {
  if (!t.sheet) return null;
  writeGuard_(t, obj);
  recordWrite_(t, obj, 'add', Object.keys(obj || {}));
  if (t.moved) { const r = storeAdd_(t, obj || {}); kidMemoDrop_(t); return r; }
  Object.keys(obj || {}).forEach(k => {
    if (t.headers.indexOf(k) < 0) missedWrite_(t, k);
  });
  const line = t.headers.map(h => (obj[h] !== undefined ? cellSafe_(obj[h]) : ''));
  tabAppend_(t.sheet, [line]);
  POST_WROTE = true;               // the stored payload no longer matches the sheet
  const row = Object.assign({ _row: t.sheet.getLastRow() }, obj);
  t.rows.push(row);
  kidMemoDrop_(t);
  return row;
}

/* ---------- THE THIRD WAY TO CHANGE A SHEET, AND IT WAS NOT WRITTEN DOWN § */
function delRow(t, row, erase) {
  if (!t || !t.sheet || !row || !row._row) return false;
  recordWrite_(t, row, erase ? 'erase' : 'delete', []);
  if (t.moved) {
    const ok = delRow(t.moved.items, row._item, erase);
    kidMemoDrop_(t);
    clearCache();
    return ok;
  }
  const at = row._row;
  tabCut_(t.sheet, [at]);
  POST_WROTE = true;               // the stored payload still has a row the sheet no longer does
  if (Array.isArray(t.rows)) {
    const i = t.rows.indexOf(row);
    if (i >= 0) t.rows.splice(i, 1);
    t.rows.forEach(r => { if (r && r._row > at) r._row -= 1; });
  }
  kidMemoDrop_(t);
  return true;
}

/** One entry per tab-and-detail, however many rows tried to write it. */
function missedWrite_(t, field) {
  let tab = '?';
  try { tab = t.sheet.getName(); } catch (err) { /* a sheet with no name is just reported without one */ }
  if (!WRITE_MISSES.some(x => x.tab === tab && x.detail === field)) {
    WRITE_MISSES.push({ tab: tab, detail: field });
  }
}

/* THE ONE EXIT. Every entry in this file goes through here, which is why the check belongs here rather than in fifty handlers that would each have to remember it. § */
/* ---------- SET BY THE WRITES THEMSELVES § */
let POST_WROTE = false;

/* THE ONE REFUSAL: words.json `err-*` text, a `why` the site can match on (never the text). errOf_ for a handler that returns the object to its caller. */
function errOf_(key, why, vars) { return { success: false, why: why, error: text_(key, vars) }; }
function refuse_(key, why, vars) { return jsonOut(errOf_(key, why, vars)); }

/* THE ONE SITE LINK: SITE_URL?param=value, the value as given (tokens and keys are url-safe). */
function siteLink_(param, value) { return SITE_URL + '?' + param + '=' + value; }

/* THE ONE ACCESS EMAIL: words.json `<key>-subject` and `<key>-body` (brand filled in), then `tail`, then the sign-off. Throws as `MailApp` does. */
function accessMail_(to, key, vars, tail) {
  const v = Object.assign({ brand: BRAND_NAME }, vars || {});
  alertOrThrow_(null, 'access', { to: to, email: () => ({ subject: text_(key + '-subject', v),
    lines: emailLines_(text_(key + '-body', v) + (tail || '')), footer: text_('mail-sign-off', { brand: BRAND_NAME }) }) });
}

/* THE ANSWER'S NET AFTER THE LOCK (instant feel, 27 Dec: live, a task add's answer ran the child-name net inside the docket lock, and the net
   re-read the whole people tab the write had just dropped, ~1 s every writer waited): an answer made while the write lock is held is kept as
   it is (its getContent the raw JSON, for the code inside that reads it) and netted once the lock is let go (write-lock.gs withWriteLock_,
   dopost.gs). tools/checks/net-after-lock.js. because: should.now */
function jsonLater_(obj) { return { jsonLater: obj, getContent: () => JSON.stringify(obj) }; }
const jsonNow_ = o => (o && o.jsonLater !== undefined ? jsonOut(o.jsonLater) : o);
function jsonOut(obj) {
  if (typeof WRITE_LOCK_DEPTH_ === 'number' && WRITE_LOCK_DEPTH_ > 0) return jsonLater_(obj);
  /* AFTER the write, not before it. § */
  if (POST_WROTE) { POST_WROTE = false; clearPayloadCache(); }
  if (obj && typeof obj === 'object' && WRITE_MISSES.length) {
    const missed = WRITE_MISSES.slice();
    WRITE_MISSES = [];
    /* Listed whether or not it succeeded — a read-only request that somehow wrote is worth seeing
       too, and it costs one key. */
    obj.unwritten = missed;
    if (obj.success) {
      delete obj.success;
      obj.error = text_('write-missed', { list: missed.map(x => x.tab + '.' + x.detail).join(', ') });
    }
  }
  /* NO CHILD'S SURNAME LEAVES BY THIS DOOR — the owner, 10 Oct: § */
  /* AND NO PRICE TO A CHILD (398): both by the one net (people.gs viewerNet_). */
  viewerNet_(obj);
  const body = JSON.stringify(obj);
  /* WRAPPED AND SERVED AS A SCRIPT, when a callback was asked for. § */
  if (JSONP_CB && JS_NAME_RE.test(JSONP_CB)) {
    return ContentService.createTextOutput(JSONP_CB + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

/* THE PAYLOAD CACHE. WHY THE APP IS SLOW, stated plainly: § */
/* SIX HOURS, WHICH IS THE MAXIMUM THE SERVICE ALLOWS, and not a compromise between freshness and speed — a write invalidates immediately, so freshness is not § */
const PAYLOAD_TTL  = CORE_.cacheS;    /* seconds — six hours, the CacheService ceiling */
const CACHE_CHUNK  = CORE_.cacheChunk;    /* under the 100KB ceiling, with room for the key and the overhead  */
const CACHE_TAG    = 'pay:';

/* (asked of the service once a run: each ask is a service call, 27 Dec) */
let SCRIPT_CACHE_ = null;
function payloadCache_() {
  try { return SCRIPT_CACHE_ || (SCRIPT_CACHE_ = svcTimed_(CacheService.getScriptCache(), 'cache')); } catch (err) { return null; }
}
/* THE PERSON LOOP'S HELPERS TIMED UNDER `?debugTiming` (coordinator, 30 Dec: live, [get people] spent ~400 ms with no read or cache call in it):
   each global function named for people, places or qualifications is wrapped for this run only, its calls and inclusive milliseconds summed,
   and `fnTimedSaid_` logs the sums as `<name> n×`. Nothing else ever wraps them. */
let FN_TIMED_ = null;
function fnTimed_(root) {
  FN_TIMED_ = {}; const g = root || globalThis;
  Object.keys(g).filter(k => /^(qual|tutor|person|people|relations|rel|place|kid|public|holds|sees|minor|name|fmt|site)\w*_?$/.test(k) && typeof g[k] === 'function').forEach(k => {
    const f = g[k], e = FN_TIMED_[k] = { n: 0, ms: 0, in: 0 };
    g[k] = function () { e.n++; if (e.in++) { try { return f.apply(this, arguments); } finally { e.in--; } }
      const t = Date.now(); try { return f.apply(this, arguments); } finally { e.in--; e.ms += Date.now() - t; } }; });
}
function fnTimedSaid_() {
  if (!FN_TIMED_ || !READ_LOG_) return;
  Object.keys(FN_TIMED_).filter(k => FN_TIMED_[k].n).sort((a, b) => FN_TIMED_[b].ms - FN_TIMED_[a].ms).forEach(k => READ_LOG_.push(['<' + k + ' ' + FN_TIMED_[k].n + '×>', FN_TIMED_[k].ms]));
}
/* EACH CACHE CALL TIMED UNDER `?debugTiming` (coordinator, 30 Dec: [get people] 200-500 ms live with no sheet read in it): a run with the
   read log on logs `{cache.get}` and its milliseconds; any other run is handed the service itself. */
function svcTimed_(o, name) {
  if (!o || typeof READ_LOG_ === 'undefined' || !READ_LOG_) return o;
  return new Proxy(o, { get: (t, k) => { const f = t[k]; return typeof f !== 'function' ? f : function () {
    const at = Date.now(); try { return f.apply(t, arguments); } finally { if (READ_LOG_) READ_LOG_.push(['{' + name + '.' + String(k) + '}', Date.now() - at]); } }; } });
}

/* THE PER-ROW CACHE, APART (owner, 28 Dec: live, a returning sign-in's kept payload was gone 20 s after it was kept, and the asks and the videos
   on every sign-in: the script cache evicts, and each question's pictures (fg:), library rows (lrow, the row texts), photos and mark keys,
   thousands a sweep, ~100 KB each, filled it). Those go in the deploying account's own user cache (the web app and triggers all run as it),
   so the payloads, the asks, the shared lists and the stamps in the script cache are never pushed out by them. tools/checks/row-cache.js. */
let ROW_CACHE_ = null;
function rowCache_() { try { return ROW_CACHE_ || (ROW_CACHE_ = svcTimed_(CacheService.getUserCache() || CacheService.getScriptCache(), 'rowCache')); } catch (err) { return CacheService.getScriptCache(); } }

const CACHE_FIRST_PARTS_ = CORE_.cacheFirstParts; /* parts asked with the head: a payload is one (63 KB live), the store's image a few */
/** The whole body under `key`, or '' if any part of it is missing. */
function cacheGet_(key, also) {
  const c = payloadCache_();
  if (!c) return '';
  try {
    /* THE HEAD AND ITS FIRST PARTS IN ONE CALL (instant feel, 29 Dec: every kept value was two trips, its count, then its parts; a payload is
       one part): the rest asked for only when there are more. tools/checks/cache-one-call.js */
    const first = []; for (let i = 0; i < CACHE_FIRST_PARTS_; i++) first.push(CACHE_TAG + key + ':' + i);
    const got = c.getAll([CACHE_TAG + key].concat(first, Object.keys(also || {}))) || {}, head = got[CACHE_TAG + key];
    Object.keys(also || {}).forEach(k => { also[k] = got[k] == null ? null : got[k]; }); /* (other keys asked in the same call: the store image's stamp) */
    if (!head) { if (READ_LOG_) READ_LOG_.push(['(kept miss: no head ' + String(key).split('|').slice(0, 2).join('|') + ')', 0]); return ''; }
    const n = Number(head);
    if (!(n >= 1)) return ''; /* any count the write made: CacheService sets no count, only each value's size. because: word:derive (least work: a copy is work that helps nobody) */
    const more = [];
    for (let i = CACHE_FIRST_PARTS_; i < n; i++) more.push(CACHE_TAG + key + ':' + i);
    if (more.length) Object.assign(got, c.getAll(more) || {});
    let out = '';
    for (let i = 0; i < n; i++) {
      const part = got[CACHE_TAG + key + ':' + i];
      /* ONE CHUNK SHORT IS A MISS, NOT A SHORTER ANSWER. Chunks expire on their own clocks, and
         half a JSON document parses as nothing at all — an error the app would report as a broken
         backend. */
      if (part === undefined || part === null) { if (READ_LOG_) READ_LOG_.push(['(kept miss: part ' + i + ' of ' + n + ')', 0]); return ''; }
      out += part;
    }
    return out;
  } catch (err) { return ''; }
}

/* WHY THE LAST WRITE FAILED, IF IT DID. § */
let CACHE_LAST_ERR = '';

/** Store `body` under `key`. Returns '' on success or the reason it failed. */
function cachePut_(key, body, ttl) {
  const c = payloadCache_();
  if (!c) return (CACHE_LAST_ERR = 'CacheService unavailable');
  if (!body) return (CACHE_LAST_ERR = 'nothing to store');
  try {
    const parts = {};
    let n = 0;
    for (let i = 0; i < body.length; i += CACHE_CHUNK) {
      parts[CACHE_TAG + key + ':' + n] = body.substr(i, CACHE_CHUNK);
      n++;
    }
    c.putAll(parts, ttl || PAYLOAD_TTL);
    /* THE INDEX IS WRITTEN LAST. Written first, a request arriving between the two calls would find
       an index promising chunks that are not there yet — which `cacheGet_` handles, but there is no
       reason to create the case. */
    c.put(CACHE_TAG + key, String(n), ttl || PAYLOAD_TTL);
    return (CACHE_LAST_ERR = '');
  } catch (err) { return (CACHE_LAST_ERR = String(err && err.message || err)); }
}


/* ---------- WHO GETS WHOSE COPY § */
/* ---------- KEYED ON WHO THE TOKEN SAYS, NEVER ON WHO THE URL SAYS § */
function payloadKey_(p, viewer) {
  const special = CORE_.uncached;
  for (let i = 0; i < special.length; i++) if (S(p[special[i]])) return '';
  /* THE VERSION AND THE GENERATION ARE BOTH IN IT. § */
  return payloadGen_() + '|' + BACKEND_VERSION + '|' + S(viewer);
}

/** Empty it. Called after every write, so the app's own edits are never behind. */
function clearPayloadCache() {
  const c = payloadCache_();
  if (!c) return;
  try {
    /* NO WAY TO LIST KEYS, so the generation number is bumped instead and every old key becomes
       unreachable in one property write. Cheaper than remembering what was stored, and it cannot
       miss one. */
    const props = scriptProps_();
    const n = Number(props.getProperty('PAYLOAD_GEN') || '0') + 1;
    /* WHO DROPPED EVERY KEPT PAYLOAD (28 Dec: live, every other returning sign-in rebuilt): the code's own function names, a few deep, for
       `?pay=gen`, in the same one write */
    props.setProperties({ PAYLOAD_GEN: String(n), PAYLOAD_GEN_BY: readBy_() });
    delete _cache['~payGen']; PAYLOAD_DIRTY_ = false;
    if (typeof setupSoon_ === 'function') setupSoon_(); /* a write books the setup run: the queued rows, the inboxes, the alarms (setup.gs) */
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* ---------- `retirePayloadOf_` WAS HERE — RETIRING A FEW PEOPLE'S PAYLOADS, NOT EVERYBODY'S § */
/** The generation number, which prefixes every key — see `clearPayloadCache`. */
/* ASKED ONCE A REQUEST (sign-in profile, 10 Dec: the payload, its asks and the entries each asked again, three property and nine cache
   reads of the same answer): kept in the request's own cache, dropped by clearCache and by clearPayloadCache's new generation. because: should.now */
function payloadGen_() {
  if (_cache['~payGen'] !== undefined) return _cache['~payGen'];
  return (_cache['~payGen'] = payloadGenRead_());
}
function payloadGenRead_() {
  let gen = '0';
  try { gen = scriptProps_().getProperty('PAYLOAD_GEN') || '0'; } catch (err) { gen = '0'; }
  return gen;
}
/* ANY EDIT TO THE LEDGER, FROM ANYWHERE, IS A NEW COPY (owner, 17 Nov: unify): by the site, through the write helpers (payloadWrote_); by
   hand, through onSheetChange. The key carried the Ledger file's time too until 28 Dec, when that time moved for every log and library row
   (no payload reads them) and every returning sign-in rebuilt; ledgerStamp_ below is now only `?pay=gen`'s account of the file's time. */
function ledgerStamp_() {
  const c = payloadCache_();
  /* (the library generation read in the same call: the fresh half of every answer says it, library.gs libGen_) */
  let had = null; if (c) try { const g = c.getAll(['LEDGER_STAMP', LIB_GEN_KEPT_]) || {}; had = g.LEDGER_STAMP || null; if (g[LIB_GEN_KEPT_] && !LIB_GEN_NOW_) LIB_GEN_NOW_ = g[LIB_GEN_KEPT_]; } catch (err) { had = null; }
  if (had) return had;
  let at = '';
  try { at = String(DriveApp.getFileById(ledgerId_()).getLastUpdated().getTime()); } catch (err) { at = ''; }
  /* OUR OWN FRESH-ONLY WRITE IS NO NEW COPY (owner, 8 Dec: "unusable because it loads so slowly"): a tick or an answer (entries, sent fresh
     on every payload by `freshFor_`, `keepPayload: 'after'`) changed the file's time too, so every child's tick threw away every viewer's kept
     payload within the minute and the next open built it again (2-3 s more). A change the backend's own such write explains (`ledgerOwnWrite_`,
     the file's time within LEDGER_OWN_MS of it) keeps the stamp it had; any other change is a new one, as before. */
  /* EVERY RECENT OWN WRITE, NOT ONLY THE LAST (28 Dec: live, a returning sign-in rebuilt every minute or two: the event flush's own write was
     forgotten once a later sign-in said its own, so the flush's file time read as a new Ledger): the last few own times, any one explains. */
  let kept = null, owns = [];
  if (c) try { const g = c.getAll(['LEDGER_STAMP_KEPT', 'LEDGER_OWNS']); kept = g.LEDGER_STAMP_KEPT || null; owns = JSON.parse(g.LEDGER_OWNS || '[]'); } catch (err) { owns = []; }
  if (at && kept && owns.some(o => Number(at) >= o - LEDGER_OWN_MS && Number(at) <= o + LEDGER_OWN_MS)) at = kept;
  if (c && at && kept && at !== kept) ledgerBySaid_('move', 'file ' + (Date.now() - Number(at)) + ' ms before; own writes ' + owns.map(o => Number(at) - o).join(' ')); /* (how far the file's time is from each own write: a window too narrow shows here) */
  if (c && at) { try { c.put('LEDGER_STAMP_KEPT', at, CORE_.cacheS); const two = {}; two.LEDGER_STAMP = at; two[LIB_GEN_KEPT_] = libGen_(); c.putAll(two, LIB_GEN_KEPT_S_); } catch (err) { /* the next ask looks again */ } }
  return at;
}
const LEDGER_OWN_MS = CORE_.ownMs;
/* WHAT MOVES THE STAMP (owner, 28 Dec: a genuine rebuild every few minutes): every write lock's caller (function names only) and every stamp
   move, the last few, with their times; `?pay=gen` says them, so a move is matched to its writer. Never fails a request. */
const LEDGER_BY_KEY_ = 'LEDGER_BY';
function ledgerBySaid_(what, by) { const c = payloadCache_(); if (c) try { let l = []; try { l = JSON.parse(c.get(LEDGER_BY_KEY_) || '[]'); } catch (e) { l = []; }
  c.put(LEDGER_BY_KEY_, JSON.stringify(l.concat([[Date.now(), what, S(by).slice(0, NOTE_MAX)]]).slice(-CORE_.warmMax)), CORE_.cacheS); } catch (err) { /* said next time */ } }
function ledgerBySeen_() { const c = payloadCache_(); try { return JSON.parse((c && c.get(LEDGER_BY_KEY_)) || '[]'); } catch (e) { return []; } }
/* THE BACKEND'S OWN WRITE OF ROWS EVERY PAYLOAD READS FRESH (entrysTouched_): said here, so ledgerStamp_ does not count it as a new Ledger. */
function ledgerOwnWrite_() { const c = payloadCache_(); if (c) try { let l = []; try { l = JSON.parse(c.get('LEDGER_OWNS') || '[]'); } catch (e) { l = []; }
  const now = Date.now(); l = l.filter(t => now - t < CORE_.ownS * 1000).concat(now).slice(-CORE_.ownS * 1000 / CORE_.ownMs); /* (as many as fit the window, one per window apart) */ c.put('LEDGER_OWNS', JSON.stringify(l), CORE_.ownS); } catch (err) { /* then it counts as a change, as before */ } }

/* THE CACHE IS FILLED BEFORE ANYBODY ASKS, NOT BY THE FIRST PERSON TO ASK. § */

/** The deployed address of this web app, for the warmer to call. */
function webAppUrl_() {
  try {
    const set = scriptProps_().getProperty('WEB_APP_URL');
    /* CHECKED, NOT TRUSTED. § */
    if (set && /^https:\/\//.test(set)) return set;
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  /* THE SERVICE KNOWS ITS OWN ADDRESS. Only from a versioned deployment, which is the only place
     the warmer runs anyway — and the property above is the override for when it does not. */
  try { return ScriptApp.getService().getUrl() || ''; } catch (err) { return ''; }
}

/** Rebuild and store the payload for the anonymous visitor and for each admin. Called by a trigger. */
function warmPayload() {
  try { eventQueueFlush_(); } catch (err) { /* the queue waits for the next run */ }
  const url = webAppUrl_();
  if (!url) return 'no web app url — deploy first, or set WEB_APP_URL in Script properties';
  /* THE ANONYMOUS KEY AND NO OTHER. § */
  const asks = ['?warm=1'];
  const done = [];
  asks.forEach(q => {
    try {
      /* MUTED AND FOLLOWED. Apps Script answers a web app with a 302 to a content address, so the redirect has to be followed or nothing is fetched; and an error here § */
      urlFetch_(url + q, { muteHttpExceptions: true, followRedirects: true });
      done.push(q.indexOf('person=') === -1 ? 'anonymous' : 'admin');
    } catch (err) { done.push('failed: ' + String(err && err.message || err)); }
  });
  /* AND EVERYONE SIGNED IN (owner, 10 Dec: the first sign-in after a deploy took 17 s, its payload built cold): see warmSignedIn_. */
  try { done.push(warmSignedIn_()); } catch (err) { done.push('signed-in failed: ' + String(err && err.message || err)); }
  return 'warmed ' + done.join(', ');
}
/* THE SIGNED-IN PAYLOADS BUILT BEFORE ANYONE ASKS (owner, 10 Dec: the first sign-in after a deploy, 17 s, was the payload and its asks
   built cold, keyed by the new version): for each account with a live session, newest first, its payload and its three asks are built
   and kept, exactly as its own sign-in would (doGet `warm`, `asks`), by this trigger, so its next sign-in finds them kept. Each built
   fresh (requestFresh_), as its own request; within WARM_SIGNED_MS. The token is a stand-in, known only inside this run (authWhoIs_'s
   request memo), never stored: the kept copies are keyed by the person, never the token. because: should.now */
const WARM_SIGNED_MS = CORE_.warmMs, WARM_SIGNED_MAX = CORE_.warmMax;
function warmSignedIn_() {
  const t0 = Date.now(), all = authSessions_().getProperties(), at = {};
  Object.keys(all).forEach(k => { if (k.indexOf('AUTH_S_') !== 0) return; let v = null; try { v = JSON.parse(all[k]); } catch (err) { v = null; }
    if (v && S(v.id)) at[S(v.id)] = Math.max(at[S(v.id)] || 0, Number(v.made) || 0); });
  const ids = Object.keys(at).sort((a, b) => at[b] - at[a]).slice(0, WARM_SIGNED_MAX);
  let n = 0;
  for (let i = 0; i < ids.length && Date.now() - t0 < WARM_SIGNED_MS; i++) {
    try {
      requestFresh_();
      const token = 'warm-' + Utilities.getUuid();
      _cache['~who:' + token] = { id: ids[i] };
      doGet({ parameter: { person: ids[i], token, asks: '1', warm: '1' }, keepRead: true });
      n++;
    } catch (err) { Logger.log('warm signed-in: ' + err); }
  }
  requestFresh_();
  return n + ' of ' + ids.length + ' signed-in in ' + Math.round((Date.now() - t0) / 1000) + ' s';
}

/* THE KEEP-AWAKE (owner, 13 Nov): a ping every 5 minutes so a visitor never waits for a cold start; `?ping=1` touches no sheet, so it is cheap. */
const KEEP_WARM_FN = 'keepWarm';
/* The trigger's handler. Public: a trigger cannot call a name ending _. */
/* AND THE SETUP (owner, 30 Nov: nothing waits on a person): every five minutes the one-off jobs still pending and the keep-booked jobs run here,
   so no job waits for an admin to open the site. `autoMigrate_` reads only script properties when nothing is due. */
function keepWarm() { requestFresh_(); return keepWarm_(); } /* the ping alone (owner, 28 Dec): its other work is the setup run's (setup.gs setupRun) */
function keepWarm_() {
  try {
    const url = webAppUrl_();
    if (!url) return 'no web app url';
    const r = urlFetch_(url + (url.indexOf('?') === -1 ? '?' : '&') + 'ping=1', { muteHttpExceptions: true, followRedirects: true });
    return 'pinged ' + r.getResponseCode();
  } catch (err) { return 'ping failed: ' + String((err && err.message) || err); }
}
/* KEPT BOOKED BY THE ADMIN-LOAD SETUP (361), like `libImportKeepBooked_`: exactly one trigger; null when it already is. */
function keepWarmKeepBooked_() {
  const mine = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === KEEP_WARM_FN);
  if (mine.length === 1) return null;
  mine.forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(KEEP_WARM_FN).timeBased().everyMinutes(5).create();
  return { installed: KEEP_WARM_FN, removed: mine.length };
}

/* `installWarmTrigger` WAS HERE (361): every five minutes ate the day's script time, nothing called it, and it was a Run-menu choice to press by mistake. */

/* AN EDIT TYPED INTO THE SPREADSHEET IS A CHANGE TO THE SITE, AND UNTIL NOW IT WAS NOT. § */

/* How long after the last edit the rebuild runs. Long enough that filling in a row is one job;
   short enough that nobody who edits and immediately looks pays for the rebuild twice over. */
const EDIT_WARM_DELAY_MS = 60 * 1000;

/* How long a booked rebuild is believed in. § */
const WARM_BOOKING_MS = EDIT_WARM_DELAY_MS + 4 * 60 * 1000;

/* SOMEBODY CHANGED THE SPREADSHEET BY HAND. § */
function onSheetChange(e) {
  /* A TRIGGER IS ITS OWN REQUEST: a warm instance may have answered someone just before (tools/checks/trigger-fresh.js). */
  requestFresh_();
  try { clearPayloadCache(); } catch (err) { /* edit hooks are best-effort; the next edit or warm run catches up */ }
  try { storeStampNew_(); } catch (err) { /* the kept store image ends with its TTL */ }
  try { settingsTouched_(); } catch (err) { /* the kept settings end with their TTL */ }
  /* AN EDIT BY HAND TO A LIBRARY TAB (397): the cached tasks are forgotten, so the next card opened is the edit. */
  try { if (e && e.source && /^lib_/.test(e.source.getActiveSheet().getName())) libGenBump_(); } catch (err) { /* edit hooks are best-effort; the next edit or warm run catches up */ }
  try { scheduleWarmAfterEdit_(); } catch (err) { /* edit hooks are best-effort; the next edit or warm run catches up */ }
}

/** Book one rebuild for a minute from now, unless one is already booked. See the note above. */
function scheduleWarmAfterEdit_() {
  const props = scriptProps_();
  const now = Date.now();
  const booked = Number(props.getProperty('WARM_BOOKED_UNTIL') || '0');
  if (booked > now) return '';                    // one is already on its way

  /* WRITTEN BEFORE THE TRIGGER IS MADE, and cleared again if making it fails. The other order
     leaves a window in which a second edit sees no booking, makes a second trigger, and both run. */
  props.setProperty('WARM_BOOKED_UNTIL', String(now + WARM_BOOKING_MS));
  try {
    ScriptApp.newTrigger('warmAfterEdit').timeBased().after(EDIT_WARM_DELAY_MS).create();
    return 'rebuild booked';
  } catch (err) {
    try { props.deleteProperty('WARM_BOOKED_UNTIL'); } catch (err2) { /* script properties are best-effort here; the next run tries again */ }
    return 'could not book a rebuild: ' + String(err && err.message || err);
  }
}

/* THE BOOKED REBUILD. Tidies itself away first, then builds. § */
function warmAfterEdit() {
  requestFresh_();
  try {
    ScriptApp.getProjectTriggers().forEach(t => {
      if (t.getHandlerFunction() === 'warmAfterEdit') ScriptApp.deleteTrigger(t);
    });
  } catch (err) { /* a trigger left behind fires once more and does nothing */ }
  try { scriptProps_().deleteProperty('WARM_BOOKED_UNTIL'); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  try { return warmPayload(); } catch (err) { return 'warm failed: ' + String(err && err.message || err); }
}

/* PUT THE WATCH ON THE SPREADSHEETS. § */
function installSheetWatch_() {
  const out = [];
  try {
    ScriptApp.getProjectTriggers().forEach(t => {
      const f = t.getHandlerFunction();
      if (f === 'onSheetChange' || f === 'warmAfterEdit') ScriptApp.deleteTrigger(t);
    });
  } catch (err) { out.push('could not clear the old ones: ' + String(err && err.message || err)); }

  /* A booking left over from a trigger that has just been deleted would block the first rebuild. */
  try { scriptProps_().deleteProperty('WARM_BOOKED_UNTIL'); } catch (err) { /* script properties are best-effort here; the next run tries again */ }

  const seen = {};
  Object.keys(FILES).forEach(which => {
    const id = String(FILES[which] || '');
    if (!id || seen[id]) return;
    seen[id] = true;
    try {
      ScriptApp.newTrigger('onSheetChange').forSpreadsheet(id).onChange().create();
      out.push(which + ': watching');
    } catch (err) {
      out.push(which + ': FAILED — ' + String(err && err.message || err));
    }
  });

  return { watching: out,
           means: 'an edit typed into these files now reaches the site within about a minute, '
                + 'and is correct immediately' };
}

/** What the watch is doing, without having to read the trigger list yourself. */
function sheetWatchStatus() {
  const names = {};
  try {
    ScriptApp.getProjectTriggers().forEach(t => {
      const f = t.getHandlerFunction();
      names[f] = (names[f] || 0) + 1;
    });
  } catch (err) { return { error: String(err && err.message || err) }; }

  const booked = Number((function () {
    try { return scriptProps_().getProperty('WARM_BOOKED_UNTIL') || '0'; }
    catch (err) { return '0'; }
  })());

  return {
    version: BACKEND_VERSION,
    watchingEdits: (names.onSheetChange || 0) > 0,
    fiveMinuteWarm: (names.warmPayload || 0) > 0,
    rebuildBooked: booked > Date.now(),
    generation: payloadGen_(),
    triggers: names,
    verdict: (names.onSheetChange || 0) > 0
      ? text_('msg-edits-watched')
      : 'NOT WATCHING — an edit typed into the spreadsheet will not show on the site for up to six '
        + 'hours. Open /exec?triggers=1 (it is also installed by itself after a deploy).',
  };
}

/** The entry, from a body that is already JSON. Wrapped exactly as `jsonOut` wraps one. */
function jsonRaw_(body) {
  if (JSONP_CB && JS_NAME_RE.test(JSONP_CB)) {
    return ContentService.createTextOutput(JSONP_CB + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

/** The site's one day shape, `fmtDmy_` (js/shared-country.js): "Wed 9 Dec"; anything unreadable as itself. */
function fmtDate(v) { return fmtDmy_(v instanceof Date ? v : (dateOf_(v) || S(v))); }

/** "09:00" from a Date, "9:00", "4:30pm" or "9": the site's `fmtTime_` (js/shared.js); a sheet's number is an hour. */
function fmtTime(v) { return fmtTime_(typeof v === 'number' ? String(v) : v); }

/* ---------- CONFIG / OPTIONS / PRICING -------------------------------------------------------
   Three tabs replacing the old `category = variable`, `source_*` columns and surcharge rows. */

/* THE SETTINGS ROWS, KEPT BETWEEN PAGE LOADS (speed, 5 Dec: reading them from tasks was most of a signed-in open's build). Only while a page
   load is answered (`SETTINGS_KEPT_ON_`, set by doGet alone), so a handler that writes a setting and reads it back always reads the sheet. Kept
   under their own generation (`SETTINGS_GEN`: a new one on any site write to config, options or pricing, recordWrite_, and on any edit to the
   Ledger by hand, onSheetChange) for at most SETTINGS_KEPT_TTL seconds; not the payload's, which a sign-in's own log row moves. A value a JSON
   copy would change (a date) is never kept. Same rows, same answer: only where they are read from. */
const SETTINGS_TABS_ = CORE_.settingsTabs;
/* ASKED ONCE A REQUEST (6 Dec: config, options and pricing each asked the property store, three round trips before any record); a write
   of the settings (settingsTouched_) or clearCache forgets it. */
function settingsGen_() {
  if (_cache['~gen'] != null) return _cache['~gen'];
  try { return (_cache['~gen'] = scriptProps_().getProperty('SETTINGS_GEN') || '0'); } catch (err) { return String(Date.now()); }
}
function settingsTouched_() {
  SETTINGS_TABS_.forEach(n => { delete _cache['~kept:' + n]; delete _cache['~keptNo:' + n]; }); delete _cache['~gen'];
  try { scriptProps_().setProperty('SETTINGS_GEN', String(Date.now())); } catch (err) { /* the TTL ends it */ }
}
let SETTINGS_KEPT_ON_ = false;
const SETTINGS_KEPT_TTL = CORE_.settingsS;
const plainOnly_ = v => v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v))
  || (Array.isArray(v) ? v.every(plainOnly_) : !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.keys(v).every(k => plainOnly_(v[k])));
function settingsKept_(name, build, onlyKept) {
  /* A NEW COPY EACH CALL, as reading the sheet gave: a caller that changes what it was handed changes nobody else's. */
  const memo = '~kept:' + name;
  if (_cache[memo]) return JSON.parse(_cache[memo]);
  if (!SETTINGS_KEPT_ON_) return onlyKept ? undefined : build();
  let c = null, k = '';
  try { c = payloadCache_(); k = 'kept|' + name + '|' + BACKEND_VERSION + '|' + settingsGen_(); } catch (err) { c = null; }
  /* A MISS IS ASKED ONCE A REQUEST, AND WHAT WAS BUILT IS THE REQUEST'S COPY (instant feel, 29 Dec: a cold sign-in asked the cache for config
     three times, options and pricing twice each, every one a trip). settingsTouched_ forgets both. tools/checks/settings-kept-once.js */
  const no = '~keptNo:' + name;
  if (c && !_cache[no]) { try { const had = c.get(k); if (had) { _cache[memo] = had; return JSON.parse(had); } } catch (err) { /* read the sheet */ } _cache[no] = true; }
  if (onlyKept) return undefined;
  const v = build();
  if (c && plainOnly_(v)) { const j = JSON.stringify(v); try { c.put(k, j, SETTINGS_KEPT_TTL); } catch (err) { /* too big or busy: read next time */ } _cache[memo] = j; }
  return v;
}
function config() { return settingsKept_('config', configRead_); }
function allOptions() { return settingsKept_('options', allOptionsRead_); }
function surcharges() { return settingsKept_('pricing', surchargesRead_); }

function configRead_() {
  const out = {};
  read(TAB.config).rows.forEach(r => {
    const k = S(r.key);
    /* Any formula_* row is skipped. § */
    if (k && k.indexOf('formula_') !== 0) out[k] = r.value;
  });
  return out;
}

/* ---------- THE CONFIG TAB AS A PHONE MAY SEE IT § */
function configPublic_(cfg) {
  const out = {};
  Object.keys(cfg || {}).forEach(k => {
    /* A stale `layout` row (the columns, gone 17 Nov) stays private. */
    if (CONFIG_PRIVATE.indexOf(norm(k)) === -1 && norm(k) !== 'layout' && norm(k) !== WORDS_KEY) out[k] = cfg[k];
  });
  return out;
}

/* ---------- THE SEVEN CONFIG ROWS docs/policies/*.md and the business profile fill from; '' when a row is absent. */
/* `address` is never the row itself (owner, 28 Nov): only its town and area, `policyArea_`, reach a phone. */
function policyContacts_(cfg) {
  const c = cfg || {}, v = k => S(c[k] == null ? '' : c[k]);
  return { dsl: v('policy_dsl_name'), deputy: v('policy_deputy_dsl'), email: v('policy_email'), phone: v('policy_phone'),
    address: policyArea_(v(POLICY_ADDRESS_KEY)), ico: v('policy_ico'), insurer: v('policy_insurer') };
}
/* THE TOWN AND AREA OF AN ADDRESS, derived, never typed twice: its comma or line parts less any with a digit (a house number, a postcode), */
/* a street ending in a street word, or a postcode; the last two left (locality, city). '' when nothing safe is left. */
const POLICY_STREET_RE = /\b(road|rd|street|st|lane|ln|avenue|ave|close|drive|dr|way|court|ct|crescent|place|pl|gardens|grove|terrace|row|walk|square|mews|hill|parade|rise|view|vale|green|end|yard|wharf|flat|apartment|house|cottage|farm)\.?$/i;
function policyArea_(addr) {
  const parts = S(addr).split(/[,\n]+/).map(x => x.trim()).filter(Boolean)
    .filter(x => !/\d/.test(x) && !POLICY_STREET_RE.test(x));
  return parts.slice(-2).join(', ');
}

/* ---------- THE RULES (496): `{set: {id: 'universal'}, hist: [{id, was, to, at}]}`, known unlocked ids only; null when broken ---------- */
/* js/rules.js `rulesSane_` (js/shared.js) is the rule; the sheet's cell is capped at RULES_MAX first. `RULE_OF_` is the site's lookup, off settings.json. */
const RULE_OF_ = id => (RULE_IDS.indexOf(id) !== -1 ? { id: id, lock: RULES_LOCKED.indexOf(id) !== -1 } : null);
function rulesClean_(v) {
  if (typeof v === 'string' && (!v.trim() || v.length > RULES_MAX)) return null;
  return rulesSane_(v);
}

/* ---------- THE SITE'S OWN WORDS (497): `{key: text}`, plain text only — the site escapes it when drawn ---------- */
/* A key is a card or widget id, `|`, a slot; a value one line, at most WORDS_PIECE_MAX; {} when broken. */
function wordsClean_(v) {
  let o = v;
  if (typeof o === 'string') {
    if (!o.trim() || o.length > WORDS_MAX) return {};
    try { o = JSON.parse(o); } catch (e) { return {}; }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  const out = {};
  Object.keys(o).filter(k => /^[A-Za-z0-9_:.#-]{1,64}\|[a-z]{1,2}:[a-z0-9]{1,10}$/.test(k)).forEach(k => {
    const t = String(o[k] == null ? '' : o[k]).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, WORDS_PIECE_MAX);
    if (t) out[k] = t;
  });
  return out;
}

/* ---------- `printPrice` AND `canPrint` WERE HERE, AND THE BACKEND NO LONGER PRICES PAPER § */

/* `optionList` was here — one named list from the options tab. § */


/* THE LISTS FROM THEIR SOURCES (owner, 30 Nov: the typed option rows had typos): subjects and exam boards from the boards' specifications,
   boroughs from the official London list (cards-gen.gs OPTION_SOURCES), days and start hours from the site's own week (AVAIL_DAYS, AVAIL_HOURS).
   A typed row of one of these lists is never read (and is removed, backed up, by the job options-derived-30nov). */
const OPTION_DERIVED_ = { subject: OPTION_SOURCES.subjects, exam_board: OPTION_SOURCES.boards, borough: OPTION_SOURCES.boroughs,
  weekday: SHARED_SETTINGS.days.map(d => d[1]), start_time: AVAIL_HOURS.map(h => String(h).padStart(2, '0') + ':00') };
function allOptionsRead_() {
  // band_type isn't a sheet list — a resource is banded by grade or by stage, and nothing else.
  // Declared here so the detail renders as a dropdown rather than a free-text trap.
  const out = { band_type: ['grade', 'stage'] };
  read(TAB.options).rows.forEach(r => {
    const l = S(r.list_name), v = S(r.value);
    if (!l || !v || OPTION_DERIVED_[l]) return;
    (out[l] = out[l] || []).push(v);
  });
  return Object.assign(out, OPTION_DERIVED_);
}

/* A FOCUS IS SUBJECTS (owner, 3 Dec): a tutor's or a venue's `focus` cell, several comma-separated, kept only where each is a subject the site holds; the typed kind words went. because: should.still */
const focusOf_ = cell => S(cell).split(/[,\n]/).map(x => x.trim()).filter(x => OPTION_SOURCES.subjects.indexOf(x) !== -1);

/** Per-hour surcharges, as { level: {GCSE: 1}, subject: {...}, day: {...}, time: {...} }. */
function surchargesRead_() {
  const out = { level: {}, subject: {}, day: {}, time: {}, service: {} };
  read(TAB.pricing).rows.forEach(r => {
    const kind = norm(r.kind), label = S(r.label);
    if (!out[kind] || !label) return;
    out[kind][kind === 'time' ? fmtTime(label) : label] = N(r.surcharge_per_hour);
  });
  return out;
}

function availSet(cellValue) {
  const out = {};
  S(cellValue).split(/[,\s]+/).forEach(c => { if (c) out[norm(c)] = true; });
  return out;
}

/** The frontend still expects { m09: 'TRUE', … }, so expand on the way out. */
function availGridOut(cellValue) {
  const have = availSet(cellValue);
  const out = {};
  AVAIL_DAYS.forEach(([p]) => AVAIL_HOURS.forEach(h => {
    const code = availCode_(p, h);
    out[code] = have[code] ? 'TRUE' : '';
  }));
  return out;
}


/* ---------- A PERSON'S OWN ROWS ON A LIST TAB § */
function ownRows_(tab, r) {
  const pid = S(r && r.person_id);
  if (!pid) return [];
  return read(tab).rows.filter(x => S(x.person_id) === pid);
}

/* ---------- THE OTHER PHOTOGRAPHS AND THE JOBS: ONE DETAIL EACH, THE CELL ITSELF, NO LIMIT (owner, 2 Dec) ---------- */
const photosList_ = v => S(v).split('|').map(x => x.trim()).filter((x, i, all) => x && all.indexOf(x) === i);
function photosOut(cellValue) { return { photos: photosList_(cellValue).join(' | ') }; }
function photosIn(fields) { return photosList_(fields.photos).join(' | '); }
function jobsOut(cellValue) {
  const list = tutorCardOf_({ jobs: cellValue }).jobs;
  return { jobs: list.length ? JSON.stringify(list) : '' };
}
/* A sent list that is not JSON keeps nothing rather than guessing; each part is a name, at most NAME_MAX. */
function jobsIn(fields) {
  let list = [];
  try { list = JSON.parse(S(fields.jobs) || '[]'); } catch (err) { list = []; }
  const out = (Array.isArray(list) ? list : []).map(o => {
    const j = {};
    JOB_PARTS.forEach(k => { j[k] = S((o || {})[k]).slice(0, NAME_MAX); });
    return j;
  }).filter(j => j.role || j.where);
  return out.length ? JSON.stringify(out) : '';
}
/* A PHOTOGRAPH IS A LINK, AND ANYTHING ELSE IS REFUSED BY NAME rather than kept. § */
function photosRefusal_(fields) {
  const bad = photosList_(fields.photos).findIndex(v => !WEB_ADDRESS_RE.test(v));
  return bad === -1 ? '' : 'Photo ' + (bad + 1) + ' is not a link. Paste the address of the picture — it starts https://';
}

/* ---------- THE FACE CELL: A LINK, NOTHING, OR ONE OF ELEVEN TOKENS — AND THIS IS THE ONE PLACE IT IS ASKED § */
function photoChoice_(v) {
  const s = S(v).trim().toLowerCase();
  return PFP_CHOICES.indexOf(s) === -1 ? '' : s;
}
function photoRefusal_(v) {
  const s = S(v).trim();
  if (!s || WEB_ADDRESS_RE.test(s) || photoChoice_(s)) return '';
  return 'Your picture must be a photo, or one of the pictures — "' + s.slice(0, TAG_MAX) // because: should.now (a refused value only as long as a person needs)
    + '" is none of them, so nothing was saved.';
}

/* ---------- THE VENUES A TUTOR IS HAPPY TO TEACH AT, WHICH THE VENUES TAB ALREADY RECORDED § */
/* a person's past handles: the people tab's own handle_was column, sheet text of handles (no schema detail, never a value with a comma). */
const handlesWas_ = p => S(p && p.handle_was).split(',');
function placesPersonIs_(entry, p) {
  const k = key(entry);
  if (!k || !p) return false;
  return [p.person_id, p.handle, S(p.first_name) + S(p.last_name)].concat(handlesWas_(p)).some(v => S(v) && key(v) === k);
}
function placesListOf_(r) {
  return S(r && r.tutors_happy_here).split(/[,\n]/).map(x => x.trim()).filter(Boolean);
}
/* The names of the venues this person is on, in the tab's own order. */
function placesFor_(p, placeRows) {
  return (placeRows || []).filter(v => S(v.name) && placesListOf_(v).some(e => placesPersonIs_(e, p)))
    .map(v => S(v.name));
}
/* WHAT EACH VENUE'S CELL SHOULD HOLD once this person has chosen `names`. § */
function placesWrites_(p, chosen, placeRows) {
  const want = {};
  S(chosen).split(/[,\n]/).map(x => key(x)).filter(Boolean).forEach(k => { want[k] = true; });
  const me = S(p.person_id) || S(p.handle);
  const out = [];
  (placeRows || []).forEach(v => {
    if (!S(v.name)) return;
    const list = placesListOf_(v);
    const mine = list.filter(e => placesPersonIs_(e, p));
    /* IN PLACE, NOT MOVED TO THE END. § */
    let kept = false;
    const next = want[key(v.name)]
      ? (mine.length ? list.filter(e => !placesPersonIs_(e, p) || (!kept && (kept = true))) : list.concat([me]))
      : list.filter(e => !placesPersonIs_(e, p));
    const cell = next.join(', ');
    if (cell !== list.join(', ')) out.push({ row: v, cell: cell });
  });
  return out;
}

/* ---------- QUALIFICATIONS: ROWS ON `qualifications`, ONE LIST ON THE FORM */
/* because: world:isced (qualification levels in their ladder order) */
/* A PERSON'S QUALIFICATIONS ARE FACTS ON THE PERSON (owner-approved SSOT merge, 7 Dec): facts rows { who, what: "qualification", value: the
   row's columns as JSON }, in the order written; quals-facts-7dec moved every person's (the old rows are read no more). The
   list the form, the tutor card and its details read (qualsOut, teachesOf_, qualsParts) is the same either way. because: should.once */
/* a fact is one per person and `what` (kinds.json fact id who:what), so each qualification's `what` is "qualification:<subject>:<level>",
   as its row's id was (person_id, subject, level); a second of the same subject and level gets ":2". */
const QUAL_FACT = 'qualification';
const qualFactIs_ = w => S(w).trim() === QUAL_FACT || S(w).trim().indexOf(QUAL_FACT + ':') === 0;
const qualFactParse_ = x => { try { return JSON.parse(S(x.value)) || {}; } catch (e) { return {}; } };
/* INSIDE A BUILD, EVERY PERSON'S QUALIFICATIONS FROM ONE PASS (coordinator, 30 Dec: live, 35 asks for 7 tutors, each walking every fact,
   ~180 ms): under booking-tutors.gs tasksWithAll_ (no write happens inside it) the facts are indexed by person at the first ask, and each ask
   is handed fresh copies; outside it, read as before. tools/checks/tutor-avail-once.js */
let QUAL_FACTS_BY_ = null;
function qualFactsOf_(pid) {
  if (QUAL_FACTS_BY_ && pid) {
    if (!QUAL_FACTS_BY_.on) { const t = read(TAB.facts), by = {}; if (t.sheet) t.rows.forEach(x => { const w = S(x.who).trim(); if (w && qualFactIs_(x.what)) (by[w] = by[w] || []).push(qualFactParse_(x)); });
      QUAL_FACTS_BY_.on = true; QUAL_FACTS_BY_.by = by; }
    return (QUAL_FACTS_BY_.by[pid] || []).map(o => JSON.parse(JSON.stringify(o)));
  }
  const t = read(TAB.facts); if (!t.sheet || !pid) return [];
  return t.rows.filter(x => S(x.who).trim() === pid && qualFactIs_(x.what)).map(qualFactParse_);
}
function qualRowsOf_(r) { return qualFactsOf_(S(r && r.person_id)); } /* no person's qualifications are left on the old rows alone (?shapes=old 13 Dec) */
/* each qualification of a person as its fact row, in order. Pure but for QUAL_COLS. */
function qualFactRows_(pid, list) {
  const used = {};
  return list.map(obj => { const o = {}; QUAL_COLS.forEach(c => { o[c] = obj[c] === undefined || obj[c] === null ? '' : S(obj[c]); });
    const b = QUAL_FACT + ':' + S(o.subject) + ':' + S(o.level); let w = b, k = 2; while (used[w]) w = b + ':' + k++; used[w] = 1;
    return { who: pid, what: w, value: JSON.stringify(o), as_of: isoDate_(new Date()) }; });
}
/* AND WRITTEN AS FACTS (the person's qualification facts and any old qualifications rows replaced, so one place holds them). */
function writeQualFacts_(pid, list) {
  const t = read(TAB.facts); if (!t.sheet) return { changed: 0, missing: true };
  const want = qualFactRows_(pid, list), mine = t.rows.filter(x => S(x.who).trim() === pid && qualFactIs_(x.what));
  if (JSON.stringify(mine.map(x => [S(x.what), S(x.value)])) === JSON.stringify(want.map(x => [x.what, x.value])) && !ownRows_(TAB.qualifications, { person_id: pid }).length) return { changed: 0, missing: false };
  let changed = 0;
  mine.sort((x, y) => y._row - x._row).forEach(x => { delRow(t, x); changed++; });
  clearCache(); const t2 = read(TAB.facts); want.forEach(v => { addRow(t2, v); changed++; });
  const old = read(TAB.qualifications); if (old.sheet) old.rows.filter(x => S(x.person_id) === pid).sort((x, y) => y._row - x._row).forEach(x => { delRow(old, x); changed++; });
  return { changed: changed, missing: false };
}
function qualsList_(r) { return qualsShape_(qualRowsOf_(r)); }
function qualsShape_(rows) {
  return rows.map(x => {
    const spec = TRUE_(x.teach);
    return { subject: S(x.subject), level: qualLevel_(x.level), board: S(x.institution), grade: S(x.grade),
             received: S(x.completed), spec: spec, teach: spec || TRUE_(x.can_teach) };
  }).filter(q => q.subject || q.level || q.board || q.grade || q.received)
    /* HIGHEST LEVEL FIRST (owner, 18 Nov: settings.json levels.quals order), the sheet's order within a level. */
    .map((q, i) => [q, i]).sort((a, b) => (qualRank_(a[0].level) - qualRank_(b[0].level)) || (a[1] - b[1])).map(a => a[0]); // because: world:isced (the ladder order)
}
function qualsOut(r) {
  const list = qualsList_(r);
  return { quals: list.length ? JSON.stringify(list) : '' };
}
/* AND THE LIST BACK INTO ROWS, EVERY EMPTY ONE DROPPED; a sent list that is not JSON keeps nothing rather than guessing. */
function qualsIn(fields) {
  const yes = v => v === true || /^(true|yes|1|✓)$/i.test(S(v));
  let sent = [];
  try { sent = JSON.parse(S(fields.quals) || '[]'); } catch (err) { sent = []; }
  return (Array.isArray(sent) ? sent : []).map(o => {
    const g = k => S((o || {})[k]).trim();
    const q = { subject: subjectLinkPure_(g('subject')) || g('subject'), level: g('level'), institution: g('board'), grade: g('grade'), completed: g('received') };
    const spec = yes((o || {}).spec);
    q.teach = spec ? 'TRUE' : 'FALSE';
    q.can_teach = (!spec && yes((o || {}).teach)) ? 'TRUE' : 'FALSE';
    return q;
  }).filter(q => q.subject || q.level || q.institution || q.grade || q.completed);
}
/* A SUBJECT NAMED AS ITS LINK (owner, 4 Dec; fact site: every subject a teacher teaches is a link to the task of that subject): the key of the
   one subject list (js/shared.js SUBJECTS, from the register) the name says, through its mapped and short names, any case; '' when none
   (a certificate such as DBS is no subject task, and is kept as said). The write path keeps the key, never a variant. Pure. */
function subjectLinkPure_(name) {
  const t = subjectOn_(name), k = x => S(x).trim().toLowerCase(), short = Object.keys(SUBJECTS.short).find(x => k(SUBJECTS.short[x]) === k(t));
  return short || SUBJECTS.list.find(x => k(x) === k(t)) || '';
}
const QUAL_COLS = SCHEMA.qualifications.filter(c => c !== 'person_id'); /* the tab's own columns, kinds.json ledger. because: word:derive (least work: a copy is work that helps nobody) */
/* WHAT A TUTOR TEACHES, AS THE CARD PRINTS IT — `Maths (GCSE)` — derived from the ticks rather than kept in a column of its own. § */
const teachPhrase_ = q => S(q.subject) + (S(q.level) ? ' (' + S(q.level) + ')' : '');
/* TEACHES, DERIVED (settings.json levels.quals.teachBelow): a qualification at rung R in S teaches S at every ladder level below R, highest first; */
/* the top one per subject is `main`. The hand-ticked teach/can_teach columns are left unread. */
/* because: word:teach (what a tutor teaches is worked out from their qualifications) */
function teachesOf_(r) {
  const list = qualsList_(r), L = SHARED_SETTINGS.levels, T = L.quals.teachBelow;
  const ladder = L.list.filter(x => x.rung > 0 && x.ladder !== false).sort((a, b) => b.rung - a.rung);
  const seen = {}, all = [], main = [], links = [];
  list.forEach(q => {
    const R = typeof T[q.level] === 'number' ? T[q.level] : 0;
    if (!S(q.subject) || !R) return;
    const id = subjectLinkPure_(q.subject); if (id && links.indexOf(id) < 0) links.push(id);
    ladder.filter(x => x.rung < R).forEach((x, i) => {
      const p = teachPhrase_({ subject: q.subject, level: x.level }), k = p.toLowerCase();
      if (seen[k]) return;
      seen[k] = true; all.push(p);
      if (!i) main.push(p);
    });
  });
  /* `main` is EVERY level ticked Teach, in sheet order. `first` is the first of them, for a phone
     built before several were allowed — it reads one string as `teachesMain`. */
  return { main: main, first: main[0] || '', all: all, links: links };
}

/* ---------- A QUALIFICATION AS ITS PARTS, AND THE SENTENCE OFF THE SAME PARTS § */
const QUAL_CERTS = SHARED_SETTINGS.levels.quals.certs.subjects;
const QUAL_CERT_LEVELS = SHARED_SETTINGS.levels.quals.certs.levels;
function qualsParts_(r) {
  const isIn = (list, v) => list.some(x => key(x) === key(v));
  return qualsList_(r).filter(q => S(q.subject)).map(q => ({
    subject: S(q.subject), level: S(q.level), grade: S(q.grade), board: S(q.board), received: S(q.received),
    kind: isIn(QUAL_CERTS, q.subject) || isIn(QUAL_CERT_LEVELS, q.level) ? 'cert' : 'subject'
  }));
}
/* WHERE, AFTER THE GRADE: § */
function qualSentence_(p) {
  const rec = S(p.received);
  const when = /^present$/i.test(rec) ? '— studying now' : rec ? '(' + rec + ')' : '';
  return [S(p.subject), S(p.level), S(p.grade) && ('grade ' + S(p.grade)), S(p.board) && ('at ' + S(p.board)), when]
    .filter(Boolean).join(' ');
}

/* ---------- A DATE OF BIRTH, AS THREE BOXES AND BACK § */
/* THE PHONE CELL AS TWO BOXES: phoneOut/phoneIn are js/form.js's, js/shared.js. */
function dobOut(cellValue) {
  /* ---------- A REAL DATE, OR THE ONE WRITTEN FORM — AND NOTHING ELSE § */
  const d = (cellValue instanceof Date && !isNaN(cellValue)) ? cellValue
          : (/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(S(cellValue)) ? sheetDate(cellValue) : null);
  if (!d) return { dob_d: S(cellValue), dob_m: '', dob_y: '' };
  /* EMPTY MEANS EMPTY (4h, owner 20 Nov): 1 January 2000 is the placeholder a cell was filled with, not a birthday; sent as no date. */
  if (d.getDate() === 1 && d.getMonth() === 0 && d.getFullYear() === CORE_.blankDobYear) return { dob_d: '', dob_m: '', dob_y: '' };
  return { dob_d: String(d.getDate()), dob_m: String(d.getMonth() + 1), dob_y: String(d.getFullYear()) };
}

function dobIn(fields) {
  const n = v => S(v).replace(/[^0-9]/g, '');
  const d = n(fields.dob_d), m = n(fields.dob_m), y = n(fields.dob_y);
  if (!d && !m && !y) return '';
  return ('0' + d).slice(-2) + '/' + ('0' + m).slice(-2) + '/' + y;
}

/* ---------- AND WHY IT MAY NOT BE WRITTEN, AS A SENTENCE § */
function dobRefusal_(fields) {
  const n = v => S(v).replace(/[^0-9]/g, '');
  const d = n(fields.dob_d), m = n(fields.dob_m), y = n(fields.dob_y);
  if (!d && !m && !y) return '';                       // clearing it is allowed
  if (!d || !m || !y) return 'A date of birth needs all three boxes — day, month and year.';
  if (y.length !== 4) return 'Write the year in full, like 1985.';
  const dd = Number(d), mm = Number(m), yy = Number(y);
  if (mm < 1 || mm > MONTH_NAMES.length) return 'There is no month ' + mm + '.'; // because: word:time
  /* THE REAL LENGTH OF THAT MONTH IN THAT YEAR, which is what makes 29/02 right in 2024 and wrong in 2023. § */
  const last = new Date(yy, mm, 0).getDate();
  if (dd < 1 || dd > last) return 'There is no ' + dd + '/' + ('0' + mm).slice(-2) + ' in ' + yy + '.';
  const when = new Date(yy, mm - 1, dd);
  if (when.getTime() > Date.now()) return text_('msg-date-future');
  if (yy < BIRTH_YEAR_MIN) return text_('msg-check-year');
  return '';
}


/* ---------- AND WHY IT MAY NOT BE WRITTEN, AS A SENTENCE § */
function isoRefusal_(v, what) {
  const t = S(v);
  if (!t) return '';                                   // clearing it is allowed
  const m = t.match(ISO_DAY_PARTS_RE);
  if (!m) return 'The ' + what + ' is not a date this form can read.';
  const yy = Number(m[1]), mm = Number(m[2]), dd = Number(m[3]);
  if (mm < 1 || mm > MONTH_NAMES.length) return 'There is no month ' + mm + '.'; // because: word:time
  const last = new Date(yy, mm, 0).getDate();
  if (dd < 1 || dd > last) return 'There is no ' + dd + '/' + m[2] + ' in ' + yy + '.';
  /* A YEAR SOMEONE ALIVE CAN MEET: not before the oldest living person's birth (BIRTH_YEAR_MIN), nor further ahead than that long life again. because: persons */
  const now = new Date().getFullYear();
  if (yy < BIRTH_YEAR_MIN || yy > now + (now - BIRTH_YEAR_MIN)) return text_('msg-check-year');
  return '';
}

/** A sheet date, however it's stored. A real Date, or dd/mm/yyyy text — never mm/dd, which is
    what new Date() assumes and why "25/10/2026" parsed as an invalid month 25 and silently
    became zero sessions. */
function sheetDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  return dateOf_(v, true);                               // the one reader (js/shared.js)
}

/**
 * A DATE AND A TIME, for a message.
 *
 * `fmtDate` gives the day, which is enough for a booking and useless for a conversation — two
 * messages on the same afternoon would show the same and could not be told apart.
 */

/* KEPT WHOLE BEFORE IT GOES (owner: backups before any Ledger deletion): rows appended to backup_deleted (when, kind, id, the task as JSON)
   and read back; throws, so nothing is cut, when the backup does not read back. */
function deletedBackup_(lines) {
  if (!lines.length) return;
  const ss = SpreadsheetApp.openById(scriptProps_().getProperty('LEDGER_ID'));
  const bk = ss.getSheetByName('backup_deleted') || ss.insertSheet('backup_deleted');
  if (!bk.getLastRow()) tabPut_(bk, 1, 1, [CORE_.deletedHeads], true);
  const from = bk.getLastRow() + 1;
  tabPut_(bk, from, 1, lines, true);
  const back = tabRows_(bk, from, lines.length, 4);
  if (JSON.stringify(back.map(r => r.map(S))) !== JSON.stringify(lines.map(r => r.map(S)))) throw new Error('the deleted backup did not read back - nothing purged');
}
