/* @family. — library.js THE QUESTIONS COME FROM THIS REPOSITORY, NOT FROM THE SPREADSHEET. § */

/* THE ROWS AS THEY SIT IN THE FILE — every column of the tab except the three that were private.
   Held raw so `libraryInto_` can be run again against a payload without re-fetching. */
let LIBRARY_ROWS = null;

/* ---------- THE HELPERS THE TWO BLOCKS NEED § */
const libS = v => (v === undefined || v === null ? '' : String(v));
const libN = v => { const n = Number(String(v).replace(/[^0-9.-]/g, '')); return isFinite(n) ? n : 0; };
/* ---------- `libN` BUT ABSENT STAYS ABSENT § */
const libNum = v => {
  if (v === undefined || v === null || String(v).trim() === '') return null;
  const n = Number(String(v).replace(/[^0-9.-]/g, ''));
  return isFinite(n) ? n : null;
};
const libOn = v => {
  const s = String(v === undefined || v === null ? '' : v).toLowerCase().trim();
  /* BLANK IS ON. `active` empty means nobody has switched it off, which is not the same as off —
     and reading it as off hides every row somebody has not thought about yet. */
  return s === '' || s === 'true' || s === 'yes' || s === '1' || s === 'y' || s === 'on';
};
const libTrue = v => {
  const s = String(v === undefined || v === null ? '' : v).toLowerCase().trim();
  return s === 'true' || s === 'yes' || s === '1' || s === 'y' || s === 'on';
};

/* ---------- A KIT LIST, SPLIT INTO WHAT THE THING IS AND HOW MUCH OF IT § */
function kitParse_(cell) {
  return libS(cell).split('|').map(s => s.trim()).filter(Boolean).map(item => {
    const at = item.lastIndexOf('\u00d7');
    if (at <= 0) return { name: item, qty: '' };
    const name = item.slice(0, at).trim();
    const qty = item.slice(at + 1).trim();
    return name ? { name: name, qty: qty } : { name: item, qty: '' };
  });
}


/* A LIBRARY FILE GETS 20 SECONDS TO ANSWER AND 90 TO ARRIVE (503): one that hung kept `load()` from ever finishing. */
const LIB_ANSWER = 20000, LIB_BODY = 90000;
/* A FILE: index.html's early fetch when it started one (`BOOT_LIB`), else `dataFile_` with both waits; rejects with the reason. */
async function libFile_(early, path, what) {
  if (!early) return dataFile_(path, { wait: LIB_ANSWER + LIB_BODY, fail: true, what });
  const res = await libWithin_(early, what, LIB_ANSWER);
  if (!res) throw new Error(what + ' did not come back');
  if (!res.ok) throw new Error(what + ' answered ' + res.status);
  return libWithin_(res.json(), what, LIB_BODY);          /* a truncated body throws here, and that is the point */
}
/* ONE ANSWER FORMAT (owner, UNIFY AFTER 7, 23 Nov): a pick question's key is `choice_right` as its letters ("C", "A,D"),
   its working a note in `answer`; an ordering's key is its options' numbers in order ("3,1,2"), `|` between ways. Read once here,
   as 1-based options, by the site's card and marker, the Sunday email (the backend runs this file) and the importer's check. */
function choiceKeys_(raw) {
  return String(raw == null ? '' : raw).split('|').map(w => w.split(',').map(t => (t = t.trim(), /^[A-Z]$/.test(t) ? t.charCodeAt(0) - 64 : /^\d+$/.test(t) ? +t : 0))
    .filter(n => n > 0)).filter(w => w.length);
}
function libWithin_(p, what, ms) {
  let t;
  const late = new Promise((u, no) => { t = setTimeout(() => no(new Error(what + ' did not arrive in ' + Math.round(ms / 1000) + ' seconds')), ms); });
  return Promise.race([Promise.resolve(p), late]).finally(() => clearTimeout(t));
}
/* ONE ASK IN THE AIR, SHARED by `load()` and `filesOnly_` — two callers used to start two fetches of the same 6 MB. */
let LIBRARY_ASK = null, LIBRARY_EXTRA_ASK = null;

