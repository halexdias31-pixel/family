/* @family. — js/library-disk.js THE DEVICE'S COPY OF THE WORDS, WHAT ARRIVED, AND SIGNING OUT: a piece of library.js (found by the glob; backend/files.json takes js/library*.js). because: should (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- THE DEVICE'S COPY OF THE WORDS (447) ----------
   { id, gen, who, at, item } per wire id, read only for this person and the Ledger's `libGen`, so an import never shows old words. */
function libLedgerGen_() {
  return String(LIB.ledger || (typeof DATA !== 'undefined' && DATA && DATA.libGen) || '');
}
/* THE ONE INDEXEDDB WRAPPER (the library's device copy): opens `db` (version 1, `store` made on first open with `opts`), runs `fn(store)` in one transaction, closes. Resolves the request's `result` (true when `fn` returns none); rejects with the error. */
function idbTx_(db, store, mode, fn, opts) {
  return new Promise((ok, no) => {
    const rq = indexedDB.open(db, 1);
    rq.onupgradeneeded = () => { try { rq.result.createObjectStore(store, opts); } catch (e) { /* the store is already there */ } };
    rq.onerror = () => no(rq.error);
    rq.onsuccess = () => {
      try {
        const t = rq.result.transaction(store, mode), r = fn(t.objectStore(store));
        t.oncomplete = () => { ok(r && 'result' in r ? r.result : true); rq.result.close(); };
        t.onerror = t.onabort = () => { no(t.error); rq.result.close(); };
      } catch (e) { no(e); }
    };
  });
}
/* THE STORE: IndexedDB here; anything with the same three promises stands in for it in a check. Null when there is none. */
function libDisk_() {
  try {
    if (typeof indexedDB === 'undefined' || !indexedDB) return null;
    const tx = (mode, fn) => Promise.resolve().then(() => idbTx_(LIB_DISK_DB, 'items', mode, fn, { keyPath: 'id' }));
    return {
      all: () => tx('readonly', st => st.getAll()),
      put: recs => tx('readwrite', st => { recs.forEach(r => st.put(r)); }),
      drop: ids => tx('readwrite', st => { ids.forEach(id => st.delete(id)); }),
      clear: () => tx('readwrite', st => { st.clear(); }),
    };
  } catch (e) { return null; }
}
/* READ ONCE A VISIT into `LIB.disk`; records for another person or another generation are dropped from the device. */
function libDiskLoad_() {
  const disk = libDisk_();
  if (!disk) { LIB.disk = new Map(); return Promise.resolve(); }
  return Promise.resolve().then(() => disk.all()).then(recs => {
    const m = new Map(), stale = [], who = (USER && USER.personId) || '', gen = libLedgerGen_();
    (recs || []).forEach(r => { if (r && r.id && r.who === who && (!gen || r.gen === gen)) m.set(r.id, r); else if (r && r.id) stale.push(r.id); });
    LIB.disk = m;
    if (stale.length) try { disk.drop(stale).catch(() => {}); } catch (e) { /* no disk cache: nothing to drop */ }
  }).catch(() => { LIB.disk = new Map(); });
}
/* WHAT THE DEVICE ALREADY HOLDS, off the pending list and onto the rows — only for the generation known now. */
function libFromDisk_() {
  const gen = libLedgerGen_(), who = (USER && USER.personId) || '';
  if (!gen || !LIB.disk || !LIB.disk.size) return;
  const hit = {};
  [...LIB.pending].forEach(t => { const r = LIB.disk.get(t); if (r && r.gen === gen && r.who === who && r.item) { hit[t] = r.item; LIB.pending.delete(t); } });
  if (!Object.keys(hit).length) return;
  libMerge_(hit);
  if (typeof libLanded_ === 'function') libLanded_();
}
/* WHAT CAME BACK, KEPT. A reply from a newer generation is the Ledger's word: everything older leaves the device. */
/* because: should (a fact from another place is had again from that place: a newer library replaces what the device held) */
function libDiskPut_(items, gen) {
  try {
    const g = String(gen || libLedgerGen_() || '');
    if (!g || !LIB.disk) return;
    const disk = libDisk_();
    if (g !== libLedgerGen_() || [...LIB.disk.values()].some(r => r.gen !== g)) {
      const old = [...LIB.disk.values()].filter(r => r.gen !== g).map(r => r.id);
      old.forEach(id => LIB.disk.delete(id));
      if (disk && old.length) disk.drop(old).catch(() => {});
    }
    LIB.ledger = g;
    const who = (USER && USER.personId) || '', now = Date.now();
    const recs = Object.keys(items || {}).map(id => ({ id: id, gen: g, who: who, at: now, item: items[id] }));
    if (!recs.length) return;
    recs.forEach(r => LIB.disk.set(r.id, r));
    let drop = [];
    if (LIB.disk.size > LIB_DISK_MAX) {
      /* A PAPER MADE AVAILABLE OFFLINE never gives way (offline.js `offPinned_`). */
      const pin = typeof window.offPinned_ === 'function' ? window.offPinned_() : new Set();
      drop = [...LIB.disk.values()].filter(r => !pin.has(r.id)).sort((a, b) => a.at - b.at).slice(0, LIB.disk.size - LIB_DISK_MAX).map(r => r.id);
      drop.forEach(id => LIB.disk.delete(id));
    }
    if (disk) { disk.put(recs).catch(() => {}); if (drop.length) disk.drop(drop).catch(() => {}); }
  } catch (e) { /* the disk copy is a cache: not kept, it is fetched again */ }
}
/* SIGNED OUT: the device forgets every word too. */
function libDiskClear_() {
  LIB.disk = null; LIB.diskP = null; LIB.ledger = '';
  try { const disk = libDisk_(); if (disk) disk.clear().catch(() => {}); } catch (e) { /* no disk cache: nothing to drop */ }
}

