/* @family. — js/learn.js THE LIBRARY AND THE QUESTIONS AS KINDS (owner, 1 Dec: the one axiom, `learn`). The papers, the textbooks and the
   questions are records like any other, drawn by the one view rule (view.js) and the one access rule (access.js); nothing here draws a screen.
   Where they come from is each learning activity's own fact (kinds.json `library`, keyed by activity): the index (question `slices`, built by tools/split-library.js) when
   the viewer is first shown anything, a slice of questions once the cards left in view fit in the bytes of one slice, and the words of a record
   (`lib_has`) only when its card is on the screen. because: should.grow (a person reads only what is on the screen) */
/* THE TITLES OF THE WORKS THE LIBRARY HOLDS (each record's `writing`), said in their published case (view.js: names as written). because: word:word */
/* LEARN'S OWN NUMBERS, ONE TABLE (owner, 14 Dec: a module's numbers named once): hex's radix (`hex`) and a stored id's base (`idBase`), an
   ISO time's hours and minutes (characters `hmAt` to `hmEnd`), the papers kept at hand
   (`papersKept`), a card picture's fallback size (`shotW` by `shotH`), a shared word's most characters (`shareMax`), and how long ink rests
   before it is read (`inkRestMs`). */
const LEARN_ = { rowCell: 200, hex: 16, idBase: 36, hmAt: 11, hmEnd: 16, papersKept: 40, shotW: 480, shotH: 320, shareMax: 80, inkRestMs: 1500, daySays: ['today', 'dk-later', 'dk-no-date'] };
const WORK_TITLES_ = new Set();
/* THE ANSWERS' KEYS, LISTED ONCE PER CHANGE (owner, 11 Dec: signed in as the owner, 4,000 answers, a tap took ~10 s: every record asked
   Object.keys of every answer, per detail, per paint). Every write to LEARN.tried moves TRIED_V_ (the Proxy), so triedKeys_ is never stale. */
let ANS_V_ = 0; /* answers and marking data: one version, moved by every answer written and every marking load */
/* EVERY WRITE TO LEARN.words MOVES WORDS_V_ (the Proxy, as LEARN.tried): a memo of rows keys on it, never on how many words have come (31 Dec:
   words replaced at the same count, a re-read paper or a check's plant, drew a stale memo's rows; tools/checks/words-version.js). */
let WORDS_V_ = 0;
let TRIED_V_ = 0, TRIED_K_ = [-1, []];
const triedKeys_ = () => (TRIED_K_[0] === TRIED_V_ ? TRIED_K_[1] : (TRIED_K_ = [TRIED_V_, Object.keys(LEARN.tried)])[1]);
const LEARN = { again: new Set(), unheard: new Set(), index: null, books: [], shelvesLeft: {}, slices: {}, words: new Proxy({}, { set: (t, k, v) => { t[k] = v; WORDS_V_++; return true; }, deleteProperty: (t, k) => { delete t[k]; WORDS_V_++; return true; } }), lazy: {}, tried: new Proxy({}, { set: (t, k, v) => { t[k] = v; TRIED_V_++; ANS_V_++; return true; }, deleteProperty: (t, k) => { delete t[k]; TRIED_V_++; ANS_V_++; return true; } }), paths: {} };
const libOf_ = a => LIBS_()[a] || {};
/* THE KIND THAT OWNS A FILE OF THE INDEX: the kind whose lib `name` is that file's key (index.slim). because: word:derive (least work: code does it, not a person) */
const libKindNamed_ = name => Object.keys(LIBS_()).find(k => libOf_(k).name === name);
/* A LIBRARY ROW'S KIND: its activity's own kind while it has one, else a task carrying that activity (step 3a: the kind folded into task). */
const learnKindOf_ = a => (KINDS_()[a] ? { kind: a } : { kind: 'task', activity: a });
/* THE ONE LOADER (store.js get_), each file asked once a visit and kept in memory, so back and forward are instant; a file that did not come is
   asked again next time. (pills) because: should.now+site.form */
const LEARN_GOT_ = new Map();
const LEARN_SAID_ = new WeakMap(), LEARN_CARDS_ = new WeakMap(), LEARN_PROBE_ = new WeakMap(); /* per index: which details any paper card answers (learnWant_) */
const learnGet_ = f => { const u = f + (window.LOAD ? '?t=' + window.LOAD : '');
  if (!LEARN_GOT_.has(u)) LEARN_GOT_.set(u, get_(u).then(d => { if (d == null) LEARN_GOT_.delete(u); return d; }));
  return LEARN_GOT_.get(u); };
/* WHILE THE ROW OF PAPERS SHOWS, THE FIRST FEW PAPERS' FILES ARE ASKED FOR QUIETLY, so the one chosen opens at once; nothing is drawn
   from them until it is chosen. because: should.now */
function learnPrefetch_(tasks, f) {
  const ix = LEARN.index;
  if (!ix || !f || f.detail !== 'set' || LEARN.pre === tasks.length) return;
  LEARN.pre = tasks.length;
  [...new Set(tasks.map(x => x.paper_id).filter(v => v != null))].slice(0, 3).forEach(pid => {
    const g = (ix.gen || {})[pid], i = (ix.at || {})[pid];
    if (g) learnGet_(g);
    if (i != null && !LEARN.slices[i] && ix.slices && ix.slices[i]) learnGet_(ix.slices[i].file);
  });
}
/* THE FINDER IS THE ONLY LOADER (owner, 9 Dec: the phone app hung; every open read a 6.6 MB index and the books before anyone asked for
   Learn): nothing of the library is fetched until a path needs it, that is, a step is chosen (a shelf, a deep address), or a card in view is
   a library record (a Docket task about a question). Until then the home's shelves stand from one bare record per library kind (learnStubs_),
   so the first screen is the same. Then the small root (index.json), the Finder's cards (find.json, column by column) and the books, once a
   visit; a slice of questions only for the cards a path keeps (learnWant_). tools/checks/first-bytes.js holds the bytes before the first
   screen to a budget. because: should.now (fetched when a person needs it) */
/* EACH OF LEARN'S FIRST STEPS IS ITS OWN SMALL FILE (owner, 9 Dec: the first tap on Learn took ~10 s on a phone, fetching every paper's
   card and working out the next choices over ~8,500 records): for a path of up to LEARN_PATH_DEPTH_ steps, tools/learn-paths.js runs this very
   code at build over the whole library, as a fresh load of that address would, and writes what the screen needs: the steps it passes by itself
   (`pass`), each next row's values in order with their names (`rows`, view nextRowsData_), how many tasks it keeps (`n`) and which papers
   (`ids`, a bit per card of find.json). The Finder then asks that file, not the library; deeper, or where the file is none (a path whose
   questions come, a path that ends in cards), the library as before. A file is a stand-in only while it is the truth for this viewer: their
   language, no rows of their own on the path's kinds, and their answers either none or not read by it (`free`). because: should.now */
const LEARN_PATH_DEPTH_ = 3;
/* a file of one language is its own (pt-BR, 31 Dec: Any type's rows said in Portuguese overwrote the English file of the same address): a
   language other than English is part of the key, so English keys stand as they were. tools/checks/path-lang.js */
const learnPathKey_ = base => { const l = typeof lang_ === 'function' ? lang_() : 'en', s = JSON.stringify(base.map(c => [c.detail, String(c.value)])) + (l && l !== 'en' ? '\u0000' + l : ''); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(LEARN_.hex)).slice(-8); };
const learnPathFile_ = base => { const f = libOf_('question').slices;
  return f && base.length && base.length <= LEARN_PATH_DEPTH_ && base[0].detail === 'type' ? f.replace(/[^/]*$/, '') + 'path/' + learnPathKey_(base) + '.json' : null; };
/* a viewer with tasks of their own (whose it is: made by me, shared with me) has a Whose step the guest's file never had, so is counted live */
/* WHETHER A PATH'S FILE CAN STAND FOR ITS SCREEN FOR THIS VIEWER (the warm-up asks it before it leaves a next tap to a file, shell.js nextWarm_:
   an owner's own tasks make every file not fit, so their next taps were never worked out ahead and a paused tap took ~0.5 s) */
const learnPathMayFit_ = base => { const f = learnPathFile_(base); if (!f) return false; const p = LEARN.paths[f];
  if (p && typeof p === 'object') return learnPathFits_(p);
  return !(typeof USER === 'object' && USER && typeof madeWhose_ === 'function' && screenAll_().some(x => madeWhose_(x).say)); };
const learnPathFits_ = p => (!p.lang || typeof lang_ !== 'function' || p.lang === lang_()) && (p.free || !triedKeys_().length)
  && !(typeof USER === 'object' && USER && typeof madeWhose_ === 'function' && screenAll_().some(x => madeWhose_(x).say))
  && (p.kinds || []).every(k => { const K = KINDS_()[k] || {}, rows = typeof DATA === 'object' && DATA && (DATA[k + 's'] || DATA[(K.sheet || {}).tab || libOf_(k).tab]); return !Array.isArray(rows) || !rows.length; });
/* THE PATH'S FILE FOR THE ADDRESS: the file, 'coming' while it is on its way, or null (none, not this deep, or not true for this viewer). */
function learnPathView_() {
  if (!STUFF.base.length) return null;
  const f = learnPathFile_(STUFF.base); if (!f) return null;
  const p = LEARN.paths[f], b = learnPathSaid_(STUFF.base);
  if (p === undefined) { learnPathAsk_(STUFF.base); return LEARN.paths[f] === null ? null : 'coming'; } /* none built: the library at once */
  return p === 'coming' ? p : p && learnPathFits_(p) && JSON.stringify(p.base) === b ? p : null;
}
/* A PATH'S FILE ASKED ONCE A VISIT (the tap's own, or the next taps' while the person reads, shell.js nextWarm_); when it comes, the screen is
   drawn again only if it is still that path's. */
const learnPathSaid_ = base => JSON.stringify(base.map(c => [c.detail, String(c.value)]));
function learnPathAsk_(base) {
  const f = learnPathFile_(base); if (!f || LEARN.paths[f] !== undefined) return;
  /* ONLY A FILE THE BUILD WROTE IS ASKED (live, 25 Dec: every next tap asked its file and most were none, a row of 404s): path-keys.json lists them */
  const K = LEARN.pathKeys; if (!(K instanceof Set)) { if (K === undefined) { LEARN.pathKeys = 'coming';
    learnGet_(f.replace(/path\/[^/]*$/, 'path-keys.json')).then(k => { LEARN.pathKeys = new Set(Array.isArray(k) ? k : []); paint(); }); } return; }
  if (!K.has(learnPathKey_(base))) { LEARN.paths[f] = null; return; }
  const b = learnPathSaid_(base); LEARN.paths[f] = 'coming';
  learnGet_(f).then(d => { LEARN.paths[f] = d && JSON.stringify(d.base) === b ? d : null; if (learnPathSaid_(STUFF.base) === b) paint(); });
}
const LEARN_SHELF_ = new WeakMap(); /* a book's row -> the file of index.slim it came in (tools/learn-paths.js counts.json shelves) */
const learnShelfAdd_ = (n, rows) => { const k = libKindNamed_(n); if (!k || !Array.isArray(rows)) return;
  const add = rows.map(r => { const x = Object.assign({}, r, learnKindOf_(k)); LEARN_SHELF_.set(x, n); return x; }); LEARN.books = LEARN.books.concat(add); rows.forEach(r => { if (r.writing) WORK_TITLES_.add(String(r.writing)); }); };
/* A BOOK THAT CAME WITH ITS OWN WORDS IS NEVER ASKED FOR THEM (audit walk, 29 Dec: Read › Science › Level 4, 672 web topic cards whose words
   are in textbooks.json, each tap waited 3.5 s on the backend for them): a row holding every detail its lib_has names is never asked for them (learnWords_). tools/checks/own-words.js */
const learnHolds_ = x => { const h = String((x && x.lib_has) || '').split(/\s+/).filter(Boolean); return h.length > 0 && h.every(f => x[f] != null && x[f] !== ''); };
/* a shelf the address rules out: a choice of a detail every one of its records answers, holding none of their values */
const learnShelfOut_ = n => { const S = ((LEARN.counts || {}).shelves || {})[n]; return !!S && (STUFF.filters || []).some(c => c.value !== ANY_ && Array.isArray(S[c.detail]) && !S[c.detail].some(v => spellKey_(v) === spellKey_(c.value))); };
const learnShelfWant_ = () => Object.keys(LEARN.shelvesLeft || {}).filter(n => !learnShelfOut_(n));
const learnShelfAsk_ = all => (all ? Object.keys(LEARN.shelvesLeft || {}) : learnShelfWant_()).forEach(n => { if (asking_('shelf:' + n)) return; askOnce_('shelf:' + n);
  learnGet_(LEARN.shelvesLeft[n]).then(rows => { if (!Array.isArray(rows)) { missAgain_('shelf:' + n, () => { askDone_('shelf:' + n); paint(); }); return; } missGot_('shelf:' + n); askDone_('shelf:' + n); if (!LEARN.shelvesLeft[n]) return; delete LEARN.shelvesLeft[n]; learnShelfAdd_(n, rows); if (!learnShelfOut_(n)) paint(); }); }); /* `all`: the rest too, once the first screen is drawn (a shelf the address rules out changes nothing on it, so draws nothing) */
function learnLoad_() {
  const f = libOf_('question').slices;
  if (asking_('index') || !f) return;
  askOnce_('index');
  learnGet_(f.replace(/[^/]*$/, '') + 'counts.json'); /* asked beside the index, read once it is in */
  learnGet_(f).then(ix => (ix && ix.find ? learnGet_(ix.find).then(c => (c ? learnFind_(ix, c) : null)) : ix)).then(ix => {
    /* AN INDEX THAT DID NOT COME IS ASKED FOR AGAIN (CI, 4 Dec: a fetch lost under load left the index asked and no index for the visit): after a wait, the next paint asks again, three times at most. because: should.now */
    if (!ix) { missAgain_('index', () => { askDone_('index'); paint(); }); return; } missGot_('index');
    const slim = (ix && ix.slim) || {};
    /* THE ADDRESS'S SLICES ASKED BESIDE THE BOOKS, NOT AFTER THEM (signed walk, 31 Dec: Task › Any › ENEM 5.1 s in WebKit; live, its two 7 KB
       slices were asked 0.8 s after the last book file came, behind every shelf): as soon as the index is in, the slices its address needs are
       asked through the one loader (learnGet_), so learnWant_ finds them come. tools/checks/slices-beside-books.js */
    learnSlicesEarly_(ix);
    /* THE SHELVES THE ADDRESS NEEDS FIRST (audit walk, 29 Dec: a deep Answer link waited for every book file, 148 KB of textbooks none of whose
       records it could keep): counts.json first, then each book file but those it rules out (learnShelfOut_); those wait in LEARN.shelvesLeft
       until an address needs them (learnShelfAsk_, each paint), and while one is coming the screen waits (learnComing_), as for a lazy group. */
    return learnGet_(f.replace(/[^/]*$/, '') + 'counts.json').then(c => { LEARN.counts = c && c.sets ? c : null;
      const need = Object.keys(slim).filter(n => !learnShelfOut_(n)); Object.keys(slim).filter(n => need.indexOf(n) === -1).forEach(n => { LEARN.shelvesLeft[n] = slim[n]; });
      return Promise.all(need.map(n => learnGet_(slim[n]).then(rows => learnShelfAdd_(n, rows)))); })
      .then(() => { LEARN.index = ix; setTimeout(() => learnShelfAsk_(true), STORE_.waitMs); /* the shelves left out come after the first screen, so a later address rarely waits for one */
        return learnSlicesIn_(); }); /* ONE PAINT FOR THE INDEX AND THE ADDRESS'S SLICES (signed WebKit walk, 1 Jan: Task › Any › Edexcel painted at the index, ~0.8 s, then again
           at once when its slices came, asked beside the books and already on their way): they are waited for, then the one paint. tools/checks/index-one-paint.js */
  }).then(() => paint());
}
/* THE LIBRARY'S OWN VALUES, COUNTED ONCE AT BUILD (tools/learn-paths.js counts.json; live, 9 Dec: a deep tap counted ~8,500 records over every
   detail, ~1.8 s of a phone's main thread at 4x): for each detail, the values the paper cards and books answer, the same for every viewer (`live`: those an answer or a choice changes, counted as before).
   stuffTasksBuild_ adds them once and asks those records nothing of these details. LIB_ROW_ holds the records they stand for. */
const LIB_ROW_ = new WeakSet(), LEARN_ROW_ = new WeakMap();
/* EACH SLICE'S QUESTIONS COUNTED AT BUILD TOO (tools/learn-paths.js, <slice>.counts.json beside it): a question row's slice (SLICE_ROW_), and that
   slice's values of each detail not `live`, so a tap that brings a slice adds its values once and asks its questions nothing of them. */
const SLICE_ROW_ = new WeakMap();
const learnSliceOf_ = r => { const i = SLICE_ROW_.get(r); return i != null && learnCounts_() && (LEARN.sliceCounts || {})[i] || null; };
const learnSliceSets_ = r => { const c = learnSliceOf_(r); return c && c.sets || null; };
/* A QUESTION'S ANSWER TO A DETAIL THAT DOES NOT MOVE, AS THE BUILD WORKED IT OUT (its slice's `cols`, by its row_id); undefined: ask it. */
const SLICE_NONE_ = Object.freeze([]);
const learnSliceMv_ = c => c._mv || (c._mv = new Set(c.moves || []));
const learnSliceAt_ = (c, r) => (c._at || (c._at = new Map(c.ids.map((id, p) => [id, p])))).get(r.row_id);
function learnSliceAns_(r, f) {
  const c = learnSliceOf_(r); if (!c || !c.cols || !c.ids || learnSliceMv_(c).has(f.detail) || !detailSteady_(f)) return undefined;
  /* A DETAIL SAID BY A FUNCTION IN THE READER'S WORDS (type: kindSay_) was built in English (tools/split-library.js): under another language
     it is asked afresh, else a slice's questions answer "Task" where the path holds "Tarefa", and under pt-BR every month and year chose
     nothing (live walk, 25 Dec; tools/checks/slice-lang.js) */
  if (f.read && f.read.by === 'fn' && typeof lang_ === 'function' && lang_() !== 'en') return undefined;
  const p = learnSliceAt_(c, r); if (p === undefined) return undefined;
  const k = c.cols[f.detail]; if (!k) return SLICE_NONE_;
  const j = k[1][p]; if (!j) return SLICE_NONE_; const l = k[0][j - 1]; if (!Object.isFrozen(l)) Object.freeze(l); return l; }
const learnCounts_ = () => (LEARN.index && LEARN.counts) || null;
/* THE FINDER'S CARDS READ BACK (tools/split-library.js findColumns): each column's values once and a place per card; `at` (the card's slice)
   and `gen` (its generated words) laid on the index as before, row_id the paper's id with D- when the file left it out. because: word:derive */
function learnFind_(ix, f) {
  const cards = Array.from({ length: f.n || 0 }, () => ({})), at = Object.assign({}, ix.at || {}), gen = Object.assign({}, ix.gen || {});
  Object.keys(f.cols || {}).forEach(k => { const [vals, v] = f.cols[k]; v.forEach((p, i) => { if (p) cards[i][k] = vals[p - 1]; }); });
  cards.forEach(c => { if (c.at != null) at[c.paper_id] = c.at; if (c.gen) gen[c.paper_id] = c.gen; delete c.at; delete c.gen; if (c.row_id == null) c.row_id = 'D-' + c.paper_id; });
  return Object.assign({}, ix, { cards, at, gen });
}
/* DOES THE SCREEN NEED THE LIBRARY YET: a step chosen, or a library record in view (a Docket task names a paper). */
/* A PATH OF ANOTHER KIND NEEDS NO LIBRARY (signed walk, 31 Dec: Place › 1 and Place › 4+ students slow, 3.3 s in WebKit: choosing a place's
   step fetched the library's books, cars, texts, figures, manuscripts, a second's files no place card holds): a chosen type that is not the
   library's own kind asks nothing of it. tools/checks/place-no-library.js */
const learnOtherKind_ = () => { const t = STUFF.filters.find(f => f.detail === 'type'); if (!t || t.value === ANY_) return false; const T = detailDef_('type'), own = learnStubs_().flatMap(x => (T ? detailOwn_(T, x) : [])).map(String);
  return own.length > 0 && own.indexOf(String(t.value)) < 0; }; /* the type the library's own records answer (its stand-in row's: Task) */
const learnNeeded_ = tasks => !!((STUFF.filters.length && !learnOtherKind_()) || (tasks || []).some(x => x && x.paper_id != null && !x._stub));
/* ONE BARE RECORD PER LIBRARY KIND, for the home's shelves only, until a path asks for the library: the kinds its first rows bring (the
   papers' card kind; the questions come in slices, and the rest of the library with its index: textbooks, texts, practicals and inserts,
   index.slim, each its own `activity` value under Task). Never on a path: once a step
   is chosen the library itself is asked. because: word:derive */
const learnStubs_ = () => { const J = libOf_('question').joined || {};
  return [J.kind].filter(Boolean).map(k => Object.assign(learnKindOf_(k), { _stub: true, active: 'True' })); };
/* A ROW'S ID ON THE WIRE: its kind's prefix and its key columns joined by `#` (the backend's libIdOf_), or the row it is the same as. because: word:derive (least work: a copy is work that helps nobody) */
/* A CARD'S OWN ID (owner, 20 Dec: ink drawn on one question showed on the next): its prefix and its own key, never the row it is the same as nor its
   paper's name, so whatever is kept per card (the Drawable pad's ink, a tool turned on) belongs to that one card. */