/* ---------- ONE FETCH, STARTED EARLY § */
function libraryRows_() {
  if (LIBRARY_ROWS) return Promise.resolve(LIBRARY_ROWS);
  if (!LIBRARY_ASK) LIBRARY_ASK = libraryRowsAsk_().finally(() => { LIBRARY_ASK = null; });
  return LIBRARY_ASK;
}
/* A QUESTION WEARS ITS PAPER'S CARD (owner, 17 Nov): kinds.json `sheet.lib.joined` names the card fields (name, subject, level …) a row
   takes from its paper's own row (`kind` document, the same paper_id) instead of keeping a copy. A field a row does keep is its own
   (an override); null is "none here though the paper has one". The backend joins by this very code. */
function libPaperEach_(rows, join, each) {
  if (!join || !Array.isArray(join.fields) || !Array.isArray(rows)) return rows;
  const card = new Map();
  rows.forEach(r => { if (r && r.kind === join.from) card.set(r[join.by], r); });
  rows.forEach(r => {
    const c = r && r.kind !== join.from && card.get(r[join.by]);
    if (c) join.fields.forEach(f => each(r, c, f));
  });
  return rows;
}
function libJoinPaper_(rows, join) {
  return libPaperEach_(rows, join, (r, c, f) => { if (r[f] === null) delete r[f]; else if (r[f] === undefined && c[f] !== undefined) r[f] = c[f]; });
}
/* AND THE WAY BACK, for whatever writes the file (tools/content.js import): a copy equal to its paper's goes; an absent one is null. */
function libStripPaper_(rows, join) {
  return libPaperEach_(rows, join, (r, c, f) => {
    if (r[f] === undefined) { if (c[f] !== undefined) r[f] = null; } else if (r[f] === c[f]) delete r[f];
  });
}
const LIB_JOIN = () => (((((typeof ITEM_KINDS !== 'undefined' && ITEM_KINDS.kinds.question) || {}).sheet || {}).lib || {}).joined || null);
/* ONE COPY OF EACH CELL ("True", "GCSE", "AQA"): a parsed file holds a fresh string per row, a hundred thousand of each; a unique cell costs one map entry. */
function libIntern_(rows) {
  const pool = new Map();
  rows.forEach(r => {
    if (!r || typeof r !== 'object') return;
    for (const k in r) {
      const v = r[k];
      if (typeof v !== 'string') continue;
      const had = pool.get(v);
      if (had === undefined) pool.set(v, v); else r[k] = had;
    }
  });
  return rows;
}
/* WHAT THE SITE CAN MARK (owner, 17 Nov): each slice carries its rows' status (tools/split-library.js), set on the row as `q_status`. */
const qStatus_ = x => libS((x && x.row && x.row.q_status) || (x && x.q_status));
/* WHAT FIND SHOWS (owner, 26 Nov): settings.json `library.show` — a list of what is listed: "generated", the @family generated sets (P-FAM-GEN-*);
   "past-papers" (owner, 26 Nov, for now), an exam board's own sitting: the paper's row names an exam_board AND a year (AQA, Edexcel, OCR, the STA's SATs),
   which no worksheet site's row does, and an insert any such question comes with. "all" everything. ONE TEST, read wherever the library is listed;
   the rows stay (a saved answer still opens). tools/one-shown.js. */