/* WHY THE WORDS DID NOT COME, said plainly (432): a live backend older than `libItems` is a deploy for an admin, a wait for anyone else. */
function libWhyNot_(err) {
  const why = String((err && err.message) || err || '');
  if (/does not have `\w+`|unknown action/i.test(why)) {
    return (may_('admin'))
      ? 'The library needs the latest backend — deploy it.' : 'The library is being updated — try again later.';
  }
  return why || 'the library did not answer';
}
/* ONE ROW'S FIELDS, BACK ON THE FILE'S ROW — remembered, so a sign-out can take them off again. */
function libFill_(r, c) {
  if (!r || !c) return;
  const keys = Object.keys(c);
  keys.forEach(k => { r[k] = c[k]; });
  if (!LIB.filled.has(r)) { r.__libHas = r.lib_has; r.__libKeys = keys; }
  else r.__libKeys = [...new Set((r.__libKeys || []).concat(keys))];
  delete r.lib_has;
  LIB.filled.add(r);
}
/* WHAT ARRIVED, ON THE ROWS AND ON EVERY OBJECT MADE FROM THEM — in place, so every list and memo holding them sees it. */
function libMerge_(items) {
  const ids = Object.keys(items || {});
  if (!ids.length) return;
  const ex = (typeof LIBRARY_EXTRA !== 'undefined' && LIBRARY_EXTRA) || {};
  const D = (typeof DATA !== 'undefined' && DATA) || {};
  ids.forEach(t => {
    const c = items[t], m = /^(q|ct|pr|pj|in):(.+)$/.exec(t);
    if (!m || !c || typeof c !== 'object') return;
    const id = m[2];
    if (m[1] === 'in') {
      /* A READING INSERT'S EXTRACT (458), onto its file row and the sheet made from it */
      const r = libIndexOf_(ex.inserts, o => libS(o.insert_id).trim()).get(id);
      if (r) libFill_(r, c);
      const ins = (D.inserts || []).find(o => o.id === id);
      if (ins) { ins.sourceText = libS(c.source_text); ins.libHas = ''; }
    } else if (m[1] === 'q') {
      /* THE WORDS LAND ON THE ROW AND ON EVERY ROW THAT IS IT IN ANOTHER SET (`same_as`, libSameOf_) */
      const own = libIndexOf_(LIBRARY_ROWS, o => libS(o.row_id)).get(id);
      [own].concat(libSameOf_(LIBRARY_ROWS).get(id) || []).forEach(r => {
        if (!r) return;
        libFill_(r, c);
        const rid = libS(r.row_id);
        const q = libIndexOf_(D.questions, o => libS(o.id)).get(rid);
        if (q) Object.assign(q, libQuestion_(r));
        if (typeof questionContent_ === 'function' && typeof libItemByKey_ === 'function') {
          const it = libItemByKey_('q:' + rid);
          if (it && q) Object.assign(it, questionContent_(q));
        }
      });
    } else if (m[1] === 'pr' || m[1] === 'pj') {
      const col = m[1] === 'pr' ? 'practical_id' : 'project_id';
      const r = libIndexOf_(ex[m[1] === 'pr' ? 'practicals' : 'projects'], o => libS(o[col]).trim()).get(id);
      if (!r) return;
      libFill_(r, c);
      const p = libIndexOf_(D[m[1] === 'pr' ? 'practicals' : 'projects'], o => libS(o.id)).get(id);
      if (p) Object.assign(p, m[1] === 'pr' ? libPractical_(r) : libProject_(r));
    } else {
      const r = libIndexOf_(ex.textbooks, o => (libS(o.anim).trim() ? '' : libS(o.book_id).trim() + '#' + libS(o.chapter).trim())).get(id);
      if (!r) return;
      libFill_(r, c);
      const at = id.lastIndexOf('#');
      const b = (D.textbooks || []).find(x => x.id === id.slice(0, at));
      const ch = b && (b.chapters || []).find(x => String(x.n) === String(libN(id.slice(at + 1))));
      if (ch) Object.assign(ch, libChapterBody_(r));
    }
  });
  LIB.gen++;
}

