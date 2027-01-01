/* @family. — backend/library-figs.gs A QUESTION'S FIGURES KEPT ONCE, OUT OF THE LEDGER (22 Dec: lib_questions' newest rows were 85% picture
   data, data:image runs inside the words, and the Ledger refused a pack, "The document cannot be modified. Perhaps it has grown too large?").
   Each figure is stored once, by its content's hash, in the Figures book (a spreadsheet of its own, made by the backend the first time, its id a
   Script Property, never in the repository): its tab lib_figs holds one row a figure, [hash, type, pieces, piece 1 …]. The words keep only a
   reference where the picture was, "fig:png:<hash>", and every door that serves the words puts the picture back, the same bytes as before
   (libContent_, libExport_), so the site, the marker and the withholding rule see what they always saw. A reference is written only after its
   figure reads back whole. tools/checks/figures-book.js. because: owner+should.safe */
const FIGS_ = { prop: 'FIGS_ID', name: '@family. Figures', tab: 'lib_figs', idTab: 'lib_figs_ids', idBookProp: 'FIGS_IDS_ID', idBookName: '@family. Figure ids', head: ['hash', 'type', 'pieces'], min: 200, hashLen: 32, maxPieces: 12, cacheS: CORE_.cacheS, folderProp: 'FIGS_FOLDER_ID', folderName: '@family. Figures files' };
/* a picture written inside the words, and the reference that stands for it */
/* (26 Dec: the Questions book reached 70 MB, 307 million characters, two thirds of them drawn figures, <svg> written inside the words; every
   papers pack was refused. A drawing is a figure as a picture is: kept once as a Drive file by its hash, "fig:svg:<hash>" in its place, its
   text put back byte for byte as it was stored) */
/* What the stored words keep of a drawing is a stub that still says what it is, "<svg data-fig>fig:svg:<hash></svg>" ("data-fig grid" where
   it holds a grid), so every reader of the stored words alone (lostTokens_ for `?cards=has`, the never-worse rule) sees a drawing, and a gridded one */
const FIGS_SVG_RE = /<svg\b[\s\S]*?<\\?\/svg>/g, FIGS_SVG = 'svg', FIGS_STUB_RE = /<svg data-fig(?: grid)?>fig:svg:([A-Za-z0-9]{32})<\/svg>/g,
  figsStub_ = (m, h) => '<svg data-fig' + (typeof svgGridded_ === 'function' && svgGridded_(m) ? ' grid' : '') + '>fig:' + FIGS_SVG + ':' + h + '</svg>', figsHas_ = t => t.indexOf('data:image/') !== -1 || t.indexOf('<svg') !== -1;
const FIGS_DATA_RE = /data:image\/([a-z0-9.+-]{2,12});base64,([A-Za-z0-9+\/]+={0,2})/g, FIGS_REF_RE = /fig:([a-z0-9.+-]{2,12}):([A-Za-z0-9]{32})/g;

/* PURE: the words with each picture (longer than FIGS_.min) taken out, and the pictures taken: hashOf(b64) names each */
function figsSplit_(json, hashOf) {
  const figs = {};
  const out = String(json).replace(FIGS_DATA_RE, (m, type, b64) => {
    if (b64.length < FIGS_.min) return m;
    const h = hashOf(b64); figs[h] = { hash: h, type: type, b64: b64 }; return 'fig:' + type + ':' + h; })
    .replace(FIGS_SVG_RE, m => { if (m.length < FIGS_.min) return m; const h = hashOf(m); figs[h] = { hash: h, type: FIGS_SVG, b64: m }; return figsStub_(m, h); });
  return { json: out, figs: figs };
}
/* PURE: the words with each reference put back from `have` (hash -> { type, b64 }); a reference with no figure is left as it is */
function figsJoin_(json, have) {
  return String(json).replace(FIGS_STUB_RE, (m, h) => (have[h] && have[h].type === FIGS_SVG ? have[h].b64 : m)).replace(FIGS_REF_RE, (m, type, h) => (!have[h] || have[h].type === FIGS_SVG ? m : 'data:image/' + have[h].type + ';base64,' + have[h].b64));
}
/* PURE: the hashes a text refers to */
function figsRefs_(json) { const out = []; String(json).replace(FIGS_REF_RE, (m, t, h) => { if (out.indexOf(h) === -1) out.push(h); return m; }); return out; }