/* because: word:shows (only the rows the setting shows) */
const libShowList_ = () => { const L = (typeof SHARED_SETTINGS !== 'undefined' && SHARED_SETTINGS && SHARED_SETTINGS.library) || {}; return [].concat(L.show || 'all'); };
/* because: word:shows (only the rows the setting shows) */
const libShowAll_ = () => libShowList_().indexOf('all') !== -1;
const libGenRow_ = x => { const r = (x && x.row) || x || {}; return /^P-FAM-GEN-/.test(libS(r.paper_id || r.paper || r.paperId || (x && x.paper))); };
const libPastRow_ = x => { const r = (x && x.row) || x || {}; return !libGenRow_(x) && !!libS(r.exam_board).trim() && !!libS(r.year).trim(); };
/* THE INSERTS A SHOWN PAST PAPER COMES WITH (insertsFor_, find-history.js), counted once per payload. */
let LIB_PAST_INS = { from: null, ids: null };
function libPastInserts_() {
  const all = typeof questionItems === 'function' ? questionItems() : [];
  if (LIB_PAST_INS.from === all) return LIB_PAST_INS.ids;
  const ids = new Set();
  if (typeof insertsFor_ === 'function') all.filter(libPastRow_).forEach(q => insertsFor_(q).forEach(r => ids.add(r.id)));
  LIB_PAST_INS = { from: all, ids };
  return ids;
}
/* because: word:shows (only the rows the setting shows) */
function libShown_(x) {
  if (libShowAll_()) return true;
  const on = libShowList_();
  if (on.indexOf('generated') !== -1 && libGenRow_(x)) return true;
  if (on.indexOf('past-papers') === -1) return false;
  if (x && x.kind === 'insert') { const ids = libPastInserts_(), r = x.row || {}; return [r.id].concat(r.parents || []).some(id => ids.has(id)); }
  return libPastRow_(x);
}
/* ONE TEST, read wherever questions are listed for a person: a broken question is an admin's alone */
const qOffered_ = x => qStatus_(x) !== 'broken' || (typeof myRole_ === 'function' && myRole_() === 'admin');
/* A SCREEN DOWNLOADS ONLY WHAT IT SHOWS (1 Dec: 27 MB on the owner's iPhone): data/q/index.json (tools/split-library.js) holds every paper's
   card, the papers that hold questions and one entry per slice (subject, level, source — Find's own first facets); the rows come a slice at a
   time, the slice a Find path names first, the rest only when the phone is idle. Each slice is merged off the screen's back, one at a time. */
const LIBQ = { index: null, got: new Set(), flying: new Map(), held: null, idle: 0 };
async function libraryRowsAsk_() {
  let idx = null;
  try {
    window.BOOT_LIB = null;
    const bulk = dataFile_('data/taxonomy-bulk.json', { wait: LIB_ANSWER + LIB_BODY, what: 'the topic names' });
    idx = await libFile_(null, 'data/q/index.json', 'the question index');
    LIBQ.bulk = await bulk;
  } catch (e) {
    LIBRARY_FAILED = why_(e);
  }
  if (idx && Array.isArray(idx.cards)) {
    LIBQ.index = idx; LIBQ.held = new Set(idx.held || []);
    if (LIBQ.bulk && typeof taxonomyBulk_ === 'function') { taxonomyBulk_(LIBQ.bulk); LIBQ.bulk = null; }
    LIBRARY_ROWS = libIntern_(idx.cards);
    LIBRARY_FAILED = '';
    libIdleFill_();
  } else LIBRARY_ROWS = [];
  return LIBRARY_ROWS;
}
/* THE SLICES A PATH NAMES: every slice whose subject (and level, when one is picked) matches the chips; none picked, none fetched. */
function libSlicesFor_(filters) {
  const idx = LIBQ.index; if (!idx) return [];
  const on = (field) => (filters || []).filter(f => f && !f.any && f.field === field).map(f => norm(String(f.value)));
  const subj = on('subject'), lvl = on('level');
  if (!subj.length) return [];
  return idx.slices.filter(s => subj.some(v => norm(s.subject).indexOf(v) >= 0 || v.indexOf(norm(s.subject)) >= 0)
    && (!lvl.length || !s.level || lvl.some(v => norm(s.level).indexOf(v) >= 0)));
}
/* ONE SLICE IN: its rows joined to their papers, its status on each row, appended; then Find is drawn again once. */
function libSlice_(s) {
  if (LIBQ.got.has(s.file)) return Promise.resolve(false);
  if (LIBQ.flying.has(s.file)) return LIBQ.flying.get(s.file);
  const p = dataFile_(s.file, { wait: LIB_ANSWER + LIB_BODY, what: 'the ' + s.subject + ' questions' }).then(f => {
    LIBQ.flying.delete(s.file);
    if (!f || !Array.isArray(f.rows) || !LIBRARY_ROWS) return false;
    LIBQ.got.add(s.file);
    const st = f.status || {};
    f.rows.forEach(r => { const v = r && st[r.row_id]; if (v) r.q_status = v; });
    const ids = new Set(f.rows.map(q => q && q.paper_id));
    const cards = LIBRARY_ROWS.filter(r => r && r.kind === 'document' && ids.has(r.paper_id));
    const rows = libIntern_(libJoinPaper_(cards.concat(f.rows), LIB_JOIN())).slice(cards.length);
    for (const r of rows) LIBRARY_ROWS.push(r);
    return true;
  });
  LIBQ.flying.set(s.file, p);
  return p;
}
/* A PATH'S SLICES, then one repaint of the library into the payload (shell-load.js `libraryGrew_`). */
function libSliceWant_(filters) {
  const want = libSlicesFor_(filters).filter(s => !LIBQ.got.has(s.file));
  if (!want.length) return Promise.resolve(false);
  return Promise.all(want.map(libSlice_)).then(any => { if (any.some(Boolean) && typeof libraryGrew_ === 'function') libraryGrew_(); return any.some(Boolean); });
}
/* THE REST WHEN NOTHING ELSE WANTS THE WIRE: smallest first (of every order, it brings the most questions in for the fewest bytes waited
   on before each is ready, least-noticing), one per idle moment the browser itself reports (requestIdleCallback), never a
   timer; a browser with no idle signal (Safari) fetches only what a path names. One repaint when a run of idle slices ends. */
