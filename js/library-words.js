/* @family. — js/library-words.js THE LIBRARY'S PRIVATE HALF, ASKED FOR AS IT IS OPENED: a piece of library.js (found by the glob; backend/files.json takes js/library*.js). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
/* ================= THE LIBRARY'S PRIVATE HALF, ASKED FOR AS IT IS OPENED (397) =================
   `lib_has` names a row's fields the Ledger holds; they arrive onto the row, kept for the visit, gone at sign-out. */
const LIB = { pending: new Set(), flying: new Set(), gone: new Set(), failed: '',
              timer: 0, filled: new Set(), gen: 0, ahead: {}, disk: null, diskP: null, ledger: '' };
/* AT MOST THIS MANY IN ONE ASK — the backend's `LIB_PER_CALL`. */
const LIB_PER_ASK = 50;
/* WORDS AHEAD OF THE READER (447): when fewer than LIB_AHEAD cards past the one in front are whole or on their way,
   the next LIB_AHEAD_BATCH are asked for in one call — a few calls a list, each landing well before its cards. */
const LIB_AHEAD = 10;
const LIB_AHEAD_BATCH = 24;
/* THE DEVICE'S COPY (447): this many items at most, in IndexedDB, for the signed-in person and one Ledger generation. */
const LIB_DISK_MAX = 800;
const LIB_DISK_DB = 'family-lib';