/* THE BOOK AND ITS TAB: made once, the id kept as a Script Property */
let FIGS_SHEET_ = null, FIGS_AT_ = null, FIGS_MEM_ = {}; /* (the book's tab, its index, and the figures this run wrote or read) */
function figsSheet_(make) {
  if (FIGS_SHEET_) return FIGS_SHEET_;
  const props = scriptProps_(); let ss = null;
  const id = props.getProperty(FIGS_.prop);
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
  if (!ss) { if (!make) return null; ss = SpreadsheetApp.create(FIGS_.name); props.setProperty(FIGS_.prop, ss.getId()); }
  let sh = tabFind_(ss, [FIGS_.tab]);
  if (!sh) { sh = ss.insertSheet(FIGS_.tab); sh.getRange(1, 1, 1, FIGS_.head.length).setValues([FIGS_.head]); }
  const wide = 3 + FIGS_.maxPieces;
  if (sh.getMaxColumns() < wide) sh.insertColumnsAfter(sh.getMaxColumns(), wide - sh.getMaxColumns());
  return (FIGS_SHEET_ = sh);
}
/* hash -> row, read once a run */
function figsIndex_(sh) {
  if (FIGS_AT_) return FIGS_AT_;
  const at = {}, last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, 1).getValues().forEach((r, i) => { const h = String(r[0]); if (h && !at[h]) at[h] = i + 2; });
  return (FIGS_AT_ = at);
}
/* (its SHA-256 written in letters and figures only: base64 without its signs) */
const figsHash_ = b64 => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b64, Utilities.Charset.UTF_8)).replace(/[+\/=]/g, '').slice(0, FIGS_.hashLen);
function figsRowIn_(cells) { const n = Math.max(0, Math.min(FIGS_.maxPieces, Number(cells[2]) || 0)); let b64 = ''; for (let i = 0; i < n; i++) b64 += String(cells[3 + i] || ''); return { hash: String(cells[0]), type: String(cells[1]), b64: b64 }; }

/* THE WORDS AS STORED: each picture written to the book (once by its hash) and read back whole before its reference replaces it; a picture
   the book could not take stays in the words as it was (never a reference without its figure) */
