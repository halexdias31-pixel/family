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
/* ONE COPY OF EACH SHORT CELL ("True", "GCSE", "AQA"): a parsed file holds a fresh string per row, a hundred thousand of each. */
function libIntern_(rows) {
  const pool = new Map();
  rows.forEach(r => {
    if (!r || typeof r !== 'object') return;
    for (const k in r) {
      const v = r[k];
      if (typeof v !== 'string' || v.length > 32) continue;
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
/* because: least-noticing (only the rows the setting shows) */
const libShowList_ = () => { const L = (typeof SHARED_SETTINGS !== 'undefined' && SHARED_SETTINGS && SHARED_SETTINGS.library) || {}; return [].concat(L.show || 'all'); };
/* because: least-noticing (only the rows the setting shows) */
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
/* because: least-noticing (only the rows the setting shows) */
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
  /* because: least-noticing (the library fills while the person is idle, the fewest bytes waited on before each slice: smallest first) */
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

/* ONE PRACTICAL, AS THE CARD READS IT — a function so a row whose words arrive later (397) is mapped again in place. */
function libPractical_(r) {
  const id = libS(r.practical_id).trim();
  return {
    id: id, name: libS(r.name), subject: subjectOn_(libS(r.subject), libS(r.paper_id)), level: libS(r.level),
    board: libS(r.exam_board), specRef: libS(r.spec_ref),
    compliance: libS(r.compliance),
    /* AN EXACT MATCH, NOT A SUBSTRING, AND THE DIFFERENCE IS FIVE PRACTICALS. § */
    required: libS(r.compliance) === 'AQA required practical',
    /* ---------- AN EXPERIMENT OR A THING YOU MAKE § */
    practicalType: libS(r.practical_type),
    topics: libS(r.topics), aim: libS(r.aim), outcome: libS(r.outcome),
    venue: libS(r.venue), feasible: libS(r.feasible),
    groupSize: libN(r.group_size), minutes: libN(r.minutes),
    safety: libS(r.safety), mathsLink: libS(r.maths_link),
    /* ---------- THE KIT, AS A NAME AND A QUANTITY § */
    equipment: kitParse_(libS(r.equipment)),
    steps: libS(r.steps).split('|').map(s => s.trim()).filter(Boolean),
    /* THE SHOP JOIN, BY ID, AND NOTHING READS IT YET. § */
    itemIds: libS(r.item_ids),
    notes: libS(r.notes),
    order: libS(r.sort_order) === '' ? null : libN(r.sort_order),

    /* ---------- THE TEN COLUMNS THE HOME EXPERIMENTS BROUGHT WITH THEM § */
    ageMin: libNum(r.age_min), hazard: libS(r.hazard), wow: libS(r.wow),
    science: libS(r.science),
    log: libS(r.log).split('|').map(t => t.trim()).filter(Boolean),
    variables: libS(r.variables).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- THE APPARATUS, AS INLINE SVG § */
    diagram: libS(r.diagram),
    /* ---------- THE RISK ASSESSMENT, ONE SENTENCE PER HAZARD § */
    risks: libS(r.risks).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- A COST OF NOTHING IS NOT THE SAME FACT AS NO COST § */
    costPerRun: libNum(r.cost_per_run_gbp), setupCost: libNum(r.setup_cost_gbp),
    /* AND WHY IT IS NOT DONE, WHERE IT IS NOT DONE. § */
    excluded: libS(r.excluded_reason),
    reconsiderAt: libNum(r.reconsider_at_age),
    /* WHICH PRIVATE FIELDS THE LEDGER HOLDS FOR IT (397) — blank once they are here, or when the file held them all along. */
    libHas: libS(r.lib_has).trim(),
  };
}

/* ONE PROJECT, THE SAME WAY. */
function libProject_(r) {
  const id = libS(r.project_id).trim();
  return {
    id: id, name: libS(r.name), summary: libS(r.summary),
    subject: subjectOn_(libS(r.subject), libS(r.paper_id)), level: libS(r.level),
    ageMin: libNum(r.age_min), ageMax: libNum(r.age_max), sessions: libNum(r.sessions),
    makes: libS(r.makes), topics: libS(r.topics),
    materials: kitParse_(libS(r.materials)),
    steps: libS(r.steps).split('|').map(s => s.trim()).filter(Boolean),
    safety: libS(r.safety), share: libS(r.share),
    order: libS(r.sort_order) === '' ? null : libN(r.sort_order),
    /* ---------- A PROJECT OR A COURSEWORK, ONE COLUMN § */
    projectType: libS(r.project_type).trim().toLowerCase() || 'project',
    board: libS(r.exam_board).trim(), specRef: libS(r.spec_ref).trim(),
    libHas: libS(r.lib_has).trim(),
  };
}

/* A CHAPTER'S THREE LISTS — `name — text`, `[H]` marking a higher-tier line — and which of them the Ledger still holds (397). */
function libTbItem_(s) {
  const t = libS(s).trim(), higher = /^\[H\]\s*/.test(t), body = t.replace(/^\[H\]\s*/, '');
  const at = body.indexOf(' — ');
  return at < 0 ? { name: '', text: body, higher: higher }
                : { name: body.slice(0, at).trim(), text: body.slice(at + 3).trim(), higher: higher };
}
function libChapterBody_(r) {
  const list = v => libS(v).split('|').map(s => s.trim()).filter(Boolean).map(libTbItem_);
  return { idea: libS(r.idea).trim(), words: list(r.words), formulas: list(r.formulas),
           points: list(r.points).map(p => ({ text: (p.name ? p.name + ' — ' : '') + p.text, higher: p.higher })),
           diagram: libS(r.diagram), libHas: libS(r.lib_has).trim() };
}

/* ---------- THE THREE BLOCKS, MOVED OUT OF `doget.gs` § */
function libraryExtras_(d, extra) {
  if (!d || !extra) return d;
  libExtrasSheets_(d, extra);
  libExtrasBooks_(d, extra);
  libExtrasData_(d, extra);
  libExtrasBoxing_(d, extra);
  return d;
}
/* Cheat sheet, practicals and projects: one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasSheets_(d, extra) {
  /* the cheat sheet's components ------------------------------------------------------------ BLANK IS NOT ZERO and three states are not two. § */
  if (extra.cheatsheet && extra.cheatsheet.length) {
    const out = [];
    extra.cheatsheet.forEach(r => {
      const id = libS(r.part_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push({
        id: id, name: libS(r.name), levels: libS(r.levels), tier: libS(r.tier),
        /* WHICH SUBJECT, for the cheat sheet's subject select — a column of the file like `levels`, and it wins the way `levels` does. § */
        subject: subjectOn_(libS(r.subject), libS(r.paper_id)),
        heightMm: libS(r.height_mm) === '' ? null : libN(r.height_mm),
        half: libS(r.half_width) === '' ? null : libOn(r.half_width),
        startOn: libOn(r.start_on),
        inExam: libS(r.in_exam) === '' ? null : libOn(r.in_exam),
        order: libS(r.sort_order) === '' ? null : libN(r.sort_order),
      });
    });
    d.cheatsheet = out;
  }


  /* the practicals -------------------------------------------------------------------------- TWO COLUMNS ARE PIPE-SEPARATED AND THAT IS MEASURED, NOT PREFERRED. § */
  if (extra.practicals && extra.practicals.length) {
    const out = [];
    extra.practicals.forEach(r => {
      const id = libS(r.practical_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push(libPractical_(r));
    });
    d.practicals = out;
  }

  /* the projects ----------------------------------------------------------------------------- THE PRACTICALS' MAPPING, CUT TO WHAT A PROJECT HAS. § */
  if (extra.projects && extra.projects.length) {
    const out = [];
    extra.projects.forEach(r => {
      const id = libS(r.project_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push(libProject_(r));
    });
    d.projects = out;
  }
}
/* The textbooks: one block of libraryExtras_, reading only `d` and `extra`. */
/* because: least-noticing (one block of the textbooks) */
function libExtrasBooks_(d, extra) {
  /* the textbooks --------------------------------------------------------------------------- ONE ROW PER CHAPTER, GROUPED HERE INTO ONE OBJECT PER BOOK, because a § */
  if (extra.textbooks && extra.textbooks.length) {
    const books = {}, order = [], sa = {};
    extra.textbooks.forEach(r => {
      const id = libS(r.book_id).trim();
      if (!id || !libOn(r.active)) return;
      /* AN ANIMATION ROW STAYS IN THE FILE, HIDDEN (88a): its engine is in attic until it returns as a card. */
      /* ONE STANDARD ANIMATION (the science library, 16 Nov): an `sa` row is a step-animated SVG the shared CSS plays; it rides on its chapter. */
      if (libS(r.anim).trim()) { if (r.svg_is || /^\s*<svg class="sa[ "]/.test(libS(r.html))) (sa[id + '#' + libN(r.chapter)] = sa[id + '#' + libN(r.chapter)] || []).push({ id: libS(r.anim).trim(), title: libS(r.title), about: libS(r.about), svg: libS(r.html), svgIn: libS(r.svg_in) }); return; }
      if (!books[id]) { books[id] = { id: id, chapters: [] }; order.push(id); }
      const b = books[id], n = libN(r.chapter);
      /* ---------- THE COVER IS THE CHAPTERS' DEFAULTS, AND NOT A CARD ANY MORE § */
      const own = { subject: subjectOn_(libS(r.subject), libS(r.paper_id)).trim(), level: libS(r.level).trim(),
                    keystage: libS(r.keystage).trim(), board: libS(r.board).trim(), spec: libS(r.spec).trim() };
      if (n === 0) {
        Object.assign(b, own, { name: libS(r.title), summary: libS(r.summary) });
        return;
      }
      b.chapters.push(Object.assign({ n: n, title: libS(r.title), higher: /^higher$/i.test(libS(r.tier).trim()), tier: libS(r.tier).trim(), own: own,
                                      topics: libS(r.topics), specRef: libS(r.spec_ref).trim(), pending: /^true$/i.test(libS(r.lib_pending).trim()),
                                      /* THE SCHOOL YEARS A CHAPTER IS TAUGHT IN (770), `3, 4, 5, 6`: a key stage spans years, so the funnel can ask which. */
                                      years: libS(r.year_group).split(',').map(t => t.trim()).filter(t => /^\d{1,2}$/.test(t)) },
                                    libChapterBody_(r)));
    });
    /* A BOOK WITH NO TITLE PAGE IS NOT A BOOK: it has no name to be found by, so it is left out
       rather than drawn as a blank card. The check refuses the file first. */
    d.textbooks = order.map(id => books[id]).filter(b => b.name)
      .map(b => Object.assign(b, { chapters: b.chapters.sort((p, q) => p.n - q.n).map(c => {
        /* A CHAPTER'S OWN CELL WINS, a blank one takes the cover's. `own` goes once it is read. */
        ['subject', 'level', 'keystage', 'board', 'spec'].forEach(k => { c[k] = c.own[k] || b[k] || ''; });
        c.bookId = b.id;
        c.anims = sa[b.id + '#' + c.n] || [];
        delete c.own;
        return c;
      }) }));
  }
}
/* Inserts, portraits, timelines and the history database: one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasData_(d, extra) {
  /* the inserts ---------------------------------------------------------------------------- ONE ROW EACH, read whole (455). */
  if (extra.inserts && extra.inserts.length) {
    const list = v => libS(v).split(',').map(t => t.trim()).filter(Boolean);
    d.inserts = extra.inserts.filter(r => r && libS(r.insert_id).trim() && libOn(r.active)).map(r => ({
      /* ONE ATTACHMENT KIND (queue item 6): a title, its sheet or text, the sets it belongs to; `of` (source | sheet) only a tag */
      kind: 'attachment', of: libS(r.of).trim(),
      id: libS(r.insert_id).trim(), name: libS(r.name), summary: libS(r.summary),
      subject: subjectOn_(libS(r.subject), libS(r.paper_id)).trim(), levels: list(r.level), keystage: libS(r.keystage).trim(),
      boards: list(r.board), tiers: list(r.tier),
      forSubjects: list(r.for_subjects), forLevels: list(r.for_levels), forTiers: list(r.for_tiers),
      verified: libOn(r.verified), verifiedNote: libS(r.verified_note),
      official: Array.isArray(r.official) ? r.official.filter(o => o && o.url) : [],
      sections: Array.isArray(r.sections) ? r.sections : [],
      table: libS(r.table).trim(), elements: Array.isArray(r.elements) ? r.elements : [],
      /* A READING INSERT (458): one paper's, by its paper ids; the extract is the Ledger's (`in:` on the wire) and `libHas` says it is there */
      forPapers: list(r.for_papers), sources: list(r.sources), lineNumbers: libOn(r.line_numbers),
      sourceText: libS(r.source_text), libHas: libS(r.lib_has).trim(), pending: libOn(r.lib_pending),
    }));
  }

  /* the history database ------------------------------------------------------------------- (459) every cell a string, the years numbers or null, an event's scene (`px`) its list of lines; a row needs its id. */
  /* EVERY PERSON'S PIXEL PORTRAIT (batch D, tools/people_pix.py) and the TIMELINES (batch F, tools/timelines.py: events by id). */
  if (extra.specs && extra.specs.length) d.specs = extra.specs.filter(r => r && r.id && r.url && Array.isArray(r.sections));
  if (extra.portraits && extra.portraits.length) d.portraits = extra.portraits.filter(r => r && r.id && Array.isArray(r.px)); if (extra.timelines && extra.timelines.length) d.timelines = extra.timelines.filter(r => r && r.id && Array.isArray(r.events));
  HIST_DB.forEach(t => {
    if (!extra[t.file] || !extra[t.file].length) return;
    d[t.file] = extra[t.file].filter(r => r && libS(r.id).trim()).map(r => {
      const o = {};
      Object.keys(r).forEach(k => { o[k] = t.years.indexOf(k) >= 0 ? libNum(r[k]) : Array.isArray(r[k]) ? r[k].map(libS) : libS(r[k]).trim(); });
      return o;
    });
  });
}
/* Boxers and bouts (`libLook` serves both): one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasBoxing_(d, extra) {
  /* the boxers ------------------------------------------------------------------------------ ---------- THE RECORD IS `libNum`, NOT `libN`, AND FOURTEEN FIGHTERS § */
  /* because: proper-names (one name, whatever its case) */
  const libLook = v => libS(v).trim().toLowerCase();
  if (extra.boxers && extra.boxers.length) {
    const out = [];
    extra.boxers.forEach(r => {
      if (!libS(r.name) || !libOn(r.active)) return;
      out.push({
        id: libS(r.boxer_id), name: libS(r.name), nickname: libS(r.nickname),
        sex: libS(r.sex), country: libS(r.country), bornIn: libS(r.born_in),
        stance: libS(r.stance), dob: libS(r.dob), dod: libS(r.dod),
        heightCm: libNum(r.height_cm), reachCm: libNum(r.reach_cm),
        divisions: libS(r.divisions), bestDivision: libS(r.best_division),
        activeFrom: libS(r.active_from), activeTo: libS(r.active_to), status: libS(r.status),
        wins: libNum(r.wins), winsKo: libNum(r.wins_ko),
        losses: libNum(r.losses), lossesKo: libNum(r.losses_ko),
        draws: libNum(r.draws), noContests: libNum(r.no_contests), recordAsOf: libS(r.record_as_of),
        worldTitles: libS(r.world_titles), lineal: libTrue(r.lineal),
        hallOfFame: libTrue(r.hall_of_fame), ringRank: libS(r.ring_rank),
        promoter: libS(r.promoter), trainer: libS(r.trainer),
        notableWins: libS(r.notable_wins), notableLosses: libS(r.notable_losses),
        image: libS(r.image).trim(), imageCredit: libS(r.image_credit).trim(), notes: libS(r.notes),
        look: { skin: libLook(r.look_skin), hair: libLook(r.look_hair),
                hairColour: libLook(r.look_hair_colour), facial: libLook(r.look_facial) },
        trunks: libLook(r.trunks_usual),
      });
    });
    d.boxers = out;
  }

  /* the bouts ------------------------------------------------------------------------------- SORTED OLDEST FIRST, because a rivalry only reads correctly in order § */
  if (extra.fights && extra.fights.length) {
    const out = [];
    extra.fights.forEach(r => {
      if (!libOn(r.active)) return;
      const a = libS(r.boxer_a), b = libS(r.boxer_b);
      if (!a || !b) return;
      out.push({
        id: libS(r.fight_id), rivalryId: libS(r.rivalry_id),
        boutNo: libN(r.bout_no), boutTotal: libN(r.bout_total), series: libS(r.series),
        event: libS(r.event_name),
        aId: libS(r.boxer_a_id), a: a, bId: libS(r.boxer_b_id), b: b,
        /* CUT TO THE DAY HERE, ONCE. § */
        date: libS(r.date).slice(0, ISO_DAY_LEN),
        venue: libS(r.venue), city: libS(r.city), country: libS(r.country),
        division: libS(r.division), titles: libS(r.titles), rounds: libN(r.scheduled_rounds),
        result: libS(r.result), winnerId: libS(r.winner_id), winner: libS(r.winner),
        method: libS(r.method), endRound: libN(r.end_round),
        scorecards: libS(r.scorecards), attendance: libS(r.attendance), notes: libS(r.notes),
        video: libS(r.video_url) || libS(r.video_search_url),
        verified: libOn(r.verified),
        /* THE TRUNKS EACH CORNER WORE THAT NIGHT, where a source names them — the fight card dresses each fighter in these and in nothing else (`boxerPic_`). § */
        trunksA: libLook(r.trunks_a), trunksB: libLook(r.trunks_b),
      });
    });
    out.sort((p, q) => libS(p.date).localeCompare(libS(q.date)));
    d.fights = out;
  }
}

/* ONE QUESTION ROW, AS THE APP READS IT — a function so a row whose words arrive later (397) is mapped again in place. */
function libQuestion_(r) {
  /* ---------- A DOCUMENT IS NOT A QUESTION, AND IT COMES THROUGH ANYWAY § */
  const docRow = norm(r.kind) === 'document';
  return {
    id: libS(r.row_id), paper: libS(r.paper_id),
    sourceId: libS(r.source_id || r.paper_id),
    q: libS(r.question), part: libS(r.part), kind: norm(r.kind) || 'question',
    section: libS(r.section), marks: libN(r.marks),
    /* A ROW STANDING IN FOR SOMETHING NOT YET TYPED — see `placeholder` in check-library.js and
       `.qsheet-stem.is-standin` in the stylesheet. A boolean the card reads, not prose it has to
       match against. */
    placeholder: String(r.placeholder) === 'True',
    /* `figure` SAYS WHICH KIND OF PICTURE; `diagram` IS THE PICTURE. § */
    /* THE TWIN STANDS IN WHILE THE DRAWING IS ON ITS WAY, or never comes (a guest; a Ledger row without it): a blank there said "Figure not drawn yet." (owner, 15 Nov). */
    figure: libS(r.figure), diagram: libS(r.diagram) || libTwinSvg_(r),
    /* WHAT YOU HAVE TO HAVE IN FRONT OF YOU — a comma-list, the way `topics` and `keystage` are. § */
    needs: libS(r.needs),
    isDoc: docRow,
    /* ---------- PICTURES THAT ARE PHOTOGRAPHS OR SCANS, NOT DRAWINGS § */
    images: libS(r.images),
    /* `diagramBy` WAS HERE, read for the credit line under a redrawn picture. The line went on 18 Oct
       (docs/history/355); `diagram_by` stays on the row as provenance and nothing on screen reads it. */
    lead: libS(r.lead), html: libS(r.html),
    /* ---------- AN INSERT IS SEVERAL THINGS, AND IT USED TO BE ONE § */
    lines: libS(r.lines), order: libN(r.sort_order),
    /* THE INSERT LINES IT NAMES ("A:8-14", tools/source-lines.js), drawn from the insert above its words; `withheld` when they cannot be. */
    sourceLines: libS(r.source_lines).trim(), sourceLinesWithheld: libS(r.source_lines_withheld).trim(),
    company: libS(r.company),
    answer: libS(r.answer), answerType: norm(r.answer_type),
    /* ---------- WHAT A MARK IS MADE ON, WHEN THE ANSWER IS A MARK § */
    surface: norm(r.surface),
    /* WHICH EARLIER PART'S DRAWING THIS ONE NEEDS IN FRONT OF IT -- `b` on "Use your graph to find estimates" after (b) drew the graph. § */
    uses: libS(r.uses),
    /* WHAT A STUDENT COULD TYPE AND BE RIGHT. § */
    accept: libS(r.accept),
    /* THE BLANKS OF A GRID OR TABLE, `;` between cells, `|` between ways, `-` a blank not asked (find.js, `cellsOf_`). */
    cells: libS(r.cells),
    /* KEY WORDS THAT MARK A SHORT WORDED ANSWER WITHOUT AI (find.js, `markWords_`). */
    markWords: libS(r.mark_words),
    /* THE EXPECTED DRAWING AS GEOMETRY (find.js, `drawMarker_`, 366). */
    drawAnswer: libS(r.draw_answer),
    /* A CLOSED LIST OF OPTIONS, TAPPED RATHER THAN TYPED. § */
    choices: libS(r.choices).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- AN ORDERING IS THE SAME TWO COLUMNS AND ONE MORE § */
    choiceRight: choiceKeys_(r.choice_right)[0] || [],
    choiceWays: choiceKeys_(r.choice_right),
    orderEnds: libS(r.order_ends).split('|').map(t => t.trim()).filter(Boolean),
    /* TWO COLUMNS, ONE FACT, AND THEY ARE DISJOINT. § */
    needsPrint: libTrue(r.needs_print) || libTrue(r.print_required),
    examinerNote: libS(r.examiner_note), examinerReport: libS(r.examiner_report),
    guide: libS(r.guide),
    name: libS(r.name), subject: subjectOn_(libS(r.subject), libS(r.paper_id)),
    documentType: libS(r.document_type), keystage: libS(r.key_stage),
    bandType: libS(r.band_type), bandValue: libS(r.band_value),
    tier: libS(r.tier), examBoard: libS(r.exam_board),
    examWave: libS(r.exam_wave), year: libS(r.year),
    /* ---------- AND THE ROW ITSELF, WHICH COSTS A POINTER § */
    row: r,
    /* WHICH PRIVATE FIELDS THE LEDGER STILL HOLDS FOR THIS ROW (397): blank once they are here, or when the file held them. */
    libHas: libS(r.lib_has).trim(),
  };
}

/* ---------- THE TWO BLOCKS, MOVED OUT OF `doget.gs` § */
function libraryInto_(d, rows) {
  if (!d || !Array.isArray(rows)) return d;
  const cfg = (d.constants && d.constants.vars) || {};

  /* --- the questions ------------------------------------------------------------------------- */
  const qs = [];
  /* A PAPER'S COVER WITH NO QUESTION UNDER IT IS HIDDEN UNTIL ITS QUESTIONS ARE IMPORTED (O6): one rule here, not a flag per row. */
  const held = new Set();
  rows.forEach(r => { if (r && norm(r.kind) === 'question' && libOn(r.active)) held.add(libS(r.paper_id)); });
  if (typeof LIBQ !== 'undefined' && LIBQ.held) LIBQ.held.forEach(id => held.add(id));   /* a paper whose slice is not here yet still shows */
  rows.forEach(r => {
    if (!libS(r.row_id) || !libOn(r.active)) return;
    if (norm(r.kind) === 'document' && !held.has(libS(r.paper_id))) return;
    qs.push(libQuestion_(r));
  });
  d.questions = qs;

  /* ---------- THE CHECKLISTS WERE BUILT HERE AND ARE NOT ANY MORE § */

  return d;
}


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
/* Each kind's wire prefix is its kinds.json `sheet.lib.prefix`, said once there. because: once */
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
/* because: true-now (a newer generation replaces what the device held) */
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