/* STILL WAITING: a file row (`lib_has`) or a mapped object (`libHas`) whose private fields have not arrived. */
const libWaits_ = o => !!o && libS(o.lib_has !== undefined ? o.lib_has : o.libHas).trim() !== '';
/* WHETHER A FIELD IS THERE OR ON ITS WAY — the test a card's shape is decided by before its words come. */
function libHasField_(o, f) {
  if (!o) return false;
  if (libS(o[f]).trim()) return true;
  return (' ' + libS(o.lib_has !== undefined ? o.lib_has : o.libHas) + ' ').indexOf(' ' + f + ' ') !== -1;
}
/* A ROW WITH NO INLINE DRAWING SHOWS ITS PUBLIC PNG TWIN (460), wrapped in an <svg> so zoom, pens and the figure box treat it as any drawing. */
function libTwinSvg_(r) {
  const h = libS(r && r.diagram_twin).trim();
  if (!/^[0-9a-f]{12}$/.test(h)) return '';
  const m = /^(\d+)x(\d+)$/.exec(libS(r.diagram_twin_wh).trim()), w = m ? +m[1] : 340, ht = m ? +m[2] : 255;
  return cardBlock_({ type: 'drawing', node: { el: 'svg', a: { class: 'qtwin', xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${w} ${ht}`, width: w, role: 'img', 'aria-label': 'Figure' },
    kids: { el: 'image', a: { href: `data/diagrams/${h}.png`, width: w, height: ht } } } });
}
/* A ROW'S ID ON THE WIRE (backend LIB_FILES): `q:` a question row, `ct:` a content card, `pr:` a practical, `pj:` a project. */
/* A QUESTION SHOWN IN A SECOND SET (owner, 24 Nov: a topic set's question that is a past paper's, linked, never added twice) is a row of
   its own set with `same_as`, the row it is: its card is a copy the importer writes, its words are that row's, asked for by that row's id. */
const libWireQ_ = r => 'q:' + libS(r && (r.same_as || r.row_id || r.id)).trim();
/* EACH ROW'S LINKED ROWS, by the id they are the same as — built once per list. */
const LIB_SAME = new WeakMap();
function libSameOf_(list) {
  if (!Array.isArray(list)) return new Map();
  let m = LIB_SAME.get(list);
  if (!m) { m = new Map(); list.forEach(o => { const k = libS(o && o.same_as).trim(); if (k) m.set(k, (m.get(k) || []).concat(o)); }); LIB_SAME.set(list, m); }
  return m;
}

/* THE FILE'S ROWS AND THE MAPPED OBJECTS, BY ID — built once per list, because a merge looks up a few dozen of ten thousand. */
const LIB_INDEX = new WeakMap();
function libIndexOf_(list, idOf) {
  if (!Array.isArray(list)) return new Map();
  let m = LIB_INDEX.get(list);
  if (!m) { m = new Map(); list.forEach(o => { const k = idOf(o); if (k && !m.has(k)) m.set(k, o); }); LIB_INDEX.set(list, m); }
  return m;
}

/* WHO MAY ASK: anybody signed in; a guest only while the permissions table lets her read the library (owner, 15 Nov). */
const libSigned_ = () => typeof USER !== 'undefined' && !!USER && !!USER.token;
const libMayAsk_ = () => libSigned_() || guestMay_('library');
/* AND WHO ASKED, so a reply for somebody who has since signed in or out is dropped: the token, or '' for a guest. */
const libWho_ = () => (libSigned_() ? USER.token : '');
/* ASK FOR THESE (typed ids), a moment from now, with whatever else is asked in the same turn. Nobody who may: nothing; a guest a question only while question:read is open to `anyone`. */
function libAsk_(ids) {
  if (!libMayAsk_()) return;
  (ids || []).forEach(t => { if (t && (libSigned_() || !/^q:/.test(t) || guestMay_('question')) && !LIB.flying.has(t) && !LIB.gone.has(t)) LIB.pending.add(t); });
  if (!LIB.pending.size || LIB.timer || LIB.failed) return;
  LIB.timer = setTimeout(libPump_, 0);
}
function libPump_() {
  LIB.timer = 0;
  if (!libMayAsk_() || !LIB.pending.size) return;
  libGenWords_();
  if (!LIB.pending.size) return;
  /* THE DEVICE'S COPY FIRST — read once a visit; whatever it holds for this Ledger is merged now and never asked for. */
  if (!LIB.disk) {
    if (!LIB.diskP) LIB.diskP = libDiskLoad_().then(() => { if (!LIB.timer) LIB.timer = setTimeout(libPump_, 0); });
    return;
  }
  libFromDisk_();
  if (!LIB.pending.size) return;
  /* EVERY CHUNK AT ONCE: one after another, a batch over the per-call size reached the reader a whole round trip late. */
  /* ONE KIND A CALL: `readItems` reads one kind at a time (q, ct, pr, pj). */
  while (LIB.pending.size) {
    const all = [...LIB.pending], pre = String(all[0]).split(':')[0] + ':';
    libSend_(all.filter(t => String(t).indexOf(pre) === 0).slice(0, LIB_PER_ASK));
  }
}
/* A GENERATED QUESTION'S WORDS ARE MADE FROM ITS TEMPLATE, NOT LOOKED UP (owner 30 Nov, S2): tools/gen-questions.js writes each active @family
   set's words to data/gen/<set>.json from the template alone; one file a set, fetched once a visit. A row no longer made (inactive) is not in
   its file and is asked of the Ledger as an imported question is. */
const LIB_GEN_SET = /^P-FAM-GEN-/, LIB_GEN_NO = new Set();
function libGenWords_() {
  const rows = libIndexOf_(LIBRARY_ROWS, o => libS(o.row_id));
  const sets = new Map();
  [...LIB.pending].forEach(t => {
    const m = /^q:(.+)$/.exec(t), r = m && rows.get(m[1]);
    if (!r || LIB_GEN_NO.has(t) || !LIB_GEN_SET.test(libS(r.paper_id)) || !libOn(r.active)) return;
    const pid = libS(r.paper_id);
    if (!sets.has(pid)) sets.set(pid, []);
    sets.get(pid).push(t);
    LIB.pending.delete(t); LIB.flying.add(t);
  });
  sets.forEach((ids, pid) => {
    dataFile_('data/gen/' + pid + '.json', { memo: true, what: 'the questions of ' + pid })
      .then(w => {
        const got = {}, ask = [];
        ids.forEach(t => { const c = w && w[t.slice(2)]; if (c) got[t] = c; else { ask.push(t); LIB_GEN_NO.add(t); } });
        libMerge_(got);
        ids.forEach(t => LIB.flying.delete(t));
        ask.forEach(t => LIB.pending.add(t));      /* not in the set's file: the Ledger's words, as before */
        libLanded_();
        if (LIB.pending.size && !LIB.timer && !LIB.failed) LIB.timer = setTimeout(libPump_, 0);
      });
  });
}
/* THE KIND EACH WIRE ID IS, for `readItems`: each library kind's own prefix; one it does not serve (an insert) is refused, as libItems refused it. */
/* Each kind's wire prefix is its kinds.json `sheet.lib.prefix`, said once there. because: word:derive (least work: a copy is work that helps nobody) */
const libKindOf_ = pre => Object.keys(ITEM_KINDS.kinds).find(k => ((ITEM_KINDS.kinds[k].sheet || {}).lib || {}).prefix === pre);
function libSend_(ids) {
  ids.forEach(t => { LIB.pending.delete(t); LIB.flying.add(t); });
  const who = libWho_();
  send(Object.assign({ action: 'item', door: 'get', kind: libKindOf_(String(ids[0]).split(':')[0]), personId: (USER && USER.personId) || '', ids: ids },
    who ? {} : { device: typeof oopsDevice_ === 'function' ? oopsDevice_() : '' }))
    .then(d => {
      if (libWho_() !== who) return;
      libMerge_((d && d.items) || {});
      libDiskPut_((d && d.items) || {}, d && d.gen);
      ((d && d.missing) || []).forEach(t => LIB.gone.add(t));
    })
    .catch(err => {
      if (libWho_() !== who) return;
      LIB.failed = libWhyNot_(err);
      ids.forEach(t => LIB.pending.add(t));
    })
    .then(() => {
      ids.forEach(t => LIB.flying.delete(t));
      libLanded_();
      if (LIB.pending.size && !LIB.failed) LIB.timer = setTimeout(libPump_, 0);
    });
}