let FIGS_BY_DRIVE_ = false;
function figsOut_(json) { return figsOutMany_([json])[0]; }
/* (many texts at once: their new pictures written to the book in one write and read back in one read, held in memory for the run) */
function figsOutMany_(list) { return typeof libTook_ === 'function' ? libTook_('figs', () => figsOutMany_Of_(list)) : figsOutMany_Of_(list); }
function figsOutMany_Of_(list) {
  const texts = list.map(String), splits = texts.map(t => (!figsHas_(t) ? null : figsSplit_(t, figsHash_)));
  const all = {}; splits.forEach(sp => { if (sp) Object.keys(sp.figs).forEach(h => { all[h] = sp.figs[h]; }); });
  const hs = Object.keys(all); if (!hs.length) return texts;
  /* 23 Dec: the Figures book refused writes at 95 MB; a new figure is a Drive file of its own now (figsFileOut_), the book only read for the old */
  /* A FIGURE KNOWN HELD IS NOT LOOKED FOR AGAIN (30 Dec: live, a papers pack's pictures took 15-43 s of its ~85, each re-read sending the
     same figures and each looked up in the Figures book's index and then by a Drive search of its own): a figure once held is said so in
     the row cache (rowCache_) by its hash, and only the rest are looked for. tools/checks/figs-known.js */
  const known = figsKnown_(hs), at = {}; hs.forEach(h => { if (known[h]) at[h] = true; });
  const rest = hs.filter(h => !at[h]);
  if (rest.length) { const sh = figsSheet_(false), idx = sh ? figsIndex_(sh) : {}; rest.forEach(h => { if (idx[h]) at[h] = true; }); }
  /* (the files looked for in one search and one fetch for all, 30 Dec: a search, a write and a search again for each figure was 20-55 s of
     a pack; a new figure written and read back from the file just made: figsFileNew_) */
  /* (A RE-SENT FIGURE COSTS NO FETCH, 1 Jan: cancelled papers runs sent their packs again, and each figure the cache had forgotten was looked
     for by a Drive search fetch: a figure whose file id the Figures book's id tab holds, written once its file read back whole, is held) */
  { const ids = rest.some(h => !at[h]) ? figsIdTabAll_() : {}; rest.forEach(h => { if (!at[h] && ids[h]) at[h] = true; }); }
  /* (A MACHINE IMPORT SEARCHES NO DRIVE BY URL, 1 Jan: the by-name search was a UrlFetch a pack, against that day's choice that the papers
     run spends none: one the id tab does not hold is made anew through DriveApp, read back whole as ever; a second file of the same bytes is
     harmless, the id tab keeps the one read back. tools/checks/figs-machine-nofetch.js) */
  const left = rest.filter(h => !at[h]), named = FIGS_BY_DRIVE_ ? Object.fromEntries(left.map(h => [h, false])) : figsNamed_(left);
  /* (the new ones written together, 30 Dec: live, a file made and read back a figure, one after another, was most of a pack's 35-80 s of
     pictures: figsFilesNew_ uploads them all in one fetch and reads them back in one more) */
  /* (a machine import's new figures made through DriveApp, one by one, never the upload fetch: 1 Jan, the day's UrlFetch quota was spent by
     the papers run's 70,203 new rows, two fetches a new figure, and every visitor's read of the site then waited and failed. A CI import may
     be slow; a visitor may not: FIGS_BY_DRIVE_, set by the machine door. tools/checks/figs-machine-drive.js) */
  const fresh = FIGS_BY_DRIVE_ ? {} : figsFilesNew_(left.filter(h => named[h] === false).map(h => all[h]));
  /* (THE NEW FILES' IDS KEPT ONCE A PACK, 1 Jan: drain 53170087280's calls spent 30-98 s of 45-144 on figures, each new one made through
     DriveApp and its id then kept alone, a cache write, a cache removal and a row appended to the id tab a figure: the ids are gathered and
     kept together after, one append for all. tools/checks/figs-ids-once.js) */
  const madeIds = {};
  left.forEach(h => { const ok = named[h] === true || (named[h] === false ? (fresh[h] || figsFileNew_(all[h], madeIds)) : figsFileOut_(all[h])); if (ok) { at[h] = true; FIGS_MEM_[h] = { type: all[h].type, b64: all[h].b64 }; } });
  if (Object.keys(madeIds).length) { try { figsIdsSay_(madeIds); } catch (err) { /* found by search next time */ } }
  figsKnownSay_(rest.filter(h => at[h]));
  /* only the pictures held whole become references */
  return texts.map(t => (!figsHas_(t) ? t : t.replace(FIGS_DATA_RE, (m, type, b64) => { if (b64.length < FIGS_.min) return m; const h = figsHash_(b64); return at[h] ? 'fig:' + type + ':' + h : m; })
    .replace(FIGS_SVG_RE, m => { if (m.length < FIGS_.min) return m; const h = figsHash_(m); return at[h] ? figsStub_(m, h) : m; })));
}
function figsKnown_(hs) { try { const got = rowCache_().getAll(hs.map(h => 'fk:' + h)) || {}, out = {}; hs.forEach(h => { if (got['fk:' + h]) out[h] = true; }); return out; } catch (err) { return {}; } }
function figsKnownSay_(hs) { if (!hs.length) return; try { const o = {}; hs.forEach(h => { o['fk:' + h] = '1'; }); rowCache_().putAll(o, FIGS_.cacheS); } catch (err) { /* not said: looked for again next time */ } }
/* THE WORDS AS SERVED: each reference put back, from the script cache or the book */
/* A PICTURE INSIDE A DRAWING (27 Dec: live, 67 rows skipped by svg-out-26dec, "its words would not serve back as they were"): a drawing's
   file can hold a picture's reference (its data:image moved first), which the stored words do not show; so the words are joined again
   while a join brings references back, a few rounds at most. tools/checks/figs-nested.js. because: should.now */
function figsIn_(json) { return libTook_("figs", () => figsInTimed_(json)); }
function figsInTimed_(json) { let s = String(json); for (let i = 0; i < 4; i++) { const n = figsInOnce_(s); if (n === s) return s; s = n; } return s; }
function figsInOnce_(json) { const s = String(json), hs = figsRefs_(s); if (!hs.length) return s;
  if (hs.every(h => FIGS_MEM_[h])) { const have = {}; hs.forEach(h => { have[h] = FIGS_MEM_[h]; }); return figsJoin_(s, have); } /* held (figsWarm_): no cache read */
  return figsJoin_(s, figsResolve_(hs)); }
/* MANY ROWS' PICTURES AT ONCE (live, 31 Dec, a get's `took`: figs 7.6-19.4 s of a cold get of 20 questions, each row's references read alone,
   a cache read, the Figures book and a Drive fetch a row): every reference of the texts read in one round (into FIGS_MEM_), so each row's
   figsIn_ after finds them held. A few rounds for a picture inside a drawing. tools/checks/figs-many.js */
function figsWarm_(texts) { return libTook_('figs', () => { let ts = (texts || []).filter(Boolean).map(String);
  for (let i = 0; i < 4 && ts.length; i++) { const hs = [...new Set([].concat(...ts.map(figsRefs_)))].filter(h => !FIGS_MEM_[h]); if (!hs.length) return;
    const have = figsResolve_(hs); Object.keys(have).forEach(h => { FIGS_MEM_[h] = have[h]; }); ts = ts.map(t => figsJoin_(t, have)); } }); }