function libIdleFill_() {
  if (LIBQ.idle || typeof requestIdleCallback !== 'function') return;
  let grew = false;
  /* because: persons (the library fills while the person is idle, the fewest bytes waited on before each slice: smallest first) */
  const step = dl => {
    const s = LIBQ.index && LIBQ.index.slices.filter(x => !LIBQ.got.has(x.file)).sort((a, b) => a.bytes - b.bytes)[0];
    if (!s) { LIBQ.idle = 0; if (grew && typeof libraryGrew_ === 'function') libraryGrew_(); return; }
    libSlice_(s).then(ok => { grew = grew || ok; if (grew && dl.timeRemaining() < 1 && typeof libraryGrew_ === 'function') { grew = false; libraryGrew_(); } LIBQ.idle = requestIdleCallback(step); });
  };
  LIBQ.idle = requestIdleCallback(step);
}

/* A CHAPTER'S ANIMATIONS, ASKED FOR WHEN IT IS DRAWN (data/q/tb/<book>.json): each `anims` entry gets its svg, then one repaint. */
const LIB_TB = new Map();
function libAnimsWant_(c) {
  const want = (c && c.anims || []).filter(a => !a.svg && a.svgIn);
  if (!want.length) return false;
  const f = want[0].svgIn;
  if (!LIB_TB.has(f)) LIB_TB.set(f, dataFile_(f, { what: 'the chapter\'s animations' }).then(m => {
    if (!m) { LIB_TB.delete(f); return; }
    ((typeof DATA !== 'undefined' && DATA && DATA.textbooks) || []).forEach(b => (b.chapters || []).forEach(ch => (ch.anims || []).forEach(a => { if (a.svgIn === f && m[a.id]) a.svg = m[a.id]; })));
    if (typeof libraryGrew_ === 'function') libraryGrew_();
  }));
  return true;
}

/* THE OTHER THREE TABS OF `Library`, AND BOTH STEPS ARE TAKEN. § */
/* ---------- `topics` WAS THE FOURTH, AND IT IS NOT FETCHED ANY MORE § */
/* `practicals` JOINED THIS LIST LAST and is the first entry that is not a boxing row or a lookup table: § */
/* `projects` IS THE SIXTH, and the practicals' sibling rather than a kind of practical. § */
/* `textbooks` IS THE SEVENTH — "the @family textbook should be bare bones for now and the textbooks will be in the resources tag in the finder." § */
/* `inserts` IS THE EIGHTH: the sheets a candidate is handed in the exam (455), public whole — facts, not library words. */
/* THE HISTORY DATABASE IS FOUR MORE (459, 461): manuscripts, figures, writings, timeline events — public whole, linked by id; then the portraits (batch D). */
const LIB_EXTRA = ['boxers', 'fights', 'cheatsheet', 'practicals', 'projects', 'textbooks', 'inserts',
                   'manuscripts', 'figures', 'writings', 'timeline', 'portraits', 'timelines', 'specs'];