const learnOwnId_ = x => { const L = libOf_(libAct_(x)); if (!L.prefix) return ''; const k = [].concat(L.key || []).map(c => String(x[c] == null ? '' : x[c])).join('#'); return k.replace(/#/g, '') ? L.prefix + ':' + k : ''; };
const learnWire_ = x => { const L = libOf_(libAct_(x)); if (!L.prefix) return '';
  const S = ((defOf_(x) || {}).answer || {}).side, scheme = S && x.same_as && x[S.detail] === S.scheme ? '|' + S.scheme : ''; /* A MARK SCHEME IS ASKED BY ITS OWN ID (owner, 24 Dec: no key on the question's words; backend/post-marks.gs reads its question's row) */
  return L.prefix + ':' + (x.same_as || [].concat(L.key || []).map(c => String(x[c] == null ? '' : x[c])).join('#')) + scheme; };
/* A QUESTION WITH ITS PAPER'S CARD (kinds.json question `joined`): each joined detail the question does not hold itself; null is none. because: word:derive (least work: a copy is work that helps nobody) */
function learnJoin_(r, card) {
  const J = libOf_('question').joined || {}, o = Object.assign({}, r);
  if (card) (J.details || []).forEach(f => { if (o[f] === undefined && card[f] != null) o[f] = card[f]; });
  Object.keys(o).forEach(f => { if (o[f] === null) delete o[f]; });
  return o;
}
/* EVERY LEARNING RECORD HELD SO FAR: the papers, the books, the questions of each slice in hand, each with its words if they came. because: word:derive (least work: code does it, not a person) */
/* THE LIBRARY'S ROWS, MADE ONCE WHILE IT IS THE SAME (a paint made 17,000 rows afresh each time): kept while the index, the books, the slices
   that have come, the words in hand and those asked for are as they were; any of them changing makes them again. because: should.now */
let LR_MEMO_ = []; /* the last few lists by what they hold: a next tap worked out ahead (shell.js nextWarmSteps_) keeps its own and the screen's */
function learnRows_() { const use = LEARN.use || Object.keys(LEARN.slices) /* none set (a build counting every slice, tools/learn-paths.js): all in hand */, key = [use.join('.'), LEARN.index, LEARN.books, Object.keys(LEARN.slices).map(k => k + (LEARN.slices[k].coming ? 'c' : '') + (LEARN.slices[k].rows || []).length).join(), WORDS_V_, askCount_('words:'), learnLazyKey_()].map(String).join('|') + (LEARN.index ? '' : asking_('index') ? 'a' : 'n');
  const m = LR_MEMO_.find(e => e[0] === LEARN.index && e[1] === LEARN.books && e[2] === key); if (m) return m[3];
  const r = learnHoldEmpty_(learnRowsNow_(new Set(use.map(String)))); LR_MEMO_ = [[LEARN.index, LEARN.books, key, r]].concat(LR_MEMO_.filter(e => e[0] === LEARN.index && e[1] === LEARN.books)).slice(0, 6); return r; }
/* ONE ROW A QUESTION, KEPT ACROSS STEPS (owner, 13 Dec: slowness; each step that narrowed the library made every question's row anew, so every
   record and count was worked out again): a slice row joined with its card once (kept while its card is the same), and its mark scheme made
   once while the words in hand are the same; the rows are the same objects step after step, so what is kept on them stays kept. because: should.now */
const LEARN_JOINED_ = new WeakMap(), LEARN_SCHEME_ = new WeakMap();
/* a question's mark scheme made again (new words came): its side detail cleared, as when it was first made, then made. */
const learnSchemeAgain_ = x => { const A = (defOf_(x) || {}).answer, S = A && A.side; if (S && x[S.detail] === S.question) delete x[S.detail]; return learnScheme_(x); };
const LEARN_HELD_ = new WeakSet(), LEARN_BARE_ = new WeakSet(); /* held; of them, those the index alone shows hold nothing (the same with any slices in hand) */ /* the cards of papers whose every question is withheld */
/* A GROUP THAT COMES WHEN ITS STEP IS CHOSEN (tools/split-library.js index.lazy: a collection, a writing beyond the Bible): until the address
   chooses its value, one stand-in answers for it (what all its records share); once chosen, its records, fetched once (learnWant_), and none
   while they are coming. The rows are a function of the address, as a slice's are (learnAdmit_). tools/checks/tap-work.js */
/* OR WHEN ITS STAND-IN IS ALL THE PATH HOLDS (checks sweep, 27 Dec: guest Task › Read › Engineering held only the Car models stand-in, a
   row of one is no step, so its genre was never chosen, the stand-in drew nothing, the screen stepped back and the Engineering tap changed
   nothing): that path admits the group as if its step were chosen (shell.js paintPath_ marks it, LEARN.lazyAlone). */
const learnLazyOn_ = k => { const L = ((LEARN.index || {}).lazy || {})[k]; return !!L && (STUFF.filters.some(c => c.detail === L.at[0] && String(c.value) === L.at[1])
  || (LEARN.lazyAlone || {})[k] === learnPathSaid_(STUFF.filters.filter(c => c.value !== ANY_))); };
const learnLazyIn_ = k => (learnLazyOn_(k) ? LEARN.lazy[k] || null : undefined);
const learnLazyWant_ = () => Object.keys((LEARN.index || {}).lazy || {}).filter(k => learnLazyOn_(k) && !LEARN.lazy[k]);
const learnLazyKey_ = () => Object.keys((LEARN.index || {}).lazy || {}).filter(learnLazyOn_).map(k => k + (LEARN.lazy[k] ? '+' : '-')).join();
/* each group wanted (or, given `ks`, those: a check holding the whole library, tools/checks/path-files-backed.js), fetched once; done when all came */
function learnLazyAsk_(ks) { return Promise.all((ks || learnLazyWant_()).map(k => { const L = LEARN.index.lazy[k]; if (LEARN.lazy[k] || !askOnce_('lazy:' + k)) return null;
  return learnGet_(L.file).then(d => { const K = libKindNamed_(L.slim), rows = d && d.rows; if (!Array.isArray(rows)) { missAgain_('lazy:' + k, () => { askDone_('lazy:' + k); learnLazyAsk_([k]); }); return; } missGot_('lazy:' + k);
    if (LEARN.index && d.gen) LEARN.index.gen = Object.assign({}, LEARN.index.gen, d.gen); /* where its words are */
    LEARN.lazy[k] = rows.map(r => Object.assign({}, r, K ? learnKindOf_(K) : {})); paint(); }); })); }
/* A PAPER WHOSE EVERY QUESTION IS DROPPED ONCE ITS WORDS CAME IS NOT OFFERED (live, 1 Jan: Tree diagrams, its one question read as naming
   a figure it lacked, dropped; its card still offered the set, and its tap drew nothing): a card whose slice is in hand and none of whose
   questions is among the rows is held, as a withheld paper is. One pass over the rows made. tools/checks/offer-yields.js */
let LEARN_LIVE_ = new Set(), J_BY_ = 'paper_id';
const learnHoldEmpty_ = rows => { const by = J_BY_, has = new Set(); rows.forEach(x => { if (!collection_(x)) has.add(x[by]); });
  rows.forEach(x => { const id = x[by]; if (id != null && LEARN_LIVE_.has(id) && !has.has(id) && collection_(x)) LEARN_HELD_.add(x); }); return rows; };
function learnRowsNow_(use) {
  const ix = LEARN.index;
  if (!ix) return asking_('index') ? [] : learnStubs_();
  const J = libOf_('question').joined || {}, cards = new Map((ix.cards || []).map(c => [c[J.by], c]));
  const on = r => String(r.active) !== 'False'; /* only an active question is asked. because: should.grow (a retired question is not asked of a person) */
  /* a paper's topics, from their places in index.topics (tools/split-library.js), held as its `topic` (the detail's own name), a list it answers whole (shell.js detailRead_). because: persons */
  /* each card's row made once an index (a slice's coming made every card's row afresh, and asked it every detail again) */
  const out = (ix.cards || []).filter(on).map(c => LEARN_ROW_.get(c) || LEARN_ROW_.set(c, Object.assign({}, c, learnKindOf_(J.kind), c.tops ? { topic: c.tops.map(i => (ix.topics || [])[i]).filter(Boolean) } : {})).get(c));
  LEARN.books.filter(on).forEach(r => { if (!r._lazy) return out.push(r); const g = learnLazyIn_(r._lazy); if (g === undefined) out.push(r); else if (g) g.forEach(x => out.push(x)); }); /* a group's stand-in, or its records once its step is chosen (learnLazyOn_) */
  out.forEach(r => LIB_ROW_.add(r)); /* the cards and books, which counts.json counts (not the questions of a slice) */
  const pre = []; /* A QUESTION'S SHARED START IS ITS OWN CARD (owner, 25 Dec): the text, diagram or table above 7a and 7b is a card of its own, first among
     its parts (its number before theirs, shell.js orderOf_), with no answer box and no marks (it holds no key); each part shows only what sits under it. */
  /* a question's stem (kind preamble: "ABCDEFGH is a cube", its picture), asked under its question's own kind, lent below */
  /* A QUESTION FOUND BROKEN IS NEVER OFFERED (data/question-status.json `broken`, sent with its slice: a question a student would see wrong, or
     one whose words or figure cannot be shown, tools/question-health.js --status): no step, count or card ever holds it, so nothing offered
     vanishes once its words come (15 Dec: Edexcel 1MA1 June 2024 1H Q22a was offered, then withheld when tapped). tools/checks/withheld-never-offered.js */
  const gone = (i, r) => (LEARN.slices[i].status || {})[r.row_id] === 'broken';
  /* A PAPER WHOSE EVERY QUESTION IS WITHHELD IS NOT OFFERED EITHER (live, 26 Dec: Edexcel GCSE 2025 June Paper 2, all 43 withheld, still named
     its month and year from its card, so a year was offered whose rows were all withheld and the path kept a value the screen dropped): once its
     slice is in hand, its card goes with its questions. tools/checks/withheld-never-offered.js */
  /* A STEM IS NOT A QUESTION (live walk, 31 Dec: Task › Any › Edexcel › Greek was offered and its tap did nothing: 98 of the slice's 99 rows
     withheld, and paper 1H's one sound row its audio stand-in, a stem, which only shows over a question): a stem left keeps no paper live. */
  const held = new Set(), live = new Set(); Object.keys(LEARN.slices).forEach(i => { if (use.has(i)) (LEARN.slices[i].rows || []).forEach(r => { if (gone(i, r)) held.add(r[J.by]); else if (r.kind !== 'preamble') live.add(r[J.by]); }); });
  /* A PAPER WITH NO QUESTIONS BEHIND IT IS NOT OFFERED (sweep, 26 Dec: Edexcel Biology 1SC0/2BH, a paper's card with no slice, chosen, emptied
     the screen, and the address kept a value the screen dropped): a card the index places in no slice and generates no words for holds nothing
     to answer. tools/checks/withheld-never-offered.js */
  const bare_ = x => collection_(x) && (ix.at || {})[x[J.by]] == null && !(ix.gen || {})[x[J.by]];
  out.forEach(x => { const id = x[J.by]; if (bare_(x)) LEARN_BARE_.add(x); if (id != null && ((held.has(id) && !live.has(id)) || bare_(x))) LEARN_HELD_.add(x); else LEARN_HELD_.delete(x); }); /* counted still (counts.json counts every card), never kept (shell.js kept_) */
  Object.keys(LEARN.slices).filter(i => use.has(i)).forEach(i => (LEARN.slices[i].rows || []).filter(r => !gone(i, r)).forEach(r => { if (on(r) && r.kind === 'preamble' && learnStemOf_(r, LEARN.slices[i].rows, x => !gone(i, x))) { const st = LEARN_PRE_.get(r) || LEARN_PRE_.set(r, learnJoin_(Object.assign({}, r, { kind: 'question', _stem: true }, learnStemOf_(r, LEARN.slices[i].rows, x => !gone(i, x))), cards.get(r[J.by]))).get(r); /* joined to its paper's card as its parts are */ pre.push(st); SLICE_ROW_.set(st, +i); out.push(st); } if (on(r) && KINDS_()[r.kind]) { const c = cards.get(r[J.by]), o = LEARN_JOINED_.get(r), q = o && o.card === c ? o.q : learnJoin_(r, c); if (!o || o.q !== q) LEARN_JOINED_.set(r, { card: c, q }); SLICE_ROW_.set(q, +i); out.push(q); } }));
  /* A RECORD WHOSE WORDS CAME BACK SHORT IS NOT SHOWN: once asked, a record lacking any detail its `lib_has` names (a question without its
     question) would be a card that says nothing true; it waits, unseen, until its words are in. because: word:shows (something false shown makes a person know less) */
  /* a detail's words that open with a note (<!--fig-->) are markup all the same: the note is dropped so they draw, never show their tags. because: word:shows */
  const bare = w => { const o = {}; Object.keys(w || {}).forEach(k => { o[k] = typeof w[k] === 'string' ? w[k].replace(/^\s*(?:<!--[\s\S]*?-->\s*)+/, '') : w[k]; }); return o; };
  out.forEach(x => { Object.assign(x, learnInLang_(bare(LEARN.words[learnWire_(x)]))); if (typeof x.html === 'string') x.html = furnitureOut_(x.html); }); /* page furniture dropped (js/shared-lost.js) */
  /* A PART THAT NAMES A FIGURE ITS QUESTION DRAWS ON ANOTHER PART (owner, 5 Dec: "Work out the length of AC" with no triangle): it shows
     that part's diagram too; in the paper's order the second copy is not drawn again (partSeen_). because: word:shows */
  const F = learnForm_({ kind: J.kind }).figure || 'diagram';
  learnStems_(out, pre, r => LEARN.words[learnWire_(r)] && bare(LEARN.words[learnWire_(r)]), F).forEach((s, x) => LEARN_STEM_.set(x.row_id, s));
  const wn = WORDS_V_;
  /* A MARK SCHEME IS NOT A CARD (owner, 24 Dec, owner.json "One shape for every question"): it is its question's own marking data, kept beside
     the question (learnSchemeOf_) and read on the question's card through its Mark scheme tag (view.js actsPart_); never a row of the list, so no
     Finder list, count or path holds it. tools/checks/scheme-card.js */
  out.forEach(x => { const k = LEARN_SCHEME_.get(x), m = k && k.wn === wn ? k.m : (k ? learnSchemeAgain_(x) : learnScheme_(x)); if (!k || k.wn !== wn) LEARN_SCHEME_.set(x, { wn, m }); const t = learnWire_(x); if (t) { if (m) LEARN_SCHEME_BY_.set(t, m); else LEARN_SCHEME_BY_.delete(t); } });
  LEARN_LIVE_ = live; J_BY_ = J.by; /* for learnHoldEmpty_ */
  return out.filter(x => !learnShort_(x) && !learnFigLost_(x, F) && !learnWordsLost_(x) && !lostGlyphs_(x));
}
/* A QUESTION SHOWS THE PICTURE IT NAMES (owner, 13 Dec: 1st Class Maths "3D Trig and Pythagoras", "Work out the length of AC" with no cube):
   a part's question stem (a preamble row of the same paper and number: its words and its figure) is drawn on the part's card as `stem`, never
   in its own words (so nothing that marks reads it); a part with no figure of its own is lent its stem's, else a sibling part's, whenever
   the row names a figure (`figure`) or its words refer to one (learnFigNeed_). Pure, for tools/checks/figure-shown.js. Returns part -> stem row. because: word:shows */
/* A QUESTION'S WORDS IN THE PERSON'S LANGUAGE (owner, 22 Dec: any language): words that carry `words_lang` (tools/lib/qgen.js: each language's
   own sentence of the same question) show the person's (lang_), else the English; the answer and its key are one. because: persons */
function learnInLang_(w) {
  if (!w || w.words_lang == null) return w;
  const o = Object.assign({}, w); delete o.words_lang;
  let L = null; try { L = typeof w.words_lang === 'string' ? JSON.parse(w.words_lang) : w.words_lang; } catch (e) { L = null; }
  const mine = L && typeof lang_ === 'function' && L[lang_()];
  return mine ? Object.assign(o, mine) : o;
}
var LEARN_STEM_FIG_ = new Set(); /* the parts whose shared start, on its own card above them, holds a figure */
function learnStems_(rows, stems, wordsOf, F) {
  const k = r => r.paper_id + '|' + r.question, by = new Map(), fig = new Map(), out = new Map();
  stems.forEach(s => by.set(k(s), s));
  rows.forEach(x => { if (x[F] && x.paper_id && x.kind !== 'preamble' && !x._stem) fig.set(k(x), x[F]); }); /* (a shared start's figure stays on its own card: 1MA1 June 2025 2F's 22 triangle came on 22b, 25 Dec) */
  rows.forEach(x => { if (!x.paper_id) return; const s = by.get(k(x)); if (!s || x.row_id === s.row_id) return; out.set(x, s);
    const w = wordsOf(s); if (!w) return;
    /* each part shows only what sits under it (owner, 25 Dec): the shared start's words and figure stay on its own card; a part that names
       its figure is shown, the figure being on the card above it (`stemFig`, learnFigLost_) */
    if ((w[F] && /<svg|<img/i.test(String(w[F]))) || learnFigLost_({ html: 'the diagram ' + String(w.html || '') }, '__') === false) LEARN_STEM_FIG_.add(x.row_id); });
  rows.forEach(x => { if (!x[F] && fig.has(k(x)) && (x.figure || learnFigNeed_(x.html))) x[F] = fig.get(k(x)); });
  return out;
}
/* A QUESTION THAT NAMES A FIGURE IT CAN NOT SHOW IS NOT SHOWN (owner, 13 Dec: a minted 1st Class Maths card, "Work out the length of AC"
   read off the PDF with no cube): once its words are in, a question whose words refer to a figure and that holds none (its own, its stem's,
   a part's: learnStems_) waits unseen, as a question without its words does. tools/checks/figure-shown.js. because: word:shows */
/* A QUESTION WHOSE WORDS CANNOT BE READ IS NOT SHOWN (owner, 14 Dec: he keeps finding broken questions; tools/question-health.js): words
   that keep a placeholder an import left ("[FUNCTION NOT EXTRACTED]"), or say nothing at all once tags and symbols are taken out (a KS1
   "\u2610 \u00d7 \u2610 = \u2610" whose cards are not there), with no picture or table of their own, or ask to tick or circle one of
   options that are not there (no choices, list, picture or table), wait unseen, as a lost figure does. because: word:shows */
const learnFigLost_ = (x, F) => typeof x.html === 'string' && learnFigNeed_(x.html) && !LEARN_STEM_FIG_.has(x.row_id) && !/<svg|<img|<table/i.test(x.html + String(x.stem || '')) && !(x[F] && /<svg|<img/i.test(String(x[F])));
const LEARN_STEM_ = new Map(); /* a part's row id -> its stem row */
/* A SHARED START WITH NONE OF ITS PARTS IS NO CARD (audit walk, 29 Dec: OCR H481 June 2023 Paper 1 Q1 and Edexcel 1PG0 Nov 2020 1H Q9b, every
   part withheld, their "Study Table 1" and "The promotional video continues" each a card alone with nothing to answer; Access Tuition Plant
   Diseases Q1 under Infection & Response, a topic none of its parts is under): a start is offered only while a part of it is (the same paper,
   number and the part letters it heads), and under no topic. Returns null (no card) or what the start's card changes. Pure, for tools/checks/stem-alone.js */
const LEARN_BYQ_ = new WeakMap(); /* a slice's rows -> paper|question -> its non-stem rows, made once */
function learnStemOf_(s, rows, live) {
  let m = LEARN_BYQ_.get(rows); if (!m) { m = new Map(); rows.forEach(r => { if (r.kind === 'preamble') return; const k = r.paper_id + '|' + r.question; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); LEARN_BYQ_.set(rows, m); }
  const pl = x => String((x && x.part) || '').replace(/[()\s]/g, '').toLowerCase(), p = pl(s);
  const ps = (m.get(s.paper_id + '|' + s.question) || []).filter(r => pl(r).indexOf(p) === 0 && live(r));
  return ps.length ? { topics: undefined } : null; /* never a topic of its own: under a topic its parts show without it (a topic of theirs given it would make the topic step whole where it was not, and move the Finder's order) */
}
const LEARN_PRE_ = new WeakMap(); /* a preamble row -> its own card's row, made once */
/* THE MARK SCHEME AS ITS OWN TASK (owner, 7 Dec; kinds.json question answer.side): a question whose words hold its key is also a mark scheme
   task of the same row: every detail but the private ones (lib.private), its side the scheme's word, its body the `shows` details it holds,
   its words asked under the question's own id (`same_as`), so nothing is stored twice and nothing draws it but the one card. The question
   itself is said to be the Question side. because: should.grow+should.once */
function learnScheme_(x) {
  const A = (defOf_(x) || {}).answer, S = A && A.side, t = learnWire_(x);
  if (!S || !t || x[S.detail]) return null;
  x[S.detail] = S.question;
  if (String(x.lib_has || '').split(/\s+/).indexOf(A.key) === -1) return null;
  const hide = libOf_(libAct_(x)).private || [], m = {};
  /* NEVER THE QUESTION'S OWN WORDS (live 25 Dec: P-9MA0-2406-31 Q1b's scheme showed its shared start "Xian rolls a fair die…"): the words its
     lib_has names, its shared start and its body stay the question's; the scheme's body is only its `shows`. tools/checks/scheme-not-stem.js */
  const qWords = String(x.lib_has || '').split(/\s+/).filter(f => f && S.shows.indexOf(f) === -1);
  Object.keys(x).forEach(f => { if (hide.indexOf(f) === -1 && qWords.indexOf(f) === -1 && f !== 'stem') m[f] = x[f]; });
  const has = S.shows.filter(f => f === A.key || (x[f] != null && x[f] !== ''));
  has.forEach(f => { if (x[f] != null) m[f] = x[f]; });
  Object.assign(m, { [S.detail]: S.scheme, same_as: t.slice(t.indexOf(':') + 1), row_id: t + '|' + S.scheme, id: t + '|' + S.scheme, lib_has: has.join(' ') });
  /* ITS WORDS COME BY ITS OWN ID (owner, 24 Dec: the question's words hold no key; backend/post-marks.gs markSchemeWords_), asked when it is opened (view.js schemePart_) */
  const w = LEARN.words[learnWire_(m)]; if (w) Object.assign(m, learnInLang_(w));
  return m;
}
/* AN OPENED MARK SCHEME'S WORDS: asked once, by its own id, the first time it is opened. */
const LEARN_SCHEME_ASK_ = { get inFlight() { return SHARED_SETTINGS.storeLimits.schemeInFlight; }, get tries() { return SHARED_SETTINGS.storeLimits.schemeTries; }, get againMs() { return SHARED_SETTINGS.storeLimits.schemeAgainMs; } }; /* a page's mark-scheme calls at once; a cut call's tries and first wait (learnWords_; settings.json storeLimits) */
const learnSchemeAsk_ = m => { if (m && !LEARN.words[learnWire_(m)]) learnWords_([m]); };
/* A QUESTION'S MARK SCHEME, made once its words came (learnRows_); none, null. */
const LEARN_SCHEME_BY_ = new Map(); /* a question's words key -> its mark scheme: the card is drawn from a copy of the row, found by its key */
const learnSchemeOf_ = x => { const t = x && learnWire_(x); return (t && LEARN_SCHEME_BY_.get(t)) || null; };
/* A ROW WHOSE WORDS ARE STILL ON THEIR WAY TO THE LEDGER (lib_pending; live, 23 Dec: Astronomy › Space Physics offered the textbook's chapters,
   the Ledger answered no words, they were withheld and the path stepped back): one that asks nothing stays a card with what it has (its title,
   its summary), as the library itself keeps it (tools/lib/lib-full.js); a question still waits for its words.
   SO DOES ONE WHOSE WORDS NEVER CAME (sweep run 51494072052, 24 Dec: the backend unreached twice, Info cards › GCSE English Language ›
   Sentence Structure was taken as empty, hidden, and the path stepped back under an address that kept the topic): a failed fetch says nothing
   about the words (LEARN.unheard), so the Finder keeps the choice it offered. tools/checks/words-unheard.js */
const learnShort_ = x => { const t = learnWire_(x);
  if (/^true$/i.test(String(x.lib_pending || '')) && !learnAsk_(x)) return false;
  if (LEARN.unheard.has(t) && !learnAsk_(x)) return false;
  return !!t && !!LEARN.words[t] && !asking_('words:' + t) && learnShown_(x).some(f => x[f] == null || x[f] === ''); };
/* THE WORDS A RECORD'S `lib_has` NAMES THAT COME TO THE PHONE: all but what marks a question, which stays on the server (owner, 24 Dec;
   js/shared-mark-one.js markKeyParts_); a mark scheme's are its own body, all of them. */
const learnShown_ = x => { const A = (defOf_(x) || {}).answer, keys = A && !markIsScheme_(x, A) ? markKeyParts_(A) : [];
  return String(x.lib_has || '').split(/\s+/).filter(f => f && keys.indexOf(f) === -1); };
/* THE ADDRESS'S SLICES NOT YET IN, asked (marked coming) and waited for together; a slice that fails is taken as not in (learnWant_ asks again). */
const learnSlicesIn_ = () => { const want = learnSlicesNeed_().filter(i => !LEARN.slices[i]); want.forEach(i => { LEARN.slices[i] = { rows: [], coming: true }; });
  return Promise.all(want.map(i => learnSlice_(i).catch(() => null))); };
const learnSlice_ = i => { const f = LEARN.index.slices[i].file; return Promise.all([learnGet_(f).then(d => d || learnGet_(f)), learnGet_(f.replace(/\.json$/, '.counts.json'))]).then(([d, c]) => { (LEARN.sliceCounts = LEARN.sliceCounts || {})[i] = c && typeof c === 'object' ? c : null; if (!d && typeof offlineNow_ === 'function' && offlineNow_()) { delete LEARN.slices[i]; return null; } /* no signal: not an empty slice, asked again once back (store.js backOnline_) */ LEARN.slices[i] = d || { rows: [] }; return LEARN.slices[i]; }); };
/* THE SLICES THE CARDS LEFT IN VIEW NEED, fetched once they fit in the largest one's bytes (never more at once than one slice). because: should.now */
const LEARN_QONLY_ = new WeakMap(); /* per index: the details its paper cards never carry the source of */
/* THE NARROWEST CHOICE ASKED FIRST (audit walk, 29 Dec: a deep link's first paint asked each of 13,149 paper cards every choice in path order,
   ~42,000 first answers, Task and Answer first, which every card keeps): the choices are tried on an even sample of the cards (as many as
   one call asks, storeLimits.libPerCall) and then asked of every card fewest-kept first, so a card is let go by the choice that lets most go.
   The same cards kept, whatever the order. tools/checks/fit-order.js */
const learnFitOrder_ = (tests, cards) => { const n = SHARED_SETTINGS.storeLimits.libPerCall, step = Math.max(1, Math.ceil(cards.length / n)), sample = cards.filter((c, i) => i % step === 0);
  const kept = tests.map(t => sample.filter(t).length), order = tests.map((t, i) => i).sort((a, b) => kept[a] - kept[b] || a - b).map(i => tests[i]);
  return c => order.every(t => t(c)); };
function learnSlicesAt_() {
  const ix = LEARN.index;
  if (!ix || !ix.at) return { use: [], want: [] };
  /* THE SLICES THE ADDRESS NEEDS, NOT ONLY THOSE OF THE ROWS IN HAND (path-walk seed 814108: a fresh load of Learn › Maths › Edexcel › A-Level ›
     2024 showed nothing, the same address walked to showed its papers, because only a slice already in hand could put a 2024 paper in view):
     every paper card of the index, active or not, that the path keeps names its slice too. So what is fetched is a function of the address. because: site.form */
  /* A CHOICE A PAPER'S CARD CANNOT ANSWER (its question's number, its marks) never puts the paper out (path-walk: Learn › Science › KS2 › a
     paper › question 7 drew nothing on a fresh load: the card has no number, so no slice was asked for). because: site.form */
  /* A CHOICE A PAPER'S CARD CAN ANSWER (some card in the index answers it: its level, its source) puts out a card that does not answer it
     (owner, 7 Dec: Learn › Answer › GCSE › 1st Class Maths held 419 cards, most of no level at all, so their 7 slices were over the limit and
     none came: one paper card was all it showed). because: site.form */
  /* THE CARDS, ONE COPY AN INDEX, AND WHAT A PATH KEEPS OF THEM ONCE A PATH (a paint copied 4,700 cards and asked each its details afresh, ~0.25 s at 4x) */
  const J = libOf_('question').joined || {}, cards = LEARN_CARDS_.get(ix) || LEARN_CARDS_.set(ix, (ix.cards || []).map(c => { const x = Object.assign({}, c, learnKindOf_(J.kind)); recE_(x).src = x; LIB_ROW_.add(x); return x; })).get(ix); /* each its own row, so what it answers is kept (shell.js detailOwn_) */
  const P = LEARN_PROBE_.get(ix) || LEARN_PROBE_.set(ix, new Map()).get(ix), pk = JSON.stringify(STUFF.filters) + '|' + triedKeys_().length;
  const S = LEARN_SAID_.get(ix) || LEARN_SAID_.set(ix, {}).get(ix), said = f => (S[f.detail] != null ? S[f.detail] : (S[f.detail] = cards.some(c => detailOwn_(f, c).length)));
  const Q = LEARN_QONLY_.get(ix) || LEARN_QONLY_.set(ix, {}).get(ix), qOnly = F => (Q[F.detail] != null ? Q[F.detail] : (Q[F.detail] = !!F.of && F.of !== F.detail && !cards.some(c => c[F.of] != null)));
  const fit1 = f => { const F = detailDef_(f.detail); return c => { const vs = detailOwn_(F, c); return vs.length ? vs.some(v => spellKey_(v) === spellKey_(f.value)) : !said(F) || !!F.web || qOnly(F); }; }; const fit = () => learnFitOrder_(STUFF.filters.filter(f => f.value !== ANY_).map(fit1), cards); /* only when the path is not yet worked out */ /* A DETAIL READ FROM WHAT ONLY QUESTIONS HOLD (its `of`, a question's nodes: country from `dfe`; finder-country, 26 Dec: with AQA's papers carded the UK, an @family paper holding no country put Brazil's slices out) is asked of the questions, as a topic is */ /* a topic of the web is its questions' (owner, 22 Dec: topics are steps): a paper's card that holds none is asked its questions */
  const probe = typeof kept_ === 'function' ? (P.get(pk) || P.set(pk, cards.filter(fit())).get(pk)) : [];
  if (P.size > LEARN_.papersKept) P.delete(P.keys().next().value);
  /* THE LIMIT IS OVER EVERY SLICE THE ADDRESS NEEDS, IN HAND OR NOT (path-walk seed 482109: A-Level › AQA › off fetched the rest of
     A-Level, since with AQA's in hand what was left fitted, so Mark scheme | Question showed where a fresh load shows the boards): what is
     fetched is a function of the address alone, as a fresh load would ask. */
  const need = [...new Set(probe.map(x => ix.at[x.paper_id]).filter(i => i != null))], want = need.filter(i => !LEARN.slices[i]);
  const big = Math.max(0, ...(ix.slices || []).map(s => s.bytes)), sum = need.reduce((a, i) => a + ix.slices[i].bytes, 0);
  /* A CHOSEN PAPER IS NEVER OVER THE LIMIT (live check, 30 Dec: KS1 2025 Paper 2's full address named a set whose name KS2's paper shares, so two
     slices were needed, more bytes than the biggest, and none came: no card in 20 s, the address dropped back to its year): an address that names
     a paper (a detail read off the paper's id, chosen) fetches its papers' slices, however many hold a paper of that name. tools/checks/chosen-paper.js */
  const few = STUFF.filters.some(f => f.value !== ANY_ && (detailDef_(f.detail) || {}).of === 'paper_id');
  /* A CHOICE ONLY A QUESTION ANSWERS (its number, its marks: no paper card says it) BRINGS ITS SLICES TOO (live sweep, 26 Dec: AQA › KS4 › Any
     subject › Foundation, its slices forced, offered question 11; tapped, the address was over the limit unforced, no question was a row, the
     door stepped back and the tap was dead): it was offered from those slices' questions. A function of the address alone. tools/checks/question-forced.js */
  const qChosen = STUFF.filters.some(f => { const F = f.value !== ANY_ && detailDef_(f.detail); return !!F && !said(F) && !!(F.under || F.attempt); }); /* a question's own choice: a part under its set (its number) or one an attempt answers (its marks); not a side, a category or a paper */
  return sum > big && !few && !qChosen && !LEARN_FORCED_.has(JSON.stringify(STUFF.filters)) ? { use: [], want: [], over: true } : { use: need, want, probe };
}
/* OVER THE LIMIT WITH NOTHING TO DRAW, THE SLICES COME ANYWAY (sweep seed 140541: English › Any key stage › Level 5, or its Does not matter,
   drew nothing, so the empty door stepped back and the path was lost): where an address would fetch more than one slice's bytes and its
   leaf holds only sets (never cards themselves), its slices are fetched all the same, once a visit, so the leaf shows its questions. The
   same on every load of that address, so the screen stays a function of the address. because: site.form+should.now */
const LEARN_FORCED_ = new Set();
const learnForce_ = () => { const k = JSON.stringify(STUFF.filters); if (LEARN_FORCED_.has(k) || !learnSlicesAt_().over) return false; LEARN_FORCED_.add(k); return true; };
/* WHAT THE ROWS HOLD IS WHAT THE ADDRESS ADMITS, NOT WHAT IS IN HAND (path-walk seed 202981: English Literature chosen then taken off drew a
   board step from its slices still in hand, where a fresh load at the same address, over the limit, drew none): a slice's questions are rows
   only while the address alone would fetch it (learnAdmit_), so the screen is a function of the address. because: site.form */
const learnAdmit_ = () => { if (LEARN.index) learnShelfAsk_(); if (LEARN.use !== null) { const r = learnSlicesAt_(); LEARN.use = r.use; learnEarly_(r); } };
/* THE ADDRESS'S OWN FILES ASKED BEFORE THE PAINT'S BUILD (audit walk, 29 Dec: a fresh AQA Law 7162 June 2022 Paper 3A Q1 link built every
   record, ~4 s on a phone, before asking its slice, then its words index, then its words): what learnAdmit_ has just worked out for the
   address (no detail asked again: tools/checks/learn-tap.js counts) is asked at once through the one loader, the slices and, for an address
   down to a few papers, their public words files; nothing is put in hand, so learnWant_ and the words ask find them come. tools/checks/early-files.js */
const learnEarly_ = r => { const ix = LEARN.index; if (!r || r.over || !ix || !ix.slices) return;
  (r.want || []).forEach(i => { const f = ix.slices[i] && ix.slices[i].file; if (f) { learnGet_(f); learnGet_(f.replace(/\.json$/, '.counts.json')); } });
  const pids = [...new Set((r.probe || []).map(c => c.paper_id).filter(Boolean))], pre = libOf_('question').prefix;
  if (pre && pids.length && pids.length <= SHARED_SETTINGS.storeLimits.libPerCall) learnPublic_().then(w => pids.forEach(p => { const g = w && w[pre + '|' + p]; if (g) learnGet_(g); })); }; /* null: every slice in hand (a build, tools/learn-paths.js) */ /* once a paint, at its address (js/shell.js paintPath_), never per hypothetical choice */
const learnSlicesNeed_ = () => learnSlicesAt_().want;
const learnSlicesEarly_ = ix => { if (!ix || !ix.slices || LEARN.index) return; let want = []; LEARN.index = ix; try { want = learnSlicesAt_().want || []; } catch (e) { want = []; } finally { LEARN.index = null; }
  want.forEach(i => { const f = ix.slices[i] && ix.slices[i].file; if (f) { learnGet_(f); learnGet_(f.replace(/\.json$/, '.counts.json')); } }); return want; };
/* THE NEXT TAP'S FILES ASKED WHILE THE PERSON READS (owner, 13 Dec: slowness; live, each narrowing tap then waited 0.4-0.8 s on the network):
   while a next path is worked out ahead (shell.js nextWarmSteps_), the slices its address would fetch, and, once it is down to a few cards,
   their papers' words files, are asked through the one loader, learnGet_ (one request an address), and nothing else: nothing is put in hand
   or drawn until the tap asks them, which then finds them come. Never more than one slice's bytes, as the tap itself. because: should.now */
const learnNextFiles_ = tasks => { const ix = LEARN.index; if (!ix || !ix.slices) return;
  learnSlicesNeed_().forEach(i => { const f = ix.slices[i] && ix.slices[i].file; if (f) { learnGet_(f); learnGet_(f.replace(/\.json$/, '.counts.json')); } });
  if ((tasks || []).length <= 60) [...new Set(tasks.map(x => (ix.gen || {})[x.paper_id != null ? x.paper_id : x._in]).filter(Boolean))].slice(0, 8).forEach(g => learnGet_(g)); };
function learnWant_(tasks) {
  if (!asking_('index') && learnNeeded_(tasks)) { learnLoad_(); return; }
  if (typeof offlineNow_ === 'function' && offlineNow_()) return; /* with no signal nothing is asked; the one retry asks once back */
  learnLazyAsk_();
  if (!learnSlicesNeed_().filter(i => !LEARN.slices[i]).length) return;
  /* A SLICE THAT DID NOT COME IS NOT AN EMPTY SLICE (CI: "no question of Politics opens"; a phone on a bad network: a topic with no questions):
     asked once more, then taken as empty, so a person sees the tasks there are. because: should.now */
  /* ONE PAINT WHEN THE LAST OF THEM IS IN, NOT ONE A SLICE (CI, 9 Dec: A-Level › AQA asked 12 slices and painted 12 times over 8,500 records,
     8 s on a runner; what follows the chips waits for them all anyway, learnComing_): the screen is the same, drawn once. because: should.now */
  learnSlicesIn_().then(() => paint());
}
/* NOTHING MOVES UNLESS THEY CHOSE IT (owner, 3 Dec: a past paper appeared, then went): while a slice the cards in view need, or the words of
   the cards to be shown, are still coming, what follows the chips waits, so it is drawn once, whole, in place. because: should.still */
const learnComing_ = (tasks, shown) => { const ix = LEARN.index || {};
  return tasks.some(x => { const i = (ix.at || {})[x.paper_id]; return i != null && LEARN.slices[i] && LEARN.slices[i].coming; })
    || (shown || []).some(x => asking_('words:' + learnWire_(x))) || learnLazyWant_().length > 0 || learnShelfWant_().some(n => asking_('shelf:' + n)); }; /* a shelf only once asked: an address its path's file draws (learnPathView_) waits for none */
/* ONE PAINT WHEN THE LAST WORDS ARE IN (audit walk, 29 Dec: Read › Religious Studies › Aquinas, Summa Theologiae I part 1, a book of
   hundreds of word files, painted once a file, 94 paints of up to a second each in 6 s, and the phone's page froze and crashed): what follows
   the chips waits for every word on screen anyway (learnComing_), so words coming in paint once none is still asked; a straggler never holds
   the screen longer than STORE_.waitMs after the last came. tools/checks/words-paint.js */
/* ONLY WORDS ON SCREEN HOLD IT (1 Jan, rig: every question tap on a paper waited the full STORE_.waitMs, ~0.5 s of its ~0.7 s, for its mark
   scheme's words, asked of the backend with it but never shown until its tag is opened): a word file still asked for a card not in view (STUFF.sel)
   holds no paint; when it comes, it paints then. tools/checks/words-paint.js */
function learnWordsPaint_() { clearTimeout(learnWordsPaint_.t); const seen = new Set((STUFF.sel || []).map(learnWire_).filter(Boolean));
  if ([...ASKS_.on].some(k => String(k).indexOf('words:') === 0 && seen.has(String(k).slice(6)))) { learnWordsPaint_.t = setTimeout(paint, STORE_.waitMs); return; }
  paint(); }
/* THE WORDS OF THE CARDS ON SCREEN: a generated set's from its public file (index.gen), the rest asked of the backend, one kind a call. because: should.now (only the words a person needs now) */
function learnWords_(shown) {
  /* a shown part that names a figure held by another part of its question asks for that part's words too (learnRows_ lends its diagram). because: word:shows */
  const fig = r => r.figure && !/\bdiagram\b/.test(String(r.lib_has || ''));
  if (shown.some(fig)) { const want = new Set(shown.filter(fig).map(r => r.paper_id + '|' + r.question)), ids = new Set(shown.map(learnWire_));
    shown = shown.concat(learnRows_().filter(r => /\bdiagram\b/.test(String(r.lib_has || '')) && want.has(r.paper_id + '|' + r.question) && !ids.has(learnWire_(r)))); }
  { const ids = new Set(shown.map(learnWire_)); shown.forEach(x => { const s = LEARN_STEM_.get(x.row_id); if (s && !ids.has(learnWire_(s))) { ids.add(learnWire_(s)); shown = shown.concat([s]); } }); }
  /* A QUESTION'S MARK SCHEME ASKED WITH ITS WORDS (live sweep, 27 Dec: Biblical Hebrew 7677 June 2023 Paper 2 Q1's Mark scheme taps waited
     7-20 s on the backend each and never settled): a card on screen asks its scheme's words in the same call, so the tag opens at once. */
  { const ids = new Set(shown.map(learnWire_)); shown.forEach(x => { const m = learnSchemeOf_(x); if (m && !ids.has(learnWire_(m))) { ids.add(learnWire_(m)); shown = shown.concat([m]); } }); }
  const ix = LEARN.index || {}, need = shown.filter(x => String(x.lib_has || '').trim() && !learnHolds_(x) && learnWire_(x) && !LEARN.words[learnWire_(x)] && !asking_('words:' + learnWire_(x)));
  /* A FETCH THAT FAILED SAYS NOTHING ABOUT THE WORDS (CI flakes, "no question of Economics opens"; a phone on a bad network): its rows are
     not marked as having come back empty (learnShort_ would hide them for the visit); they are asked again at the next paint. because: should.now */
  /* A PAPER'S WORDS KEPT IN THIS BROWSER FOR THIS VERSION OF THE SITE (owner, 4 Dec: a guest waited 4–8 s for a paper's words): asked once, then
     drawn at once on every later visit until the site changes; a convenience only, never the record. because: should.now */
  const keyOf = t => 'lw:' + (window.LOAD || '') + ':' + t, keep = (t, w) => keepSet_(keyOf(t), w);
  need.slice().forEach(x => { const t = learnWire_(x); const w = keepGet_(keyOf(t));
    if (w && Object.keys(w).length) { LEARN.words[t] = w; need.splice(need.indexOf(x), 1); LEARN.cached = true; } });
  if (LEARN.cached) { LEARN.cached = false; setTimeout(paint, 0); }
  const got = (ids, tasks) => { ids.forEach(t => { askDone_('words:' + t); if (tasks || LEARN.again.has(t)) { LEARN.words[t] = (tasks || {})[t] || {}; LEARN.unheard[tasks ? 'delete' : 'add'](t); if (tasks && tasks[t]) keep(t, tasks[t]); if (!tasks) learnHearAgain_(t); } else LEARN.again.add(t); }); learnWordsPaint_(); }; /* asked again once, then taken as unheard and asked again later (learnHearAgain_). because: should.now */
  const ask = [], gen = {}, papers = {};
  /* nothing moves unless they chose it: one fetch and one repaint per generated file, however many of its cards are on screen (each card its own fetch repainted the screen once per card). because: should.still */
  need.forEach(x => { const t = learnWire_(x); askOnce_('words:' + t); const g = (ix.gen || {})[x.paper_id != null ? x.paper_id : x._in]; /* a paper's, else the file a record is in (`_in`: a Bible book). because: site.form */
    const Sd = ((defOf_(x) || {}).answer || {}).side, scheme = Sd && x.same_as && x[Sd.detail] === Sd.scheme; /* a mark scheme's words are the server's (its key is never on the site): asked by its id, with its paper */
    if (scheme) { ask.push(t); if (g) papers[t] = x.paper_id; }
    else if (g) (gen[g] = gen[g] || []).push([t, x.same_as || x.row_id]); /* a mark scheme's words are its question's (same_as), under the question's own row in the file (owner, 13 Dec: KS1 Mark scheme › 1 drew nothing) */ else ask.push(t); });
  Object.keys(gen).forEach(g => learnGet_(g).then(w => got(gen[g].map(p => p[0]), w && Object.fromEntries(gen[g].map(p => [p[0], w[p[1]]])))));
  const askApi = ask => [...new Set(ask.map(t => t.split(':')[0]))].forEach(pre => {
    const all = ask.filter(t => t.split(':')[0] === pre), per = all.some(t => papers[t] || /\|/.test(t)) ? SHARED_SETTINGS.storeLimits.schemePerCall : SHARED_SETTINGS.storeLimits.libPerCall; /* (a mark scheme is marked out on the backend, ~0.8 s each cold: asked a few a call, the calls side by side) */ /* AT MOST libPerCall A CALL, the backend's own limit (live, 24 Dec: OCR Chemistry 2019 Paper 02's 100 questions asked at once were refused, "At most 50 tasks at a time", and drew nothing) */
    const act = Object.keys(LIBS_()).find(k => libOf_(k).prefix === pre), heavy = per === SHARED_SETTINGS.storeLimits.schemePerCall;
    const call = ids => api(Object.assign({ action: 'task', door: 'get', ids }, ids.some(t => papers[t]) ? { papers: Object.fromEntries(ids.filter(t => papers[t]).map(t => [t, papers[t]])) } : {}, KINDS_()[act] ? { kind: act } : { activity: act }), true)
      .then(d => (d && d.success !== false && !d.error && Object.keys(d).length ? d.tasks || d.items || {} : null)) /* no reply at all (apiSend_'s {}: a dropped line) is no answer (store.js outboxLost_), never words that came back empty */.catch(() => null);
    const calls = []; for (let i = 0; i < all.length; i += per) calls.push(all.slice(i, i + per));
    if (!heavy) { calls.forEach(ids => call(ids).then(w => got(ids, w))); return; }
    /* MARK SCHEMES A FEW CALLS AT A TIME, A CUT ONE ASKED AGAIN (30 Dec: deploys red on "opened to nothing", eight papers' schemes asked at once
       right after a backend push): at most LEARN_SCHEME_ASK_.inFlight calls of a page's schemes at once, and a call that came back with nothing is
       asked again after LEARN_SCHEME_ASK_.againMs (doubling), up to LEARN_SCHEME_ASK_.tries; only then its schemes are taken as not heard. */
    let at = 0; const one = (ids, n) => call(ids).then(w => { if (w || n + 1 >= LEARN_SCHEME_ASK_.tries) { got(ids, w); return; }
      return new Promise(r => setTimeout(r, LEARN_SCHEME_ASK_.againMs * Math.pow(2, n))).then(() => one(ids, n + 1)); });
    const lane = () => (at < calls.length ? one(calls[at++], 0).then(lane) : null);
    for (let k = 0; k < Math.min(LEARN_SCHEME_ASK_.inFlight, calls.length); k++) lane();
  });
  /* THE PUBLIC WORDS COME WITH THE SITE (tools/public-words.js, data/q/w): an info card's words are read from its group's file, never waited for
     from the backend; a card the file does not hold (it answers or marks, or the deploy could not fetch it) is asked of the backend as before. */
  if (!ask.length) return;
  const byT = new Map(need.map(x => [learnWire_(x), x]));
  learnPublic_().then(ix => { const files = {}, rest = [];
    ask.forEach(t => { const f = ix && ix[learnPublicGroup_(byT.get(t))]; if (f) (files[f] = files[f] || []).push(t); else rest.push(t); });
    askApi(rest);
    Object.keys(files).forEach(f => learnGet_(f).then(w => { const ids = files[f], have = ids.filter(t => w && w[t]);
      if (have.length) got(have, Object.fromEntries(have.map(t => [t, w[t]]))); askApi(ids.filter(t => !(w && w[t]))); })); });
}
const LEARN_PUBLIC_ = 'data/q/w/index.json', learnPublic_ = () => learnGet_(LEARN_PUBLIC_); /* the one read of the public words' index */
/* WORDS NEVER HEARD ARE ASKED AGAIN, NEVER GIVEN UP (live, 24 Dec: every question path stuck dimmed, no card ever came, once two asks went unanswered):
   a question waits for its words (learnShort_), so a card whose fetch failed is forgotten after a pause and asked again by the next paint. */
const learnHearAgain_ = t => setTimeout(() => { if (!LEARN.unheard.has(t)) return; LEARN.unheard.delete(t); LEARN.again.delete(t); delete LEARN.words[t]; if (typeof paint === 'function') paint(); }, STORE_.retryMs);
/* a card's group, as tools/lib/public-words.js `group` names it: its prefix, then its paper, else its first key. */
const learnPublicGroup_ = x => { if (!x) return ''; const L = libOf_(libAct_(x)); if (!L.prefix) return '';
  return L.prefix + '|' + String(x.paper_id != null && x.paper_id !== '' ? x.paper_id : x[[].concat(L.key || [])[0]]); };
/* ANSWERING (kinds.json question `answer`): the child's words against the stored key, tags and case and spacing aside. because: should.grow */
/* A MARK SCHEME TASK IS READ, NEVER ASKED (kinds.json question answer.side). because: should.grow */
/* A LEAD-IN (js/shared-marking.js markLeadIn_): the words before a question's parts, or a 5-a-day's lead line, ask nothing: no answer box. */
const LEARN_IDS = new WeakMap();
const learnHas_ = x => { const rows = (typeof DATA === 'object' && DATA && (DATA[x.kind + 's'] || DATA[((defOf_(x) || {}).sheet || {}).tab])) || []; if (!Array.isArray(rows)) return () => false;
  let S = LEARN_IDS.get(rows); if (!S) { S = new Set(rows.map(r => r && r.row_id).filter(Boolean)); LEARN_IDS.set(rows, S); } return id => S.has(id); };
const learnAsk_ = x => { if (x && x._stem) return null; /* a shared start asks nothing (owner, 25 Dec) */ const A = (defOf_(x) || {}).answer || null; if (!A || (A.side && x[A.side.detail] === A.side.scheme)) return null;
  return markLeadIn_(x.row_id, x, learnHas_(x)) || !!(x.asks && x.asks.unmarked) ? null : A; }; /* A KEY WITH LOST MATHS MARKS NOTHING (owner, 20 Dec: showing depends only on what is shown): the question shows, "Can not be marked yet"; the server says so (`asks`, js/shared-mark-one.js markAsks_), the key never comes. */
const learnPlain_ = s => markPlain_(s); /* an answer compared as plain words (js/shared-marking.js). because: should.grow */
/* LOST MATHS IS WITHHELD (owner, 6 Dec: AQA 2018 1H drew its column vectors as boxes): words carrying a private-use glyph (U+E000-F8FF, a
   PDF font's bracket or fraction piece no font draws) lost their maths when read from the paper, so the question is not shown at all until it
   is read again. tools/checks/lost-glyphs.js. because: should.true+persons */
const lostGlyphs_ = x => !!x && (((defOf_(x) || {}).answer || {}).lostGlyphs || []).some(f => LOST_GLYPH_.test(String(x[f] == null ? '' : x[f])));
/* A RECORD'S OWN HTML, without what could run: no script, frame or handler. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
/* A LIST OF NUMBERS SAID AS A LIST (owner, 14 Dec: "6 8 11 14 16 18 25 27" read as one number): a table of one row whose every cell is a number
   is written as those numbers, comma-separated, each as it was (no value changed). One rule for every question. */
const NUM_CELL_ = /^\s*-?[\d.,]+\s*$/;
const numList_ = h => String(h == null ? '' : h).replace(/<table\b[^>]*>\s*(?:<tbody>\s*)?<tr>((?:\s*<td\b[^>]*>[^<]*<\/td>)+)\s*<\/tr>\s*(?:<\/tbody>\s*)?<\/table>/gi, (all, row) => {
  const cs = [...row.matchAll(/<td\b[^>]*>([^<]*)<\/td>/gi)].map(m => m[1]); return cs.length > 1 && cs.every(c => NUM_CELL_.test(c)) ? '<p>' + cs.map(c => c.trim()).join(', ') + '</p>' : all; });
/* and a paragraph that is only numbers apart (8 &nbsp; 24 &nbsp; 27): the same list; never a number written in groups (10 000, 1 000 000) */
const NUM_RUN_ = /<p>((?:\s|&nbsp;)*-?\d(?:[\d.,]*\d)?(?:(?:\s|&nbsp;)+-?\d(?:[\d.,]*\d)?){2,}(?:\s|&nbsp;)*)<\/p>/g;
const numRun_ = h => h.replace(NUM_RUN_, (all, run) => { const ns = run.replace(/&nbsp;/g, ' ').trim().split(/\s+/);
  return ns.slice(1).every(n => /^\d{3}$/.test(n)) ? all : '<p>' + ns.join(', ') + '</p>'; });
const learnHtml_ = h => safeHtml_(numRun_(numList_(h)));
/* THE ONE READER OF DONE (owner, 9 Dec: one way to store done, the attempt record; everyone ticks their own): every done, tick and answer
   is an attempt row keyed by its task and occurrence (js/shared-time.js tickKey_; written by done_ alone, js/view.js). Read here only, and
   only the person's own (the payload's `entries.mine`): one person's done is no one else's, on a shared task too. Each is a score out
   of a total (js/shared-marking.js doneScore_: done is full marks, a plain task 1 of 1). No task detail says done. tools/checks/done-one.js. because: should.once+persons */
function doneOf_() {
  const D = (typeof DATA === 'object' && DATA) || {};
  /* THE WIRE'S SHORT FORM (backend doget.gs entrysWire_): [verdict, at] read back as the mark; what was typed comes per task (learnFill_). */
  const sub = D.entries || {}, w = sub.mine || {}, m = {};
  Object.keys(w).forEach(k => { const a = w[k]; m[k] = Array.isArray(a) ? { verdict: a[0], at: a[1] } : a; });
  /* wire 3: { verdict: { key: at in base 36 } }, a time that was no number as [at] */
  Object.keys(sub.by || {}).forEach(v => { const g = sub.by[v] || {}; Object.keys(g).forEach(k => { const t = g[k];
    m[k] = { verdict: v, at: Array.isArray(t) ? t[0] : t === '' ? '' : parseInt(t, LEARN_.idBase) }; }); });
  return { m };
}
/* WHAT IS TYPED INTO A TASK'S ONE PILL, KEPT UNDER THAT OCCURRENCE AND SEEN ONLY BY WHOEVER TYPED IT (owner, 9 Dec: a private log, no
   messaging between people): the person's own entries of the card's key (the payload's `entries.entries`, backend doget.gs, only their
   own rows), with those sent from here and not yet read back (ENTRY_HOLD), each once, newest last. A question's answers are never entries.
   Read here only. tools/checks/pill-entries.js. because: should.once+persons */
const ENTRY_HOLD = {};
/* WHAT WAS TYPED, FETCHED PER TASK WHEN IT IS SHOWN (owner, 12 Dec): sign-in brings only each key's mark (backend doget.gs
   entrysWire_); a shown card asks for its own answer and entries once (tasks.gs mode `entries`, the viewer's own alone), the keys
   of one paint in one call. tools/checks/entries-lazy.js. because: should.now+persons */
const ENTRY_FILL = {}; /* what was asked is the store's (store.js askOnce_, askBatch_) */
function learnFill_(t) {
  if (!t || asking_('entry:' + t) || !((typeof DATA === 'object' && DATA && DATA.entries) || {}).for) return;
  askOnce_('entry:' + t);
  askBatch_('entries', t, keys => asked_(() => api({ action: 'task', mode: 'entries', keys })).then(r => { const got = (r && (r.tasks || r.items)) || {};
      keys.forEach(k => { const g = got[k]; if (!g) { ENTRY_FILL[k] = ENTRY_FILL[k] || []; return; } /* none sent back (a guest, a key it does not keep): asked, so never asked again this visit, or every paint asks and paints again for ever (23 Dec, 5,000 changes in 3 s after a guest's answer). tools/checks/card-marked.js */ ENTRY_FILL[k] = g.entries || [];
        const tr = LEARN.tried[k]; if (tr && tr.lazy && g.answer) { const G = givenInks_(g.answer);
          Object.assign(tr, { typed: G.typed, ink: G.inks[0] || '', given: g.answer }, g.feedback ? { feedback: g.feedback } : {}); } if (tr) delete tr.lazy; });
      paint(); }, () => keys.forEach(k => askDone_('entry:' + k))));
}
const entryKeyOf_ = x => learnKeyOf_(x) || ''; /* a task's key (a Docket line's, chess's), and a question's: its earlier answers are its attempts (owner, 13 Dec tag rule; backend doget.gs entryKey_) */
function entriesOf_(x) {
  const k = x && entryKeyOf_(x); if (!k) return [];
  const seen = new Set();
  return [].concat(ENTRY_FILL[k] || [], ENTRY_HOLD[k] || [])
    .filter(e => { const id = [e.at, e.words].join('\u0001'); if (!e || !e.words || seen.has(id)) return false; seen.add(id); return true; })
    .sort((p, q) => (+p.at || 0) - (+q.at || 0));
}
/* WHAT THE PERSON ANSWERED BEFORE (learn, true-now): their own kept answers stand as answered on their cards, each once a visit, right or
   wrong, it stays answered: nothing is asked again. because: should.grow, true-now */
LEARN.seeded = new Set();
function learnSeed_() {
  const { m } = doneOf_();
  Object.keys(m).forEach(t => { const r = m[t] || {}, v = r.verdict;
    if (LEARN.seeded.has(t)) return; LEARN.seeded.add(t); if (LEARN.tried[t]) return;
    if (v === 'back' || v === 'forgot' || v === 'said') return; /* taken back, an older forget row, or a note: nothing stands said. because: persons */
    const given = String(r.answer || ''), G = givenInks_(given), ink = G.inks[0] || '';
    LEARN.tried[t] = Object.assign({ lazy: !given, typed: G.typed, ink, given, ok: v === 'right' ? true : v === 'wrong' ? false : null, v, at: +r.at || 0 }, doneScore_(v) || {}); }); /* its score: got of of (done is full marks) */
}
/* A SHARED TASK'S ROWS CAME: its done is still the person's own; the one reader again. */
const sharedSeed_ = () => learnSeed_();
/* STROKES IN HAND, per card: lists of points in 0..1000 across the surface. because: persons (a person makes marks with a fingertip) */
LEARN.strokes = {};
const learnLine_ = s => s.map(p => p.join(',')).join(' ');
/* THE STROKES AS SENT: `x,y x,y;x,y …` in 0..1000, as short as one answer needs (settings `limits.cellMax`). because: persons */
const learnInk_ = t => (LEARN.strokes[t] || []).map(learnLine_).join(';').slice(0, SHARED_SETTINGS.limits.cellMax);
const learnForm_ = x => (learnAsk_(x) || {}).form || {};
/* THE DRAWING PAD ONLY WHERE THE ANSWER IS DRAWN: the server says a drawn key is there (`asks.pad`, js/shared-mark-one.js markAsks_); the key never comes. because: should.grow */
const learnDrawKey_ = x => !!(x && x.asks && x.asks.pad);
/* THE ANSWER IS DRAWN (kinds.json question answer.form.pad): its figure the drawing space. There the Draw tool's pad, a copy of the figure, is
   a drawing space too, sent and marked as the figure's is (owner, 26 Dec, owner.json "Drawing answers"); on any other card it is scratch. */
/* DRAW ONLY WHERE THERE IS SOMETHING TO DRAW ON (owner, Questions 8 and Diagrams 3; audit walk W5, 29 Dec: a DVSA multiple choice and plain
   algebra offered Draw): a question answered by drawing, or one with a figure, grid or graph of its own, its stem's or one its key makes. The
   card's Draw tag asks this (settings.json oneSchema actions `when`). tools/checks/draw-where.js */
function learnDrawable_(x) { return !!(x && (learnPadIs_(x) || learnFigOf_(x) || /<svg|<img/i.test(String(x.html || '')) || LEARN_STEM_FIG_.has(x.row_id))); } /* a function, so the action's `when` finds it on globalThis (view.js may) */
const learnPadIs_ = x => { const P = learnForm_(x).pad || {}; return !!learnDrawKey_(x) || (P.is || []).indexOf(String(x[P.detail] || '')) !== -1; };
const LEARN_SCRATCH_ = 'scratch:';
/* ONE PART SHOWN ONCE (form): markup `h` adds nothing to `before` (the parts already drawn) when it holds pictures (an <img>'s source, an
   <svg> as written) and every one is there already, or holds only words and every block of them (a paragraph, a cell) is there already. because: site.form */
const partMarks_ = h => { const s = String(h || ''), pics = (s.match(/<img\b[^>]*>/gi) || []).concat(s.match(SVG_ALL_) || []).map(m => /^<img/i.test(m) ? ((m.match(/\bsrc\s*=\s*["']?([^"'\s>]*)/i) || [])[1] || m) : m.replace(/\s+/g, ' '));
  const words = s.replace(SVG_ALL_, ' ').split(/<\/?(?:p|div|li|tr|td|th|h[1-6]|br)\b[^>]*>/i).map(b => b.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { pics, words }; };
const partSeen_ = (h, before) => { const a = partMarks_(h), b = partMarks_([].concat(before).join(' '));
  return a.pics.length ? a.pics.every(p => b.pics.indexOf(p) !== -1) : a.words.every(w => b.words.indexOf(w) !== -1); };
/* THE GRID A DRAWING SNAPS TO (owner, 24 Dec: you draw with a finger; it snaps to the grid when you lift it): the figure's own ruled grid where
   the drawn key is wholly on its points (js/mark-draw.js padSnapGrid_), else none and the ink stays as drawn. Worked out once per figure and key. */
LEARN.snaps = {};
const LEARN_SNAP_OF_ = new Map();
/* AN @family QUESTION WITH NO FIGURE is answered on a grid worked out from its answer's coordinates (js/mark-draw.js padFigOf_; owner, 24 Dec);
   an exam question keeps its own figure. The marker works the same grid out by itself, so what is drawn on is what is marked. */
const learnFigOf_ = x => { const F = learnForm_(x); return (F.figure && x[F.figure]) || (x.asks || {}).fig || (F.drawn && x[F.drawn] && typeof padFigOf_ === 'function' ? padFigOf_(x[F.drawn]) : '') || sketchAxes_(x.html); };
const learnSnapOf_ = x => { if ((x.asks || {}).snap) return x.asks.snap; /* the server's, worked out from the key (js/shared-mark-one.js markAsks_) */ const F = learnForm_(x), svg = learnFigOf_(x), key = F.drawn && x[F.drawn]; if (!svg || !key || typeof padSnapGrid_ !== 'function') return null;
  const k = key + '\u0000' + svg; if (!LEARN_SNAP_OF_.has(k)) LEARN_SNAP_OF_.set(k, padSnapGrid_(svg, key)); return LEARN_SNAP_OF_.get(k); };
function learnPad_(x, t, done) {
  const F = learnForm_(x), own = F.figure && x[F.figure], made = own ? '' : learnFigOf_(x);
  const fig = own && !partSeen_(x[F.figure], ((F.parts || {}).before || []).filter(f => f !== F.figure).map(f => x[f])) ? pill_('under', { html: learnHtml_(x[F.figure]) }) : made ? pill_('under', { html: learnHtml_(made) }) : '';
  const lines = (done != null ? String(done).split(';').filter(Boolean).map(s => s.split(' ').map(p => p.split(',').map(Number))) : LEARN.strokes[t] || [])
    .map(s => pill_('stroke', { attrs: { points: learnLine_(s) } }));
  const geo = typeof padSnapGrid_ === 'function'; if (!geo) lazyJs_(); /* the drawing's geometry (js/mark-draw.js) is not in the first screen's bundle: asked for now, painted again once in */
  const snap = done == null && fig && geo ? learnSnapOf_(x) : null; if (snap) LEARN.snaps[t] = snap; /* the grid the strokes snap to when the finger lifts, derived from the answer (js/mark-draw.js padSnapGrid_) */
  const vb = fig && done == null && (typeof rulerToScale_ !== 'function' || rulerToScale_(own ? x[F.figure] : made, ...Object.values(x).filter(v => typeof v === 'string'))) ? learnVb_(own ? x[F.figure] : made) : null, R = vb && geo && LEARN.rulers[t]; /* no ruler on a figure not drawn to scale (owner, 25 Dec; mark-draw.js rulerToScale_) */
  return pill_(fig ? 'draw-on' : 'draw', { join: '', html: [fig, pill_('pad', { label: { w: 'drawing-space' }, data: { k: done != null ? null : t, snap: snap ? '1' : null, sends: done == null && String(t).indexOf(LEARN_SCRATCH_) === 0 && learnPadIs_(x) ? '1' : null }, join: '', html: lines }), R ? learnRuler_(t, vb, R, rulerScale_(own ? x[F.figure] : made)) : ''] }) /* the drawing space over the figure. because: should.grow (a person answers by drawing) */
    + (vb ? pill_('row', { html: pill_('choice', { data: { ruler: t }, on: !!R, text: { w: 'ruler' } }) }) : ''); /* the ruler-protractor's tag, on a drawing over a figure: a part of the drawing surface, worked by its own touch as the pen is */
}
/* THE RULER-PROTRACTOR (owner, 25 Dec, owner.json "Diagrams and drawing": one tool, a ruler with a protractor on it, opened by a tag on the
   drawing): laid over the figure in the figure's own units (its viewBox), so its centimetres are the paper's (js/mark-draw.js rulerRead_):
   its edge from zero `a` to `b`, marked each centimetre and numbered, a half protractor at its zero marked each ten degrees, and an arm to
   `c`; the length a to b and the angle b a c said above its body; the protractor on the edge's other side from its numbers, so neither covers the other; its centimetres the figure's own scale (rulerScale_). A finger drags its zero, its end or its arm's end; on its body it moves
   whole. The reading is typed as the answer, marked within the scheme's tolerance as any number. */
LEARN.rulers = {};
const learnVb_ = svg => { const m = /viewBox\s*=\s*["']([^"']+)["']/i.exec(String(svg || '')), v = m ? m[1].trim().split(/[\s,]+/).map(Number) : []; return v.length === 4 && v.every(isFinite) && v[2] > 0 && v[3] > 0 ? v : null; };
/* its sizes as shares of the figure's shorter side; `line` the site's 1.5 px, kept at any zoom */
const LEARN_RULER_ = { at: [0.15, 0.75], long: 0.6, arm: 0.45, armTurn: Math.PI / 3, edge: 0.06, tick: 0.5, tickLong: 0.9, degStep: 10, grip: 0.035, font: 0.035, readFont: 1.4, readAt: 1.8, ring: 32, cmDigits: 1, degDigits: 0, line: 1.5 };
const learnRulerNew_ = vb => { const Q = LEARN_RULER_, W = Math.min(vb[2], vb[3]), a = [vb[0] + vb[2] * Q.at[0], vb[1] + vb[3] * Q.at[1]];
  return { a, b: [a[0] + vb[2] * Q.long, a[1]], c: [a[0] + W * Q.arm * Math.cos(Q.armTurn), a[1] + W * Q.arm * Math.sin(Q.armTurn)] }; };
function learnRuler_(t, vb, R, cm) {
  const Q = LEARN_RULER_, W = Math.min(vb[2], vb[3]), h = W * Q.edge, pt = cm > 0 ? cm : RULER_.ptPerCm, rd = v => Math.round(v * 100) / 100, P = (x, y) => rd(x) + ',' + rd(y);
  const L = Math.hypot(R.b[0] - R.a[0], R.b[1] - R.a[1]) || 1, u = [(R.b[0] - R.a[0]) / L, (R.b[1] - R.a[1]) / L], n = [u[1], -u[0]], at = (s, k) => [R.a[0] + u[0] * s + n[0] * k, R.a[1] + u[1] * s + n[1] * k];
  const ink = grip => ({ 'stroke-width': Q.line, 'vector-effect': 'non-scaling-stroke', 'pointer-events': grip ? 'all' : null }), line = (pts, grip) => pill_('stroke', { attrs: Object.assign({ points: pts.map(p => P(p[0], p[1])).join(' ') }, ink(grip)), data: { grip: grip || null } }), o = [];
  o.push(line([at(0, 0), at(L, 0), at(L, h), at(0, h), at(0, 0)], 'body')); /* the ruler's edge, its body */
  for (let k = 0; k * pt / 2 <= L; k++) { const big = k % 2 === 0, q = at(k * pt / 2, 0); o.push(line([q, at(k * pt / 2, h * (big ? Q.tickLong : Q.tick))]));
    if (big) { const tq = at(k * pt / 2, h * Q.tickLong); o.push(pill_('svg-text', { attrs: { x: rd(tq[0]), y: rd(tq[1]), 'font-size': rd(W * Q.font), 'text-anchor': 'middle', fill: 'currentColor', stroke: 'none' }, text: String(k / 2) })); } }
  const r0 = h * 2, th0 = Math.atan2(u[1], u[0]); o.push(line(Array.from({ length: Q.ring + 1 }, (_, i) => { const a = th0 + Math.PI * i / Q.ring; return [R.a[0] + r0 * Math.cos(a), R.a[1] + r0 * Math.sin(a)]; }))); /* the half protractor */
  for (let g = 0; g <= RULER_.half; g += Q.degStep) { const a = th0 + g * Math.PI / RULER_.half, k = (g % 90 ? Q.tick : Q.tickLong) * h / r0; o.push(line([[R.a[0] + r0 * Math.cos(a), R.a[1] + r0 * Math.sin(a)], [R.a[0] + r0 * (1 - k) * Math.cos(a), R.a[1] + r0 * (1 - k) * Math.sin(a)]])); }
  o.push(line([R.a, R.c], 'c'));
  const g = W * Q.grip; Object.keys(R).forEach(k => { const p = R[k]; o.push(pill_('rect', { attrs: Object.assign({ x: rd(p[0] - g), y: rd(p[1] - g), width: rd(2 * g), height: rd(2 * g), rx: rd(g) }, ink(k)), data: { grip: k } })); });
  const m = rulerRead_(R.a, R.b, R.c, pt), nf = (v, unit, dg) => new Intl.NumberFormat(locale_(), { style: 'unit', unit, maximumFractionDigits: dg, minimumFractionDigits: dg }).format(v);
  const tq = at(0, h * Q.readAt); o.push(pill_('svg-text', { attrs: { x: rd(tq[0]), y: rd(tq[1]), 'font-size': rd(W * Q.font * Q.readFont), fill: 'currentColor', stroke: 'none' }, text: nf(m.cm, 'centimeter', Q.cmDigits) + ' \u00b7 ' + nf(m.deg, 'degree', Q.degDigits) }));
  return pill_('fig', { attrs: { class: 'ans-ruler', viewBox: vb.join(' '), preserveAspectRatio: 'none', width: '100%', height: '100%', 'pointer-events': 'none', 'touch-action': 'none' }, data: { ruler: t, cm: rd(pt) }, join: '', html: o });
}
/* ITS TAG: a tap lays the ruler over the figure, or takes it away */
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('button[data-ruler]'); if (!el) return; const t = el.dataset.ruler; if (LEARN.rulers[t]) delete LEARN.rulers[t]; else { const pad = document.querySelector('.ans-pad[data-k="' + CSS.escape(t) + '"]'), fig = pad && pad.parentNode.querySelector('.ans-fig svg'); const vb = fig && learnVb_(fig.outerHTML); if (vb) LEARN.rulers[t] = learnRulerNew_(vb); } paint(); });
/* A FINGER ON THE RULER: its grip held, each move its new place in the figure's units; the ruler drawn again in place, nothing else repainted. */
let learnRulerHold_ = null;
const learnRulerAt_ = (svg, e) => { const M = svg.getScreenCTM(); if (!M) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(M.inverse()); return [p.x, p.y]; };
document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.ans-ruler [data-grip]'); if (!el) return; const svg = el.closest('.ans-ruler'), t = svg.dataset.ruler, R = LEARN.rulers[t], p = R && learnRulerAt_(svg, e); if (!p) return;
  e.preventDefault(); e.stopPropagation(); learnRulerHold_ = { svg, t, grip: el.dataset.grip, p, id: e.pointerId }; try { svg.setPointerCapture(e.pointerId); } catch (_) { /* none */ } }, true);
document.addEventListener('pointermove', e => { const H = learnRulerHold_; if (!H || e.pointerId !== H.id) return; e.preventDefault(); const p = learnRulerAt_(H.svg, e), R = LEARN.rulers[H.t]; if (!p || !R) return;
  const dx = p[0] - H.p[0], dy = p[1] - H.p[1]; H.p = p; (H.grip === 'body' || H.grip === 'a' ? Object.keys(R) : [H.grip]).forEach(k => { R[k] = [R[k][0] + dx, R[k][1] + dy]; }); /* its zero or body moves it whole; its end or arm's end turns and stretches that side */
  const vb = learnVb_(H.svg.outerHTML), tmp = document.createElement('template'); tmp.innerHTML = learnRuler_(H.t, vb, R, Number(H.svg.dataset.cm)); H.svg.innerHTML = tmp.content.firstChild.innerHTML; }, { passive: false });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, e => { if (learnRulerHold_ && e.pointerId === learnRulerHold_.id) learnRulerHold_ = null; }));
/* A HABIT IS ASKED, NOT TICKED (owner, 1 Dec: one mould; the person states a fact): a repeating task occurrence in hand (the last begun of its rrule,
   else its every-N-parts occurrence, every_) is the question did-you (words.json), answered in the same
   area as a question and kept by learnKeep_ as the own fact of the person; the site stores nothing of its own. Its key is the record and the occurrence. because: persons+should.private */
function learnHabit_(x) {
  const K = defOf_(x) || {}, id = x[[].concat((K.sheet || {}).id || 'id')[0]] || x.id || x.title;
  if (!id || learnAsk_(x)) return null;
  const now = localMinIso_().replace(' ', 'T');
  /* PAST ITS END IT STAYS AND IS STILL ASKED (owner, 9 Dec: nothing drops out by time; was Mark 2, point 7). */
  /* ITS OCCURRENCE'S KEY, the one rule (js/shared-time.js tickKey_), the plain-text address's do=done keys by too. because: should.once */
  /* ITS KEY AS IT ALWAYS WAS (owner, 9 Dec: all tasks are equal, no tick lost): a task read from one's own list keys as `habit:docket:` (its `keyKind`). */
  const t = tickKey_(x, x.keyKind || x.kind, id, now, triedKeys_(), tickListed_(x));
  return t ? { t, q: { w: 'did-you', vars: { what: String(x.title || x.name || '') } } } : null; /* because: persons (a person does some tasks again and again) */
}
/* A CARD'S ANSWER KEY: a question's wire id, else its habit occurrence's. because: word:derive (least work: a copy is work that helps nobody) */
const learnKeyOf_ = x => learnWire_(x) || (learnHabit_(x) || {}).t || (x.key || (x.id != null ? x.kind + ':' + x.id : '')); /* any other task, a task like every one: its kind and id (a card's own `key`, js/cards-render.js, when it says one) */
/* A NUMBER ANSWER IS TYPED ON THE NUMBER KEYS (owner, 4 Dec): a question whose key is a number opens the phone's decimal keypad. No sign
   pills and no clear pill (owner, 5 Dec): the learner's own keyboard types and clears. because: should.now (fewest steps) */
function learnKeypad_(x) {
  return { attrs: learnAsk_(x) && x.asks && x.asks.keypad ? { inputmode: x.asks.keypad } : {} }; /* the server says the key is a number (js/shared-mark-one.js markAsks_); the key never comes */
}
/* THE ANSWER PART OF A CARD, ONE MOULD FOR EVERY QUESTION (owner, 1 Dec): a typing box and a drawing surface, then what was given and whether it holds. because: should.grow */
function learnAnswerPart_(x) {
  if (tickListed_(x)) return ''; /* A LIST'S TASK IS SAID, NOT ANSWERED (owner, 3 Dec): its circle (tickListPart_) is the person's I did it; no typing box, no drawing surface. because: persons */
  const act = taskAct_(x), A = act === 'answer' && learnAsk_(x), H = act === 'tick' && learnHabit_(x), t = H ? H.t : learnWire_(x); /* the core task's action, worked out. because: should.once */
  if ((!A && !H) || !t) return '';
  if ((LEARN.tried[t] || {}).lazy || (entryKeyOf_(x) && (!learnAsk_(x) || LEARN.tried[t]))) learnFill_(t); /* a question asks only once it has been tried: one untried has no attempts to fetch */ /* its own typed answer and entries, now it is shown */
  const aid = A ? learnKeypad_(x) : { attrs: {} };
  const box = long => pill_('line', { html: pill_(long ? 'long-box' : 'box', { attrs: aid.attrs, data: { k: t }, label: { w: 'write' }, hint: { w: 'write' } }) /* ONE WORD FOR THE ONE WRITABLE TAG (owner, 13 Dec) */ }),
    given = tr => [tr.typed ? pill_('line', { text: tr.typed }) : '', tr.ink ? learnPad_(x, t, tr.ink) : '']; /* the pills. because: site.form */
  if (H) { const tr = LEARN.tried[t]; /* because: persons (a person does some tasks again and again) */
    return pill_('answer', { join: '', html: [pill_('line', { text: H.q })].concat(!tr ? [box(false), learnPad_(x, t)] : given(tr)) }); }
  /* ANSWERABLE ONLY WHOLE: a record whose words (`lib_has`: its text, its figure) are not all in hand is not yet asked. because: word:shows (something false shown makes a person know less) */
  if (learnShown_(x).some(f => x[f] == null || x[f] === '')) return ''; /* what marks it stays on the server (owner, 24 Dec) */
  const tr = LEARN.tried[t];
  const pad = learnPadIs_(x); /* the drawing surface only where the answer is drawn (kinds.json question answer.form.pad). because: should.now */
  if (!tr) return pill_('answer', { join: '', attrs: pad ? { style: '--w: 100%' } : {}, html: [pad ? learnPad_(x, t) : '', box(true) /* ONE ANSWER LENGTH (owner, 4 Dec): every answer the one typed pill, growing by whole lines. because: site.form */] }); /* the figure drawn on first, as the paper has it (form) */
  const S = learnScore_(x, tr);
  /* MARKING SHOWS ONLY THE SCORE (owner, 7 Dec): what was given and the got pill; never the key or how it is marked (that is the mark scheme task, learnScheme_). because: should.grow */
  return pill_('answer', { join: '', attrs: pad ? { style: '--w: 100%' } : {}, html: [pad ? learnPad_(x, t) : '', box(true)].concat(S.wait || (typeof cardScore_ === 'function' && cardScore_(x).got) ? [] /* WHILE THE SERVER MARKS IT NO WORDS (owner, 25 Dec: nothing else appears when marked but the marks tag changing; the card waits dimmed, shell.js cardScore_ `wait`) */ /* ONE MARK A CARD (owner, 20 Dec: "0 of 2" said twice): the score its top row says (shell.js cardScore_) is not said again here; only what no number says (can not be marked yet) */ : pill_('row', { data: { toggles: true }, html: [taskPill_(x, t, { on: S.full, text: S.say })] })) }); /* AFTER ENTER THE TAG IS EMPTY AGAIN (owner, 13 Dec): what was written is an attempt (entries), the mark says the score */
}
/* THE MARKS GOT, IN THE ENTRY PILL (owner, 4 Dec): "2 of 3", the pill filled as far as they got, all of it when every mark is got; a
   question without marks says right or wrong, filled; one no code can mark says so. because: site.form+owner */
/* MARKED ON THE SERVER (owner, 24 Dec, data/settings/owner.json: "the phone sends the answer and gets back the mark"): each answer given is
   asked of the backend's `mark` door (backend/post-marks.gs, the one marker js/shared-mark-one.js markOne_), a turn's answers in one call,
   and its mark kept here for the visit: { ok, got, of }. Until it comes, the card's mark stays as it was, dimmed (`wait`); with no signal the
   one offline tag stands and the ask is made again when it is back (store.js backOnline_). The phone never marks. tools/checks/server-marks.js */
const LEARN_MARKS = {};
/* WHAT THE SERVER IS TOLD OF THE ROW: its own public details (marks, answer type, paper side), short values only; its words it has. */
const learnRowOf_ = x => { const o = {}, drop = markKeyParts_(learnAsk_(x)).concat('asks');
  Object.keys(x || {}).forEach(f => { const v = x[f]; if (drop.indexOf(f) === -1 && (v == null || typeof v !== 'object') && String(v).length <= LEARN_.rowCell) o[f] = v; }); return o; };
/* THE SAME QUESTION'S EARLIER PARTS, AS LAST ANSWERED (owner, 25 Dec: follow-through): { a: '14', bi: '3/4' } from this person's latest answer to
   each part before this one (ids that differ only in the part), sent with the answer so the server marks ft on their own earlier answer. */
function learnEarlier_(x, t) {
  const p = String(x && x.part || '').toLowerCase(); if (!p || !t || t.slice(-p.length).toLowerCase() !== p) return null;
  const base = t.slice(0, -p.length), o = {};
  Object.keys(LEARN.tried || {}).forEach(k => { if (k.length <= base.length || k.indexOf(base) !== 0) return; const q = k.slice(base.length).toLowerCase();
    if (!MARK_PART_LABEL_.test(q) || q >= p) return;
    const tr = LEARN.tried[k], w = tr && String(tr.typed != null && tr.typed !== '' ? tr.typed : tr.given == null ? '' : tr.given).split('\n')[0].trim(); if (w) o[q] = w; });
  return Object.keys(o).length ? o : null;
}
const LEARN_MARK_AGAIN_ = { n: {} }; /* a question the library copy has not reached yet, asked again (settings.json storeLimits) */
function learnMark_(x, given, verdict) {
  const t = learnWire_(x), v = markVerdict_(verdict), E = learnEarlier_(x, t), e = E ? '\u0001' + JSON.stringify(E) : '', g = v + '\u0001' + String(given == null ? '' : given) + e, have = LEARN_MARKS[t] || {}; /* by verdict and answer, as the server keys it */
  if (Object.prototype.hasOwnProperty.call(have, g)) return have[g];
  /* a question whose words name no key (lib_has) or say none can mark it (asks.unmarked) is not asked: can not be marked yet */
  const A = learnAsk_(x); if (A && (String(x.lib_has || '').split(/\s+/).indexOf(A.key) === -1 || (x.asks || {}).unmarked)) return { ok: null };
  if (!t || (typeof offlineNow_ === 'function' && offlineNow_()) || !askOnce_('mark:' + t + '\u0001' + g)) return undefined;
  askBatch_('marks', [t, String(given == null ? '' : given), v, learnRowOf_(x), libAct_(x), E], all => { const per = SHARED_SETTINGS.storeLimits.libPerCall; /* every answer of the turn, a call per libPerCall */
    for (let i = 0; i < all.length; i += per) { const list = all.slice(i, i + per);
    api({ action: 'task', door: 'mark', what: list[0][4], tasks: list.map(([id, answer, vd, row, , ea]) => Object.assign({ id, answer, verdict: vd, row }, ea ? { earlier: ea } : {})) }, true).then(d => {
      const m = d && d.success !== false && d.marks, pend = (d && d.pending) || [];
      /* NOT COPIED YET (live 25 Dec: right after a deploy a changed question read "Can not be marked yet" for minutes): an id the server's
         library copy does not hold yet (`pending`, backend/post-marks.gs) is asked again a little later, the card waiting dimmed meanwhile,
         up to storeLimits.markAgainTries times, never said unmarkable while it may still come. */
      list.forEach(([id, answer, vd, , , ea]) => { const a = vd + '\u0001' + answer + (ea ? '\u0001' + JSON.stringify(ea) : ''), ak = 'mark:' + id + '\u0001' + a, r = m && m[id] && m[id][a];
        if (!r && m && pend.indexOf(id) !== -1 && (LEARN_MARK_AGAIN_.n[ak] = (LEARN_MARK_AGAIN_.n[ak] || 0) + 1) <= SHARED_SETTINGS.storeLimits.markAgainTries) { setTimeout(() => { askDone_(ak); paint(); }, SHARED_SETTINGS.storeLimits.markAgainMs); return; }
        askDone_(ak);
        if (r) (LEARN_MARKS[id] = LEARN_MARKS[id] || {})[a] = r; else if (m) (LEARN_MARKS[id] = LEARN_MARKS[id] || {})[a] = { ok: null }; });
      if (m && triedKeys_().length) TRIED_V_++; /* a mark of an answer given moves the answers' version (what Find counts of one's own marks), never the records */
      if (!m) STORE.said = { w: 'no-connection-retry' }; /* no answer back: the offline tag, and the ask again once back */
      paint(); }, () => { /* A CALL THAT FAILED OUTRIGHT (pt-BR walk, 25 Dec: -5 got no reply at all): its answers are asked again, never left waiting forever */
      list.forEach(([id, answer, vd, , , ea]) => askDone_('mark:' + id + '\u0001' + vd + '\u0001' + answer + (ea ? '\u0001' + JSON.stringify(ea) : ''))); STORE.said = { w: 'no-connection-retry' }; paint(); }); }
  }, Infinity);
  return undefined;
}
/* THE MARKS GOT OF THE PAPER'S, from the server's mark; while it comes, the stored verdict's (all or none). */
const learnGot_ = (x, tr, ok) => { const m = tr.given ? learnMark_(x, tr.given, learnVerdict_(tr)) : undefined, of = Number(x.marks) || 0;
  if (m && m.of != null) return { got: m.got, of: m.of }; if (ok == null || !of) return null; return { got: ok ? of : 0, of }; };
const learnVerdict_ = tr => (tr.ok == null ? 'sent' : tr.ok ? 'right' : 'wrong');
/* FILLED AND TICKED ONLY WHEN RIGHT (owner, 4 Dec: 0 of 3 showed filled with a tick): every mark got, or right where there are no marks. because: should.true */
/* HOW MUCH OF A TASK IS DONE (owner, 5 Dec), 0 to 1, for every screen: a question's marks got over its marks, else its stored verdict
   (doneShare_), else a tick or reading just said (1); nothing tried is 0. because: should.once */
/* A ROW SAID DONE IS DONE (owner, 13 Dec: ended and cancelled past lessons showed undone): its own `done: true`, or a status that ended it,
   reads as done the same way a tick does; one rule for every row. tools/checks/done-row.js */
const ROW_ENDED_ = /^(done|ended|cancelled|canceled|complete|completed)$/i;
const rowDone_ = x => !!(x && (x.done === true || /^true$/i.test(String(x.done == null ? '' : x.done)) || ROW_ENDED_.test(String(x.status == null ? '' : x.status).trim())));
/* AN ANSWER'S VERDICT TODAY (owner, 14 Dec): what was stored, marked again by the server's marker as it is now (learnMark_); one rule for the
   card, the pill and how much is done. While the mark comes, the verdict stored (a fresh answer: the one it replaced). */
const learnOk_ = (x, tr) => { const m = tr.given ? learnMark_(x, tr.given, learnVerdict_(tr)) : undefined; return m ? m.ok : tr.ok === undefined ? null : tr.ok; };
const learnWait_ = (x, tr) => !!(tr && tr.given && learnMark_(x, tr.given, learnVerdict_(tr)) === undefined);
/* ONE SCORE OF AN ANSWER: today's verdict (learnOk_), the marks got of the paper's (learnGot_), full when every mark is got (or right where
   there are no marks), the words the answer pill says, and `wait` while the server's mark is coming (the score is the answer's it replaced). */
const learnScore_ = (x, tr) => { if (learnWait_(x, tr) && tr.was) return Object.assign({}, learnScore_(x, tr.was), { wait: true });
  const ok = learnOk_(x, tr), G = learnGot_(x, tr, ok);
  return { ok, G, wait: learnWait_(x, tr), full: G ? G.got >= G.of && G.of > 0 : ok === true, say: G ? { w: 'got-of', vars: G } : ok == null ? { w: 'cant-mark-yet' } : { status: ok ? 'right' : 'wrong' } }; };
const learnDone_ = (x, t) => { if (rowDone_(x)) return 1; return learnDoneOf_(x, LEARN.tried[t]); };
/* HOW MUCH OF ONE ANSWER IS DONE (learnDone_'s, and the card's for the answer a fresh one replaced while the server marks it, shell.js cardScore_). */
const learnDoneOf_ = (x, tr) => { if (rowDone_(x)) return 1; if (!tr) return 0; const ask = learnAsk_(x), S = ask ? learnScore_(x, tr) : { ok: tr.ok, G: null }, ok = S.ok, G = S.G;
  return G && G.of > 0 ? Math.min(1, G.got / G.of) : tr.v != null && !ask ? doneShare_(tr.v) : ok === false ? 0 : ask && ok == null ? 0 : 1; };
/* WHAT THE PRESS GAVE: the typed words and the strokes; its mark is asked of the server (learnMark_), kept as sent until the server marks it. because: should.grow */
function learnGiven_(el, x) {
  const t = el.dataset.k, box = document.querySelector('.ans-box[data-k="' + CSS.escape(t) + '"]'), typed = box ? String(box.value).trim() : '', fig = learnInk_(t), pad = learnPadIs_(x) ? learnInk_(LEARN_SCRATCH_ + t) : '', ink = fig || pad; /* the figure's strokes, then the Draw pad's on a drawn answer: one line each (js/shared-marking.js givenInks_) */
  /* ENTER ON AN EMPTY BOX IS AN ATTEMPT SCORING 0 (owner, 25 Dec, owner.json PR #2944): kept as answered, nothing given, wrong */
  if (!typed && !ink) return { typed: '', ink: '', given: '', ok: false, was: LEARN.tried[t] ? Object.assign({}, LEARN.tried[t], { was: null }) : null };
  const given = [typed, fig, pad].filter(Boolean).join('\n'); /* typed and drawn answer together. because: should.grow */
  learnMark_(x, given, 'sent'); /* asked now, so the mark is on its way as the screen shows the answer */
  return { typed, ink, given, ok: null, was: LEARN.tried[t] ? Object.assign({}, LEARN.tried[t], { was: null }) : null };
}
/* A FINGERTIP OR PEN ON THE SURFACE: each press a stroke, drawn as it goes, kept across repaints. because: word:covers */
let learnPen_ = null;
/* A TYPED-IN PLACE GROWS WITH ITS TEXT (owner, 4 Dec): taller as its lines grow, its pill ends kept; where the browser knows CSS field-sizing it does this itself. because: site.form */
document.addEventListener('input', e => { const t = e.target; if (!t || t.tagName !== 'TEXTAREA' || (window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'))) return; pillGrow_(t); });
document.addEventListener('pointerdown', e => { const pad = e.target.closest && e.target.closest('.ans-pad[data-k]'); if (!pad) return;
  e.preventDefault(); const t = pad.dataset.k, s = []; (LEARN.strokes[t] = LEARN.strokes[t] || []).push(s);
  const line = pillStroke_(pad);
  learnPen_ = { pad, s, line, id: e.pointerId }; try { pad.setPointerCapture(e.pointerId); } catch (_) { /* none */ } learnPenAt_(e); });
const learnPenAt_ = e => { const P = learnPen_; if (!P || e.pointerId !== P.id) return; const r = P.pad.getBoundingClientRect(); if (!r.width || !r.height) return;
  P.s.push([Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * 1000)]); /* each pen point kept in thousandths of the pad. because: should.grow (a person answers by drawing) */
  P.line.setAttribute('points', learnLine_(P.s)); };
document.addEventListener('pointermove', e => { if (learnPen_) { e.preventDefault(); learnPenAt_(e); } }, { passive: false });
/* A DOUBLE TAP TAKES BACK THE LAST LINE (owner, 26 Dec), on every surface alike (js/mark-draw.js padTapUndo_): the two taps draw nothing, the
   surface is drawn again from what is kept, and the answer is sent again. */
LEARN.taps = {};
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { if (learnPen_ && e.pointerId === learnPen_.id) { const P = learnPen_, t = P.pad.dataset.k; learnPen_ = null;
  const all = LEARN.strokes[t] || [], U = typeof padTapUndo_ === 'function' ? padTapUndo_(all, P.s, LEARN.taps[t], Date.now(), LEARN_INK_REST_MS) : { all, tap: null };
  if (U.undone) { LEARN.strokes[t] = U.all; LEARN.taps[t] = null; [].slice.call(P.pad.querySelectorAll('polyline')).forEach(l => l.remove()); U.all.forEach(s => pillStroke_(P.pad).setAttribute('points', learnLine_(s))); learnInkSoon_(t, P.pad); return; }
  const had = all.filter(s => s !== P.s); learnSnapLift_(P, t); if (U.tap) U.tap.made = (LEARN.strokes[t] || []).filter(s => had.indexOf(s) === -1); LEARN.taps[t] = U.tap; learnInkSoon_(t, P.pad); } }));
/* THE STROKE LIFTED, SNAPPED (js/mark-draw.js padSnap_): on a pad that snaps, the stroke just ended becomes its exact lines on the grid's points
   (a tap a cross; a cross already there adds nothing), drawn in its place; the strokes kept are the snapped ones, so what is sent is what shows. */
/* ELSE THE STROKE TIDIED BY WHAT IT MEANS (js/mark-draw.js padTidy_; owner, 25 Dec): nearly straight a line, a closing curve a circle, an even
   bend its arc, a wave a finished sine; the pad's own shape given, so a circle is round as seen. */
function learnSnapLift_(P, t) {
  const S = P.pad.dataset.snap && LEARN.snaps[t], all = LEARN.strokes[t] || [], i = all.indexOf(P.s); if (i < 0) return;
  const r = P.pad.getBoundingClientRect(), tidy = !S && typeof padTidy_ === 'function' && r.width && r.height ? padTidy_(P.s, r.width / r.height) : null;
  if (tidy && tidy.is !== 'free') { all[i] = tidy.pts; P.line.setAttribute('points', learnLine_(tidy.pts)); return; }
  if (!S || typeof padSnap_ !== 'function') return;
  const out = padSnap_(P.s, S, all.filter(s => s !== P.s)); all.splice(i, 1, ...out); P.line.remove();
  out.forEach(s => pillStroke_(P.pad).setAttribute('points', learnLine_(s))); } /* the pen lifted ends the stroke. because: should.grow (a person answers by drawing) */
/* AN ANSWER KEPT ON THE PERSON'S OWN RECORD (`persons`: what is known about a person belongs to them): signed in, one press is one row of
   their entries (the backend's `submitAnswer`, read back by them, those who look after them, those who teach them, and the admins); a guest's answer stays in the page. because: word:shows */
function learnKeep_(t, x, o) {
  const tr = LEARN.tried[t];
  if (!tr) return;
  done_(t, taskCore_(x).name || t, tr.given, tr.ok == null ? 'sent' : tr.ok ? 'right' : 'wrong', o);
}
/* ONE WAY TO COMPLETE ANYTHING (owner.json: every task, chess and videos included, is answered): its one answer pill and Submit, its
   answer the word done (any case; 1 still taken). A wrong answer is kept, tried and not done; the box shows the last answer. */
const TASK_RIGHT_ = v => outcomeOf_(v).verdict === 'right'; /* a done outcome, the whole entry, any case (owner, 9 Dec: done, cancelled late, absent; js/shared-marking.js outcomeOf_); anything else (cancelled too) is kept under it, not done */
const taskOf_ = x => !!x && !x._stem /* a shared start is read, never answered: no box (owner, 26 Dec) */ && !learnAsk_(x) && taskAct_(x) === 'tick' && (typeof cardDoable_ !== 'function' || cardDoable_(x)); /* a tool has no writable tag (owner, 25 Dec) */ /* a `task` kind and a listed task are both 'tick' (view.js taskAct_) */
const tickAnswer_ = (x, t) => { const v = ''; /* THE WRITABLE TAG IS EMPTY (owner, 13 Dec): what was written is an entry, the mark says done ("1 · of 1") */
  return pill_('answer', { attrs: {} /* the pill a tag in the row, its own length (css --ans-w; owner, 14 Dec: every pill hugs what it holds), once growing to its end (owner's mock, 13 Dec) */, html: pill_('line', { html: pill_('box', { attrs: { value: v }, data: { k: t, task: '1' }, label: { w: 'write' }, hint: { w: 'write' } }) /* ONE WORD FOR THE ONE WRITABLE TAG (owner, 13 Dec) */ }) }); };
/* THE DAY OF THE MONTH AS AN ORDINAL (owner, 13 Dec: "14th", "1st", "22nd", not "14"): the `when` type's day part, one rule for cards and the
   Finder alike: the locale's own ordinal class (Intl.PluralRules, type ordinal) picks the site's word (words.json day-ord-*), so another language
   says its own. tools/checks/day-ordinal.js */
const DAY_ORD_ = new Map();
const dayOrd_ = n => { const l = locale_(); let r = DAY_ORD_.get(l); if (!r) DAY_ORD_.set(l, r = new Intl.PluralRules(l, { type: 'ordinal' })); return sayRaw_({ w: 'day-ord-' + r.select(n), vars: { n: String(n) } }); };
/* THE DOCKET'S DETAILS (owner, 4 Dec: it narrows by day part and kind), read from the task itself. because: site.form+persons */
/* a function, not a const: details read by `fn` find it on the page's global object (shell.js detailOwn_), which a const never joins. */
/* A TIMED TASK'S TIME OF DAY (owner, 7 Dec: a lesson showed "Any time"): its own `time`, else its start's, else its first date's (a lesson's
   occurrence carries only its date). because: word:time */
const tickTimeOf_ = x => { const v = HH_MM_RE.test(atOf_(x)) ? atOf_(x) : (w => String(w.start || w.dates[0] || ''))(whenRead_(x)).replace(' ', 'T').slice(LEARN_.hmAt, LEARN_.hmEnd); return HH_MM_RE.test(v) ? v : ''; };
/* ONCE A RECORD A PAINT (owner, 11 Dec: four details read tickDetail_.day/.kind/.area/.outcome, so each of the owner's ~1,300 rows worked its
   occurrences out four times a tap): kept on the record by the paint (shell.js DETAIL_PAINT_) and the answers' version (triedKeys_). */
const TICK_DETAIL_ = new WeakMap();
function tickDetail_(x) { if (!x || typeof x !== 'object') return tickDetailNow_(x); const k = DETAIL_PAINT_ + ':' + TRIED_V_, o = TICK_DETAIL_.get(x);
  if (o && o.k === k) return o.v; const v = tickDetailNow_(x); TICK_DETAIL_.set(x, { k, v }); return v; }
function tickDetailNow_(x) { if (!tickListed_(x)) return x && '_m' in x ? { day: tickDaySay_(x._m), outcome: tickOutcome_(x) } : {}; /* EVERYTHING IS A TASK: any row on the Docket (a question too) says its side of the one order */ const tm = tickTimeOf_(x), n = HH_MM_RE.test(tm) ? 1 : 0;
  /* ITS SIDE OF THE ONE BOUNDARY (day, kinds.json `heading`): today (or overdue), else later; a row's own minute (listRows_ _m) when it has one. */
  const now = localMinIso_(), d0 = Math.floor(tickMin_(now) / TICK_DAY_MIN), dm = '_m' in x ? x._m : tickDueAt_(x, now);
  return { day: tickDaySay_(dm),
    /* THE CARD'S PILLS (owner, 6 Dec: every detail a pill, kinds.json taskName..withWho): its name, day and time to its end, length, how far off,
       place, people (its subject is the site's own subject detail, read from the row); each read from the task, never stored. because: should.once+word:time */
    outcome: tickOutcome_(x),
    ...tickDetailMore_(x) }; }
/* AN OCCURRENCE'S OUTCOME, A FINDER STEP (owner, 9 Dec): the outcome word its typer's own latest entry is (done, cancelled late, absent, cancelled); a note or nothing is none. Read, never stored. */
function tickOutcome_(x) { try { const k = x._t || learnKeyOf_(x), tr = LEARN.tried[k], es = entriesOf_(x), e = es.length ? es[es.length - 1] : null;
  const w = [tr && +tr.at, e && +e.at].some(Boolean) && (e && (!tr || +e.at > +tr.at) ? e.words : tr ? tr.given : ''); return outcomeOf_(w).word || (tr && TASK_RIGHT_(tr.given) ? 'done' : ''); } catch (err) { return ''; } }
/* A DATE IS FOUR TAGS (owner, 13 Dec card spec): weekday, ordinal day, month (and its time, said by its caller), each its own, joined by the one tag split (shell.js cardSplit_); one rule for every date a task says. */
/* THE WEEKDAY TAG SAYS TODAY, TOMORROW OR OVERDUE WHEN TRUE (owner, 13 Dec; one rule for every date): a due time already past, not done, is
   Overdue; else its own day today or the next; else its weekday. tools/checks/card-order.js */
const tickDayWord_ = (x, m, t0, d0) => { const d = Math.floor(m / TICK_DAY_MIN), done = typeof learnDone_ === 'function' && learnDone_(x, learnKeyOf_(x)) >= 1;
  return m < t0 && !done ? sayRaw_({ w: 'overdue' }) : d === d0 ? sayRaw_({ w: 'today' }) : d === d0 + 1 ? sayRaw_({ w: 'tomorrow-tag' }) : fmtWhen_(m * 6e4, { weekday: 'short', timeZone: 'UTC' }); };
const dateTags_ = (m, x, t0, d0) => [x ? tickDayWord_(x, m, t0, d0) : fmtWhen_(m * 6e4, { weekday: 'short', timeZone: 'UTC' }), dayOrd_(+fmtWhen_(m * 6e4, { day: 'numeric', timeZone: 'UTC' })), fmtWhen_(m * 6e4, { month: 'short', timeZone: 'UTC' })].join(' \u00b7 '); /* weekday (a task's own day word), ordinal day, month */
function tickDetailMore_(x) { const now = localMinIso_(), t0 = tickMin_(now), d0 = Math.floor(t0 / TICK_DAY_MIN), m = tickDueAt_(x, now), at = tickAt_(x, now), len = Math.round(Number(taskLen_(x)) || 0);
  const day = m == null ? '' /* EVERY DATED TASK SAYS ITS DATE (owner's Docket order), today's too */ : dateTags_(m, x, t0, d0);
  /* ITS DEADLINE (owner, 13 Dec: two dates, as Google Tasks: `when` when he plans to do it, `deadline` the last possible day): said by the same
     date rule, after its when; shown, never what orders the list (the due date does). */
  const dl = tickMin_(x.deadline), dlAt = /T\d\d:\d\d/.test(String(x.deadline || '')) ? String(x.deadline).slice(LEARN_.hmAt, LEARN_.hmEnd) : '';
  /* PEOPLE ON EVERY SHARED TASK THAT HAS THEM (owner, 13 Dec: lessons showed their place but not their people): each person on it but the
     viewer, by the name the viewer is shown (sharePeople_); one rule for every task. tools/checks/card-people.js */
  const who = [].concat(x.people || []).map(String).filter((p, i, a) => p && a.indexOf(p) === i && !personMe_(p)).map(p => personSay_(p, x)).filter(Boolean);
  const title = String(x.title || '').split('\n')[0];
  return { title, when: [day, at].filter(Boolean).join(' \u00b7 ') /* one time pill, its start; its length is its own pill (owner, 7 Dec) */, deadline: dl == null ? '' : [dateTags_(dl, x, t0, d0), dlAt].filter(Boolean).join(' \u00b7 '), length: tickDur_(len).replace(/ (?=\d)/g, ' \u00b7 ') /* A LENGTH'S PARTS ONE TAG EACH, each number with its unit (owner, 13 Dec card v4): "1 h", "30 min"; the one tag split (shell.js cardSplit_) */,
    in: '' /* NO HOW SOON (owner, 13 Dec): it repeated the date; the weekday tag says Today, Tomorrow or Overdue (tickDayWord_) */, place: tickMeetOf_(x) ? sayRaw_({ w: 'dk-online' }) : x.venue ? String(x.venue) : tickPlaceSay_(x.place),
    who: who.join(' \u00b7 ') /* PEOPLE ONE TAG EACH (owner, 13 Dec card v4), first names (the schema's name rule) */ }; } /* no done detail: a done task stays in its place (owner, 6 Dec). */ /* because: site.holds+persons (each person's task, its words and time) */
/* A PLACE SAID CLEARLY (owner, 7 Dec: a lone "out" pill): a place of the list's own choices (kinds.json task place `options`: home, out…)
   is a word only in the place's sense, so it is said with what it is, "Place: out", as a rotation's pick says what it shares; a named place is its own name. because: word:word */
const tickPlaceSay_ = v => { const s = String(v == null ? '' : v).trim(), F = ((((KINDS_().task || {}).list || {}).details) || []).find(f => f.f === 'place') || {};
  /* A PLACE IS A PERSON CARD (owner, 11 Dec): one's own card is home; another's, its name where the site knows it. */
  if (s && typeof USER === 'object' && USER && USER.personId === s) return 'home'; /* A VALUE TAG IS THE VALUE ONLY (owner, 13 Dec: no "Place: home") */
  const p = s && typeof sharePeople_ === 'function' && sharePeople_().find(q => q.personId === s); if (p) return String(p.title || p.name || s);
  return s && (F.options || []).indexOf(s.toLowerCase()) !== -1 ? s.toLowerCase() : s; };
/* ON THE ONE LIST (owner, 9 Dec: all tasks are equal; his own are found by Tasks › Whose, never a category): a task of a list kind that
   orders (kinds.json task `list.order`) is listed when it has a when, or is made by me / shared with me (one's own cell's rows are one's own). */
const listOrdered_ = x => !!(x && (((defOf_(x) || {}).list || {}).order));
const listOwnCell_ = x => !!(x && x.keyKind); /* read from one's own list (kinds.json task ask `stamp`) */
/* THE MINUTE, ONCE A PAINT (owner, 13 Dec: slowness; every record asked the clock): the paint's own minute for every record it lists. */
let TICK_NOW_ = [-1, '', 0];
const tickNow_ = () => { const t = Date.now(); if (TICK_NOW_[0] === DETAIL_PAINT_ && TICK_NOW_[1] && t - TICK_NOW_[2] < 1000) return TICK_NOW_[1]; TICK_NOW_ = [DETAIL_PAINT_, localMinIso_(), t]; return TICK_NOW_[1]; }; /* and never older than a second */
const tickListed_ = x => !!(listOrdered_(x) && (listOwnCell_(x) || tickDueOf_(x, tickNow_()) != null || (typeof madeWhose_ === 'function' && madeWhose_(x).say)));
/* A TASK'S BODY (owner, 6 Dec: "Opening Trisagion" and "Genesis reading" drawn alike; reading stops cycling, owner 11 Dec): the lines of its
   own words after its name (the backend gives a `text_id` task its chapter's text under its name, backend/store-docket.gs docketTaskOf_),
   both by the one body (view.js textBlocks_), headings and paragraphs kept; a body that opens with a heading saying the name drops it, the
   name being the card's plain first line (owner, 7 Dec: "OPENING TRISAGION" in capitals). Drawn by the one card (shell.js card_). because: should.once+persons */
const tickBody_ = x => { const own = String(x.title || '').split('\n').slice(1), body = textBlocks_(own, false);
  const nm = String(x.title || '').split('\n')[0].trim().toLowerCase(); if (body.length && body[0].h && String(body[0].h).trim().toLowerCase() === nm) body.shift();
  return body.length ? textBody_(body) : ''; };
/* A TASK'S TIME OF DAY (HH:MM) for its card's slot: its own time, else its next occurrence's when that is not the day's start; none for an all-day task. because: word:time */
const tickAt_ = (x, now) => { const m = tickDueOf_(x, now), at = HH_MM_RE.test(atOf_(x)) ? atOf_(x) : '';
  return at || (m == null || !(m % TICK_DAY_MIN) ? '' : fmtWhen_((m % TICK_DAY_MIN) * 6e4, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' })); };
/* A LENGTH OF TIME SAID ("1 h 20 min"), for a lesson's length and the time until the next task. because: should.once */
const tickDur_ = n => { const len = Math.max(0, Math.round(Number(n) || 0)); return ((len >= TICK_DAY_MIN ? Math.floor(len / TICK_DAY_MIN) + ' d ' : '') + (len % TICK_DAY_MIN >= 60 ? Math.floor(len % TICK_DAY_MIN / 60) + ' h ' : '') + (len % 60 ? (len % 60) + ' min' : '')).trim(); };
/* A LIST'S ROWS, THE ONE ADAPTER (owner, 7 Dec, 3i: the Docket is the Finder over its tasks and lessons): a list kind's tasks (kinds.json
   `list.order`: the Docket) as the Finder's rows, from the data as it is today (each person's Docket cell, their lessons; 3h moves them to
   records whose `set` holds the viewer, and this is the one place that changes): every task once, a lesson each of its occurrences today and
   then its next (its own row and key), in the plan's order (tickSort_, tickOrder_), a task said before today and not come round again gone.
   A DONE TASK STAYS IN ITS PLACE (owner, 6 Dec), its circle filled. Drawn by the one Finder (shell.js paintPath_), headed by day.
   tools/checks/docket-one-list.js, docket.js. because: should.once+word:time+persons */
function listRows_(all) {
  if (!all.some(tickListed_)) return all;
  /* THE NEW TASK CARD AT THE BOTTOM OF YOUR TASKS (owner, 26 Dec, as Google Tasks: a blank task waiting, never a button), below the one order, never one of its rows (sign.js newTask_). */
  const nt = x => typeof newTaskOf_ === 'function' && newTaskOf_(x), top = all.filter(nt);
  const tasks = all.filter(x => tickListed_(x) && !nt(x)), rest = all.filter(x => !tickListed_(x) && !nt(x));
  const now = localMinIso_(), got = [], t0 = tickMin_(now), d0 = Math.floor(t0 / TICK_DAY_MIN);
  tickPlanIdx_(tasks, now).forEach(i => { /* ONE ORDER (owner, 3 Dec): the person chooses it (js/shared-time.js tickOrder_). because: site.holds+persons */ const x = tasks[i], hold = TICK_HOLD[pickKey_(x)], t = hold || learnKeyOf_(x);
    if (!t) return;
    /* TICKING NEVER HIDES (owner's Docket order): a done task stays, its done mark shown (tickAnswer_). */
    /* ONE OCCURRENCE PATH FOR EVERY TASK (owner, 13 Dec: a lesson is just a task; no lesson detection): each task one row, at its occurrence in hand (tickDueAt_: today's first, else its next, else its last). */
    got.push({ x, t, i, m: tickDueAt_(x, now), done: learnDone_(x, t) >= 1 }); });
  /* THE DOCKET ORDER (owner's recorded decision, as Google Tasks): earliest due first (overdue and today unheaded, then "Later", never
     hidden), each with its date; the undated below under "No date", in the Finder's order. One rule for every kind (tickPart_, day).
     Each row its occurrence's key and minute (_t, _m). tools/checks/docket-dates.js */
  /* EVERYTHING IS A TASK (owner): a row of any other kind on the Docket (a question) joins the same order by its own due day (tickDueAt_ reads `due`), never a case of its own. */
  rest.forEach(x => got.push({ x, m: tickDueAt_(x, now) }));
  /* A DONE ONE-OFF LEAVES YOUR TASKS AT MIDNIGHT (owner, 24 Dec): a one-off (no repeat) the viewer ticked done stays, crossed out, until the
     day ends in their own time, then leaves the list; a path that chose an outcome (the Finder's Done, tickOutcome_) still finds it. A repeat
     comes back undone at its next occurrence (00:00 for a daily one). Only the viewer's own tick counts (done is per person, owner 25 Dec). */
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const byOutcome = (STUFF.base || []).some(c => c && c.detail === 'outcome');
  const gone = o => !byOutcome && o.done && o.t && !tickRep_(o.x) && +((LEARN.tried[o.t] || {}).at) < midnight.getTime();
  return got.filter(o => !gone(o)).map((o, n) => [o, n]).sort(tickRowCmp_(d0)).map(([o]) => listRowOf_(o)).concat(top); /* tools/checks/new-task-last.js */
}
/* ONE ROW A RECORD'S OCCURRENCE, KEPT (owner: slow once signed in; 14 Dec, a Task tap as the owner worked a record's details out ~497,000
   times): each call made every listed row afresh (~190 rows, some 46 calls a tap), so nothing kept on a row (shell.js detailOwn_) outlived the
   call. The same built record at the same occurrence is now the same row object until the record itself is built
   again. tools/checks/owner-tap.js holds the count. */
const listRowOf_ = o => { const m = o.m == null ? null : o.m, t = o.t || '', e = recE_(o.x), k = e.list;
  if (k && k.t === t && k.m === m) return k.row;
  const row = Object.assign({}, o.x, o.t ? { _t: o.t } : {}, { _m: m }); e.list = { t, m, row };
  if (e.src) recE_(row).src = e.src; /* the listed copy is its record's row still (15 Dec: a listed library card was asked every detail afresh, its row unknown) */ return row; };
/* A TASK'S SIDE OF THE DOCKET (0 today or overdue, 1 later, 2 no date): js/shared-time.js tickPart_, beside tickRowCmp_ (by due time only, owner 22 Dec) (listRows_ sorts by it, day heads by tickPart_). because: word:time+persons */
const tickDaySay_ = m => sayRaw_({ w: LEARN_.daySays[tickPart_(m, Math.floor(tickMin_(localMinIso_()) / TICK_DAY_MIN))] });
/* A TASK'S DAY AND ITS OWN TIME (minutes): a dated task's `time` added to its day, so a 21:30 task follows an 18:00 lesson. because: word:time */
const tickDueAt_ = (x, now) => tickAtOn_(x, tickDueOf_(x, now)); /* js/shared-time.js tickAtOn_, the private address's too */
/* A TASK'S DAY (minutes): its next occurrence from today's 00:00 (a repeat's next, a lesson's next date), else its last (overdue); a repeat
   with no start is due every day, today; nothing dated, null. because: word:time */
/* ONCE A RECORD A MINUTE (owner, 13 Dec: slowness; every paint worked out ~8,700 items' due days): a record's due minute is kept on it, by the
   minute asked and the details it is read from, so a paint in the same minute with nothing changed asks no expander again. TICK_DUE_N_ counts
   the ones worked out (tools/checks/draw-touch.js). because: should.now */
const TICK_DUE_ = new WeakMap();
let TICK_DUE_N_ = 0;
const tickWhenSig_ = x => { const T = TASK_KINDS.timing; let k = ''; /* one pass, nothing made for a detail it lacks (a tap asks it of every library row, which hold none): each one held, by its place */
  for (let j = 0; j < T.length; j++) { const v = x[T[j]]; if (v != null) k += j + '\u0002' + (typeof v === 'object' ? JSON.stringify(v) : String(v)) + '\u0001'; } return k; };
/* each paint builds its records anew, so they are known by kind and id (a record with neither by itself); the kept answers are dropped each minute. */
let TICK_DUE_BY_ = { now: '', m: new Map() };
/* a built record's source (shell.js recSrc_: the library row it was built from, the same object every paint), else itself. */
const tickSrc_ = x => recSrc_(x) || x;
const tickDueOf_ = (x, now) => { if (!x || typeof x !== 'object') return tickDueOfNow_(x, now);
  if (TICK_DUE_BY_.now !== String(now)) TICK_DUE_BY_ = { now: String(now), m: new Map() };
  const id = x.id != null && x.id !== '' ? x.id : x.sharedId != null ? x.sharedId : null, sig = tickWhenSig_(x);
  const o = id != null ? TICK_DUE_BY_.m.get(String(x.kind || '') + '\u0003' + id + '\u0003' + String(x.activity || '')) : TICK_DUE_.get(tickSrc_(x));
  if (o && o.k === sig && o.now === String(now)) return o.v;
  TICK_DUE_N_++; const v = tickDueOfNow_(x, now), e = { k: sig, now: String(now), v };
  if (id != null) TICK_DUE_BY_.m.set(String(x.kind || '') + '\u0003' + id + '\u0003' + String(x.activity || ''), e); else TICK_DUE_.set(tickSrc_(x), e); return v; };
/* tickDueOfNow_ is js/shared-time.js's (the private address orders by it too). */
/* A LESSON'S MEETING LINK (owner, 4 Dec): its place when that is an address (its own, or the place record it names), the one task that opens
   (a new tab). because: persons (a task belongs with the end it was made for) */
/* A MEETING IS A MEETING SERVICE'S LINK (owner, 5 Dec: a Google Doc is no meeting): only these hosts say Join meeting; any other link is "Open <host>". because: should.word+world:standards */
const TICK_MEET_HOSTS = /(^|\.)(meet\.google\.com|zoom\.us|zoom\.com|teams\.microsoft\.com|teams\.live\.com|whereby\.com|meet\.jit\.si|webex\.com|gotomeet\.me|gotomeeting\.com|skype\.com|discord\.gg)$/i;
const tickHost_ = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const tickMeetOf_ = x => { const u = tickLinkOf_(x); return TICK_MEET_HOSTS.test(tickHost_(u)) ? u : ''; };
/* A TASK'S PLACE, a person row by its id (owner, 10 Dec: a place is an account no one signs into): the rows the site holds, never a place list. */
const tickPlaceOf_ = x => stuffTasksBuild_().find(p => p && p !== x && String(p.id) === String(x.place)) || null; /* its place, the card's id (core-place-14dec) */
const tickLinkOf_ = x => { const url = v => (/^https:\/\/[^\s<>"]+$/.test(String(v == null ? '' : v).trim()) ? String(v).trim() : '');
  const pl = x && x.place ? tickPlaceOf_(x) : null;
  const dv = taskDerived_(x); if (dv && dv.link) return dv.link; /* a link derived from the task's root (kinds.json `derive`). because: word:derive */
  return [x && x.link, x && x.venue, x && x.place].concat(pl ? [pl.link, pl.value, pl.url, pl.name] : []).map(url).find(Boolean) || ''; };
const tickJoinPill_ = x => { const u = tickLinkOf_(x), h = tickHost_(u), m = TICK_MEET_HOSTS.test(h);
  return u && !(m && typeof USER !== 'undefined' && !USER) /* PRIVATE UNLESS SHARED (owner, 26 Dec): a meeting link is never shown to a guest. tools/checks/guest-no-meet.js */ ? (pill_('go', { do: 'link', attrs: { href: u, target: '_blank', rel: 'noopener' }, text: m ? { w: 'dk-join' } : (taskDerived_(x) || {}).word ? { w: taskDerived_(x).word } : h ? { w: 'dk-open-host', vars: { host: h } } : { w: 'dk-open-link' } })) : ''; };
/* SHARE ON EVERY TASK (owner, 4 Dec, should.once; "everything should be visible"): the one task door's `set` mode, as a row on the task's own
   pill, always shown, never opened: the one People box (sharePart_), a name or handle typed, suggesting only the people the sharer is linked
   to (shareList_: DATA.family, and DATA.tutors, which for a child holds only their own tutors, backend/get-people.gs). NO GENERATED BUTTONS
   (owner, 26 Dec): never a toggle per person (tools/checks/no-person-toggles.js). A task no one owns (a tutor) is shared as a task naming it
   (tasks.gs taskSet_), so it is in both Dockets. because: should+persons */
const taskOwned_ = x => [].concat((((defOf_(x) || {}).sheet) || {}).owner || []).indexOf('person_id') !== -1;
/* A PERSON ON A TASK, SAID (owner, 13 Dec: first names; live walk, 26 Dec: a shared task's people came as raw ids): one the viewer is shown
   (sharePeople_) by first name, by their id or handle; else, on a shared task, the handle the server said (sharedRowPure_ sends handles,
   never ids); an id is never said. tools/checks/shared-people-names.js. because: persons */
const personHandle_ = h => String(h || '').replace(/^@+/, '').toLowerCase();
const personMe_ = p => !!USER && (String(USER.personId || '') === String(p) || (!!USER.handle && personHandle_(USER.handle) === personHandle_(p)));
const personSay_ = (p, x) => { const q = sharePeople_().find(o => o.personId === p || (o.handle && personHandle_(o.handle) === personHandle_(p)));
  return q ? String(q.title || q.handle || '').split(/\s+/)[0] : x && x.sharedId ? String(p).replace(/^@+/, '') : ''; };
const sharePeople_ = () => { const D = (typeof DATA === 'object' && DATA) || {}, me = USER && USER.personId, seen = {};
  return [].concat(D.family || [], (D.tutors || []).filter(t => t && t.linked)).filter(p => p && p.personId && p.personId !== me && !seen[p.personId] && (seen[p.personId] = 1)); };
/* SHARE IS THE ONE PLACE TO SEND ANYTHING (owner, 9 Dec, owner.json decisions: Unification): a link, the people it is shared with, email a
   worksheet, print and post, the e-ink; every kind the same, no send button anywhere else (tools/checks/share-one.js). */
/* ONE SEND (owner, 26 Dec): the card's picture, its link, printing and the e-ink all leave by the Send tag (sendTap_), the phone's own share
   sheet; Share with keeps only what is shared inside the site: the people it is shared with, the account box, a worksheet to a student, this phone's reminders and the
   owner's Approve print. tools/checks/send-one.js */
const SHARE_PARTS_ = [x => printOwnPills_(x), x => sheetPills_(x), x => pushPills_(x), x => epsonPills_(x)];
/* SHARE WITH IS OFFERED WHERE IT HOLDS SOMETHING (schema.json actions `when`). */
function shareWith_(x) { return !!taskPills_(x); }
/* DOCKET TASKS DUE NOW, ON THIS PHONE (owner, 9 Dec: notifications are just Docket tasks that are due now; iPhone: the site opened from its
   Home Screen icon, permission asked from this tap). Under Share on a Docket card, for whoever is signed in: the phone's permission, its push
   subscription with the backend's public key (the one action `task`, mode `push`), and the secret address token the service worker (sw.js)
   asks with, kept in the device's cache, never in the page's storage. Each person is sent their own tasks only (backend/push.gs). */
const PUSH = { said: '' };
const PUSH_CACHE_ = 'family-push', PUSH_KEY_URL_ = '/push-token';
const pushCan_ = () => typeof navigator === 'object' && 'serviceWorker' in navigator && typeof window === 'object' && 'PushManager' in window && typeof Notification === 'function';
function pushPills_(x) {
  if (!USER || !x || (tickDueOf_(x, localMinIso_()) == null && !atOf_(x))) return []; /* any task with a time or due detail: what is due now is the notification */
  return (PUSH.said ? [pill_('said', { text: PUSH.said })] : []).concat([pill_('choice', { do: 'task-push', text: { w: 'push-on' } })]);
}
const pushKeyBytes_ = s => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
function pushTap_() {
  const say = w => { PUSH.said = sayRaw_({ w }); paint(); };
  if (!pushCan_()) return say('push-no-support');
  say('push-asking');
  /* THE PERMISSION FIRST, IN THIS TAP (iOS asks only from a user's tap). */
  Notification.requestPermission().then(p => {
    if (p !== 'granted') return say('push-denied');
    return asked_(() => api({ action: 'task', mode: 'push', op: 'key' })).then(r => {
      if (!r || !r.key) { PUSH.said = (r && r.error) || sayRaw_({ w: 'push-keys-missing' }); return paint(); }
      return navigator.serviceWorker.ready.then(reg => reg.pushManager.getSubscription().then(old => old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes_(r.key) })))
        .then(sub => asked_(() => api({ action: 'task', mode: 'push', op: 'on', sub: JSON.parse(JSON.stringify(sub)) })))
        .then(o => { if (!o || !o.token) { PUSH.said = (o && o.error) || sayRaw_({ w: 'push-bad-sub' }); return paint(); }
          return keepFile_(PUSH_CACHE_, PUSH_KEY_URL_, { api: API, token: o.token })
            .then(() => { PUSH.said = o.said || sayRaw_({ w: 'push-on-done' }); paint(); }); });
    });
  }).catch(() => say('push-no-support'));
}
/* THE CARD AS AN IMAGE (owner, 9 Dec: share a profile, a task, any card): the card as drawn, without its tools row, drawn into a PNG (an SVG
   foreignObject on a canvas, no library); shared as a file where the device can (Web Share), else saved. Every kind alike. A price never
   goes into it (children never see prices): any price pill or detail is taken out first. Nothing is sent. */
/* A VALUE INSIDE THE PICTURE'S XML ATTRIBUTE, ESCAPED (live walk, 26 Dec: the page's font list holds "SF Mono" in double quotes, which closed
   the style attribute, so the SVG never loaded and Share as image did nothing on every card). tools/checks/share-image.js */
const imageAttr_ = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const imageOf_ = card => { const c = card.cloneNode(true);
  c.querySelectorAll('[data-toggles], .chips, input, button, [data-f*="price" i], [data-f*="pence" i], [data-f*="cost" i]').forEach(n => n.remove());
  const r = card.getBoundingClientRect(), w = Math.max(1, Math.ceil(r.width) || LEARN_.shotW), h = Math.max(1, Math.ceil(r.height) || LEARN_.shotH), cs = getComputedStyle(document.body);
  const css = [].slice.call(document.styleSheets).map(sh => { try { return [].slice.call(sh.cssRules).map(q => q.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="' + imageAttr_('background:' + cs.backgroundColor + ';color:' + cs.color + ';font-family:' + cs.fontFamily) + '"><style>' + css.replace(/</g, '\\3c ') + '</style>' + new XMLSerializer().serializeToString(c) + '</div></foreignObject></svg>';
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d'); if (!g) return no(new Error('no canvas')); g.scale(2, 2); g.drawImage(im, 0, 0); cv.toBlob(b => (b ? ok(b) : no(new Error('no png'))), 'image/png'); }; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); };
/* SEND, THE ONE WAY OUT OF A CARD (owner, 26 Dec: Share, Print and the e-ink are one Send tag; no tag opens more tags): tapped, the card as
   drawn becomes a PNG (imageOf_, its prices taken out) and the phone's own share sheet is handed it with the page's link, so Print (AirPrint),
   Messages, Mail, Save and "Send to e-ink" (the owner's iPhone Shortcut, tools/eink/README.md) all come from the phone. Where a phone cannot
   share files the picture is saved instead. Nothing is sent by the site. */
function sendTap_(el) {
  const card = el.closest && el.closest('article.card'); if (!card) return;
  const name = (String((card.querySelector('p:not(.item)') || {}).textContent || 'card').trim().replace(/[^\w -]+/g, '').slice(0, 60) || 'card') + '.png';
  const url = location.origin + location.pathname + pathAddr_();
  return imageOf_(card).then(b => { const f = typeof File === 'function' ? new File([b], name, { type: 'image/png' }) : null, n = typeof navigator === 'object' ? navigator : {};
    if (f && n.canShare && n.canShare({ files: [f] }) && n.share) return n.share({ files: [f], title: name, url }).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  () => { STORE.said = { w: 'share-image-failed' }; paint(); });
}
/* PRINT ON MY EPSON (owner, 26 Dec), under Share, the owner's alone: the card's Drive file (a bundle's PDF, `file`) or the card as drawn
   (imageOf_, a PNG) emailed to his printer's Email Print address, which the backend alone holds (backend/epson-print.gs). No tag of its own. */
const EPSON = { said: {} };
const epsonPills_ = x => (USER && x && may_('site') ? [EPSON.said[pickKey_(x)] ? pill_('said', { text: EPSON.said[pickKey_(x)] }) : pill_('choice', { do: 'task-epson', data: { k: pickKey_(x) }, text: { w: 'epson-print' } })] : []);
const epsonFileOf_ = x => { const m = /@([\w-]{20,})$/.exec(String((x && x.target_id) || '')); return m ? m[1] : /^[\w-]{25,}$/.test(String((x && x.file) || '')) ? String(x.file) : ''; };
function epsonTap_(el) {
  const k = el.dataset.k, x = stuffTasksBuild_().find(r => pickKey_(r) === k) || {}, card = el.closest && el.closest('article.card'), file = epsonFileOf_(x);
  const say = t => { EPSON.said[k] = t; paint(); }, ask = b => asked_(() => api(Object.assign({ action: 'task', mode: 'epson', words: nameOf_(x) }, b))).then(r => say(answerSaid_(r)), () => { say(answerLost_()); STORE.said = { w: 'no-connection-retry' }; paint(); });
  say(sayRaw_({ w: 'epson-print' }) + '\u2026');
  if (file || !card) return ask({ file });
  return imageOf_(card).then(b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.readAsDataURL(b); })).then(png => ask({ png }), () => say(answerLost_()));
}
/* SHARE A TASK WITH ANY ACCOUNT BY NAME (owner, 9 Dec): on the one card of every task (a Docket task, a shared task), the same for each: who
   it is shared with, and a box to type an account name (a person, a place or a device such as the e-ink screen); the one door's `set` adds
   them (tasks.gs taskSet_: an existing account only; nobody takes themselves off). tools/checks/task-sharing.js. because: should.once+persons */
const taskShareable_ = x => !!(USER && x && x.id != null && (x.sharedId || !!(defOf_(x) || {}).list));
/* A SHARED TASK IS CHANGED BY ANYONE ON IT (owner.json Sharing, 11 Dec: full access): by the New task card's own tags and no others
   (settings.json newTask: due, notes, people), one typeable box each, Enter writing it to the one stored task (js/sign.js sharedEdit_,
   backend post-account.gs docketSharedEdit_). Never a raw detail of the schema, never an id (live walk, 26 Dec: a child's Share listed every
   detail, Unit to Deleted, as a change, and its people as ids). Its people said by name (personSay_). tools/checks/shared-edit.js */
const sharedChange_ = x => (x.sharedId ? [].concat(REQ_.said.shared[x.sharedId] ? [pill_('said', { text: REQ_.said.shared[x.sharedId] })] : [],
  NEW_DETAILS_().map(f => pill_('answer', { html: pill_('line', { html: [pill_('box', { attrs: { value: '', autocomplete: 'off' }, data: { k: 'shared:' + x.sharedId + ':' + f, sign: 'shared', sid: x.sharedId, f }, label: label_('task', f), hint: label_('task', f) + '\u2026' })] }) }))) : []);
const sharedWho_ = x => [].concat(x.people || []).map(String).filter((p, i, a) => p && a.indexOf(p) === i && !personMe_(p)).map(p => personSay_(p, x)).filter(Boolean);
const sharePart_ = x => (!taskShareable_(x) ? [] : x.sharedId ? [].concat(sharedWho_(x).length ? [pill_('said', { text: sharedWho_(x).join(' \u00b7 ') })] : [], sharedChange_(x))
  : [pill_('form', { data: { share: pickKey_(x) }, html: [pill_('typed', { attrs: { name: 'w', list: 'share-people', enterkeyhint: 'send', maxlength: LEARN_.shareMax, autocomplete: 'off' }, label: { w: 'share-add-account' }, hint: { w: 'share-add-account' } }), pill_('send', { text: { w: 'share' } }), shareList_()] })]);
/* THE PEOPLE BOX'S SUGGESTIONS: the people the account is linked to (sharePeople_), each by name and handle, offered as the box is typed in; never a button each. */
const shareList_ = () => '<datalist id="share-people">' + sharePeople_().map(p => { const v = p.handle ? '@' + personHandle_(p.handle) : String(p.title || '');
  return v ? '<option value="' + imageAttr_(v) + '">' + imageAttr_(String(p.title || '')) + '</option>' : ''; }).join('') + '</datalist>';
/* A NAME OR HANDLE TYPED, AS ONE OF THE LINKED PEOPLE (sharePeople_): their id, or '' (nobody else is ever reached by a typed word). */
const sharePersonOf_ = w => { const t = String(w || '').trim(), h = personHandle_(t), n = t.toLowerCase();
  const q = t && sharePeople_().find(p => (p.handle && personHandle_(p.handle) === h) || String(p.title || '').toLowerCase() === n || String(p.title || '').split(/\s+/)[0].toLowerCase() === n);
  return q ? q.personId : ''; };
function taskShareTyped_(x, who) {
  who = String(who || '').trim(); if (!who || !taskShareable_(x)) return;
  const k = pickKey_(x), own = !!x.sharedId || taskOwned_(x);
  saved_(outbox_({ action: 'task', mode: 'set', kind: x.sharedId ? 'task' : x.kind, id: x.sharedId || x.id, task: own ? '' : k, words: nameOf_(x), when: whenRead_(x).day || '', notes: x.notes || '', who }), { again: () => taskShareTyped_(x, who) });
}
function taskPills_(x) {
  const pr = [].concat(...SHARE_PARTS_.map(f => f(x))), typed = sharePart_(x);
  if (!pr.length && !typed.length) return '';
  return pill_('row', { data: { toggles: true }, html: pr }) + typed.join('');
}
/* PRINT AND POST, ITS PRINT TAG (owner, 8 Dec: no new buttons; 25 Dec: an action tag; docs/print-post.md, data/settings/owner.json): on any card of a Finder selection that holds
   papers, "Ask for a printed copy" (and with mark schemes) asks for the whole selection as one bundle (backend/print-post.gs, the one action
   `item`, mode print). Once asked, its step is said instead (requested, approved, printing, posted with tracking), from the requester's own
   task (target_id print:<key>) or the entry; never a price (children never see prices: the price is on the owner's task alone). On the owner's
   own "Approve print" task, Decline (his tick approves it). because: should.once+owner */
/* A BUNDLE IS THE SELECTION (owner, 26 Dec): what the Finder path shows, less any paper or question withheld, hidden or retired (never in a bundle). */
const printOut_ = x => !x || String(x.active) === 'False' || x.withheld || x.hidden || (typeof LEARN_HELD_ === 'object' && LEARN_HELD_.has(x));
const printRows_ = sel => [].concat(sel || []).filter(x => !printOut_(x));
const printSel_ = () => printPapersOf_(printRows_(STUFF.sel));
const printVars_ = () => ((typeof DATA === 'object' && DATA && DATA.constants) || {}).vars || {};
const printTaskOf_ = key => { const T = (typeof DATA === 'object' && DATA && DATA.tasks) || []; return T.find(t => String(t.target_id || '') === 'print:' + key) || null; };
/* THE OWNER'S OWN "Approve print" TASK: its Preview and Decline, on that task's Share (it is that task's own, not a send). */
function printOwnPills_(x) {
  if (!USER || !x) return [];
  const own = /^print:(PR\w+)@([\w-]+)$/.exec(String(x.target_id || ''));
  if (own) return may_('site') ? [pill_('go', { attrs: { href: driveOpen_(own[2]), target: '_blank', rel: 'noopener' }, text: { w: 'print-preview' } }), /* PREVIEW PDF (owner, 13 Dec): the bundle, looked at before his tick */
    pill_('choice', { do: 'task-print', data: { op: 'decline', o: own[1] }, text: { w: 'print-decline' } })] : [];
  return [];
}
/* A BUNDLE'S PAGES AND WHAT IT COSTS (owner, 26 Dec: past paper bundles), said on the order task (orderTask_) beside its products'
   prices: js/shared-print.js printPagesOf_, printPriceOf_ by the Ledger's config rows. */
const PRINT_PAGE_ = '\u{1F4C4} '; /* the page mark (Unicode PAGE FACING UP) */
function printQuote_(papers) {
  const pages = printPagesOf_(papers), q = printPriceOf_(pages, printVars_());
  return [pill_('said', { text: [PRINT_PAGE_, pages] } /* its pages: a page and a number, no new word (tools/checks/schema.js words ratchet) */), pill_('said', { text: q == null ? { w: 'order-price-unset' } : orderSay_(q) })];
}
/* ANYTHING IS ORDERED BY MAKING A SHOP ORDER TASK (owner, 26 Dec: "you make a task, and that task is how you order"; one shop, many
   fulfillers): New task, then Make > order (schema.json activity `order`, `make`). The task holds its own tasks (papers, products), picked from the Finder's last
   selection (PRINT_SEEN_: its papers and its products): "+ one" puts it in, "x one" takes it out. It says a past paper bundle's pages and
   price (printQuote_, as derived for any bundle) and its products' prices (orderSay_), and Order it sends them: the papers as the one print ask,
   fulfilled through Lulu once the owner approves (backend/print-post.gs printAsk_, `task`: this task follows that order), the products as this
   task shared with their seller (orderGoodsOf_). No tag opens more tags, and no card carries an ordering tag: a product is put in here as a paper is.
   KEPT ON THE TASK ITSELF (owner, 26 Dec: the task is the one store): each take or drop saves the picks as the task's notes, one line each ending
   in its unit ([p:paper] or [x:product key]), so a reload reads them back from the task (orderNotesRows_). tools/checks/print-tags.js */
const ORDER_PICK_ = {}, PRINT_SEEN_ = { rows: [] };
const printTid_ = t => String((t && (t.task_id || t.id)) || '');
const orderOne_ = x => !!x && (x.paper_id != null || orderable_(x));
const printSeen_ = shown => { const r = printRows_(shown).filter(orderOne_); if (r.length) PRINT_SEEN_.rows = r; }; /* js/shell.js, each Finder draw */
const ORDER_UNIT_RE_ = /\s*\[([px]):([^\]]+)\]\s*$/;
const orderName_ = x => x.paper_id != null ? ((printPapersOf_([x])[0] || {}).name || String(x.paper_id)) : (x.title || '');
/* the picks the task's notes hold: each unit's rows from what is loaded (the Finder's last selection, the task store), else a stand-in by its unit and name */
function orderNotesRows_(notes) {
  const all = PRINT_SEEN_.rows.concat(typeof stuffTasksBuild_ === 'function' ? stuffTasksBuild_() : []), out = [];
  String(notes || '').split('\n').forEach(l => { const m = ORDER_UNIT_RE_.exec(l); if (!m) return; const u = m[1] + ':' + m[2], name = l.replace(ORDER_UNIT_RE_, '');
    const rows = all.filter(x => orderOne_(x) && orderUnit_(x) === u), seen = {};
    rows.filter(x => { const k = x.paper_id != null ? String(x.row_id) : pickKey_(x); return seen[k] ? false : (seen[k] = 1); }).forEach(x => out.push(x));
    if (!rows.length) out.push(m[1] === 'p' ? { _u: u, paper_id: m[2], row_id: m[2], name } : { _u: u, title: name }); });
  return out;
}
const orderNotes_ = rows => orderUnits_(rows).map(h => h.name + ' [' + h.u + ']').join('\n');
const ORDER_TASK_ = {}; /* id: the order task as drawn, so a take or drop saves onto it */
const orderPicked_ = id => ORDER_PICK_[id] || (ORDER_PICK_[id] = orderNotesRows_((ORDER_TASK_[id] || {}).notes));
const orderSave_ = id => { const notes = orderNotes_(orderPicked_(id)); if (ORDER_TASK_[id]) ORDER_TASK_[id].notes = notes; return writeTask_('task', { id, notes }); };
const orderUnit_ = x => x._u || (x.paper_id != null ? 'p:' + x.paper_id : 'x:' + pickKey_(x)); /* a paper is taken whole; a product one by one */
const orderTake_ = (id, unit) => { if (orderPicked_(id).some(x => orderUnit_(x) === unit)) return; ORDER_PICK_[id] = orderPicked_(id).concat(PRINT_SEEN_.rows.filter(x => orderUnit_(x) === unit)); orderSave_(id); };
const orderDrop_ = (id, unit) => { ORDER_PICK_[id] = orderPicked_(id).filter(x => orderUnit_(x) !== unit); orderSave_(id); };
const orderUnits_ = rows => { const seen = {}, out = []; rows.forEach(x => { const u = orderUnit_(x); if (!seen[u]) { seen[u] = 1; out.push({ u, name: orderName_(x) }); } }); return out; };
function orderTask_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  const id = printTid_(x), key = (/^print:(\w+)$/.exec(String(x.target_id || '')) || [])[1];
  if (key) return pill_('row', { html: [pill_('said', { text: REQ_.said.print[key] || x.notes || { w: 'print-requested' } }), pill_('choice', { do: 'task-print', data: { op: 'status', key }, text: { w: 'print-check' } })].join('') });
  if (id) ORDER_TASK_[id] = x;
  const rows = orderPicked_(id), have = orderUnits_(rows), hasU = new Set(have.map(h => h.u)), papers = printPapersOf_(rows.filter(r => r.paper_id != null)), goods = rows.filter(r => r.paper_id == null);
  const adds = orderUnits_(PRINT_SEEN_.rows).filter(h => !hasU.has(h.u)).map(h => pill_('choice', { do: 'task-print', data: { op: 'add', t: id, u: h.u }, text: ['+ ', h.name] }));
  const said = REQ_.said.print['task:' + id];
  return pill_('form', { html: [pill_('row', { html: (have.length ? have.map(h => pill_('choice', { do: 'task-print', data: { op: 'drop', t: id, u: h.u }, text: ['\u00d7 ', h.name] })) : [pill_('said', { text: { w: 'print-nothing' } })]).join('') }),
    adds.length ? pill_('row', { html: adds.join('') }) : '',
    have.length ? pill_('row', { html: (papers.length ? printQuote_(papers) : []).concat(goods.map(g => pill_('said', { text: orderSay_(orderPounds_(g.price)) })),
      said ? [pill_('said', { text: said })] : [pill_('choice', { do: 'task-print', data: { op: 'ask', t: id }, text: { w: 'order-place' } })]).join('') }) : ''].join('') });
}
/* EVERY ANSWER SAYS SOMETHING (sweep, 26 Dec: a print answer with neither `error` nor `said` left the card silent): what the backend said, its
   error, else Try again; and no connection is said on the card too. tools/checks/answer-said.js. because: site.form */
const answerSaid_ = r => String((r && (r.error || r.said)) || '') || sayRaw_({ w: 'try-again' });
const answerLost_ = () => sayRaw_({ w: 'no-connection-retry' });
const printSend_ = (key, body) => asked_(() => api(Object.assign({ action: 'task', mode: 'print' }, body))).then(r => { REQ_.said.print[key] = answerSaid_(r); paint(); }, () => { REQ_.said.print[key] = answerLost_(); STORE.said = { w: 'no-connection-retry' }; paint(); });
/* THE PRINTED COPY (owner, 13 Dec: exactly the site's own cards, nothing invented): the selection's cards drawn by the one card function
   (shell.js card_, called as the Finder's paintPath_ calls it), each paper its own section, with the site's stylesheet, its @media print set applied as it is
   (css/030-card.css); the backend makes the PDF of it (backend/print-post.gs printPdf_). tools/checks/print-cards.js. because: should.once */
const printCss_ = () => [].slice.call(document.styleSheets).map(sh => { try { return [].slice.call(sh.cssRules).map(r => (r.media && /\bprint\b/.test(r.media.mediaText) ? [].slice.call(r.cssRules).map(x => x.cssText).join('\n') : r.cssText)).join('\n'); } catch (e) { return ''; } }).join('\n');
function printHtml_(sel) {
  const rows = [].concat(sel || []).filter(x => x && x.paper_id != null), all = screenAll_(), same = cardSame_(rows), by = {}, order = [];
  rows.forEach(x => { const p = String(x.paper_id); if (!by[p]) { by[p] = []; order.push(p); } by[p].push(x); });
  return '<!doctype html><html><head><meta charset="utf-8"><style>' + printCss_() + '</style></head><body>'
    + order.map(p => '<section class="print-paper">' + by[p].map(x => card_(x, same, false, all, by[p], null)).join('') + '</section>').join('') + '</body></html>';
}
function printAskTap_(el) {
  const id = el.dataset.t || '', rows = orderPicked_(id), prows = rows.filter(r => r.paper_id != null), goods = rows.filter(r => r.paper_id == null), papers = printPapersOf_(prows), key = printKey_(papers, false);
  if (!id || !USER || !rows.length) return;
  REQ_.said.print['task:' + id] = sayRaw_({ w: papers.length ? 'print-requested' : 'order-pay' }); paint();
  const sends = [];
  if (goods.length) { /* the products: this task shared with their seller (orderGoodsOf_) */
    sends.push(asked_(() => api({ action: 'task', mode: 'write', kind: 'task', task: orderGoodsOf_(id, goods, orderNotes_(rows)) }))
      .then(r => (r && (r.ok || r.success) ? sayRaw_({ w: 'order-pay' }) : answerSaid_(r)), answerLost_)); }
  if (papers.length) { REQ_.said.print[key] = REQ_.said.print['task:' + id]; /* the papers: the one print ask, with this task */
    sends.push(printSend_(key, { op: 'ask', task: id, papers, ms: false, html: printHtml_(prows), words: papers.map(p => p.name).join(' \u203a ') }).then(() => REQ_.said.print[key])); }
  Promise.all(sends).then(said => { REQ_.said.print['task:' + id] = said.filter(Boolean).join(' '); paint(); });
}
const printCheckTap_ = el => printSend_(el.dataset.key, { op: 'status', key: el.dataset.key });
const printDeclineTap_ = el => printSend_(el.dataset.o, { op: 'decline', order: el.dataset.o });
const printTap_ = el => { const op = el.dataset.op;
  if (op === 'add') { orderTake_(el.dataset.t, el.dataset.u); paint(); return; } /* one of the Finder's last selection put into one's own order task */
  if (op === 'drop') { orderDrop_(el.dataset.t, el.dataset.u); paint(); return; }
  return op === 'ask' ? printAskTap_(el) : op === 'status' ? printCheckTap_(el) : printDeclineTap_(el); };
/* EMAIL A SHEET UNDER SHARE (owner, 8 Dec, queue 3: no new buttons, as "Ask for a printed copy"): on any card of a Finder selection that holds
   papers or worksheets, the owner alone sees "Email to a student"; tapped, the people he looks after or teaches (sharePeople_) as choices; one
   chosen, the backend (backend/email-sheet.gs, the one action `task`, mode sheet) emails them the sheet with its PDF. Then it says so, and
   "Mark the emailed answers" reads the entries and keeps each answer marked on their record. because: should.once+owner */
const SHEET = { pick: '', said: {}, id: {} };
function sheetPills_(x) {
  if (!USER || !x || x.paper_id == null || !may_('site')) return [];
  const papers = printSel_();
  if (!papers.length) return [];
  const key = printKey_(papers, false);
  const replies = pill_('choice', { do: 'task-sheet', data: { op: 'replies', key }, text: { w: 'sheet-replies' } });
  if (SHEET.said[key]) return [pill_('said', { text: SHEET.said[key] }), replies];
  if (SHEET.pick !== key) return [pill_('choice', { do: 'task-sheet', data: { op: 'pick', key }, text: { w: 'sheet-email' } }), replies];
  return [pill_('form', { data: { sheet: key }, html: [pill_('typed', { attrs: { name: 'w', list: 'share-people', enterkeyhint: 'send', autocomplete: 'off' }, label: { w: 'sheet-email' }, hint: { w: 'sheet-email' } }), pill_('send', { text: { w: 'share' } }), shareList_()] })]; /* the one People box, never a choice per person */
}
const sheetAsk_ = (key, body) => asked_(() => api(Object.assign({ action: 'task', mode: 'sheet' }, body))).then(r => {
  SHEET.said[key] = answerSaid_(r); if (r && r.id) SHEET.id[key] = r.id; paint(); }, () => { SHEET.said[key] = answerLost_(); STORE.said = { w: 'no-connection-retry' }; paint(); });
function sheetTap_(el) {
  const key = el.dataset.key, op = el.dataset.op;
  if (op === 'pick') { SHEET.pick = key; paint(); return; }
  if (op === 'replies') { sheetAsk_(key, { op, id: SHEET.id[key] || '' }); /* none: every send's new entries */ return; }
  const papers = printSel_(); if (!papers.length) return;
  const who = sharePersonOf_(el.dataset.w); if (!who) { STORE.said = { w: 'err-not-found' }; paint(); return; }
  SHEET.pick = ''; SHEET.said[key] = sayRaw_({ w: 'sheet-sending' }); paint();
  sheetAsk_(key, { op: 'send', who, papers, words: (STUFF.filters || []).map(f => f && f.value).filter(v => typeof v === 'string' && v !== ANY_).join(' \u203a ') });
}
/* THE E-INK SCREEN'S SETUP, ON THE OWNER'S OWN CARD (owner, 26 Dec: a card reaches the screen by Send > "Send to e-ink", the iPhone Shortcut;
   no E-ink tag on cards): the screen's address (typed into its installer, tools/eink/install.html), the Shortcut's send key, a new key of
   either, and how to add the Shortcut (tools/eink/README.md). The keys are asked when opened, never kept on the page. because: should.once+owner */
const EINK = { said: '', key: '', send: '' };
const einkAddr_ = key => API + '?eink=' + encodeURIComponent(key);
const EINK_HOW_ = 'https://github.com/halexdias31-pixel/family/blob/main/tools/eink/README.md#send-to-e-ink-the-iphone-shortcut';
function einkable_(x) { return !!(USER && x && may_('site')); }
function einkPad_(x) {
  if (!einkable_(x)) return '';
  if (askOnce_('eink:keys')) { asked_(() => api({ action: 'task', mode: 'eink', op: 'keys' })).then(r => { if (r) { EINK.key = r.key || ''; EINK.send = r.send || ''; } paint(); }, () => {}); }
  const typed = (w, v) => pill_('typed', { attrs: { readonly: true, 'aria-label': sayRaw_({ w }), value: v } });
  return pill_('form', { html: [EINK.said ? pill_('said', { text: EINK.said }) : '',
    pill_('said', { text: { w: 'eink-address' } }), EINK.key ? typed('eink-address', einkAddr_(EINK.key)) : '', pill_('choice', { do: 'task-eink', data: { op: 'renew' }, text: { w: 'eink-renew' } }),
    pill_('said', { text: { w: 'eink-send-key' } }), EINK.send ? typed('eink-send-key', EINK.send) : '', pill_('choice', { do: 'task-eink', data: { op: 'sendkey' }, text: { w: 'eink-send-key-new' } }),
    pill_('go', { attrs: { href: EINK_HOW_, target: '_blank', rel: 'noopener' }, text: { w: 'eink-shortcut-how' } })].join('') });
}
function einkTap_(el) {
  const op = el.dataset.op === 'sendkey' ? 'sendkey' : 'renew';
  asked_(() => api({ action: 'task', mode: 'eink', op })).then(r => {
    EINK.said = (r && r.error) || (r ? '' : answerSaid_(r)); /* a new key is shown in its box: nothing more to say */ if (r && r.key) EINK.key = r.key; if (r && r.send) EINK.send = r.send; paint(); }, () => { EINK.said = answerLost_(); STORE.said = { w: 'no-connection-retry' }; paint(); });
}
/* A PRODUCT IS ORDERED FROM THE ONE SHOP ORDER TASK (owner, 26 Dec: no card carries an ordering tag; orderTask_ "+ product" as "+ paper"):
   its price said there (none "Price to be set", never \u00a30). Order it writes the order: that task, shared with the products' sellers alone
   (so the buyer and the seller alone see it: the backend's taskMaySee_), its price their sum, its notes the picks. Paid by bank transfer to
   the owner; nothing here moves money. tools/checks/shop.js */
/* pence are two decimal places of a pound. because: world:standards */
const SHOP_ = { places: 2 };
function orderable_(x) { return !!(x && (((typeof TASK_KINDS === 'object' && TASK_KINDS.kinds) || {})[x.activity] || {}).sells); } /* its activity sells (schema.json activities.shop `sells`) */
const orderPounds_ = v => { const p = parseFloat(v); return isFinite(p) && p > 0 ? p : null; };
const orderSay_ = p => p == null ? sayRaw_({ w: 'order-price-unset' }) : '\u00a3' + p.toFixed(SHOP_.places);
const orderWho_ = x => [...new Set([].concat(x.seller || []).map(String).filter(Boolean))].filter(p => p !== String((USER && USER.personId) || ''));
/* A VIDEO LESSON'S PICTURE IS ITS CALL (owner, 26 Dec: no Call tag; a video lesson's card is its title and the video where a question's
   picture goes; tapping that picture joins, as tapping a film's play picture plays it). On a lesson task (its activity settings.json
   video.activity) the picture place holds the call's picture (callPic_, shell.js card_); tapped, it asks the backend for this person's way in
   (backend/video.gs callAnswer_: only the people on the lesson, each their own signed pass) and the room opens in that picture's place, its
   name derived from the lesson task's id. The room is one element kept out of the repaint (a repainted frame would drop the call), laid over
   the picture's place on every frame and hidden while that place is not on screen; the call's own hang-up ends it. The provider is
   settings.json video.provider; each provider ONE ADAPTER here (CALL_ADAPTERS_: open, and `record` for the follow-up), beside its backend
   adapter. tools/checks/video-call.js */
const CALL = { said: {}, busy: {}, open: null, k: '' };
const callVideo_ = () => (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.video) || {};
function callable_(x) { return !!(x && callVideo_().activity && String(x.activity || '') === callVideo_().activity); }
const CALL_PIC_LOOK_ = 'aspect-ratio:16/9;width:100%;display:flex;align-items:center;justify-content:center';
function callPic_(x) {
  const k = pickKey_(x), on = CALL.open && CALL.k === k;
  return pill_('choice', { do: on ? null : 'task-call', data: { k, callRoom: k }, attrs: { style: CALL_PIC_LOOK_, 'aria-label': String(x.title || '') },
    text: on ? '\u00a0' : CALL.said[k] || '\u25b6' });
}
/* THE ROOM LAID OVER ITS PICTURE'S PLACE, each frame while the call is open */
function callPlace_() {
  const h = document.getElementById('call-room'); if (!h || !CALL.open) return;
  const at = document.querySelector('[data-call-room="' + CALL.k.replace(/["\\]/g, '') + '"]'), r = at && at.getBoundingClientRect();
  if (!r || !r.width) h.style.visibility = 'hidden';
  else Object.assign(h.style, { visibility: 'visible', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  requestAnimationFrame(callPlace_);
}
const callHost_ = () => { let h = document.getElementById('call-room'); if (!h) { h = document.createElement('div'); h.id = 'call-room'; h.style.cssText = 'position:fixed;z-index:50;visibility:hidden'; document.body.appendChild(h); } return h; };
/* THE ADAPTERS, by provider: `open(answer, host)` opens the room the backend answered into the host and gives back its handle. */
const CALL_ADAPTERS_ = {
  jaas: { open: (a, host) => (typeof JitsiMeetExternalAPI === 'function' ? Promise.resolve() : scriptGet_(a.script)).then(() => {
    const api = new JitsiMeetExternalAPI(a.domain, { roomName: a.room, jwt: a.jwt, parentNode: host, width: '100%', height: '100%' });
    return { close: () => api.dispose(), ended: f => api.addListener('readyToClose', f) }; }), record: null }
};
function callTap_(el) {
  const k = el.dataset.k, x = stuffTasksBuild_().find(r => pickKey_(r) === k); if (!x || CALL.busy[k]) return;
  const A = CALL_ADAPTERS_[String(callVideo_().provider || '')], done = w => { delete CALL.busy[k]; CALL.said[k] = w; paint(); };
  if (!A) return; /* no adapter on this side for the provider: the picture stays a picture */
  CALL.busy[k] = 1; CALL.said[k] = '\u2026'; paint();
  asked_(() => api({ action: 'task', mode: 'call', id: String(x.id || k) })).then(r => {
    if (!r || !r.success) return done(answerSaid_(r));
    if (CALL.open) { try { CALL.open.close(); } catch (e) { /* already gone */ } }
    const host = callHost_();
    return A.open(r, host).then(h => { CALL.open = h; CALL.k = k; delete CALL.busy[k]; delete CALL.said[k]; paint(); requestAnimationFrame(callPlace_);
      h.ended(() => { try { h.close(); } catch (e) { /* already gone */ } host.remove(); CALL.open = null; CALL.k = ''; paint(); }); });
  }).catch(() => done(answerLost_()));
}
function orderGoodsOf_(id, goods, notes) {
  const sum = goods.reduce((n, g) => n + (orderPounds_(g.price) || 0), 0);
  return Object.assign({ id, shared_with: [...new Set([].concat(...goods.map(orderWho_)))], notes }, sum > 0 ? { price: sum.toFixed(SHOP_.places) } : {});
}
/* AN ANSWER IS SENT BY ITSELF (form, owner 4 Dec: the last choice it needs makes it, no pill to send it): typed, when the person leaves the box or presses Enter (Shift+Enter starts a new
   line); drawn, once the pen has rested a while with no new stroke: the last choice. because: site.form */
const LEARN_INK_REST_MS = LEARN_.inkRestMs; /* because: persons (noticing takes time) */
let learnInkT_ = null;
const learnSend_ = t => { if (t && typeof DO_ === 'object' && DO_.answer) asked_(() => DO_.answer({ dataset: { k: t } })); }; /* every Enter sends: the tag is empty again, so an answer may be given again (owner, 13 Dec) */
function learnInkSoon_(t, pad) { if (String(t).indexOf(LEARN_SCRATCH_) === 0) { if (!(pad && pad.dataset.sends)) return; t = String(t).slice(LEARN_SCRATCH_.length); } /* the Draw tool's own pad: scratch, never sent, but where the answer is drawn (learnPadIs_), sent as the figure's is */
  clearTimeout(learnInkT_); if (!learnInk_(t) && !learnInk_(LEARN_SCRATCH_ + t)) return; /* nothing drawn (a double tap took the last line back): no empty attempt */ learnInkT_ = setTimeout(() => { const b = document.querySelector('.ans-box[data-k="' + CSS.escape(t) + '"]'); if (b && b === document.activeElement) return; const p = document.querySelector('.ans-pad[data-k="' + CSS.escape(t) + '"]'); if (p) learnSubmit_(p); else learnSend_(t); }, LEARN_INK_REST_MS); } /* NO SUBMIT TAG (owner, 13 Dec tag rule): a drawing is sent once the pen has rested */
/* A NOTE ON A TASK (owner, 9 Dec: the one pill, a private log): anything typed that is not "done" is kept under that occurrence as an entry
   (done_ with the verdict `said`: not marked, not wrong, no done), shown at once (ENTRY_HOLD), seen only by whoever typed it. */
function taskSaid_(t, v) { const x = stuffTasksBuild_().find(r => t === TICK_HOLD[pickKey_(r)] || t === learnKeyOf_(r)); if (!x) return; const b = entryKeyOf_(x); if (!b) return;
  const e = { at: Date.now(), words: v, v: 'said' }; (ENTRY_HOLD[b] = ENTRY_HOLD[b] || []).push(e);
  done_(t, taskCore_(x).name || t, v, 'said', { undo: () => { ENTRY_HOLD[b] = (ENTRY_HOLD[b] || []).filter(y => y !== e); paint(); }, again: () => taskSaid_(t, v) }); paint(); }
/* ONLY SUBMIT SENDS (owner, 7 Dec: the answer pill is only where you type): view.js cardTool_ calls this; typing, Enter, leaving the box or lifting the pen send nothing. */
const learnSubmit_ = b => { if (b.dataset.task) { const t = b.dataset.k, tr = LEARN.tried[t], done = !!tr && tr.ok !== false, v = String(b.value || '').trim();
    if (TASK_RIGHT_(v) ? !done : done && !v) { if (v) { const r = stuffTasksBuild_().find(y => t === TICK_HOLD[pickKey_(y)] || t === learnKeyOf_(y)), b = r && entryKeyOf_(r); if (b) (ENTRY_HOLD[b] = ENTRY_HOLD[b] || []).push({ at: Date.now(), words: v, v: 'right' }); } if (tr && !done) delete LEARN.tried[t]; taskAnswered_(t, v); return; } /* right: done, and what was written an entry; cleared: taken back */
    if (v && !TASK_RIGHT_(v)) { taskSaid_(t, v); [].slice.call(document.querySelectorAll('.ans-box')).forEach(box => { if (box.dataset.k === t) box.value = ''; }); } return; } /* not done: a private note, kept under it */
  const v = String(b.value || '').trim(); if (v && b.dataset.k) (ENTRY_HOLD[b.dataset.k] = ENTRY_HOLD[b.dataset.k] || []).push({ at: Date.now(), words: v, v: 'sent' }); /* this answer an attempt at once (owner, 13 Dec tag rule) */
  learnSend_(b.dataset.k); };
/* ENTER SAVES (owner, 13 Dec tag rule: a typeable tag is typed, Enter saves; no Submit tag): Enter in a card's pill sends it (learnSubmit_); Shift+Enter a new line. tools/checks/tag-taps.js */
document.addEventListener('keydown', e => { const b = e.target; if (b && b.classList && b.classList.contains('ans-box') && b.dataset.k && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); learnSubmit_(b); } });