/* each hash's picture, from memory, the script cache, the Figures book or its Drive file: { hash: { type, b64 } } */
function figsResolve_(hs) {
  const have = {}, put = {}, cache = rowCache_(), hit = cache.getAll(hs.map(h => 'fg:' + h).concat(hs.map(h => 'fn:' + h))) || {};
  hs.forEach(h => { if (FIGS_MEM_[h]) { have[h] = FIGS_MEM_[h]; return; } const v = hit['fg:' + h]; if (v) { const k = v.indexOf(':'); have[h] = { type: v.slice(0, k), b64: v.slice(k + 1) }; } });
  /* A PICTURE OVER ONE CACHE VALUE KEPT IN PIECES (1 Jan: the day's UrlFetch quota ran out; a picture too big for one value was never kept,
     so every view of its question fetched it from Drive again, one fetch a picture a view): read from its pieces (libCacheGet_) */
  { const miss = hs.filter(h => !have[h]); if (miss.length) { const big = libCacheGet_(cache, miss.map(h => 'fgb:' + h)); miss.forEach(h => { const v = big['fgb:' + h]; if (v) { const k = v.indexOf(':'); have[h] = { type: v.slice(0, k), b64: v.slice(k + 1) }; } }); } }
  const need = hs.filter(h => !have[h]);
  if (need.length) { const sh = figsSheet_(false); if (sh) { const at = figsIndex_(sh);
    need.forEach(h => { if (!at[h]) return; const f = figsRowIn_(sh.getRange(at[h], 1, 1, 3 + FIGS_.maxPieces).getValues()[0]); if (f.hash !== h) return;
      have[h] = { type: f.type, b64: f.b64 }; put['fg:' + h] = f.type + ':' + f.b64; }); } }
  /* (the files by id, all in one fetch, the ids kept when each was written or found: 30 Dec, a by-name search of the figures folder took
     ~9.5 s each, 21-120 s to serve one pictured question; figsIdsOf_) */
  { const want = need.filter(h => !have[h]); if (want.length) { const got = timed_('figs by id', () => figsById_(want));
    Object.keys(got).forEach(h => { have[h] = got[h]; put['fg:' + h] = got[h].type + ':' + got[h].b64; }); } }
  /* A PICTURE WITH NO FILE REMEMBERED (1 Jan, live debugTiming: the same two pictures, with no file at all, were looked for by name on every
     get, 0.7-0.9 s each): one looked for and not found is kept as none for the cache's time ('fn:'), its id said later takes it back.
     tools/checks/figs-none-kept.js */
  { const left = need.filter(h => !have[h]), none = hit;
    left.filter(h => !none['fn:' + h]).forEach(h => { const f = timed_('figs by name', () => figsFileIn_(h)); if (!f) { put['fn:' + h] = '1'; return; } have[h] = f; put['fg:' + h] = f.type + ':' + f.b64; }); }
  /* (the pictures read said in one cache write for the call, 30 Dec: live, a write a figure, 1.4-3.2 s each; one too big for the cache
     is left out alone, read again next time) */
  /* (a picture over the cache's own limit, live 30 Dec, failed the whole write, 4-5 s, then each was written alone: one past CACHE_CHUNK is
     left out before the one write, read again next time) */
  const bigs = {}; Object.keys(put).forEach(k => { if (put[k].length > CACHE_CHUNK) { libCacheChunks_(bigs, 'fgb:' + k.slice('fg:'.length), put[k]); delete put[k]; } });
  if (Object.keys(bigs).length) { try { cache.putAll(bigs, FIGS_.cacheS); } catch (err) { /* not kept: read again next time */ } }
  if (Object.keys(put).length) { try { cache.putAll(put, FIGS_.cacheS); } catch (err) { /* not kept: read again next time */ } }
  /* (the ids found said once for the call, never a cache write a figure: live, each ~1.4 s) */
  if (Object.keys(FIGS_IDS_NEW_).length) { figsIdsSay_(FIGS_IDS_NEW_); Object.keys(FIGS_IDS_NEW_).forEach(k => { delete FIGS_IDS_NEW_[k]; }); }
  return have;
}
const FIGS_IDS_NEW_ = {};