let LIBRARY_EXTRA = null;
/* THE TABLES (459, 461): THE ONE SOURCE of the history kinds — file, id prefix, Find kind, the columns that are years (negative is BC),
   the tile icon, the card's sub-line columns and the columns that name other ids (in reading order). Labels are labels.json `hist-link`/`hist-kind`.
   find-history.js builds HIST_ID, the link labels, icons and back-links from it; tools/hist-db.js fails a copy. */
const HIST_DB = [
  { file: 'manuscripts', prefix: 'MS-', kind: 'manuscript', years: ['date_from', 'date_to'], icon: 'doc', sub: ['repository', 'date_text'], links: ['writings'] },
  { file: 'figures', prefix: 'FIG-', kind: 'figure', years: ['born_year', 'died_year'], icon: 'flag', sub: [], links: ['writings', 'events'] },
  { file: 'writings', prefix: 'WR-', kind: 'writing', years: ['date_from', 'date_to'], icon: 'book', sub: ['title_original', 'date_text'], links: ['manuscripts', 'author_id'] },
  { file: 'timeline', prefix: 'EV-', kind: 'event', years: ['date_from', 'date_to'], icon: 'flag', sub: ['date_text', 'theatre'], links: ['writings', 'figures'] },
];

/* One fetch per tab, started by boot.js once the first screen is drawn (630). § */
function libraryExtraRows_() {
  if (LIBRARY_EXTRA) return Promise.resolve(LIBRARY_EXTRA);
  if (!LIBRARY_EXTRA_ASK) LIBRARY_EXTRA_ASK = libraryExtraAsk_(LIB_EXTRA).then(out => (LIBRARY_EXTRA = out)).finally(() => { LIBRARY_EXTRA_ASK = null; });
  return LIBRARY_EXTRA_ASK;
}
/* ---------- AND THE SETTINGS TABS, THROUGH THE SAME MACHINE but their own memo (670): a few KB the columns and words need with the payload, never behind the library. */
let SETTINGS_ROWS = null, SETTINGS_ASK = null;
function settingsRows_() {
  if (SETTINGS_ROWS) return Promise.resolve(SETTINGS_ROWS);
  if (!SETTINGS_ASK) SETTINGS_ASK = libraryExtraAsk_(typeof SETTINGS_TABS === 'undefined' ? [] : SETTINGS_TABS)
    .then(out => (SETTINGS_ROWS = out)).finally(() => { SETTINGS_ASK = null; });
  return SETTINGS_ASK;
}
/* BOTH LIBRARY FILES ALREADY IN (670) — merged with the payload at once, as before; otherwise after it (`libraryLate_`, shell.js). */
function libraryHere_() { return !!(LIBRARY_ROWS && LIBRARY_EXTRA); }
/* THE PAYLOAD IS DRAWN AND THE LIBRARY IS STILL COMING (670): Find waits (546: their first answers never change once shown). */
let LIBRARY_LATE = false;
async function libraryExtraAsk_(names) {
  const out = {};
  await Promise.all(names.map(async name => {
    let rows = null;
    try {
      const early = (window.BOOT_LIB_EXTRA || {})[name] || null;
      if (window.BOOT_LIB_EXTRA) window.BOOT_LIB_EXTRA[name] = null;
      /* ---------- WITH THE DEPLOY'S STAMP, AS THE BOXERS ALREADY WERE § */
      /* A SLIMMED FILE (tools/split-library.js `index.slim`): the library index names where the boot reads it. */
      const idx = names === LIB_EXTRA ? (LIBQ.index || (await libraryRows_().catch(() => null), LIBQ.index)) : null;
      const at = (idx && idx.slim && idx.slim[name]) || ('data/' + name + '.json');
      rows = await libFile_(early, at, name);
    } catch (e) { rows = null; }
    out[name] = Array.isArray(rows) ? rows : [];
  }));
  return out;
}

/* THE REST IS js/library-*.js, one reason to change each (rows, words, disk). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