/* ---------- SIGNED OUT: THE WORDS GO WITH THE PERSON ---------- */
function libForget_() {
  const D = (typeof DATA !== 'undefined' && DATA) || {};
  LIB.filled.forEach(r => {
    (r.__libKeys || []).forEach(k => { delete r[k]; });
    r.lib_has = r.__libHas;
    delete r.__libHas; delete r.__libKeys;
    try {
      if (r.row_id !== undefined) {
        const q = libIndexOf_(D.questions, o => libS(o.id)).get(libS(r.row_id));
        if (q) Object.assign(q, libQuestion_(r));
      } else if (r.practical_id !== undefined) {
        const p = libIndexOf_(D.practicals, o => libS(o.id)).get(libS(r.practical_id).trim());
        if (p) Object.assign(p, libPractical_(r));
      } else if (r.project_id !== undefined) {
        const p = libIndexOf_(D.projects, o => libS(o.id)).get(libS(r.project_id).trim());
        if (p) Object.assign(p, libProject_(r));
      } else if (r.book_id !== undefined) {
        const b = (D.textbooks || []).find(x => x.id === libS(r.book_id).trim());
        const ch = b && (b.chapters || []).find(x => x.n === libN(r.chapter));
        if (ch) Object.assign(ch, libChapterBody_(r));
      } else if (r.insert_id !== undefined) {
        const ins = (D.inserts || []).find(o => o.id === libS(r.insert_id).trim());
        if (ins) { ins.sourceText = ''; ins.libHas = libS(r.lib_has).trim(); }
      }
    } catch (e) { /* a malformed row keeps the card as the payload drew it */ }
  });
  LIB.filled.clear(); LIB.pending.clear(); LIB.flying.clear(); LIB.gone.clear();
  LIB.failed = '';
  libDiskClear_();
  clearTimeout(LIB.timer); LIB.timer = 0;
  LIB.gen++;
}

/* TRY AGAIN: whatever failed is asked for again, and the cards waiting say so. Online again is a Try again by itself. */
function libRetry_() {
  LIB.failed = '';
  if (typeof libLanded_ === 'function') libLanded_();
  if (LIB.pending.size && !LIB.timer) LIB.timer = setTimeout(libPump_, 0);
}
try { window.addEventListener('online', () => { if (LIB.failed) libRetry_(); }); } catch (e) { /* no online event: a retry waits for the next visit */ }