/* ---------- EACH FIGURE A DRIVE FILE (23 Dec, backend/book-room.gs: no picture is cell text in one book) ---------- */
/* the folder, made once (its id a Script Property); a file a figure, named by its hash, holding "<type>:<base64>" */
let FIGS_FOLDER_ = null;
function figsFolder_(make) {
  if (FIGS_FOLDER_) return FIGS_FOLDER_;
  const props = scriptProps_(); let folder = null;
  try { folder = DriveApp.getFolderById(S(props.getProperty(FIGS_.folderProp))); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; }
  if (!folder) { if (!make) return null; folder = DriveApp.createFolder(FIGS_.folderName); props.setProperty(FIGS_.folderProp, folder.getId()); }
  return (FIGS_FOLDER_ = folder);
}
/* a figure by its hash, from its file: { type, b64 } or null */
function figsFileIn_(h) {
  const folder = figsFolder_(false); if (!folder) return null;
  /* EVERY FILE OF THAT NAME, THE TRASHED PASSED OVER (28 Dec: live, 14 rows skipped "no picture could be kept"): Drive's by-name search also
     answers trashed files, and a figure whose first file had failed and been trashed read that one back first, every time, so each new file
     was judged wrong and trashed too. The first file not trashed whose text is the figure is the one. tools/checks/figs-file-trashed.js */
  const it = folder.getFilesByName(h);
  while (it.hasNext()) {
    const file = it.next(); if (file.isTrashed && file.isTrashed()) continue;
    const v = file.getBlob().getDataAsString(), k = v.indexOf(':'); if (k < 1) continue;
    const f = { type: v.slice(0, k), b64: v.slice(k + 1) };
    if (figsHash_(f.b64) === h) { try { FIGS_IDS_NEW_[h] = file.getId(); } catch (err) { /* searched again next time */ } return f; }
  }
  return null;
}
/* A FIGURE'S FILE BY ITS ID (30 Dec): hash -> Drive file id, kept in the row cache when the file is written (figsFileNew_) or found by a
   search (figsNamed_, figsIdsOf_); the ids not kept found in one search a share */
/* THE IDS KEPT FOR GOOD (1 Jan: each picture's file id was kept only in the cache, which forgets within hours, so a cold get looked ten or more
   pictures up by name, 0.6-0.9 s each, 6-13 s a get): an id found or made is also written once to the Figures book's id tab (hash, id), and
   one whose cache has lapsed is read back from there, the tab read once a request. tools/checks/figs-ids-kept.js */
let FIGS_IDTAB_ = null;
/* (in a book of its own, 1 Jan: live, the Figures book is at Google's size limit, "The document cannot be modified. Perhaps it has grown too
   large?", so a tab there could never be written) */
function figsIdTab_(make) { const props = scriptProps_(); let ss = null; const id = props.getProperty(FIGS_.idBookProp);
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
  if (!ss) { if (!make) return null; ss = SpreadsheetApp.create(FIGS_.idBookName); props.setProperty(FIGS_.idBookProp, ss.getId()); }
  let t = tabFind_(ss, [FIGS_.idTab]);
  if (!t && make) { t = ss.insertSheet(FIGS_.idTab); t.getRange(1, 1, 1, 2).setValues([['hash', 'id']]); } return t; }
function figsIdTabAll_() { if (FIGS_IDTAB_) return FIGS_IDTAB_; const m = {}; try { const t = figsIdTab_(false), last = t ? t.getLastRow() : 0;
  if (last > 1) t.getRange(2, 1, last - 1, 2).getValues().forEach(r => { if (r[0] && r[1]) m[String(r[0])] = String(r[1]); }); } catch (err) { /* looked up by name */ }
  return (FIGS_IDTAB_ = m); }
function figsIdsSay_(m) { const o = {}; Object.keys(m).forEach(h => { if (m[h]) o['fi:' + h] = m[h]; }); if (!Object.keys(o).length) return; try { rowCache_().putAll(o, FIGS_.cacheS); } catch (err) { /* found again next time */ }
  try { rowCache_().removeAll(Object.keys(o).map(k => 'fn:' + k.slice(3))); } catch (err) { /* its none lapses with the cache */ }
  try { const all = figsIdTabAll_(), add = Object.keys(m).filter(h => m[h] && all[h] !== m[h]); if (!add.length) return; const t = figsIdTab_(true);
    t.getRange(t.getLastRow() + 1, 1, add.length, 2).setValues(add.map(h => [h, m[h]])); add.forEach(h => { all[h] = m[h]; }); if (READ_LOG_) READ_LOG_.push(['(figs ids kept: ' + add.length + ')', 0]); } catch (err) { if (READ_LOG_) READ_LOG_.push(['(figs ids not kept: ' + S(err && err.message).slice(0, NOTE_MAX) + ')', 0]); /* kept in the cache only */ } }
function figsIdsOf_(hs) {
  const out = {}; let got = {}; try { got = rowCache_().getAll(hs.map(h => 'fi:' + h)) || {}; } catch (err) { got = {}; }
  hs.forEach(h => { if (got['fi:' + h]) out[h] = got['fi:' + h]; });
  const lapsed = hs.filter(h => !out[h]);
  if (lapsed.length) { const all = timed_('figs id tab', () => figsIdTabAll_()), back = {}; lapsed.forEach(h => { if (all[h]) { out[h] = all[h]; back['fi:' + h] = all[h]; } });
    if (Object.keys(back).length) { try { rowCache_().putAll(back, FIGS_.cacheS); } catch (err) { /* read from the tab next time */ } } }
  /* (a folder-wide search is never run to serve; a figure with no id kept is read by its name, figsFileIn_, which keeps its id) */
  return out;
}
/* hash -> id of a file not trashed of that name ('' none), one search a share; a share whose search failed is left out */
function figsSearch_(hs) {
  const out = {}; if (!hs.length) return out;
  let folder = null; try { folder = figsFolder_(false); } catch (err) { folder = null; }
  if (!folder) { hs.forEach(h => { out[h] = ''; }); return out; }
  const auth = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
  for (let i = 0; i < hs.length; i += LIB_PER_CALL) {
    const part = hs.slice(i, i + LIB_PER_CALL);
    try { const q = "'" + folder.getId() + "' in parents and trashed = false and (" + part.map(h => "name = '" + h + "'").join(' or ') + ')', r = timed_('figs search', () => urlFetch_(DRIVE_FILES_API + '?pageSize=1000&q=' + encodeURIComponent(q), auth));
      if (!urlFetchOk_(r.getResponseCode())) continue;
      const have = {}; (JSON.parse(r.getContentText()).files || []).forEach(f => { if (!have[f.name]) have[f.name] = f.id || ''; }); part.forEach(h => { out[h] = have[h] || ''; }); } catch (err) { /* left out */ }
  }
  return out;
}
/* the figures by their files' ids, fetched together; each checked against its hash */
/* ALL AT ONCE (live, 31 Dec, a get's `took`: figs 5-14 s of a cold get of 20 questions, each file read one after another through DriveApp):
   every file fetched side by side (urlFetchAll_, Drive's API); one that does not come back whole is read alone as before.
   tools/checks/figs-fetch-all.js */
function figsById_(hs) {
  const ids = figsIdsOf_(hs), out = {}, want = hs.filter(h => ids[h]);
  const take = (h, v) => { const k = String(v || '').indexOf(':'); if (k < 1) return; const f = { type: v.slice(0, k), b64: v.slice(k + 1) }; if (figsHash_(f.b64) === h) { out[h] = f; FIGS_MEM_[h] = f; } };
  if (!FIGS_BY_DRIVE_) try { const auth = 'Bearer ' + ScriptApp.getOAuthToken();
    urlFetchAll_(want.map(h => ({ url: DRIVE_FILES_API + '/' + ids[h] + '?alt=media', headers: { Authorization: auth }, muteHttpExceptions: true })))
      .forEach((r, i) => { try { const code = r.getResponseCode(); if (String(code)[0] === '2') take(want[i], r.getContentText()); else if (READ_LOG_) READ_LOG_.push(['(figs media ' + code + ': ' + S(r.getContentText()).slice(0, NOTE_MAX) + ')', 0]); } catch (err) { /* read alone below */ } }); } catch (err) { if (READ_LOG_) READ_LOG_.push(['(figs media failed: ' + S(err && err.message).slice(0, NOTE_MAX) + ')', 0]); }
  want.filter(h => !out[h]).forEach(h => { try { take(h, DriveApp.getFileById(ids[h]).getBlob().getDataAsString()); } catch (err) { /* read by its name */ } });
  return out;
}
/* WHICH FIGURES A FILE HOLDS, by name, in one search a share (hash -> true: a file not trashed has that name, made and read back whole when
   it was kept, figsFileNew_; false: none has; missing: the search failed, so it is looked for alone, figsFileOut_) */
function figsNamed_(hs) { const f = figsSearch_(hs), out = {}; Object.keys(f).forEach(h => { out[h] = !!f[h]; }); figsIdsSay_(f); return out; }
/* MANY NEW FIGURES KEPT AT ONCE: each uploaded to the folder (Drive's multipart upload, all in one fetch), then every file read back in one
   fetch; hash -> true for each whose file reads back whole (its id kept), a file that does not is trashed; any not true is kept alone after */
function figsFilesNew_(fs_) {
  const out = {}; if (!fs_.length) return out;
  try {
    const folder = figsFolder_(true), auth = 'Bearer ' + ScriptApp.getOAuthToken(), B = 'figs' + fs_.length + 'x' + fs_[0].hash.slice(0, 8);
    const up = fs_.map(f => ({ url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', method: 'post', muteHttpExceptions: true,
      headers: { Authorization: auth }, contentType: 'multipart/related; boundary=' + B,
      payload: '--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name: f.hash, parents: [folder.getId()], mimeType: 'text/plain' }) +
        '\r\n--' + B + '\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n' + f.type + ':' + f.b64 + '\r\n--' + B + '--' }));
    const made = timed_('figs upload', () => urlFetchAll_(up)), ids = {};
    made.forEach((r, i) => { try { if (urlFetchOk_(r.getResponseCode())) ids[fs_[i].hash] = JSON.parse(r.getContentText()).id; } catch (err) { /* kept alone */ } });
    const hs = fs_.map(f => f.hash).filter(h => ids[h]);
    const back = hs.length ? timed_('figs read back', () => urlFetchAll_(hs.map(h => ({ url: DRIVE_FILES_API + '/' + encodeURIComponent(ids[h]) + '?alt=media', headers: { Authorization: auth }, muteHttpExceptions: true })))) : [];
    const said = {};
    back.forEach((r, i) => { const h = hs[i], f = fs_.find(x => x.hash === h);
      if (r && urlFetchOk_(r.getResponseCode()) && r.getContentText() === f.type + ':' + f.b64) { out[h] = true; said[h] = ids[h]; }
      else { try { DriveApp.getFileById(ids[h]).setTrashed(true); } catch (err) { /* lapses as an unread file */ } } });
    figsIdsSay_(said);
  } catch (err) { /* each kept alone (figsFileNew_) */ }
  return out;
}
/* a figure no file holds, kept as its file and read back from that file whole; true when it is held */
/* (ids: where to gather its id for one keeping after, figsOutMany_; none, it is kept at once) */
function figsFileNew_(f, ids) {
  try { const file = figsFolder_(true).createFile(f.hash, f.type + ':' + f.b64, 'text/plain'), v = file.getBlob().getDataAsString();
    if (v === f.type + ':' + f.b64) { if (ids) ids[f.hash] = file.getId(); else try { figsIdsSay_({ [f.hash]: file.getId() }); } catch (err) { /* found by search next time */ } return true; } file.setTrashed(true); return false; } catch (err) { return false; }
}
/* a figure kept as its file (once: a file already held whole is kept), read back whole; true when it is held */
function figsFileOut_(f) {
  try {
    const have = figsFileIn_(f.hash); if (have && have.b64 === f.b64) return true;
    const file = figsFolder_(true).createFile(f.hash, f.type + ':' + f.b64, 'text/plain'), back = figsFileIn_(f.hash);
    if (back && back.b64 === f.b64) return true;
    file.setTrashed(true); return false;
  } catch (err) { return false; }
}

/* ---------- THE ROWS ALREADY HELD (job figs-out-22dec, backend/access-job-figsOut22Dec.gs) ---------- */
/* a picture long enough to move, as the book's text search reads it (RE2) */
const FIGS_FIND_ = () => 'data:image/[a-z0-9.+-]{2,12};base64,[A-Za-z0-9+/]{' + FIGS_.min + '}';
/* the lib_questions rows whose words still hold such a picture: [{ row, id }], the first `limit` */
/* (and a drawing long enough to move: "<svg" with the least kept after it and no "</s" in that run) */
const FIGS_FIND_SVG_ = () => '<svg(?:[^<]|<[^/]|</[^s]){' + FIGS_.min + '}';
function figsLeft_(limit, find) {
  const sh = qHomeSheet_(); if (!sh) return [];
  const rows = []; sh.createTextFinder((find || FIGS_FIND_)()).useRegularExpression(true).findAll().forEach(r => { const n = r.getRow(); if (n > 1 && rows.indexOf(n) === -1) rows.push(n); });
  rows.sort((a, b) => a - b);
  return rows.slice(0, limit == null ? rows.length : limit).map(n => ({ row: n, id: libCellIn_(sh.getRange(n, 1).getValue()) }));
}
/* THE FIRST ROWS ONLY (26 Dec: findAll over 300 million characters, twice, and 150 rows of Drive files outran Apps Script's six minutes, every
   call answered with an error page): the finder walked only until `limit` rows not skipped are found */
function figsFirst_(limit, find, skip) {
  const sh = qHomeSheet_(); if (!sh) return [];
  const f = sh.createTextFinder(find()).useRegularExpression(true), rows = [], seen = {};
  for (let c = f.findNext(); c && rows.length < limit; c = f.findNext()) { const n = c.getRow(); if (n < 2 || seen[n]) continue; seen[n] = 1;
    const id = libCellIn_(sh.getRange(n, 1).getValue()); if ((skip || []).indexOf(id) === -1) rows.push({ row: n, id: id }); }
  return rows;
}
/* ONE HELD ROW'S PICTURES MOVED: its words with references written only when they serve back exactly the words it held, then read back */
/* A ROW'S PICTURES KEPT, IN TWO HALVES (instant feel, 27 Dec: live, svg-out-26dec made its Drive files inside the write lock and every task add
   waited the full 30 s): figsMovePrep_ reads the row and makes its pictures' Drive files (by hash, so a second make is the same file), with no
   lock; figsMoveCommit_, under the lock, reads the row again and writes the new words only if the row is still what was read, then reads it back.
   A row changed meanwhile says FIGS_CHANGED_ and is tried by a later run. tools/checks/migrate-lock-each.js. because: should.now */
const FIGS_CHANGED_ = 'changed while its pictures were kept';
function figsMovePrep_(n) {
  const sh = qHomeSheet_(), have = libRowIn_(sh.getRange(n, 1, 1, 3 + LIB_PARTS).getValues()[0]);
  if (!have.id) return { why: 'row ' + n + ' holds no id' };
  const json = figsOut_(have.json); if (json === have.json) return { why: 'row ' + n + ' (' + have.id + '): no picture could be kept in the Figures book (' + figsWhyNot_(have.json) + ')', at: figsNear_(have.json) };
  /* (27 Dec: live, 67 rows skipped here held pictures already moved to the Figures book by figs-out-22dec, "fig:jpeg:<hash>" in their words;
     the words served back put those pictures in too, so they are compared with what the row serves now, not with its stored text) */
  const served = figsIn_(have.json);
  if (figsIn_(json) !== served) return { why: have.id + ': its words would not serve back as they were - left as it was', at: figsWhere_(served, figsIn_(json)) };
  return { have: have, json: json, served: served };
}
/* WHY A ROW'S DRAWING STAYED (28 Dec: the speed agent's suggestion; live, 14 rows said only "no picture could be kept"): the finder
   (FIGS_FIND_SVG_) saw a drawing the pattern (FIGS_SVG_RE) does not take whole, or the pattern took it and Drive did not keep its file.
   figsNear_: the characters around the first "<svg" the pattern leaves in the words. */
function figsWhyNot_(json) {
  const took = []; String(json).replace(FIGS_SVG_RE, m => { if (m.length >= FIGS_.min) took.push(m); return m; });
  return took.length ? 'Drive did not keep ' + took.length + ' drawing file(s)' : 'the finder saw a drawing the pattern does not take';
}
function figsNear_(json) {
  const s = String(json).replace(FIGS_SVG_RE, m => (m.length >= FIGS_.min ? '' : m)), k = s.search(/<svg/i), at = k < 0 ? String(json).indexOf('<svg') : k;
  return at < 0 ? '' : JSON.stringify((k < 0 ? String(json) : s).slice(Math.max(0, at - FIGS_.hashLen / 4), at + FIGS_.hashLen * 2));
}
/* where two texts first part, a few characters of each around it (said with a skip, so its cause can be read: svgout-skip-kept.js) */
function figsWhere_(a, b) { let k = 0; while (k < a.length && a[k] === b[k]) k++; return k + ' of ' + a.length + '/' + b.length + ': ' + JSON.stringify(a.slice(Math.max(0, k - FIGS_.hashLen), k + FIGS_.hashLen)) + ' | ' + JSON.stringify(b.slice(Math.max(0, k - FIGS_.hashLen), k + FIGS_.hashLen)); }
function figsMoveCommit_(n, prep) {
  if (!prep || prep.why) return (prep && prep.why ? prep.why + (prep.at ? ' @@' + prep.at : '') : 'row ' + n + ' was not read');
  const sh = qHomeSheet_(), now = libRowIn_(sh.getRange(n, 1, 1, 3 + LIB_PARTS).getValues()[0]), have = prep.have, json = prep.json;
  if (now.id !== have.id || now.json !== have.json) return have.id + ' ' + FIGS_CHANGED_;
  sh.getRange(n, 1, 1, 3 + LIB_PARTS).setValues([libRowOut_({ id: have.id, json: json, sum: libSum_(json) })]); SpreadsheetApp.flush();
  const back = libRowIn_(sh.getRange(n, 1, 1, 3 + LIB_PARTS).getValues()[0]);
  return back.id === have.id && back.json === json && figsIn_(back.json) === (prep.served || figsIn_(have.json)) ? '' : have.id + ' did not read back';
}
function figsMoveRow_(n) { return figsMoveCommit_(n, figsMovePrep_(n)); }
