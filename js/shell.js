/* @family. — js/shell.js THE SHELL (owner, 1 Dec: chop the trunk): every kind's records from the payload (its own name or its sheet's tab,
   kinds.json), as `sees_` allows (access.js); the next question by `nextStep` and each card's details by `detailPart_` (view.js). Nothing else. because: should.now */
/* `base`: the path as the address holds it (what the person chose); `filters`: the path the screen is drawn from, `base` and the passed rows
   of one real choice (paint adds those each draw, never to the address), so the screen is a function of the address and the data. */
const STUFF = { base: [], filters: [] };
/* THE ONE REDUCER ON THE PATH (owner, 6 Dec: the spine never bugs out): every change to what is chosen (a choice added, a path pill taken off,
   cleared) is one action on { base, make }; back, forward and a reload read the address (addrRead_). Taking a pill off takes that pill
   alone, a Does not matter too (each is its own pill, owner 7 Dec). Pure. because: site.form */
const pathOtherLand_ = (d, v) => d === 'country' && Object.keys(SHARED_SETTINGS.school || {}).some(k => k !== 'uk' && [countryName_(k), sayCountry_(k)].indexOf(v) !== -1);
function pathReduce_(st, act) {
  const base = (st.base || []).slice();
  if (act.t === 'add') { for (let j = base.length - 1; j >= 0; j--) if (base[j].detail === String(act.detail)) base.splice(j, 1); base.push({ detail: String(act.detail), value: String(act.value) }); } /* ONE VALUE A DETAIL (live, 25 Dec: a year the empty door took back stayed in the address, the next year was added after it, examYear=2022&examYear=2023&…, until a pt-BR walk's page ran out of memory): a detail chosen again replaces its value. tools/checks/one-value.js */
  /* A COUNTRY CHOSEN UNDER A UK STAGE LANDS ON ITS OWN STAGES (live sweep, 28 Dec: Maths › Level 11 › KS3 › Brazil emptied the screen, a dead
     tap; key stage is the UK's word, owner 26 Dec): choosing another country takes off the school words chosen before it (a key stage, an
     exam, a level), so that country's own are asked next. tools/checks/country-stage.js */
  if (act.t === 'add' && typeof pathOtherLand_ === 'function' && pathOtherLand_(String(act.detail), String(act.value))) { const sch = new Set((TASK_KINDS.steps || []).filter(f => f.school).map(f => f.detail)); for (let j = base.length - 1; j >= 0; j--) if (sch.has(base[j].detail)) base.splice(j, 1); }
  else if (act.t === 'remove') { const i = Number(act.i); if (i >= 0 && i < base.length) base.splice(i, 1); } /* that pill alone: every step, a Does not matter too, is its own pill (owner, 7 Dec) */
  else if (act.t === 'clear') { base.length = 0; }
  /* THE PERSON'S OWN PILL TAKEN OFF (owner, 6 Dec: every path pill the same): the path steps back past them, so they are no longer on it,
     signed out; what follows it stays, as signing out changes only the data (pathGo_ does it; no confirm, no undo: owner, 6 Dec). */
  else if (act.t === 'signout') return { base, out: true };
  return { base };
}
/* WHAT THE PATH FIXED AND WHAT IT LEFT OPEN (owner, 6 Dec; read by the card's tags, js/view.js): `fixed` the details chosen with a value,
   `any` those chosen as Does not matter (kept in the address), `open` every detail the tasks in view still answer that no choice fixed
   (Does not matter or not yet chosen). The one place the view asks. because: site.form */
function pathSteps_(items) {
  const fixed = STUFF.filters.filter(f => f.value !== ANY_).map(f => ({ detail: f.detail, value: f.value })), any = STUFF.filters.filter(f => f.value === ANY_).map(f => f.detail);
  const set = new Set(fixed.map(f => f.detail));
  const open = stepOrder_().map(f => f.detail).filter(fd => !set.has(fd) && (items || []).some(x => detailOwn_(detailDef_(fd), x).length));
  return { fixed, any, open };
}
function pathGo_(act) { const r = pathReduce_({ base: STUFF.base }, act); STUFF.base = r.base; if (r.out) return signOut_(); paint(); }
/* A PERSON LOOKS OVER A SET IN TURNS (persons, refined 2 Dec: notices only so much at once, and noticing takes time, so a person
   looks over many in turns): the site never hides a choice to fit a count, never a More or a page. Every choice shows, ordered by what its
   values share (`share`: the end of a kind, the concept of a topic in its web, the month of a date), then by an order that means something to
   a person (names A-Z, numbers, dates), so the eye finds the one it wants. because: should.now+persons */
/* IN THE READER'S OWN ALPHABET (owner, 25 Dec): the site's language (shared-country.js lang_, the phone's), numbers by size; one collator a language, kept on the function. tools/checks/sort-language.js */
const byName_ = (say) => { const l = typeof lang_ === 'function' ? lang_() : undefined, K = byName_.c || (byName_.c = {}), c = K[l] || (K[l] = new Intl.Collator(l, { numeric: true, sensitivity: 'base' })); return (a, b) => c.compare(String(say(a)), String(say(b))); };
/* the owner's settled way (data/settings/settings.json choices): choices:order. because: owner */
const orderOf_ = (l, say, share) => { const sh = Array.isArray(share) ? share[0] : share, at = v => { const h = sh && sh(v); return h ? h.at || 0 : Infinity; };
  const mo = v => MONTH_NAMES.indexOf(String(v)); /* months in the calendar's order (May before June). because: world */
  /* A TASK'S PLACE IN ITS SOURCE (owner, 6 Dec: Letters before Chapter 1, a prologue before Act 1): a record that carries `_at`, its place in
     the book it comes from, keeps the book's own order, never a sort by its name. because: site.form (its address is its parents) */
  const src = v => (v && typeof v === 'object' && typeof v._at === 'number' ? v._at : Infinity);
  /* CENTURIES IN TIME'S ORDER (owner, 13 Dec: "9th BC" sat among the AD centuries): an ordinal century, BC before AD, counted back. tools/checks/era-order.js. because: world */
  const era = v => { const m = /^(\d+)(?:st|nd|rd|th)\b(.*)$/i.exec(String(v)); return m ? (/\bBC\b/i.test(m[2]) ? -Number(m[1]) : Number(m[1])) : null; };
  /* A QUESTION IN ITS PAPER'S ORDER (owner, 14 Dec: 9(a) and 9(b) before 1): by its number, then its part (cardNumber_), never by its words. */
  const qn = v => { const L = v && typeof v === 'object' && cardLines_(v), m = L && /^(\d+)(.*)$/.exec(cardNumber_(v, L)); return m ? [Number(m[1]), m[2]] : null; };
  const byQn = (a, b) => { const p = qn(a), q = qn(b); return p && q ? p[0] - q[0] || (p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0) : 0; }; /* never by what an answer changed (23 Dec; owner.json "How the site moves"). tools/checks/card-marked.js § */
  const info = v => (typeof isInfo_ === 'function' && isInfo_(v) ? 0 : 1); /* an idea's info card needs no steps, so first (owner, 24 Dec) */
  return l.slice().sort((a, b) => (at(a) - at(b)) || (info(a) - info(b)) || (src(a) - src(b)) || byQn(a, b) || (mo(a) !== -1 && mo(b) !== -1 ? mo(a) - mo(b) : 0) || (era(say(a)) != null && era(say(b)) != null ? era(say(a)) - era(say(b)) : 0) || byName_(say)(a, b) || 0); };
/* THE ROW: all of it, in order. because: should.now+persons (a person notices only so much at once) */
const rowOf_ = (of, l, key, say, share) => ({ some: orderOf_(l, say, share) });
/* WHAT A DETAIL'S VALUES SHARE: a kind its end (TASK_KINDS.endOf, tools/kinds.js), a topic its concept's web and place (js/topic-order.js), a date its month. */
const shareOf_ = (f, tasks) => { const ends = TASK_KINDS.ends || [];
  if (f.detail === 'type') { const end = {}, kinds = {}; tasks.forEach(x => { const e = (TASK_KINDS.endOf || {})[x.kind]; end[kindSay_(x)] = e; (kinds[e] = kinds[e] || new Set()).add(kindSay_(x)); });
    /* an own list with no rows yet (the Docket) stands at its kind's end too. because: persons+site.form */
    Object.keys(KINDS_()).forEach(k => { const v = kindSay_({ kind: k }), e = (TASK_KINDS.endOf || {})[k]; if (!end[v] && e) { end[v] = e; (kinds[e] = kinds[e] || new Set()).add(v); } });
    return v => end[v] ? { k: end[v], at: ends.indexOf(end[v]), say: endSay_(end[v], [...kinds[end[v]]]) } : null; }
  /* the ends in should's order (tools/kinds.js endsOf, derived from the kinds' goals), each its own share. because: should.grow */
  /* A PART IN ITS PARENT'S ORDER (details `at`: the column holding its place, a book's in its work). because: site.form */
  if (f.at) { const at = new Map(); tasks.forEach(x => detailOwn_(f, x).forEach(v => { const n = Number(x[f.at]); if (isFinite(n) && !(at.get(v) <= n)) at.set(v, n); }));
    return v => (at.has(v) ? { k: v, at: at.get(v), say: '' } : null); }
  /* NATURAL ORDER IN EVERY STEP (owner, 24 Dec; replaces the 4 Dec sort of topics by their concept's web): numbers and years in number
     order, everything else A–Z, 'Does not matter' first; so a topic is no share of its own, sorted by its name (orderOf_ byName_). Months
     stay in the calendar's order and centuries BC before AD: those are natural orders. tools/checks/text-order.js */
  return v => { const m = /^(\d{4})-(0[1-9]|1[0-2])\b/.exec(String(v)); return m ? { k: m[0], at: Number(m[1] + m[2]), say: sayRaw_({ when: m[0] + '-01T12:00', opts: { month: 'long', year: 'numeric' } }) } : null; }; }; /* because: should.now+persons */
/* AN END'S NAME: the root's own words for it (TASK_KINDS.endSay, tools/kinds.js), else its kinds' own names. because: should.now (show only what a person needs now; fewest parts) */
const endSay_ = (e, kinds) => sayWords_((TASK_KINDS.endSay || {})[e] || '') || kinds.join(' · ');
/* A TIMED CARD'S SHARE: its day (Today, Tomorrow, else its weekday and date), else its month, the grain that splits them into a few. because: should.now+persons (a person notices only so much at once) */
const dayOf_ = t => { const d = new Date(t.slice(0, ISO_DAY_LEN) + 'T12:00'), n = Math.round((d - new Date(new Date().toISOString().slice(0, ISO_DAY_LEN) + 'T12:00')) / 864e5); /* because: world:standards */
  return n === 0 ? sayRaw_({ w: 'today' }) : n === 1 ? sayRaw_({ w: 'tomorrow' }) : sayRaw_({ when: d, opts: { weekday: 'short', day: 'numeric', month: 'short' } }); };
/* THE SHELL'S OWN NUMBERS, ONE TABLE (owner, 14 Dec: a module's numbers named once): a topic's rank within its level (`topicRank`), the
   place of a task with no time (`never`, after every date), how much of a paint error is said and of its stack sent (`whySaid`,
   `stackSent`), the next-step warm-up's wait, retry and slice of work (`warmMs`, `warmRetryMs`, `warmSliceMs`), the most of a page kept
   for the next visit and the pause before keeping it (`lastMax`, `lastMs`), and the Enter key's code (`enterKey`). */
const SHELL_ = { topicRank: 1e4, never: 9e15, whySaid: 200, stackSent: 600, warmMs: 250, warmRetryMs: 200, warmSliceMs: 25, lastMax: 750000, lastMs: 300, enterKey: 13 };
const timeShare_ = (grain) => x => { const t = timeOf_(x); if (!ISO_DAY_START_RE.test(t)) return { k: '~', at: SHELL_.never, say: sayRaw_({ w: 'no-time' }) };
  const k = t.slice(0, grain); return { k, at: Date.parse(t.slice(0, ISO_DAY_LEN)), say: grain > 'YYYY-MM'.length ? dayOf_(t) : sayRaw_({ when: k + '-01T12:00', opts: { month: 'long', year: 'numeric' } }) }; }; /* because: world:standards */
/* A CARD'S SHARE: its kind's end, else its kind, else (timed) its day, then its month; never A–Z for timed tasks. */
const cardShare_ = [x => { const e = (TASK_KINDS.endOf || {})[x.kind]; return e ? { k: e, at: (TASK_KINDS.ends || []).indexOf(e), say: endSay_(e, [kindSay_(x)]) } : null; }, x => ({ k: x.kind, say: kindSay_(x) }), timeShare_(ISO_DAY_LEN), timeShare_('YYYY-MM'.length)];
let AT = 'stuff';
/* EVERY KIND (kinds.json `kinds`), the site's one reader (js/access.js and js/view.js read through it too); none before the kinds load. The
   shared files (js/shared-*.js) keep their own guard: the backend has no TASK_KINDS, and its jobs lend a KINDS_ of their own. */
const KINDS_ = () => (typeof TASK_KINDS === 'object' && TASK_KINDS.kinds) || {};
const kindMap_ = () => ({});
/* THE LIBRARY, KEYED BY LEARNING ACTIVITY (kinds.json `library`, step 3a): each activity's file, tab, prefix and key. A library row's
   activity is its `activity` when it has one (a task), else its kind (until that kind is folded into task). */
const LIBS_ = () => (typeof TASK_KINDS === 'object' && TASK_KINDS.library) || {};
const libAct_ = x => (x && x.activity && (LIBS_()[x.activity] || KINDS_()[x.activity]) ? x.activity : x && x.kind);
/* A RECORD'S DEFINITION (owner, 10 Dec: everything is a task): its activity's, when the activity defines its tasks (kinds.json activities.<a> `is`: icon, video), else its kind's. */
const defOf_ = x => KINDS_()[libAct_(x)] || KINDS_()[x && x.kind];
/* A RECORD'S DETAIL KIND (step 3a): a library row folded into task answers its activity's details (its activity's steps). */
const detailKind_ = x => libAct_(x);
/* THE FIRST SPLIT, FROM THE STORED DATA (owner, 10 Dec: the first screen is derived, kind first, then activity, then teaches...): the first
   stored detail (the record's own system words, `kind` and `activity` (SYSTEM_WORDS_), then each detail read from a row, in the door order: view.js stepOrder_) whose values
   across the rows number two or more. Its values are the home row and a record's place on it (kindOf_), each said by label_; no door or
   shelf name is typed anywhere (tools/checks/step-names.js). Worked out once a paint. because: word:derive */
/* the record's own words first: the schema's system words (schema.json task: kind, then activity, in its order), never a typed list */
const SYSTEM_WORDS_ = () => { const D = ((((TASK_KINDS.schema || {}).kinds || {}).task) || {}).details || {}; return Object.keys(D).filter(f => D[f] && D[f].system && D[f].type === 'word'); };
const topSplit_ = rows => { const fs = SYSTEM_WORDS_().concat(stepOrder_().filter(f => !(f.read && f.read.by === 'fn')).map(f => f.detail)).filter((f, i, a) => a.indexOf(f) === i);
  for (const f of fs) { const vs = new Set(); for (const x of rows) { const v = x && x[f]; if (v != null && v !== '' && typeof v !== 'object') { vs.add(String(v)); if (vs.size > 1) break; } }
    if (vs.size > 1 && rowOf_(f, [...vs], spellKey_, v => v).some.length > 1) return { f }; }
  return { f: 'kind' }; };
let TOP_ = null, TOP_AT_ = -1;
const topOf_ = () => { if (!TOP_ || TOP_AT_ !== DETAIL_PAINT_) { TOP_AT_ = DETAIL_PAINT_; TOP_ = { f: 'kind' }; /* what the rows ask of a kind meanwhile */ TOP_ = topSplit_(stuffTasksBuild_()); } return TOP_; };
const kindOf_ = x => { const v = x && x[topOf_().f]; return v == null || v === '' || typeof v === 'object' ? {} : { label: String(v) }; };
/* EVERY RECORD THE VIEWER MAY SEE: a kind's rows are DATA[<kind>s] or DATA[<its sheet tab>]. */
/* A ROW AS A RECORD THE VIEWER SEES (its hidden details left out, its kind said), made each build; the row it was made from is kept beside
   it, so what the row alone answers of a detail is kept with the row across paints while the viewer is the same (detailOwn_). */
/* ONE NOTE PER OBJECT (owner, 15 Dec: fewer parts): what is kept beside a row or a record lives in one map, each entry's parts its own:
   `src` the row a record was built from, `of` a row's record for a version ({v, x}), `sees` whether the viewer may see a record, `list` a
   record's listed row at an occurrence ({t, m, row}: learn.js listRowOf_). */
const REC_ = new WeakMap();
const recE_ = x => { let e = REC_.get(x); if (!e) REC_.set(x, e = {}); return e; };
const recSrc_ = x => { const e = x && typeof x === 'object' ? REC_.get(x) : null; return e ? e.src : undefined; };
/* A KIND'S FIXED TASKS BESIDE ITS KEPT ROWS (the owner's ideas among his tasks): one array while the kept rows are the same, so what was worked out of them is kept. */
const KIND_WITH_ = new WeakMap();
const kindTasksWith_ = (K, kept) => { const c = KIND_WITH_.get(kept); if (c && c.items === K.items) return c.rows; const rows = K.items.concat(kept); KIND_WITH_.set(kept, { items: K.items, rows }); return rows; };
/* A KIND'S ROWS WITH THE PAYLOAD LISTS IT NAMES (kinds.json `with.lists`: a tutor is a person): each listed row joined onto the kept row of the
   same id (its details added), else one row more; one array while the lists are the same, so what was worked out of them is kept. because: should.once */
const ROWS_WITH_ = new WeakMap();
const kindRowsWith_ = (K, kept) => { const ls = ((K.with || {}).lists || []).map(n => DATA[n]).filter(Array.isArray); if (!ls.length) return kept;
  const key = ls[0], c = ROWS_WITH_.get(key); if (c && c.kept === kept && c.ls.length === ls.length && c.ls.every((l, i) => l === ls[i])) return c.rows;
  const ids = [].concat((K.sheet || {}).id || [], (K.card || {}).id || (TASK_KINDS.card || {}).id || []), idOf = r => String((r && ids.map(f => r[f]).find(v => v != null && v !== '')) || ''), rows = Array.isArray(kept) ? kept.slice() : [], at = new Map(rows.map((r, i) => [idOf(r), i]));
  ls.forEach(l => l.forEach(r => { const id = idOf(r), i = id ? at.get(id) : undefined; if (i === undefined) { at.set(id, rows.length); rows.push(r); } else rows[i] = Object.assign({}, rows[i], r); }));
  ROWS_WITH_.set(key, { kept, ls, rows }); return rows; };
/* a row of an activity that defines its tasks is a task carrying that activity (kinds.json activities.<a> `is`). */
/* ONE RECORD A ROW A VERSION (owner, 13 Dec: slowness): a row's record is kept on the row while the data's version and the viewer are the same,
   so a step that narrows the library builds the list again without building each record again (no reader changes one: tools/checks/build-once.js). */
/* MAY THE VIEWER SEE IT, ONCE A RECORD (owner, 13 Dec: slowness): a record is made anew for a new data version or viewer (recOf_), so its answer is kept on it. */
const recSees_ = x => { const e = recE_(x); if (e.sees !== undefined) return e.sees; return (e.sees = !!sees_(x)); };
let REC_V_ = ''; /* the build's version of the data, viewer and words (stuffTasksBuild_ sets it): a row's words are put on it when they come (learn.js learnRowsNow_) */
/* A RECORD IS MADE AGAIN ONLY WHEN ITS OWN WORDS CAME (1 Jan, rig: a question's words coming made every one of the library's ~17,000 records
   afresh, and each asked every detail again, ~0.35 s of a tap): kept by the data and viewer (REC_V_) and the words its row holds (LEARN.words by
   its wire), not by every word that came. tools/checks/rec-words.js */
const recWords_ = r => (typeof LEARN === 'object' && LEARN.words && r && r.row_id != null && typeof learnWire_ === 'function' ? LEARN.words[learnWire_(r)] : undefined);
/* A KIND'S OWN FIXED TASKS (kinds.json: chess, the icons, the shop) ARE NO DATA (build-passes, 1 Jan: ~120 remade at each data version of a first load): kept by the viewer alone (`fixed`). */
const recOf_ = (r, k, fixed) => { const v = (fixed ? stuffWho_(USER) : REC_V_) + '|' + k, o = r && typeof r === 'object' ? (REC_.get(r) || {}).of : null, w = o ? recWords_(r) : undefined; if (o && o.v === v && o.w === w) return o.x;
  const a = ((TASK_KINDS.activity || {})[k] || {}).is ? { kind: 'task', activity: k } : { kind: k }; const x = Object.assign({}, seenRow_(r, k), a); recE_(x).src = r; if (r && typeof r === 'object') recE_(r).of = { v, w: recWords_(r), x }; return x; };
/* ONE BUILD AT A TIME (owner's screen, 11 Dec: "Maximum call stack size exceeded"): counting the details asks records for their place
   (learn.js tickPlaceOf_), which asks this list; asked again while it is being built, it answers the list as it stands, never builds anew
   (once a build inside a build inside a build, for ever). tools/checks/build-reentry.js. */
let STUFF_BUILDING_ = null;
/* BUILT ONCE A VERSION (owner, 13 Dec: 8 s to show a card, each paint building ~17,500 records): kept while the data (store.js STUFF_V_), the
   answers (learn.js TRIED_V_), the library rows (learnRows_, one array while the same), the kinds and the viewer are the same; any write,
   load, save or entry moves STUFF_V_. A reader never changes a built record (tools/checks/build-once.js). because: should.now */
let STUFF_BUILT_ = new Map(), STUFF_BUILD_N_ = 0; const STUFF_KEEP_N_ = 8; /* the last few versions kept: a step warmed ahead (shell.js nextWarmSteps_) is built once, then found again when tapped */
let STUFF_KEEP_V_ = '';
const STUFF_WHO_ = new WeakMap(); let STUFF_WHO_N_ = 0;
const stuffWho_ = o => { if (!o || typeof o !== 'object') return String(o); if (!STUFF_WHO_.has(o)) STUFF_WHO_.set(o, ++STUFF_WHO_N_); return STUFF_WHO_.get(o); };
/* EACH LIST OF THE DATA AND EACH KIND'S OWN TASKS BY ITSELF, ITS LENGTH AND ITS ENDS (a list put in place, grown, or refilled without keep_ still moves the key). */
const stuffArrSig_ = v => (Array.isArray(v) ? stuffWho_(v) + ':' + v.length + ':' + stuffWho_(v[0]) + ':' + stuffWho_(v[v.length - 1]) : v && typeof v === 'object' ? stuffWho_(v) + ':' + Object.keys(v).length : String(v).length);
const stuffDataSig_ = () => Object.keys(DATA || {}).map(k => k + ':' + stuffArrSig_(DATA[k])).join(',') + '#' + Object.keys(KINDS_()).map(k => stuffArrSig_((KINDS_()[k] || {}).items)).join(','); /* its first and last row too: rows put in place of rows in the same list */
const stuffKey_ = () => [typeof STUFF_V_ === 'number' ? STUFF_V_ : '', typeof TRIED_V_ === 'number' ? TRIED_V_ : '', stuffWho_(DATA), stuffDataSig_(), typeof LEARN === 'object' && LEARN.words ? WORDS_V_ + ':' + (LEARN.again ? LEARN.again.size : '') : '', /* a record's words, come or given up */ stuffWho_(USER), stuffWho_(typeof learnRows_ === 'function' ? learnRows_() : null), stuffWho_(KINDS_()), typeof LOADS === 'object' ? LOADS.applied : ''].join('|');
function stuffTasksBuild_() {
  if (STUFF_BUILDING_) return STUFF_BUILDING_;
  const k = stuffKey_(), had = STUFF_BUILT_.get(k); if (had) { DETAIL_N_ = had.n; return had.out; } /* the counts that went with that build */
  const out = []; STUFF_BUILDING_ = out; STUFF_BUILD_N_++; REC_V_ = [typeof STUFF_V_ === 'number' ? STUFF_V_ : '', stuffWho_(USER)].join('|'); /* a record's own words keep it (recOf_), not every word that came */
  try { const got = stuffTasksFill_(out);
    if (stuffKey_() === k) { if (String(k).split('|')[0] !== STUFF_KEEP_V_) { STUFF_BUILT_.clear(); STUFF_KEEP_V_ = String(k).split('|')[0]; } /* a new data version: the old builds go */
      STUFF_BUILT_.set(k, { out: got, n: DETAIL_N_ }); if (STUFF_BUILT_.size > STUFF_KEEP_N_) STUFF_BUILT_.delete(STUFF_BUILT_.keys().next().value); }
    return got; } finally { STUFF_BUILDING_ = null; } /* a build that moved the version (a slice asked) is not kept */
}
/* the bare rows that stand for a kind's lists the deploy found rows in (tools/kinds-guest.js: each list's detail names, no value), while a guest's home waits for the payload */
const guestStubs_ = (k, K, rows) => { const L = (typeof GUEST_LISTS === 'object' && GUEST_LISTS) || {}; if (USER || window.PAYLOAD_IN || window.PAYLOAD_KEPT || STUFF.base.length || (Array.isArray(rows) && rows.length) || K.items) return [];
  return [k + 's', (K.sheet || {}).tab].concat((K.with || {}).lists || []).filter((n, i, a) => n && a.indexOf(n) === i && Array.isArray(L[n]) && !(Array.isArray(DATA[n]) && DATA[n].length))
    .map(n => Object.assign(Object.fromEntries(L[n].map(d => [d, true])), { _stub: true })); }; /* each detail its rows all hold, held (its end and its kind's word follow from it, view.js endAt_) */
function stuffTasksFill_(out) {
  Object.keys(KINDS_()).forEach(k => {
    const K = KINDS_()[k], kept0 = kindRowsWith_(K, DATA[k + 's'] || DATA[(K.sheet || {}).tab]), ask = (K.ask || {}).keep, kept = ask && DATA[ask] ? [].concat(DATA[ask], kept0 || []) : kept0, rows = K.items && Array.isArray(kept) ? kindTasksWith_(K, kept) : K.items /* a kind's own fixed tasks (kinds.json `items`: chess, the owner's ideas) */ || kept;
    if (Array.isArray(rows)) { const fixed = rows === K.items; rows.forEach(r => { const x = recOf_(r, k, fixed); if (recSees_(x)) out.push(x); }); }
    /* A KIND THE GUEST WILL SEE STANDS ON THE HOME ROW FROM THE FIRST PAINT (walk, 31 Dec: Place came 3.4 s late, before Person, under the finger):
       a bare record for each list the deploy found rows in (tools/kinds-guest.js), the home only, until the payload is in. tools/checks/kinds-guest.js */
    guestStubs_(k, K, rows).forEach(r => out.push(recOf_(r, k))); /* the backend sent these lists to a guest: seen by a guest, as its rows are */
    /* ONESELF IS ONE OF THE PEOPLE (a kind that signs in, from the schema: kindSignsIn_): the signed-in viewer's own row, from their sign-in when the payload holds none. because: persons */
    if (USER && kindSignsIn_(k) && !out.some(x => x.kind === k && ownCardOf_(x))) out.push(Object.assign({}, USER, { kind: k, [[].concat((K.sheet || {}).id || 'person_id')[0]]: USER.personId || USER.person_id || '' }));
    /* SIGN IN IS ONE OF THE PEOPLE (owner, 9 Dec): everyone, a guest too, sees the Sign in task (Sign out once signed in) in People (sign.js signTask_). */
    /* SIGNED IN, NO SIGN-OUT CARD AMONG THE PEOPLE (owner, 12 Dec: "Sign out" sorted among them): it is a tool on one's own card (kinds.json actions signout). */
    /* NEW TASK (owner, 20 Dec): signed in, the New task card among the tasks (sign.js newTask_), last under the kind whose rows a
       person owns and that is not the people (schema sheet.owner, kindSignsIn_: derived, no per-kind rule). */
    if (USER && !kindSignsIn_(k) && ((K.sheet || {}).owner || []).length && ownLists_().includes(k) /* only on the person's own list kinds, where it saves (audit, 26 Dec: it showed under Booking and saved a task). tools/checks/new-task-own.js */) { const nt = newTask_(k, [].concat((K.sheet || {}).id || 'id')[0]); recE_(nt).src = nt; out.push(nt); /* moved LAST under its kind once every record is in (below) */ }
    if (!USER && kindSignsIn_(k)) { const si = signTask_(k, [].concat((K.sheet || {}).id || 'person_id')[0]); recE_(si).src = si; /* its own row, so what is kept stays kept (view.js nextStepsLib_) */ const at = out.findIndex(x => x.kind === k); /* FIRST UNDER PERSON (owner, 13 Dec card spec) */ out.splice(at === -1 ? out.length : at, 0, si); }
  });
  /* the library and the questions (learn.js), as any kind's records. because: should.grow (what a person learns from is found like any other task) */
  learnRows_().forEach(r => { const x = recOf_(r, r.kind); if (recSees_(x)) out.push(x); });
  /* THE NEW TASK IS THE LAST OF ITS KIND (owner, 26 Dec, as Google Tasks: a blank task waiting at the bottom, never a button). tools/checks/new-task-last.js */
  out.filter(x => x._sign === 'new').forEach(nt => { out.splice(out.indexOf(nt), 1); let at = out.length; while (at > 0 && out[at - 1].kind !== nt.kind) at--; out.splice(at || out.length, 0, nt); });
  /* WHAT SERVES THE SAME END BELONGS TOGETHER: the records grouped by their kind's end (tools/kinds.js `endsOf`, derived), so the kinds'
     chips and the cards come end by end; in an end, each after another as they came. because: persons */
  const at = x => (TASK_KINDS.ends || []).indexOf((TASK_KINDS.endOf || {})[x.kind]);
  /* counted once for each set of records (the same DATA and as many records: a redraw counts nothing), over every record: a sample ranked
     level (3 of its values) beside exam and put it first, leaving GCSE under "Does not matter" (live, 7 Dec). */
  /* A SLICE COME IS COUNTED ALONE (a page recounted every record each time a slice came): records are known by their kind and id; while
     the data is the same and none has gone, only the new ones are counted into the values already seen. A record with no id, new data or
     fewer records: all counted afresh. */
  stepCount_(out);
  return out.map((x, i) => [at(x), i, x]).sort((a, b) => a[0] - b[0] || byTime_(a[2], b[2]) || a[1] - b[1]).map(e => e[2]);
}
/* THE QUESTIONS Find may ask, in kinds.json's detail order (because: word:derive (least work: code does it, not a person)); a record answers by its detail (the kind's own label for `type`). */
/* GENERAL BEFORE SPECIFIC, ONE RULE (owner, 7 Dec: no typed order number): a detail with fewer distinct values across every record the viewer
   may see comes first (DETAIL_N_, counted once per build of the records, stuffTasksBuild_), a detail no record answers last; a tie by the
   detail's own name (owner, 13 Dec: never kinds.json's file order; tools/checks/finder-ratchet.js). The Finder's ties and a card's pills both follow it. because: persons+should.once */
let DETAIL_N_ = {};
/* THE VALUES COUNTED BY WHAT CHANGED (owner, 13 Dec: slowness; each step that narrowed the library recounted every detail over every record,
   ~17,500 a tap): each detail's values held as counts, each record's own values kept by the record (the same object while the data is, shell.js
   recOf_), so a new set of records adds the new ones' values and takes back the gone ones'; a slice's values counted at build (learn.js
   learnSliceSets_) are held while a record of that slice is in view, the library's (learnCounts_) while it is the same. DETAIL_N_ is every detail's
   number of values over exactly the records in view. New data, or the answers' rule for a detail changing, counts afresh. because: should.now */
let DETAIL_C_ = null;
const heldOut_ = x => typeof LEARN_HELD_ === 'object' && (LEARN_HELD_.has(x) || LEARN_HELD_.has(recSrc_(x))); /* a paper never offered: withheld whole, or nothing to answer (learn.js) */
function stepCount_(out) {
  const L = typeof learnCounts_ === 'function' ? learnCounts_() : null, tried = !!triedKeys_().length, F = (TASK_KINDS.steps || []).filter(f => f.active !== false);
  const FS = TASK_KINDS.steps || [], fsig = FS.length + ':' + FS.filter(f => f.active === false).length;
  if (!DETAIL_C_ || DETAIL_C_.data !== DATA || DETAIL_C_.L !== L || DETAIL_C_.tried !== tried || DETAIL_C_.fs !== FS || DETAIL_C_.fsig !== fsig) { /* new details (a kind added) count afresh too */
    const rule = f => { const pre = !!L && (L.live || []).indexOf(f.detail) === -1 && !((L.tried || []).indexOf(f.detail) !== -1 && tried);
      return { pre, preSl: pre || (!!L && (L.sliceLive || L.live || []).indexOf(f.detail) === -1 && !((L.tried || []).indexOf(f.detail) !== -1 && tried)), plain: stepPlain_(f) }; };
    DETAIL_C_ = { data: DATA, L, tried, fs: FS, fsig, rule: new Map(F.map(f => [f, rule(f)])), cnt: new Map(F.map(f => [f, new Map()])), recs: new Map(), sl: new Map() };
    if (L) F.forEach(f => { if (DETAIL_C_.rule.get(f).pre) (L.sets[f.detail] || []).forEach(t => detailBump_(f, t, 1)); }); }
  out = out.filter(x => !heldOut_(x)); /* a paper never offered (learn.js LEARN_HELD_) is never counted, as the build's counts leave it */
  const C = DETAIL_C_, now = new Set(out);
  C.recs.forEach((c, x) => { if (!now.has(x)) { detailRecAdd_(c, -1); C.recs.delete(x); } });
  out.forEach(x => { if (!C.recs.has(x)) { const c = stepRecOf_(x, L, F); C.recs.set(x, c); detailRecAdd_(c, 1); } });
  DETAIL_N_ = {}; C.cnt.forEach((m, f) => { if (m.size) DETAIL_N_[f.detail] = m.size; });
}
const detailBump_ = (f, t, d) => { const m = DETAIL_C_.cnt.get(f); if (!m) return; const n = (m.get(t) || 0) + d; if (n > 0) m.set(t, n); else m.delete(t); };
/* ONE RECORD'S OWN PART OF THE COUNTS, by the same rules as ever: a detail counted at build for the library or a slice is not asked of the rows
   it was counted for; a plain column's one string is its value; any other answer as detailOwn_ gives it. */
function stepRecOf_(x, L, F) {
  const r = recSrc_(x), lib = !!L && !!r && LIB_ROW_.has(r), sets = !!L && !!r && !lib && typeof learnSliceSets_ === 'function' ? learnSliceSets_(r) : null;
  const inRest = !L || !r || (!lib && !sets), inRestB = !L || !(r && SLICE_ROW_.has(r) && typeof learnSliceSets_ === 'function' && learnSliceSets_(r)), fk = detailKind_(x), vals = [];
  F.forEach(f => { const R = DETAIL_C_.rule.get(f); if (f.kinds && f.kinds.indexOf(fk) === -1) return; if (R.pre ? !inRest : R.preSl ? !inRestB : false) return;
    new Set(R.plain ? detailPlainOwn_(f, x) : detailOwn_(f, x)).forEach(t => vals.push([f, t])); });
  return { vals, sets };
}
function detailRecAdd_(c, d) {
  c.vals.forEach(([f, t]) => detailBump_(f, t, d));
  if (!c.sets) return; const S = DETAIL_C_.sl, n = (S.get(c.sets) || 0) + d;
  if ((d > 0 && n === 1) || (d < 0 && n === 0)) DETAIL_C_.rule.forEach((R, f) => { if (R.preSl) (c.sets[f.detail] || []).forEach(t => detailBump_(f, t, d)); });
  if (n > 0) S.set(c.sets, n); else S.delete(c.sets);
}
/* A DETAIL READ FROM A COLUMN AS IT IS (no function, money, cut, school, spec or kind): a string its one value, a list each (stuffTasksBuild_, tools/learn-paths.js). */
const stepPlain_ = f => !f.school && !(f.read && f.read.by === 'fn') && !f.spec && !f.money && !f.cut;
const stepOrder_ = () => { const F = (TASK_KINDS.steps || []).filter(f => f.active !== false); /* a detail set `active: false` is never asked. because: should.now */
  /* A SCORE COMES LAST (owner, 7 Dec): what was got is said after what the task is, on every card and in the Finder (declared `attempt`, view.js attemptLast_). */
  const n = f => DETAIL_N_[f.detail] || Infinity, last = attemptLast_;
  return F.map(f => [f]).sort((a, b) => last(a[0]) - last(b[0]) || n(a[0]) - n(b[0]) || (a[0].detail < b[0].detail ? -1 : a[0].detail > b[0].detail ? 1 : 0)).map(x => x[0]); };
/* A DETAIL'S DETAIL ON A ROW: its own name, else that name as the rows spell columns (examBoard is exam_board, topic is topics), else the column it reads (`read.col`). because: word:derive (least work: code does it, not a person) */
const DETAIL_COLS_ = new Map(); /* each detail's candidate columns, worked out once (it was a regex per record per detail). because: should.now */
const detailCol_ = (f, x) => { let cs = DETAIL_COLS_.get(f); if (!cs) { const v = n => { const s = colName_(n); return [n, s, s + 's']; }; cs = [...new Set(v(f.detail).concat(f.read && f.read.by === 'row' ? v(f.read.col) : []))]; DETAIL_COLS_.set(f, cs); }
  for (const c of cs) if (x[c] != null && x[c] !== '') return c; return undefined; };
/* ONE VALUE IS ONE VALUE (owner, 13 Dec: Science › KS2 offered "KS1, Animals, including humans", a paper's name cut at its commas): a detail
   that holds several values comes as an array (settings.json oneSchema `list`; tools/lib/clean.js lists, the backend's LIST_FIELDS), each
   of its tasks one value; a string is one value, whatever commas it holds. No reader splits a value (tools/checks/real-lists.js). because: word:word */
/* ONE WORD, ONE SENSE (isced.json school.uk): a school word in a record's level, key stage or exam is a key stage when the school years
   name it a stage, an exam when they name it an exam, else a qualification (the Level); so each is its own question, whatever cell it was
   typed in (the schema's `school`). An exam says the stage it ends; once an exam is chosen, a record answers only the stages that exam ends. because: word:word (the site uses each word in one sense only), true-now, world:isced */
const schoolSense_ = v => (SCHOOL_STAGES.indexOf(v) !== -1 ? 'stage' : EXAM_ORDER_.indexOf(v) !== -1 ? 'exam' : 'qualification');
const examStages_ = e => SCHOOL_STAGES.filter(st => SCHOOL_.exams[st] === e);
/* a record's school words: every value of each cell a detail with a `school` sense reads (a list each of its tasks). */
/* (each school detail read from its column as the row spells it, detailCol_: a card's `key_stage` is its keyStage; read by the detail's own name only, STA's KS2 English papers stated no stage and took both of SATs', KS1 too, live 26 Dec) */
let SCHOOL_AT_ = null, SCHOOL_STEPS_ = []; const schoolSteps_ = () => { const F = TASK_KINDS.steps || []; if (SCHOOL_AT_ !== F) { SCHOOL_AT_ = F; SCHOOL_STEPS_ = F.filter(f => f.school); } return SCHOOL_STEPS_; }; /* the school steps once a list of steps, not once a record */
const schoolWords_ = x => [...new Set([].concat(...schoolSteps_().map(f => { const c = detailCol_(f, x); return [].concat(c == null ? [] : x[c]).map(t => String(t).trim()); })).filter(Boolean))];
/* A STAGE IS ITS OWN COUNTRY'S WORD (owner, 26 Dec: key stage is a UK term, never above or under Brazil): with a country other than the UK
   chosen, a record's school words are that country's own (settings.json iscedLevels school.<country>): its stage from the years its skills
   name (a BNCC code EFnn is the nn-th ano, EM the Ensino Médio), a level only one of that country's (levels `country`); no UK stage, exam or
   level is said there. The country step comes first wherever cards differ by country (nextStepsNow_). tools/checks/country-stage.js */
/* A COUNTRY ONLY WHERE ITS OWN STAGE WORDS HOLD THE CHOSEN STAGE (owner, 26 and 30 Dec: key stage is a UK term, so Brazil is never offered
   under KS3 or KS4; choosing it there dropped the stage and the path stepped back, tap-still 1 Jan): once a stage is on the path, a country
   value is offered only if that country's school years name it. tools/checks/country-some.js */
const stageKeeps_ = (step, v) => { if (step.detail !== 'country') return true; const st = STUFF.filters.map(c => c.value).filter(x => x !== ANY_ && schoolSense_(x) === 'stage'); if (!st.length) return true;
  const S = SHARED_SETTINGS.school || {}, cc = Object.keys(S).find(k => k !== 'uk' && [countryName_(k), sayCountry_(k)].indexOf(v) !== -1); if (!cc) return true;
  const own = new Set(((S[cc] || {}).years || []).map(y => y.stage)); return st.every(x => own.has(x)); };
let CHOSEN_CC_ = [null, -1, ''];
const chosenCountry_ = () => { const F = STUFF.filters; if (CHOSEN_CC_[0] === F && CHOSEN_CC_[1] === DETAIL_PAINT_) return CHOSEN_CC_[2];
  const c = F.find(c => c.detail === 'country' && c.value !== ANY_ && c.value != null), S = SHARED_SETTINGS.school || {}; let cc = '';
  if (c) cc = Object.keys(S).find(k => k !== 'uk' && [countryName_(k), sayCountry_(k)].indexOf(c.value) !== -1) || '';
  CHOSEN_CC_ = [F, DETAIL_PAINT_, cc]; return cc; };
const sayCountry_ = k => { try { return new Intl.DisplayNames([lang_()], { type: 'region' }).of(k.toUpperCase()) || ''; } catch (e) { return ''; } };
const countryStages_ = (x, cc) => { const Y = ((SHARED_SETTINGS.school || {})[cc] || {}).years || [], C = curriculumOf_(x), name = countryName_(cc), em = (Y.find(y => /médio/i.test(y.stage)) || {}).year;
  return [...new Set((C.skill || []).filter(s => (C.skillIn || {})[s] === name).map(s => { const m = /^EF(\d\d)/.exec(s), yr = m ? +m[1] : /^EM/.test(s) ? em : null; return (Y.find(y => y.year === yr) || {}).stage; }).concat(paperStages_(x, cc)).filter(Boolean))]; };
/* A COUNTRY'S OWN PAPER, ITS STAGE (owner, 27 Dec: ENEM → Ensino Médio; OBMEP by its Nível): the stage whose exam the paper's board is
   (settings.json school.<cc>.exams: Ensino Médio's is ENEM), or the stages at the ISCED level of the country's own level whose tier the
   paper's is (levels list: Nível 1-2 Ensino Fundamental, ISCED 2, the anos finais; Nível 3 Ensino Médio). Never a UK key stage.
   tools/checks/paper-stage.js */
const paperStages_ = (x, cc) => { const S = (SHARED_SETTINGS.school || {})[cc] || {}, Y = S.years || [], b = String((x && x.exam_board) || '').trim(), t = String((x && x.tier) || '').trim();
  const byExam = Object.keys(S.exams || {}).filter(st => b && S.exams[st] === b);
  const lv = t ? ((SHARED_SETTINGS.levels || {}).list || []).filter(l => l.country === cc && (l.tiers || []).indexOf(t) !== -1) : [];
  return byExam.concat(...lv.map(l => [...new Set(Y.filter(y => y.isced === l.isced).map(y => y.stage))])); };
const countryWords_ = (f, x, cc) => { if (f.school === 'stage') return countryStages_(x, cc); if (f.school === 'exam') return [];
  const own = new Set(((SHARED_SETTINGS.levels || {}).list || []).filter(l => l.country === cc).map(l => l.level)); return schoolWords_(x).filter(v => own.has(v)); };
const schoolOwn_ = (f, x) => { const cc = chosenCountry_(); if (cc) return countryWords_(f, x, cc); const all = schoolWords_(x), exams = all.filter(v => schoolSense_(v) === 'exam');
  /* AN EXAM ANSWERS UNDER A CHOSEN STAGE ONLY WHERE THE RECORD STILL ANSWERS THAT STAGE WITH IT CHOSEN (build sweep, 23 Dec: Practicals › any ›
     KS4 offered A-Level, held by two GCSE+A-Level records whose stages come only from their exams; choosing it left them at KS5 alone, the
     screen emptied and the path stepped back): a stage the record states keeps every exam it holds (stage-stays); else only the exams that
     end a chosen stage (an exam the school years give no stage stays). The same rule the stage step reads below, so offer and keep agree. */
  if (f.school === 'exam') { const st = STUFF.filters.map(c => c.value).filter(v => schoolSense_(v) === 'stage');
    if (!st.length || all.some(v => schoolSense_(v) === 'stage' && st.indexOf(v) !== -1)) return exams;
    return exams.filter(e => { const s = examStages_(e); return !s.length || s.some(x => st.indexOf(x) !== -1); }); }
  if (f.school !== 'stage') return all.filter(v => schoolSense_(v) === f.school);
  const chosen = STUFF.filters.map(c => c.value).filter(e => exams.indexOf(e) !== -1);
  /* A STAGE THE RECORD STATES IS ITS OWN, whatever exam is chosen; only the stages worked out from its exams narrow to the chosen exam's
     (sweep, 22 Dec: Info cards › any › KS4 offered A-Level, and choosing it turned a card's stated KS4 into KS5 alone, so the screen emptied) */
  const stated = all.filter(v => schoolSense_(v) === 'stage'), from = (chosen.length ? chosen : exams).map(examStages_);
  /* (and only it: STA's KS2 English papers, stated KS2 and holding SATs, which spans KS1 and KS2, were listed under KS1, live 26 Dec) */
  return [...new Set(stated.concat(...from.map(e => (e.some(v => stated.indexOf(v) !== -1) ? e.filter(v => stated.indexOf(v) !== -1) : e))))]; }; /* (an exam narrowed to the stages the record states where it spans them, else whole: a practical stating 'SATs, KS3, GCSE' spans KS1 to KS4) */
/* A KIND'S NAME, ONE CASING: the kind's label (else its key) in sentence case, wherever it is said. because: word:word (the site uses each word in one sense only) */
/* A RECORD NAMED FOR A PERSON IS REACHED THROUGH THAT PERSON (owner, 4 Dec: no Answers menu or kind row; teachers and carers reach a learner's
   answers through the learner): a kind whose rows are `named` (kinds.json answer `rows.named`) says, where a kind is said, the person it is of. because: persons */
function kindSay_(x) { if (x && x.bestRate != null) return label_(x.kind, 'place'); /* A PLACE IS NOT A PERSON CARD (owner, 26 Dec; live: The Wimbledon Quarter on the Person step): a row holding a place's own detail (its best rate, as cardName_ tells a place) says Place, its own first-step value. tools/checks/finder-person.js */ const l = kindOf_(x).label; return l ? label_(x.kind, l) : capFirst_(x.kind || ''); } /* a declared function: the Finder's kind detail reads it by name (kinds.json read.by fn) */
/* A RECORD IS ABOUT ITS FIRST TOPIC: a detail marked `primary` (the schema) is answered by the first value of its list only, the topic the
   record is written for; the rest are mentions, never a chip that opens it. because: word:shows (something false shown makes a person know less) */
/* ONCE A PAINT (a phone, and every check: a paint asked each of 17,000 records each detail four or five times over, by the row, its ends,
   its values, its nesting and what the path keeps): a record's answer to a detail is kept until the next paint begins (paintPath_), when
   anything it reads (an answer, a tick, the clock) may have changed.
   Kept on the record itself under a symbol (no detail: Object.keys and JSON never see it), by the detail's own small number. */
let DETAIL_PAINT_ = 0, STEP_IX_ = 0;
/* WHAT A RECORD ANSWERS IS KEPT WHILE NOTHING IT READS HAS CHANGED (owner: slow once signed in; 14 Dec, a Task tap as the owner worked a record's
   details out ~497,000 times, every library record's answer-moved details again at each paint and each step warmed ahead): kept by its data and
   viewer (stuffKey_), the answers (TRIED_V_) and the minute (a time detail: Today, This week), asked once a paint; never by the paint alone. */
let DETAIL_VER_ = '', DETAIL_VER_AT_ = [], DETAIL_VER_N_ = 0;
/* compared as numbers, never a string built at each ask (15 Dec: ~470,000 asks a tap each built one, garbage the collector then swept); DETAIL_VER_N_ counts the versions made (tools/checks/tap-work.js) */
const detailVer_ = () => { const a = DETAIL_VER_AT_, an = typeof ANS_V_ === 'number' ? ANS_V_ : 0, tr = typeof TRIED_V_ === 'number' ? TRIED_V_ : 0, st = typeof STUFF_V_ === 'number' ? STUFF_V_ : 0; /* an answer or new data between paints counts at once */
  if (a[0] !== DETAIL_PAINT_ || a[1] !== an || a[2] !== tr || a[3] !== st) { DETAIL_VER_AT_ = [DETAIL_PAINT_, an, tr, st]; DETAIL_VER_N_++; DETAIL_VER_ = stuffKey_() + '|' + an + '|' + stuffWho_(USER) + '|' + Math.floor(Date.now() / 6e4); } return DETAIL_VER_; };
const DETAIL_SYM_ = Symbol('steps'), DETAIL_NO_ = Symbol('detail'), DETAIL_PURE_SYM_ = Symbol('pure');
/* A DETAIL THAT READS ONLY THE RECORD (its column, cut, split or first word; no function, school stage, price or viewer): its answer is the
   row's own, kept with the row it was made from (recOf_) for as long as the row lives and the viewer is the same, across paints. */
const DETAIL_PURE_SRC_ = Symbol('pure answers'); /* kept on the row itself (never enumerable): a property read, not a WeakMap's lookup, once per record per detail (learn-paths: detailOwn_ the build's hottest line) */
const detailPure_ = f => !f.school && !f.money && !f.spec && !(f.read && f.read.by === 'fn'); /* a subject (`spec`) is said by the maker chosen before it on the path (view.js subjectMakerOn_), so never kept past a paint */
let STEADY_ = [null, null], DETAIL_DECIDE_N_ = 0; /* a detail's steadiness decided, counted (tools/checks/tap-work.js): once a detail, never once an ask */
const detailSteady_ = f => { const L = typeof learnCounts_ === 'function' && learnCounts_(); if (!L || !L.moves) return false; const n = triedKeys_().length ? 1 : 0; if (STEADY_[0] !== L || STEADY_[3] !== n) STEADY_ = [L, new Set(L.moves), new Set(L.tried || []), n, new Map()];
  let v = STEADY_[4].get(f); if (v === undefined) { DETAIL_DECIDE_N_++; STEADY_[4].set(f, v = !STEADY_[1].has(f.detail) || (STEADY_[2].has(f.detail) && !n)); } return v; }; /* once a detail while the counts and whether there are answers are the same */ /* one moved only by answers is steady while the viewer has none */
/* ONE MOVED ONLY BY THE READER'S LANGUAGE (tools/learn-paths.js `lang`; `langTried` too while the viewer has no answers): kept with its row by
   language, never worked out again each paint or for each listed copy (tap-work, 26 Dec: country, outOf, yourMark and type asked twice a task). */
let LANG_STEADY_ = [null, -1, null], DETAIL_LANG_SRC_ = Symbol('language answers'), DETAIL_SPEC_SRC_ = Symbol('subject answers');
const detailLang_ = f => { const L = typeof learnCounts_ === 'function' && learnCounts_(); if (!L || !L.lang) return false; const n = triedKeys_().length ? 1 : 0;
  if (LANG_STEADY_[0] !== L || LANG_STEADY_[1] !== n) LANG_STEADY_ = [L, n, new Set(L.lang.concat(n ? [] : L.langTried || []))]; return LANG_STEADY_[2].has(f.detail); };
/* A SCHOOL DETAIL IS STILL WHILE NOTHING IT READS IS CHOSEN (schoolOwn_: a record's stages narrow only by a chosen exam, its exams only by a
   chosen stage, its qualifications by nothing): its answer then reads only the record, so it is kept with the row as a steady detail's is, and asked afresh only once one is chosen. */
const schoolStill_ = f => !!f.school && !chosenCountry_() && !STUFF.filters.some(c => c.value !== ANY_ && c.value != null && (f.school === 'stage' ? EXAM_ORDER_ : f.school === 'exam' ? SCHOOL_STAGES : []).indexOf(c.value) !== -1);
/* ONE SOURCE FOR WHAT A SUBJECT IS SAID AS (25 Dec, path-files-backed: a subject chosen with no maker, then AQA › subject kept the maker-less
   names in the answers carried from paint to paint): the record's version and whether a maker stands before the subject (view.js
   subjectMakerOn_); every keeping of a `spec` answer keys on it, the build's too (tools/learn-paths.js moves). */
const specAt_ = () => { detailVer_(); return DETAIL_VER_N_ * 2 + (typeof subjectMakerOn_ === 'function' && subjectMakerOn_() ? 1 : 0); }; /* a number, never the version's long key: one copy a record held 1 GB and crashed a phone's page (paper-cards, 25 Dec) */
const detailOwn_ = (f, x) => { const s0 = x && x[DETAIL_SYM_]; if (!s0 && (!x || typeof x !== 'object' || Object.isFrozen(x))) return detailOwnNow_(f, x); /* a record already holding its kept answers is not frozen: asked once, not each call */
  const i = f[DETAIL_NO_] != null ? f[DETAIL_NO_] : (f[DETAIL_NO_] = STEP_IX_++);
  /* A LIBRARY CARD'S OR BOOK'S ANSWER THAT NO ANSWER OR CHOICE MOVES (learn.js learnCounts_ `moves`, proven at build) is kept with its row too */
  const pure = f[DETAIL_PURE_SYM_] !== undefined ? f[DETAIL_PURE_SYM_] : (f[DETAIL_PURE_SYM_] = detailPure_(f)); /* a detail's own nature, asked once */
  let s = s0;
  if (!s) { s = { at: '', v: [], pat: -1, p: [], src: undefined }; Object.defineProperty(x, DETAIL_SYM_, { value: s, writable: true, configurable: true, enumerable: false }); } /* defined once a record (never enumerable: a copy made by Object.assign starts its own); its row read once with it, not a WeakMap's lookup a detail */
  const src = (pure || (!f.spec && detailSteady_(f)) || schoolStill_(f)) && (s.src !== undefined ? s.src : (s.src = recSrc_(x))); /* a row not yet known is asked again */
  if (src && (pure || s.lib === src || ((LIB_ROW_.has(src) || SLICE_ROW_.has(src)) && (s.lib = src)))) { /* a library row once known stays one: asked once a record, not each detail */ let p = src[DETAIL_PURE_SRC_]; if (!p || p.u !== USER) { p = Object.assign([], { u: USER }); if (Object.isExtensible(src)) Object.defineProperty(src, DETAIL_PURE_SRC_, { value: p, writable: true, configurable: true, enumerable: false }); } const o = p[i]; if (o !== undefined) return o; const b = SLICE_ROW_.has(src) && typeof learnSliceAns_ === 'function' ? learnSliceAns_(src, f) : undefined; return (p[i] = b !== undefined ? b : detailOwnNow_(f, x)); }
  /* A DETAIL THAT READS ONLY THE RECORD is kept while the record's data, viewer, answers and minute are (detailVer_); one read by a function
     (the answer, the clock), a school's or a price is asked again each paint, as ever (tools/checks/tick-counts.js). */
  if (!f.spec && !f.school && !f.money && detailLang_(f)) { const src = s.src !== undefined ? s.src : (s.src = recSrc_(x)); /* a row not yet known: kept with the record itself */
    const h = src && Object.isExtensible(src) ? src : x; let m = h[DETAIL_LANG_SRC_]; if (!m || m.u !== USER) { m = { u: USER }; Object.defineProperty(h, DETAIL_LANG_SRC_, { value: m, writable: true, configurable: true, enumerable: false }); }
    const a = m[lang_()] || (m[lang_()] = []), o = a[i]; return o !== undefined ? o : (a[i] = detailOwnNow_(f, x)); }
  if (f.spec) { const k = specAt_(); /* A SUBJECT (`spec`) is said by the maker on the path (view.js subjectMakerOn_): kept while the record's version and that are */
    const src = s.src !== undefined ? s.src : (s.src = recSrc_(x)), h = src && Object.isExtensible(src) ? (src[DETAIL_SPEC_SRC_] || (Object.defineProperty(src, DETAIL_SPEC_SRC_, { value: {}, writable: true, configurable: true, enumerable: false }), src[DETAIL_SPEC_SRC_])) : s; /* on the row, so every listed copy of a record shares it (tap-work, 26 Dec: subject asked twice a task) */
    const sp = h.sp && h.sp.at === k ? h.sp : (h.sp = { at: k, v: [] }); const o = sp.v[i]; return o !== undefined ? o : (sp.v[i] = detailOwnNow_(f, x)); }
  if (!f.school && !f.money) { const ver = detailVer_(); /* a function-read detail too: its inputs (answers, marking data, rows) all move detailVer_ */ if (s.at !== ver) { s.at = ver; s.v = []; } const o = s.v[i]; return o !== undefined ? o : (s.v[i] = detailOwnNow_(f, x)); }
  if (s.pat !== DETAIL_PAINT_) { s.pat = DETAIL_PAINT_; s.p = []; }
  const o = s.p[i]; return o !== undefined ? o : (s.p[i] = detailOwnNow_(f, x)); };
const detailOwnNow_ = (f, x) => { if (f.school) return schoolOwn_(f, x);
  if (f.money && x && typeof x === 'object' && !sees_(x, detailCol_(f, x) || f.detail)) return []; /* a price only where the viewer may see it (no price to a child) */
  /* A DETAIL READ BY A FUNCTION (details `read.by: fn`, col 'fn.prop': a part and sub-part split from the row's own part), else its column: what the task itself says. because: site.form */
  const fn = f.read && f.read.by === 'fn' && (f[DETAIL_FN_SYM_] || (Object.isExtensible(f) ? (f[DETAIL_FN_SYM_] = String(f.read.col).split('.')) : String(f.read.col).split('.'))), /* kept on the detail itself */ c = fn ? null : detailCol_(f, x), F = fn && self[fn[0]] /* the function looked up once an ask, not three times (a page's global is a slow read on a phone's window) */, w = fn ? (typeof F === 'function' ? (fn.length > 1 ? (fnParts_(fn[0], x, F) || {})[fn[1]] : F(x)) : '') : x[c];
  /* ONE STRING, READ ONCE PER DETAIL (a paint counts every detail's values over 17,000 records, a second a page): what a column's words say is
     a function of the words and the detail alone, kept by both; the answer is shared, so it is never changed by whoever asks. */
  return fn || c == null ? detailRead_(f, w, c, x) : detailPlainOwn_(f, x); };
/* A FUNCTION THAT ANSWERS SEVERAL PARTS (cardScore_: of, got, mark; curriculumOf_: country, skill) is asked once a record while nothing it
   reads has moved (detailVer_ and the paint, as detailOwn_ keeps), not once a part (learn-paths: a build's hottest calls). */
const FN_PARTS_SYM_ = Symbol('fn parts');
const fnParts_ = (name, x, G) => { const F = G || self[name]; if (!x || typeof x !== 'object' || !Object.isExtensible(x)) return F(x);
  detailVer_(); const v = DETAIL_VER_N_, pt = DETAIL_PAINT_; let m = x[FN_PARTS_SYM_]; /* the version by its number (no key string built a call), the one holder reused */
  if (!m) { m = { v, pt, by: {} }; Object.defineProperty(x, FN_PARTS_SYM_, { value: m, writable: true, configurable: true, enumerable: false }); } else if (m.v !== v || m.pt !== pt) { m.v = v; m.pt = pt; m.by = {}; }
  return name in m.by ? m.by[name] : (m.by[name] = F(x)); };
const DETAIL_STR_ = new WeakMap(); const DETAIL_FN_SYM_ = Symbol('fn');
/* A PLAIN DETAIL'S ANSWER, ONE WAY FOR THE COUNTS AND THE ANSWERS ALIKE (owner, 15 Dec: fewer parts): a column's words read as detailOwnNow_
   reads them, straight, without the record's own keeping around it (the counts and the answers hold their own). */
const detailPlainOwn_ = (f, x) => { const c = x && typeof x === 'object' ? detailCol_(f, x) : undefined; if (c == null) return detailOwn_(f, x); const w = x[c];
  if (typeof w !== 'string' || f.whole) return detailRead_(f, w, c, x);
  const S = DETAIL_STR_.get(f) || (DETAIL_STR_.set(f, new Map()), DETAIL_STR_.get(f)); const k = f.spec ? subjectMaker_(x) + '\u0001' + w : w; /* a subject is said as its maker says it (view.js subjectSplit_) */
  let o = S.get(k); if (!o) S.set(k, o = Object.freeze(detailRead_(f, w, undefined, x))); return o; };
const detailRead_ = (f, w, c, x) => {
  /* one pass, the same steps in order (a subject taught said by its subject and level; nothing empty or an object; as words; its note cut; nothing empty) */
  const src = Array.isArray(w) ? w : [typeof w === 'string' ? w.trim() : w], cut = f.cut ? new RegExp(f.cut) : null, l = [];
  for (let j = 0; j < src.length; j++) { let t = src[j]; if (t && typeof t === 'object' && t.subject) t = [t.subject, t.level].filter(Boolean).join(' ');
    if (t == null || t === '' || typeof t === 'object') continue; t = String(t); if (cut) t = t.replace(cut, '').trim(); if (t) l.push(t); }
  const m = f.spec ? l.map(t => subjectSplit_({ subject: t, exam_board: x && x.exam_board }).subject) : l; /* Biology A is a spec of Biology, not a subject. because: persons (a task belongs with the end it was made for) */
  return f.primary && c && c !== f.detail ? m.slice(0, 1) : m; }; /* a record's own list (a question's topics), its first; a list held under the detail's own name (a paper's `topic`: its questions' firsts, learn.js) each of them. because: persons (a person notices only so much at once) */
const detailDef_ = name => (TASK_KINDS.steps || []).find(f => f.detail === name) || { detail: name };
/* A TOPIC'S PLACE: a value that is a linked topic (js/topic-order.js, tools/topic-order.js) sorts by its concept's place in its web, before
   the unlinked, which keep their share order. because: should.grow */
const topicAt_ = v => (typeof TOPIC_ORDER === 'object' && TOPIC_ORDER[v]) || null;
const byTopic_ = (a, b) => { const x = topicAt_(a), y = topicAt_(b); return !x || !y ? (x ? -1 : y ? 1 : 0) : x[0] - y[0] || x[1] - y[1]; };
/* ONE NAME, ONE CHIP: values that spell the same name (spellKey_: case, spaces, marks) are one answer, said as first met. because: word:word (the site uses each word in one sense only) */
/* EACH RECORD'S ANSWERS TO ONE DETAIL, IN THE LIST'S ORDER, ONCE A PAINT (live, 9 Dec: a slice's ~9,000 questions asked each detail one call at a
   time, ~2 s at 4x): a question's answer to a detail that does not move is read straight from its slice's build (learn.js learnSliceAns_, a
   place per row); every other answer as detailOwn_ gives it. The same answers, read in one pass. */
const DETAIL_ANS_ = new WeakMap();
/* THE SAME RECORDS, THE SAME ANSWERS, ACROSS PAINTS (15 Dec: a tap paints twice, and each paint asked the ~8,000 cards in view every detail
   again, ~0.4 s): a list of the very records of one of the last asked, in its order, keeps its answers while the data, viewer, answers and minute
   are the same (detailVer_); a school's or a price's are asked again each paint, as their own answers are (detailOwn_). */
let DETAIL_ANS_LAST_ = [], ANS_ASKED_ = 0;
const sameList_ = (a, b) => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]));
/* THE SIGN IN AND NEW TASK CARDS ASIDE (owner, 20 Dec): made in the page and never split on (paintPath_ `real`), so a list with them and the
   same list without them share one set of answers; theirs are asked alone. */
const SIGN_CORE_ = new WeakMap();
function detailAnswers_(tasks, f) {
  if (!tasks.some(signTaskOf_)) return detailAnswersOf_(tasks, f);
  const core = SIGN_CORE_.get(tasks) || (SIGN_CORE_.set(tasks, tasks.filter(x => !signTaskOf_(x))), SIGN_CORE_.get(tasks)), A = detailAnswersOf_(core, f); let j = 0;
  return tasks.map(x => (signTaskOf_(x) ? detailPlainOwn_(f, x) : A[j++])); }
/* the library's books (LEARN.books: info cards, inserts, texts), as a set while the list is the same */
let BOOKS_SET_ = [null, null];
const booksSet_ = () => { const b = typeof LEARN === 'object' && LEARN.books; if (BOOKS_SET_[0] !== b) BOOKS_SET_ = [b, new Set(b || [])]; return BOOKS_SET_[1]; };
function detailAnswersOf_(tasks, f) {
  let c = DETAIL_ANS_.get(tasks);
  if (!c || c.at !== DETAIL_PAINT_) { const ver = detailVer_(), keep = DETAIL_ANS_LAST_.find(L => L.ver === ver && sameList_(L.list, tasks)) || null;
    const sa = specAt_(); c = { at: DETAIL_PAINT_, ver, sa, list: tasks, m: new Map(keep ? [...keep.m].filter(([g]) => !g.school && !g.money && (!g.spec || keep.sa === sa)) : []), slots: keep ? keep.slots : null };
    DETAIL_ANS_.set(tasks, c); DETAIL_ANS_LAST_ = [c].concat(DETAIL_ANS_LAST_.filter(L => L !== keep)).slice(0, 4); } /* the last four lists asked (a tap and the way back) */
  const had = c.m.get(f); if (had) return had;
  ANS_ASKED_ += tasks.length; /* the records asked, counted (tools/checks/tap-work.js) */
  if (!c.slots) c.slots = typeof learnSliceOf_ === 'function' ? tasks.map(x => { const r = recSrc_(x), s = r && SLICE_ROW_.has(r) && learnSliceOf_(r);
    if (!s || !s.cols || !s.ids) return null; const p = learnSliceAt_(s, r); return p === undefined ? null : [s, p]; }) : [];
  /* A PLAIN COLUMN'S WORDS READ STRAIGHT (15 Dec: the first Task tap asked ~470,000 answers, most a column's one string): its answer is the
     string's, read once per string as detailOwnNow_ reads it (DETAIL_STR_), without the record's own keeping around it. */
  const plain = stepPlain_(f);
  const steady = detailSteady_(f), a = new Array(tasks.length);
  /* NO LIBRARY CARD ANSWERS IT (learn.js learnCounts_ `sets`: every card's and book's answers, counted at build; one no answer moves): a card or
     book is not asked it (15 Dec: a Docket detail, a lesson's place or length, was asked of ~8,000 paper cards on the first tap). */
  const L = steady && learnCounts_(), libNone = !!L && !!L.sets && !(L.sets[f.detail] || []).length, live = !!L && (L.live || []).indexOf(f.detail) !== -1, books = live && booksSet_(); /* a live detail (too many values to list: topic) is never "answered by no book": a book (an info card) holds its own topics (path-files-backed: Info cards › Astronomy › topic kept nothing); a paper's card is asked its questions, as before */
  for (let i = 0; i < tasks.length; i++) { const sl = steady && c.slots[i];
    if (sl && !learnSliceMv_(sl[0]).has(f.detail)) { const k = sl[0].cols[f.detail], j = k ? k[1][sl[1]] : 0; a[i] = j ? k[0][j - 1] : SLICE_NONE_; }
    else if (libNone && LIB_ROW_.has(recSrc_(tasks[i]) || tasks[i]) && !(books && books.has(recSrc_(tasks[i]) || tasks[i]))) a[i] = SLICE_NONE_;
    else if (plain) a[i] = detailPlainOwn_(f, tasks[i]);
    else a[i] = detailOwn_(f, tasks[i]); }
  c.m.set(f, a); return a; }
const detailValues = (tasks, f) => { const m = new Map(), A = detailAnswers_(tasks, f); tasks.forEach((x, i) => A[i].forEach(v => { const k = spellKey_(v); if (!m.has(k)) m.set(k, v); })); const vs = [...m.values()].sort(byTopic_), mo = v => MONTH_NAMES.indexOf(v); return vs.every(v => mo(v) !== -1) ? vs.sort((a, b) => mo(a) - mo(b)) : vs; }; /* months in the calendar's order. because: world */
const stepWhy_ = () => '';
/* A RECORD JOINED ONTO OTHERS IS NOT ONE OF THEM (kinds.json `library` `joined`: a paper's details are joined onto its questions): while any record it
   is joined onto is in view, its own row is their summary, said by the chips, never a card among them. because: word:word (the site uses each word in one sense only), persons */
const joinedOf_ = tasks => { const on = new Set(); tasks.forEach(y => { const j = (LIBS_()[libAct_(y)] || {}).joined;
    if (j && y[j.by] != null) on.add(j.kind + '\u0000' + y[j.by]); });
  return tasks.filter(x => !Object.keys(LIBS_()).some(k => { const j = LIBS_()[k].joined;
    return j && j.kind === libAct_(x) && x[j.by] != null && on.has(libAct_(x) + '\u0000' + x[j.by]); })); };
/* EVERY CHOICE IS ADDED, NONE TAKEN BACK BUT BY THE PERSON (should+form): a person may choose more than one value of a kind, each its own pill
   on the path; what shows is every task that has, for each kind chosen, any of the values chosen for it. because: should.still+site.form */
/* DOESN'T MATTER (owner, 4 Dec: in every detail row): a choice that the detail does not matter keeps every task, and that detail is not asked again. because: should.still (never choose for them) */
const ANY_ = '\u2217';
/* A DELETED TASK IS NEVER HANDED OUT (owner, 13 Dec: no Deleted choice, no restore; every kind alike): a task holding when it was deleted
   (`deleted`, the soft-delete record kept until backend/items.gs deletedPurge_ cuts it, a backup first) is kept by no path, so no step,
   value, tag, count or card ever sees it. tools/checks/never-deleted.js. because: should.once+persons */
const DELETED_F_ = 'deleted';
const isDeleted_ = x => !!(x && x[DELETED_F_]);
const kept_ = (tasks, but) => { const by = new Map(); STUFF.filters.forEach(f => { if (f.detail !== but && f.value !== ANY_) by.set(f.detail, (by.get(f.detail) || new Set()).add(spellKey_(f.value))); });
  /* each chosen detail found once, not once a record (a detail not declared is one object for every record, so its answers are kept once) */
  const defs = [...by].map(([fd, vs]) => [detailDef_(fd), vs]);
  const A = defs.map(([F]) => detailAnswers_(tasks, F));
  return tasks.filter((x, i) => !(typeof heldOut_ === 'function' && heldOut_(x)) /* a wholly withheld paper (learn.js) */ && !isDeleted_(x) && defs.every(([F, vs], d) => A[d][i].some(v => vs.has(spellKey_(v))))); };
const anyPill_ = f => pill_('choice', { do: 'filter', data: { f: f.detail, v: ANY_, any: '1' }, text: sayRaw_({ w: 'any' }) }); /* just Any (owner, 25 Dec: the word `any`), first in its row (owner, 4 Dec); the path says which. because: should.word */
/* A STEP IS NAMED BY ITS DETAIL (owner, 9 Dec): "set" is "Paper", "question" "Question number" (one schema label: the library's own column); no label is written anywhere. because: should.word */
/* DONE IS THE WHOLE PILL FILLED (owner, 4 Dec), wherever it shows: a next choice whose tasks are all questions the person has answered is filled too. because: site.form+should.true */
let DONE_KEPT_ = null; /* what the path keeps, once a paint (one pass, not one per pill). because: persons (noticing takes time) */
const doneUnder_ = (all, f, v) => { if (typeof learnWire_ !== 'function' || f.detail === 'type' || !triedKeys_().length) return false; const k = spellKey_(v);
  if (!DONE_KEPT_ || DONE_KEPT_.all !== all || DONE_KEPT_.at !== JSON.stringify(STUFF.filters)) DONE_KEPT_ = { all, at: JSON.stringify(STUFF.filters), xs: kept_(all) };
  const xs = DONE_KEPT_.xs.filter(x => detailOwn_(f, x).some(w => spellKey_(w) === k)); return xs.length > 0 && xs.every(x => learnAsk_(x) && learnDone_(x, learnWire_(x)) >= 1); };
/* A COLLECTION IS NEVER A CARD (owner, 6 Dec: three papers drawn as task cards): a value that holds other tasks (a paper of questions, any
   parent) is a choice in the row, plain, as every Finder choice is; only a task with nothing under it is a card. tools/checks/body-content.js and one-card.js. because: site.form */
/* A COLLECTION, BY THE DATA (owner, 7 Dec: a worksheet drawn as a card): a record of a kind some library joins onto its children (kinds.json
   `library` `joined.kind`: a paper onto its questions, by paper_id) holds other tasks. It shapes the Finder's choices; it is never a card. */
/* ONE SET A LIBRARY (audit walk, 29 Dec: a new Set built for each of ~17,000 records a paint, learn.js learnRowsNow_ bare_): kept while LIBS_() is the same object. tools/checks/parent-kinds-once.js */
let PARENT_KINDS_AT_ = null, PARENT_KINDS_SET_ = null;
const PARENT_KINDS_ = () => { const L = LIBS_(); if (PARENT_KINDS_AT_ !== L) { PARENT_KINDS_AT_ = L; PARENT_KINDS_SET_ = new Set(Object.keys(L).map(k => (libOf_(k).joined || {}).kind).filter(Boolean)); } return PARENT_KINDS_SET_; };
const collection_ = x => !!x && PARENT_KINDS_().has(libAct_(x));
const filterPill_ = (all, f, v, name) => pill_('choice', { do: 'filter', data: { f: f.detail, v }, on: doneUnder_(all, f, v), text: partName_(f, v) || (name != null ? name : chipName_(all, f, v)) });
/* A NUMBERED PART AS THE PAPER PRINTS IT (1.1's part is .1, the paper's own numbering), never a second "1" beside its question. because: should.word */
const partName_ = (f, v) => (detailSay_(f, v) || (f.detail === 'part' && /^\d+$/.test(String(v)) ? '.' + v
  : f.detail === 'marks' && /^\d+$/.test(String(v)) ? { w: 'n-marks', vars: { n: v } } : '')); /* marks say they are marks, never a second "1" beside question 1 */ /* done filled. because: site.form */
/* THE NEXT CHOICES (form): one row, the pills in should's order of their ends (the next narrowing choices, then the values of a chosen
   detail still to add: pills a person can choose). because: site.form */
/* TWO PILLS OF ONE NAME IN THE ROW (a subject and a topic both "Chemistry", two papers both "Paper 3 — June 2019"): a person cannot tell them
   apart, so the first, in the door order, stands. because: should.word (each task one name) */
/* EACH OWN LIST KIND (kinds.json `list.order`, the task's: read by listOrdered_, as tickListed_ reads it) the signed-in person may see (owner,
   9 Dec: all tasks are equal, one Tasks). because: persons */
function ownLists_() { return USER ? Object.keys(KINDS_()).filter(k => listOrdered_({ kind: k }) && sees_({ kind: k })) : []; }
/* AN OWN LIST CHOSEN: its list, even with no rows (an empty Docket is an empty list). because: persons+site.form */
const ownListChosen_ = () => STUFF.filters.some(x => x.detail === 'type' && ownLists_().some(k => kindSay_({ kind: k }) === x.value));
/* HOW MANY REAL CHOICES detail f's row offers (nextRows_ draws the same). because: should.now */
/* A VALUE BESIDE ONE EVERY CARD HOLDS (view.js nextStepsNow_ `aside`: Brazil where every card is also the UK's) is a real choice with the
   held-by-all one as its other: never passed as one choice. tools/checks/country-some.js */
const rowReal_ = (all, tasks, f) => { const cs = nextSteps(tasks).flatMap(g => g.filter(c => c.step === f)), vs = cs.flatMap(c => c.values);
  return rowOf_(f.detail, vs, spellKey_, v => chipName_(all, f, v), shareOf_(f, tasks)).some.length + (cs.some(c => c.aside) ? 1 : 0); };
/* THE FIRST STEP, FROM THE DATA (owner, 10 Dec: the first screen is derived): each value of the first split (topSplit_) in view, a record not
   only named by others, and each own list, in should's order of their ends. tools/checks/finder-derived.js. because: should.once */
const homeVals_ = all => { const at = new Map(); all.concat(ownLists_().map(k => ({ kind: k }))).forEach(x => {
  const v = kindSay_(x); if (!v) return; const e = endAt_(x); if (!at.has(v) || e < at.get(v)) at.set(v, e); });
  return [...at].sort((a, b) => a[1] - b[1]); };
/* THE NEXT ROWS AS DATA: each step's row, its end, its values in order and the names that differ from them; what nextRows_ draws, and what
   a path's own file holds (learn.js learnPathView_, tools/learn-paths.js). */
const ROW_ASIDE_ = new Set(); /* the details last drawn as one value beside a held-by-all one (tools/sweep.js one-choice reads it) */
function nextRowsData_(all, tasks, f) { const out = []; ROW_ASIDE_.clear();
  (f ? nextSteps(tasks) : []).forEach(g => g.forEach(({ step, values, aside }) => { const vs = rowOf_(step.detail, values, spellKey_, v => chipName_(all, step, v), shareOf_(step, tasks)).some; if (vs.length < (step.some || aside || step.first ? 1 : 2)) return; /* a detail only some hold (`some`), or a value beside one every card holds (`aside`, view.js nextStepsNow_): its one value narrows */ /* A CHOICE ONLY WHERE THERE ARE TWO (owner, 4 Dec): one value is no choice, so no row and no does-not-matter. because: should.now */
    if (aside) ROW_ASIDE_.add(step.detail);
    const n = {}; vs.forEach(v => { const c = chipName_(all, step, v); if (c !== v) n[v] = c; }); out.push(Object.assign({ end: g.end, f: step.detail, v: vs, n }, aside ? { a: 1 } : {})); }));
  return out; }
function nextRows_(all, tasks, f, listed, pv) { const rows = new Map(), said = new Set();
  const put = (e, h) => { const n = (/>([^<]*)<\/button>$/.exec(h) || /data-v="([^"]*)"/.exec(h) || [])[1]; if (said.has(n)) return; said.add(n); (rows.get(e) || rows.set(e, []).get(e)).push(h); };
  const putAny = (e, step) => { (rows.get(e) || rows.set(e, []).get(e)).push(anyPill_(step)); }; /* one per detail, after its values: its place says which. because: should.still */
  /* A PATH FILE'S ROWS SAY THEIR ASIDE TOO (`a`; live sweep, 26 Dec: Task › Read › Statistics drew KS3 beside the KS4 every card holds from its
     path file, and ROW_ASIDE_ stayed empty, so it read as a one-choice step) */
  if (pv) { ROW_ASIDE_.clear(); pv.rows.forEach(r => { if (r.a) ROW_ASIDE_.add(r.f); }); }
  (pv ? pv.rows.map(r => Object.assign({}, r, { v: r.v.filter(v => typeof doorOpen_ !== 'function' || doorOpen_(detailDef_(r.f), v)) })) : nextRowsData_(all, tasks, f)).forEach(r => { const step = detailDef_(r.f); putAny(r.end, step); r.v.forEach(v => put(r.end, filterPill_(all, step, v, (r.n || {})[v] != null ? r.n[v] : v))); });
  /* ONLY WHAT NARROWS (owner, 4 Dec; CI: the funnel ended at 0 questions): no other value of a detail already chosen is offered beside the next
     choices; such a value, added, left none of what the other choices keep. Every pill offered comes from what is in view. because: site.form */
  /* A PERSON'S OWN LIST IS ALWAYS A CHOICE (owner, 4 Dec: the Docket never depends on having rows): nothing chosen, each own list kind the
     person may see is a pill, empty or not. because: persons+site.form */
  /* THE HOME ROW IS THE FIRST SPLIT (owner, 10 Dec: derived from stored data): nothing chosen, each of its values in view and each own list
     is a pill, and nothing else. because: should.now+site.form */
  if (!STUFF.filters.length) { rows.clear(); said.clear(); const hv = homeVals_(all);
    /* DOES NOT MATTER ON EVERY STEP, THE FIRST TOO, AND FIRST IN ITS ROW (owner.json Finder; owner, 14 Dec): every value at once.
       tools/checks/finder-steps.js. because: should.still */
    if (hv.length) putAny(hv[0][1], { detail: 'type' });
    hv.forEach(([v, e]) => put(e, filterPill_(all, { detail: 'type' }, v))); }
  return [...rows.keys()].sort((a, b) => a - b).flatMap(e => rows.get(e)); } /* the ends in the order should names them. because: site.form */
/* A CARD: its name, then every other detail as `detailPart_` draws it. */
/* A record's own `html` is drawn as itself (learnHtml_), and an asked record's key is never drawn on it (its mark scheme task draws it). because: should.grow */
const cardHides_ = x => { const A = learnAsk_(x); return ['html'].concat((TASK_KINDS.card || {}).hide || [], ((defOf_(x) || {}).card || {}).hide || []).concat(A ? [A.key, A.accept].concat(A.unseen || []) : []); }; /* nothing that marks it is ever on the question, answered or not: the key, its accepts and `unseen` are the mark scheme item's body (kinds.json question answer.side). because: should.grow */
/* A CARD (view.js cardFace_): its heading and next times; a tap chooses it (card_). because: word:notice (a person can notice only so much at once) */
/* A DETAIL WHOSE VALUE IS MARKUP (a figure's <svg>, a record's own html) IS DRAWN AS ITSELF on the card's face, made safe as `html` is (learnHtml_);
   a value said as markup is a picture, never a line of text. Known by the value, not a detail list. because: persons+should.now */
/* WORDS THAT HOLD MARKUP (a mark scheme's <i>P</i>, its &mdash;) are drawn as markup made safe (learnHtml_), never as their tags. because: word:shows */
const cardInline_ = v => typeof v === 'string' && /<\/?(?:i|b|em|strong|sub|sup|br|p|span|u)\b[^>]*>|&(?:[a-z]+|#\d+);/i.test(v);
const cardMarkup_ = v => typeof v === 'string' && /^\s*<(svg|[a-z][a-z0-9]*[\s>])/i.test(v);
const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && cardMarkup_(x[p]) && cardHides_(x).indexOf(p) === -1 && sees_(x, p));
/* A RECORD'S OWN WORDS ARE ITS FACE (a Library chapter's text): the details its \`lib_has\` names, once arrived, drawn as words, never a line
   of metadata; an asked record keeps its words to its answer box. because: should.grow, least-noticing */
const cardWords_ = x => (learnAsk_(x) ? [] : String(x.lib_has || '').split(/\s+/).filter(p => p && p !== 'html' && typeof x[p] === 'string' && x[p].trim() && cardHides_(x).indexOf(p) === -1));
/* A RECORD'S KEY for choosing it: its kind and id (else its title). */
const pickKey_ = x => x.kind + ':' + (x.id || x.person_id || x.personId || (typeof learnOwnId_ === 'function' && learnOwnId_(x)) || x.title || x.name || x.full_name || ''); /* a question has no id of its own and shares its paper's name: its wire id, so each opens itself. because: should.word */
/* ONE WAY TO CHANGE WHAT IS SHOWN (should: the site changes what it shows only as what follows from a person's choice): a card's face is its
   heading and next times; tapping it chooses it, as a chip is chosen, and the view becomes that one record (`whole`): every detail the viewer
   may see and every act they may do, as ordinary lines. Nothing opens in place. because: word:notice, persons (a person can notice only so much at once) */
/* EVERYTHING VISIBLE (owner, 4 Dec: "clicking on pills shouldn't open anything up"): every task in view is drawn whole, its name, words, every
   detail the viewer may see, its people, place, time and done state, and nothing on it opens, expands or moves the view; only the row's
   choices change the screen, and only ticking a task or typing an answer changes a task. because: should.now+site.form */
/* A KIND THAT NAMES ITS CARD'S ONE LINE (kinds.json `card.lines`: a question's number and marks, owner 4 Dec): that line is its heading and
   no other detail is a line; the rest is the book-keeping of the library, never what a learner needs. because: should.now (fewest parts) */
/* only a laid-out line (an object, the question's); `lines: true` (card-gen's flag, tutor, task, venue...) is no title (hotfix 5 Dec: their cards drew empty). */
const cardLines_ = x => { const l = (((defOf_(x) || {}).card) || {}).lines; return l && typeof l === 'object' ? l : null; };
/* THE TASK'S OWN SHORT NAME (owner, 4 Dec: "1(a) · 3 marks"): its number, each part in brackets, then its marks. because: should.word */
/* A CARD'S PILLS ARE THE DETAILS THE PATH LEFT OPEN (owner, 6 Dec): every detail of the task the path has not fixed, in the detail order, each a
   pill that narrows the Finder to it (the same `filter` tap as the Finder's own pill, so the same address); once the path fixes a detail its
   pill is gone from every card. A question's place says Q1, its marks "2 marks". tools/checks/card-tags.js. because: should.once+site.form */
/* ONE SCORE (owner, 7 Dec): every task's total, 'of N' (a question's marks, 1 for a task), and once answered or done what was got (0..N);
   both details, so the Finder narrows by them. A function, not a const: details read by `fn` find it on the page's global object. */
/* WHAT CAN BE DONE, DERIVED (schema.json `can`; docs/schema-plan.md: a person is a task with an account): every task can be done, but a
   record whose schema kind adds the detail that lets it sign in (`can.sign_in`: account) is someone or somewhere, not a task done; an icon,
   a film, chess are tasks and done like any. No kind list, no look (a photo) decides it. tools/checks/card-spec.js */
const cardDoable_ = x => { const S = TASK_KINDS.schema || {}, by = (S.can || {}).signIn, no = (S.can || {}).noMark; return !(x && by && (((S.kinds || {})[x.kind] || {}).adds || []).indexOf(by) !== -1) && !(x && no && x.activity && [].concat(no).indexOf(((TASK_KINDS.activity || {})[x.activity] || {}).group) !== -1) && !(x && x.activity && ((TASK_KINDS.activity || {})[x.activity] || {}).sells); }; /* nor a tool (schema.json can.no_mark; owner, 25 Dec), nor a product: what an activity `sells` is ordered, never done (schema.json activities.shop; owner, 26 Dec) */
/* EVERY CARD THAT CAN BE ANSWERED OR DONE (owner, 9 Dec: done is a mark, the same everywhere): it has an answer key of its own (a record holding a question is not that question); no kind case. */
function cardScore_(x) { const ask = typeof learnAsk_ === 'function' && learnAsk_(x), t = typeof learnKeyOf_ === 'function' ? learnKeyOf_(x) : ''; /* A QUESTION WHOSE KEY CANNOT MARK YET STILL SAYS WHAT IT IS OUT OF (audit, 30 Dec: 7,345 live questions, P-AQA-8462-1806-1H 8.6 among them, showed no
     marks total because the server said `unmarked`): its total, never a got pill. tools/checks/unmarked-total.js */
  if (!ask && x && !x._stem && (x.asks || {}).unmarked && Number(x.marks) > 0) { const n = Math.round(Number(x.marks)); return { got: '', none: true, of: sayRaw_({ w: 'of-n', vars: { n } }), mark: sayRaw_({ w: 'cant-mark-yet' }) }; }
  if (!ask && (!t || learnWire_(x) || !cardDoable_(x))) return {}; /* NO MARK ON WHAT CANNOT BE DONE (owner, 13 Dec card spec: never on people) */
  const n = ask ? Math.max(1, Math.round(Number(x.marks) || 1)) : 1, tr = t && LEARN.tried[t];
  if (typeof rowDone_ === 'function' && rowDone_(x)) return { got: String(n), none: false, of: sayRaw_({ w: 'of-n', vars: { n } }), mark: sayRaw_({ w: 'mark-all' }) }; /* a row said done is done, as a tick is */
  /* WHILE THE SERVER MARKS IT (owner, 24 Dec; learn.js learnMark_): the mark it had stays, dimmed (`wait`), and changes when the mark comes. */
  const wait = !!(ask && tr && learnWait_(x, tr)), was = wait ? tr.was : tr;
  if (wait && !was) return { got: '', of: sayRaw_({ w: 'of-n', vars: { n } }), none: true, wait, mark: sayRaw_({ w: 'mark-none' }) /* answered, its mark on its way: no longer Unanswered */ };
  const unmarked = ask && tr && learnOk_(x, was) == null; /* one no code can mark yet has no got pill: it says so in its answer pill, never a number. because: word:shows */
  const got = tr && !unmarked ? Math.round((wait ? learnDoneOf_(x, was) : learnDone_(x, t)) * n) : null;
  /* YOUR MARK (owner, 22 Dec): the viewer's latest attempt against the marks, one word: untried, tried but no key, 0, part, all. Read at
     every paint, so a filter on it applies at once: with Unanswered chosen, a card answered leaves the view. tools/checks/finder-mark.js */
  const mark = sayRaw_({ w: !tr ? 'mark-unanswered' : unmarked ? 'cant-mark-yet' : got === 0 ? 'mark-none' : got >= n ? 'mark-all' : 'mark-some' });
  return { of: sayRaw_({ w: 'of-n', vars: { n } }), got: got == null ? '' : String(got), none: !tr, wait, mark, marked: got != null && !wait }; } /* `marked`: an attempt the code has marked, a wrong one too, so its 0 is not the 0 of no try (tools/checks/mark-shown.js) */
/* EVERY COUNTRY IS A VIEW (owner, 22 Dec: any country, any language; content is stored once): the countries whose curriculum teaches a task,
   derived from its nodes (`dfe`) and the views that exist (SHARED_SETTINGS.curricula, built from settings.json curriculumViews and the subject
   trees by tools/cards-gen.js), never a typed list: a tree's own country teaches every node of it, a view's country each node a skill points at.
   Each named in English, the records' language, and said in the person's by sayWords_ (Intl), each skill its code (its statement on a tap of its tag: view.js cardToolPart_). tools/checks/finder-country.js */
const CURRIC_NAME_ = new Map();
const countryName_ = c => { const k = c; if (!CURRIC_NAME_.has(k)) { let n = c.toUpperCase(); try { n = new Intl.DisplayNames(['en'], { type: 'region' }).of(n) || n; } catch (e) { /* no Intl: the code */ } CURRIC_NAME_.set(k, n); } return CURRIC_NAME_.get(k); };
const CURRIC_OF_ = new Map(); let CURRIC_LANG_ = [-1, '']; /* one answer per node list and language: thousands of questions share a few hundred lists */
/* (A PAST PAPER OF A COUNTRY'S OWN EXAM is that country's whatever its nodes, `boards`: its exam maker's country, owner 26 Dec: Brazil's OBMEP under Brazil) */
/* A STAGE BELONGS TO ITS COUNTRY (owner, 27 Dec: Task › Read › Maths offered KS1–KS5 with no country): a card with no nodes and no exam maker
   of a country is the country whose school years name its stage (settings.json iscedLevels school: KS1 the UK's, Ensino Médio Brazil's) */
const STAGE_LAND_ = new Map(); const stageLand_ = v => { if (!STAGE_LAND_.size) { const sc = SHARED_SETTINGS.school || {}; Object.keys(sc).forEach(c => ((sc[c] || {}).years || []).forEach(y => { if (y.stage && !STAGE_LAND_.has(y.stage)) STAGE_LAND_.set(y.stage, c); })); STAGE_LAND_.set('', ''); }
  /* each of its stages or levels (a task's "KS3,GCSE"): a stage's own country, a level's (its `country`, or the stage it says: GCSE says KS4) */
  const one = t => STAGE_LAND_.get(t) || ((LEVEL_TABLE.find(l => l.level === t) || {}).country) || ((LEVEL_TABLE.find(l => l.level === t) || {}).says || []).map(w => STAGE_LAND_.get(w)).find(Boolean) || '';
  const cs = [...new Set(String(v || '').split(',').map(t => one(t.trim())).filter(Boolean))]; return cs.length === 1 ? cs[0] : ''; };
function curriculumOf_(x) { const d = String((x && x.dfe) || ''), C = SHARED_SETTINGS.curricula, own = C && C.boards && x && x.paper_id && C.boards[String(x.exam_board || '').trim()] || (x && !x.dfe && !x.paper_id && stageLand_(x.key_stage || x.keystage || x.level)) /* (never a paper's or its question's: a paper card carded the UK by its stage put out the slices a Brazil choice needs, sweep 27 Dec) */; if ((!d && !own) || !C) return {};
  if (CURRIC_LANG_[0] !== DETAIL_PAINT_) CURRIC_LANG_ = [DETAIL_PAINT_, lang_()]; /* the language asked once a paint, never once a record (learn-paths: 1.3 s of a build) */
  const k = CURRIC_LANG_[1] + '|' + (own || '') + '|' + d; if (!CURRIC_OF_.has(k)) CURRIC_OF_.set(k, curriculumNow_(d, C, own)); return CURRIC_OF_.get(k); }
function curriculumNow_(d, C, own) { const ids = d.split(/\s+/).filter(Boolean); if (!ids.length && !own) return {};
  const sk = [...new Set([].concat(...ids.map(id => C.views[id] || [])))]; let cs = [...new Set(C.trees.concat(sk.map(s => s.split(' ')[0])))]; if (own) cs = [own];
  const say = s => s.split(' ')[1], skillIn = {}; /* a skill is its code; its statement is said when its tag is tapped (cardSays_) */ sk.forEach(s => { skillIn[say(s)] = countryName_(s.split(' ')[0]); });
  return { country: cs.map(countryName_), skill: sk.map(say), skillIn }; } /* each skill's own country (`skillIn`), for a card under a chosen country */
/* A CARD'S TAGS IN THE ORDER THE PERSON WAS ASKED (sweep, 22 Dec: a card said century before tradition after the path asked tradition first):
   the path's own steps as it holds them ("Does not matter" ones too), then the rest as the Finder asks; within one place of the card's one order
   (cardOrdered_, kinds.json cardOrder) this order is kept. tools/sweep.js tag-order */
const cardStepOrder_ = () => { const all = stepOrder_(), at = new Map(); STUFF.filters.forEach((c, i) => { if (!at.has(c.detail)) at.set(c.detail, i); });
  return all.map((f, i) => [f, at.has(f.detail) ? at.get(f.detail) : STUFF.filters.length + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]); };
/* A VALUE WITH LONGER WORDS OF ITS OWN (schema `says`: where they are kept; a skill's statement, SHARED_SETTINGS.curricula.say): its tag is the
   short value, tapped to say the words under the card (view.js cardToolPart_, as a ruler opens), so a card stays one row of short tags. */
const cardSays_ = (f, v) => { const D = detailDef_(f), at = D && D.says && ((SHARED_SETTINGS || {})[D.says] || {}).say; return at && at[v] ? at[v] : ''; };
/* A QUESTION'S OWN AIDS ARE DETAILS (owner, 13 Dec card v4): each value of its own `needs` one tag, in its order; one that names a tool the
   card can open (a ruler, a protractor: view.js cardMeasure_) is tapped to open it under the card. No general tool (a calculator) is a card
   button: it is its own task, under Task › Tool. tools/checks/card-spec.js */
const CARD_AIDS_ = ['ruler', 'protractor'];
const aidTags_ = x => [].concat(x && x.needs != null ? x.needs : []).map(v => String(v).trim()).filter(Boolean)
  .map(v => { const t = v.toLowerCase(), k = pickKey_(x); return CARD_AIDS_.indexOf(t) !== -1 ? pill_('choice', { do: 'card-tool', data: { k, t }, on: CARD_TOOL_[k] === t, text: v }) : pill_('said', { data: { f: 'needs' }, text: v }); });
/* ONE ORDER ON EVERY CARD (owner, 13 Dec card v4; kinds.json details.cardOrder): a tag's place by its detail (its `data-f`), the same on every
   card; within a place the Finder's order is kept. tools/checks/card-order.js */
/* A DRIVE FILE'S OWN PAGE, said once on the site (a task's file tag; the print bundle's preview). */
const driveOpen_ = id => 'https://drive.google.com/open?id=' + id;
/* A TASK'S FILES ARE TAGS (owner, 13 Dec; schema.json task `files`, a list of Drive file ids): one tag each, tapped to open the file in Drive,
   in the link's place, as a link is. tools/checks/task-files.js */
const fileTags_ = x => [].concat(x && x.files != null ? (typeof listOf_ === 'function' && !Array.isArray(x.files) ? listOf_(x.files) : x.files) : []).map(v => String(v).trim()).filter(v => /^[\w-]{10,}$/.test(v))
  .map((id, i) => pill_('go', { do: 'link', data: { f: 'files' }, attrs: { href: driveOpen_(id), target: '_blank', rel: 'noopener' }, text: { w: 'task-file', vars: { n: i + 1 } } }));
/* A PAPER'S BOOKLET, A TAG ON ITS CARD (owner, 27 Dec: chain-derived booklets reached from their paper): its own link, the board's PDF,
   from data/q/insert-links.json (tools/split-library.js), fetched only once a paper's card is drawn, never on a tap that lists none. tools/checks/insert-links.js */
let INSERT_LINKS_ = null;
/* (the paper's card as drawn: its row read under the questions' joined kind, js/learn.js learnKindOf_, kind task, activity paper; the
   stored row's kind document, 28 Dec: the tag looked only for that, so no drawn card ever had it) */
const paperCard_ = x => !!(x && x.paper_id && (x.kind === 'document' || (typeof libOf_ === 'function' && x.activity && x.activity === (libOf_('question').joined || {}).kind)));
const insertTags_ = x => { const pid = paperCard_(x) && x.paper_id; if (!pid || typeof learnGet_ !== 'function') return [];
  if (!INSERT_LINKS_) { if (askOnce_('insert-links')) learnGet_('data/q/insert-links.json').then(d => { INSERT_LINKS_ = d || {}; paint(); }); return []; }
  return (INSERT_LINKS_[pid] || []).map(([label, u]) => pill_('go', { do: 'link', data: { f: 'files' }, attrs: { href: u, target: '_blank', rel: 'noopener' }, text: label })); }; /* (its words the card's own label: "Insert booklet") */
const cardRank_ = f => { const O = TASK_KINDS.cardOrder || {}, L = O.order || [], g = Object.keys(O.of || {}).find(k => (O.of[k] || []).indexOf(f) !== -1) || O.rest; return L.indexOf(g) + (((O.of || {})[g] || []).indexOf(f) + 1) / 1000; /* within a place, the order its `of` lists (a date before how soon) */ };
const tagDetail_ = h => (/data-f="([^"]+)"/.exec(String(h)) || [])[1] || ''; /* a tag's detail, by its data-f */
const cardOrdered_ = tags => tags.map((h, i) => ({ h, i, r: cardRank_(tagDetail_(h)) })).sort((a, b) => a.r - b.r || a.i - b.i).map(o => o.h);
/* THE MARK, TWO TAGS (owner, 13 Dec card v4: "0 of 2" is a "0" tag and an "of 2" tag): what was got (0 before any try; none while it waits to be marked), then its total; after the words, before the notes. tools/checks/card-spec.js */
const doneTags_ = x => { const s = cardScore_(x), c = s.wait && !s.got ? Object.assign({}, s, { got: '\u2026' }) /* MARKING, NO SCORE YET (walk, 31 Dec: a right answer showed a dimmed "0 of 1" for 4 s, read as wrong): the got tag says it is on its way, never 0. tools/checks/mark-pending.js */ : s; return c.of ? pill_('pair', { join: '', html: [c.got || (c.none ? '0' : ''), c.of].filter(Boolean).map((t, i) => pill_('said', { data: { f: i === 0 && t !== c.of ? 'got' : 'outOf', marked: i === 0 && t !== c.of && c.marked ? '1' : null }, text: t })), data: c.wait ? { wait: '1' } : {} }) : ''; }; /* A MARKED TRY IS SEEN (audit walk, 29 Dec: a wrong answer left "0 of 2" as it was before any try, so nothing seemed to happen): its got tag filled, as a chosen tag is */ /* the mark and its "of N" one pair, never on two rows (owner, 21 Dec: 1(ai)); tools/checks/mark-pair.js */ /* THE MARK IS A DESCRIPTION, NOT TAPPED (owner, 13 Dec); attempts stay stored */
/* A VALUE SAID BY ITS DETAIL'S DATA (kinds.json `per`: a price per hour; `count`: "1+ student"); nothing said for none. */
const detailSay_ = (f, v) => (f.per ? (Number(v) > 0 ? sayRaw_({ w: 'price-per-' + f.per, vars: { price: sayRaw_({ money: Number(v) }) } }) : '')
  : f.count ? (Number(v) > 1 /* a minimum of one is no minimum (owner, 12 Dec: "1+ student 1+ hour" on every card) */ ? sayRaw_({ w: 'plus-' + f.count + (Number(v) === 1 ? '' : 's'), vars: { n: Number(v) } }) : '') : null);
const CARD_PILL_SAY_ = { question: v => valueParts_(v).map((t, i) => (i ? t : 'Q' + t)).join(' \u00b7 ') /* one tag per part: Q1, a, i */, marks: v => sayRaw_({ w: +v === 1 ? 'one-mark' : 'n-marks-say', vars: { n: v } }) };
/* A DETAIL THAT SAYS WHAT KIND A TASK IS (its kind, its Docket kind) is never a card pill: the card itself is the task. because: should.once */
const CARD_KIND_ = /^kind|Kind$/;
const CARD_OPEN_ = new WeakMap(); /* one ask a paint: the open details of the cards in view, kept by that list */
/* ONE CARD IN VIEW (owner, 6 Dec): only what tells it from its siblings, the tasks its path would show with its last choice left open. */
/* KEPT FOR THE LOAD (owner, 13 Dec: slowness): the same siblings for the same load, answers, step and kind, so their counts below are worked out once. */
let CARD_SIBS_ = { k: '', m: new Map() }, CARD_SIBS_N_ = 0; /* CARD_SIBS_N_: siblings worked out (tools/checks/draw-touch.js) */
const cardLoadKey_ = all => [typeof LOADS === 'object' ? LOADS.applied : '', typeof TRIED_V_ === 'number' ? TRIED_V_ : '', (all || []).length, USER ? USER.personId || '' : ''].join('|');
const cardSibsKept_ = all => { const lk = cardLoadKey_(all); if (CARD_SIBS_.k !== lk) CARD_SIBS_ = { k: lk, m: new Map() }; return CARD_SIBS_.m; };
/* A QUESTION'S SET, AS THE LIBRARY HOLDS IT (its paper card: the set's own topics and level), found by paper id once a library */
const CARD_SET_ = new WeakMap();
const cardSetOf_ = x => { const cards = typeof LEARN === 'object' && LEARN && LEARN.index && LEARN.index.cards; if (!cards || !x) return null;
  let m = CARD_SET_.get(cards); if (!m) CARD_SET_.set(cards, m = new Map(cards.map(c => [String(c.paper_id), c]))); return m.get(String(x.paper_id)) || null; };
const cardSibs_ = (x, all) => { const last = STUFF.filters.filter(c => c.value !== ANY_).slice(-1)[0]; if (!last || !all) return [x]; const k = JSON.stringify(STUFF.filters) + '\u0001' + x.kind /* the whole path: the siblings are what every other step keeps (path-walk 469415: Icons taken off kept the Icons siblings) */, m = typeof cardSibsKept_ === 'function' ? cardSibsKept_(all) : null; if (!m) return kept_(all, last.detail).filter(y => y.kind === x.kind); if (!m.has(k)) { CARD_SIBS_N_++; m.set(k, kept_(all, last.detail).filter(y => y.kind === x.kind)); } return m.get(k); };
/* EACH DETAIL'S VALUES COUNTED ONCE A VIEW (owner, 13 Dec: slowness): how many of the view hold a value, and how many hold each one, so asking
   whether a value is on all of them reads no task again. CARD_COUNT_N_ counts the views counted (tools/checks/draw-touch.js). */
const CARD_COUNTS_ = new WeakMap(); let CARD_COUNT_N_ = 0;
const cardCounts_ = (f, view) => { let m = CARD_COUNTS_.get(view); if (!m) CARD_COUNTS_.set(view, m = new Map()); let c = m.get(f.detail); if (c) return c;
  CARD_COUNT_N_++; c = { n: 0, by: new Map() };
  view.forEach(y => { const o = detailOwn_(f, y); if (!o.length || !o.some(w => w != null && w !== '')) return; c.n++; new Set(o.filter(w => w != null && w !== '').map(spellKey_)).forEach(k => c.by.set(k, (c.by.get(k) || 0) + 1)); });
  m.set(f.detail, c); return c; };
/* ONE VALUE OVER ALL IN VIEW (owner, 13 Dec: "Halex" on every card of Made by me): a blank is no value, so a card that holds none (one's own row,
   made by no one) never keeps a value every other card shares; the value is said only where it tells cards apart. tools/checks/card-alike.js */
const cardAlike_ = (f, v, view) => { const c = typeof cardCounts_ === 'function' ? cardCounts_(f, view) : null; if (c) return c.n > 1 && c.by.get(spellKey_(v)) === c.n; const k = spellKey_(v); let n = 0; for (const y of view) { const o = [detailOwn_(f, y)].filter(o => o.length && o.some(w => w != null && w !== ''))[0];
  if (!o) continue; if (!o.some(w => spellKey_(w) === k)) return false; n++; } return n > 1; }; /* stops at the first card holding another value (a long view read only as far as it must be) */
/* A CARD'S PILLS (owner, 6 Dec): every detail the path left open, each the value alone (one atom, its detail carried so a tap narrows the Finder), no word twice (cardAtoms_). tools/checks/card-tags.js. because: should.once+site.form */
/* A VALUE THAT IS ONLY A DETAIL'S NAME SAYS NOTHING (owner's own card, 13 Dec: a bare "Account"): a value spelt as its own detail's name, or as
   the name of a detail the record holds (its `account`), is no tag. tools/checks/card-spec.js */
const CARD_PART_NOT_ = /^(kind|id|code)$|_id$|Id$/;
const cardParts_v_ = v => Object.keys(v).filter(k => !CARD_PART_NOT_.test(k)).map(k => v[k]).filter(w => w != null && typeof w !== 'object' && String(w).trim() !== '').map(w => String(w).trim());
/* WHAT A RECORD'S TAG SAYS ONLY WHEN TAPPED (owner, 24 Dec: a qualification's board and year). */
const CARD_REC_MORE_ = /^(board|received|completed|institution)$/;
const cardRecMore_ = v => Object.keys(v || {}).filter(k => CARD_REC_MORE_.test(k)).map(k => v[k]).filter(w => w != null && typeof w !== 'object' && String(w).trim() !== '').map(w => String(w).trim());
const cardDetailWord_ = (x, f, v) => { const k = spellKey_(String(v)); return !!k && (k === spellKey_(f.detail) || Object.keys(x || {}).some(n => spellKey_(n) === k)); };
/* ONE CARD ASKS ONLY ITSELF WHAT IS OPEN (owner, 13 Dec: slowness; a list of one card read every task's details on every draw): a pill is
   drawn only where the card holds a value, and the card is among its siblings, so its own open details are the ones its siblings would give;
   the siblings are still asked, value by value, only whether one is said on all of them (cardAlike_). tools/checks/one-card-fast.js. because: should.now */
/* EVERY DATED TASK SAYS ITS DATE (owner's Docket order; live walk, 26 Dec: a Made by me card and a shared one showed their notes but not their
   When, every sibling task being due that day): on a card shown alone, a detail read from its when or deadline is said even where every
   sibling (none of them in view) shares it; among cards in view, a tag they all say is still said by none (tools/checks/tag-shared.js).
   tools/checks/card-dated.js */
const cardDated_ = f => /^(when|deadline)$/.test(String((f && f.of) || ''));
const cardSplit_ = (x, L, all, view) => { const one = !!view && view.length === 1; view = view && view.length === 1 ? cardSibs_(x, all) : view; const vs = one ? [x] : view && view.length ? view : [x], open = CARD_OPEN_.get(vs) || (CARD_OPEN_.set(vs, new Set(pathSteps_(vs).open)), CARD_OPEN_.get(vs)); /* the one place the view asks what the path left open (pathSteps_) */
  /* A CARD SAYS ITS OWN DETAILS ONLY (owner, 22 Dec): with its set on the path, what every question of the set shares is the set's (its topics,
     its level), so a set of one question says none of them again on its card. tools/checks/card-own.js */
  const setOnly = one && vs.length === 1 && STUFF.filters.some(c => c.detail === 'set' && c.value !== ANY_), setCard = setOnly ? cardSetOf_(x) : null;
  const pills = [], split = /\s+\u00b7\s+/; /* ONE TAG PER VALUE (owner, 13 Dec card v4; lists are real lists, #2201): a list one tag per task, a value the site worked out in parts (a date's " · ") one per part; a written string is ONE value, never split at "&" or "and" ("Bible and Theology"). tools/checks/card-spec.js */
  (typeof cardStepOrder_ === 'function' ? cardStepOrder_() : stepOrder_()).filter(f => ((open.has(f.detail) || f.card) && !f.attempt) && !f.heading /* a heading heads, never a pill; the mark is its own tags after the words (card_ doneTags_) */ && !CARD_KIND_.test(f.detail) /* NO KIND PILL (owner, 7 Dec: "Task" on a Docket card) */ && !(f.web && !!(defOf_(x) || {}).answer) && !(f.before && STUFF.filters.some(c => c.detail === f.before && c.value !== ANY_)) /* a detail asked only before a paper (`before`) is not said under it */ && !(f.within && !STUFF.filters.some(c => c.detail === f.within && c.value !== ANY_)) /* a country's skill only under a chosen country (an Edexcel question said "Brazil EF08MA11") */ /* NO TOPIC ON A QUESTION (owner, 25 Dec: as on a real past paper, a question card never says its topic; the web's topics stay Finder steps). tools/checks/card-no-topic.js */ && (!stepNot_(f) || f.card)).forEach(f => { /* `card`: said on the card though never a step (a country's skill) */
    const inOf = f.within && f.read && f.read.by === 'fn' ? (() => { const ch = STUFF.filters.filter(c => c.detail === f.within && c.value !== ANY_).map(c => spellKey_(String(c.value))), [fn, part] = String(f.read.col).split('.'); if (!ch.length || typeof self[fn] !== 'function') return null; const m = (self[fn](x) || {})[part + 'In'] || {}; return v => ch.indexOf(spellKey_(String(m[v] || ''))) !== -1; })() : null; /* `within`: under a chosen value of that detail, only the values that are its (a UK path shows no BNCC skill) */
    ((raw => (Array.isArray(raw) && raw.some(o => o && typeof o === 'object' && !Array.isArray(o)) ? raw : detailOwn_(f, x)))(x && x[f.detail])).forEach(v => { /* every task of a list its own tag; a list of records (qualifications) read as the records, each part its own tag */
      /* A RECORD IS ONE TAG (owner, 24 Dec; replaces the 13 Dec split into a subject tag and a level tag): a qualification says its
         subject, level and grade as one tag ("Maths A-Level B"); its board and year show when it is tapped (view.js cardToolPart_ rec:).
         Never a kind word or an id; a part the path chose is said once, there. tools/checks/card-spec.js */
      if (v && typeof v === 'object' && !Array.isArray(v)) { const ps = cardParts_v_(Object.keys(v).filter(k => !CARD_REC_MORE_.test(k)).reduce((o, k) => (o[k] = v[k], o), {})).filter(t => !STUFF.filters.some(c => c.value !== ANY_ && spellKey_(String(c.value)) === spellKey_(t))), i = (x[f.detail] || []).indexOf(v);
        if (ps.length) pills.push({ f: f.detail, v: ps.join(' '), say: ps.join(' '), more: cardRecMore_(v).length && i !== -1 ? i : null }); return; }
      if (inOf && !inOf(v)) return;
      if (v == null || v === '' || ROW_NOT_.test(String(v)) || (f.default != null && String(f.default) === String(v)) /* NO DEFAULT ON A CARD (owner, 13 Dec card spec) */ || cardDetailWord_(x, f, v) /* a value that is only a detail's own name says nothing */) return;
    const fs = detailSay_(f, v); if (fs === '') return;
    const say = fs != null ? fs : CARD_PILL_SAY_[f.detail] ? CARD_PILL_SAY_[f.detail](v) : f.read && f.read.by === 'fn' && !/^q/.test(f.detail) ? sayWords_(v) /* a detail worked out as words (a Docket task's time) is said as it is, in the reader's words (pt-BR walk, 26 Dec: a library card's category said "Read"; sayWords_ changes only a whole word it has) */ : partName_(f, v) || chipName_(all || stuffTasksBuild_(), f, v);
    if (f.detail === CARD_NAME_FIELD_(x)) return; /* its own name is its heading, never a pill */
    if (!f.attempt && setCard && detailOwn_(f, setCard).some(w => spellKey_(String(w)) === spellKey_(String(v)))) return; /* its set says it */
    if (!f.attempt && !(one && cardDated_(f)) && view && view.length > 1 && cardAlike_(f, v, view)) return; /* the score is always said (owner, 7 Dec) */ /* one value over all in view narrows nothing: fixed in all but name. because: should.now */
    /* A VALUE THE PATH FIXED IS NO PILL, under whatever detail it comes again (owner, 7 Dec: 1st Class Maths chosen as the board, said again
       as the card's source): what was chosen is said once, in the path. tools/checks/card-tags.js. because: should.once */
    if (!f.attempt && STUFF.filters.some(c => c.value !== ANY_ && [c.value, say].every(w => w != null) && spellKey_(String(c.value)) === spellKey_(String(say)))) return;
    const parts = String(say).split(split).map(t => t.trim()).filter(Boolean);
    /* A PART EVERY CARD IN VIEW SHARES TELLS NONE APART (sweep, 22 Dec: "As letras “am” fazem /ɐ̃/ · palavras e frases" and "… · sons e letras" on
       every card at one reading level): of a value said in parts, a part every sibling's value of this detail holds too is not said */
    const shared = t => !f.attempt && parts.length > 1 && view && view.length > 1 && view.every(y => detailOwn_(f, y).some(w => String(w).split(split).map(u => u.trim()).indexOf(t) !== -1));
    parts.filter(t => !shared(t)).forEach(t => pills.push({ f: f.detail, v, say: t })); }); }); /* one tag per value */
  const nm = cardOwnName_(x); /* ITS NAME IS NOT SAID WHERE THE PATH SAID IT (owner, 23 Dec: what the Finder path chose is never repeated; a mark scheme card said its set's name) tools/checks/card-marked.js */
  return { title: STUFF.filters.some(c => c.value !== ANY_ && spellKey_(String(c.value)) === spellKey_(nm)) || cardAllSaid_(nm) ? '' : nm, pills: cardAtoms_(pills, STUFF.filters.filter(c => c.value !== ANY_ && c.value != null && !/^\d+$/.test(String(c.value))).map(c => String(c.value))).map(a => a.more != null ? pill_('choice', { do: 'card-tool', data: { f: a.f, k: pickKey_(x), t: 'rec:' + a.f + ':' + a.more }, on: CARD_TOOL_[pickKey_(x)] === 'rec:' + a.f + ':' + a.more, text: a.say }) : (typeof cardSays_ === 'function' && cardSays_(a.f, a.say) ? pill_('choice', { do: 'card-tool', data: { f: a.f, k: pickKey_(x), t: 'says:' + a.f + ':' + a.say }, on: CARD_TOOL_[pickKey_(x)] === 'says:' + a.f + ':' + a.say, text: a.say }) : pill_('said', { data: { f: a.f }, html: esc(a.say) }))) /* A PLAIN VALUE IS A DESCRIPTION, NOT TAPPED (owner, 13 Dec); as it is: a name keeps its capitals. tools/checks/tag-taps.js */.filter((h, i, a) => a.findIndex(g => g.replace(/<[^>]*>/g, '') === h.replace(/<[^>]*>/g, '')) === i) }; }; /* two details of one value (a source that is its board) said once */
/* A TASK'S OWN NAME, THE FIRST LINE OF ITS BODY (owner, 6 Dec: no heading on any card; "Opening Trisagion" opens its text; a past paper's
   question has none, its paper, place and tier are pills), when no detail says it. */
const CARD_NAME_FIELD_ = x => (x && tickListed_(x) ? 'taskName' : '');
const cardOwnName_ = x => (!x || learnAsk_(x) && !tickListed_(x) ? '' : String((tickListed_(x) ? x.title : nameOf_(x)) || '').split('\n')[0].trim());
/* NO WORD TWICE ACROSS A CARD'S PILLS (owner, 6 Dec: "Past paper" then "Paper 1" says paper twice): each pill keeps only the words no pill
   before it said ("Past paper", "1"); a pill left with nothing is gone. Its detail and value stay, so a tap narrows as before. */
/* A NAME WHOSE EVERY WORD THE PATH SAID IS NO TITLE (owner, 26 Dec: a shared start titled "Paper 1 (Non-calculator) — May 2017" under that
   paper, month and year): its words, each one a chosen value's word (numbers too), say nothing new. tools/checks/card-title-said.js */
const cardAllSaid_ = nm => { const w = t => String(t).toLowerCase().replace(CARD_WORD_GAP_, ' ').trim().split(' ').filter(Boolean), ks = w(nm);
  const said = new Set([].concat(...STUFF.filters.filter(c => c.value !== ANY_ && c.value != null).map(c => w(c.value).concat(w(typeof wordsEn_ === 'function' ? wordsEn_(c.value) : c.value)))));
  return !!ks.length && ks.every(k => said.has(k)); };
const CARD_WORD_GAP_ = /[^\p{L}\p{N}]+/gu; /* what parts a card's words (tools/checks/card-tags.js reads it) */
const cardAtoms_ = (pills, path) => { const w = t => String(t).toLowerCase().replace(CARD_WORD_GAP_, ' ').trim().split(' ').filter(Boolean), said = new Set([].concat(...(path || []).map(w))); /* the words the path chose are said there, once (sweep: a book said "Business" on every card under Business) */
  return pills.map(a => { const kept = /^\d/.test(a.say) ? a.say /* A NUMBER KEEPS ITS UNIT (owner, 13 Dec card v4): "2 h" stays whole though "h" was said before */ : ((ts, gone) => { let i = 0; while (i < ts.length && gone(ts[i])) i++; return ts.slice(i).join(' ').trim(); })(a.say.split(/\s+/), function gone(t, i, ts) { if (ts === undefined) { ts = a.say.split(/\s+/); i = ts.indexOf(t); } const cur = u => /\p{Sc}/u.test(u), ks = cur(t) ? [] /* a currency (R$, US$) is wordless too */ : w(t); if (!ks.length) { const j = ts.findIndex((u, k) => k > i && !cur(u) && w(u).length); return j !== -1 && gone(ts[j], j, ts); } /* A WORDLESS PIECE ("£" in "£ 30") GOES ONLY WITH THE WORDED PIECE AFTER IT (pt-BR audit, 26 Dec). tools/checks/card-currency.js */ return ks.every(k => said.has(k) && !/^\d+$/.test(k)); }) /* ONLY A LEADING PART THE PATH SAYS GOES, NEVER A WORD FROM THE MIDDLE (live 25 Dec: "Percentage of an Amount" said "Percentage an Amount"). tools/checks/atoms-lead.js */;
    /* WHAT IS LEFT HOLDS A WORD (live 25 Dec: "Bible & Theology (A-Level)" after "Bible & Theology" left a lone "&" tag): a joining mark at either end of what was cut, or alone, goes too. tools/sweep.js stray-tag */ const trim = kept === a.say ? kept : kept.split(/\s+/).filter((t, i, ts) => w(t).length || /\p{Sc}/u.test(t) /* a currency is its amount's, never a stray mark (live pt-BR, 26 Dec: "£\u00a015" lost its £) */ || ts.slice(0, i).some(u => w(u).length) && ts.slice(i + 1).some(u => w(u).length)).join(' '); w(a.say).forEach(k => said.add(k)); return trim ? Object.assign({}, a, { say: trim }) : null; }).filter(Boolean); };
const cardTags_ = (x, L, all, view) => cardSplit_(x, L, all, view).pills;
const cardTitle_ = (x, L) => [cardNumber_(x, L), cardMarks_(x, L)].filter(Boolean).join(' \u00b7 ');
/* ITS NUMBER ("1(a)"), the one card's slot (view.js taskCardOf_), and ITS MARKS, its title line. because: should.word */
/* A VALUE WITH PARTS IS ONE TAG PER PART (owner, Cards v4): "1(a)(i)", "1(ai)", "1ai", "Genesis 3:5" read into their parts, in order, no brackets. */
const valueParts_ = v => String(v == null ? '' : v).split(/[()\[\]\s.:,\/-]+/).filter(Boolean)
  .flatMap(w => { if (/^(?:i{1,3}|iv|vi{0,3}|ix|x)$/i.test(w)) return [w]; const m = /^(\d+)([a-z]?)((?:i{1,3}|iv|v|vi{1,3}|ix|x)?)$/i.exec(w) || /^()([a-z])((?:i{1,3}|iv|v|vi{1,3}|ix|x))$/i.exec(w); return m ? [m[1], m[2], m[3]].filter(Boolean) : [w]; });
/* A NUMBER PART THE PATH CHOSE IS SAID THERE (sweep, 22 Dec: question=6 on the path and "6" on every card): the parts of a chosen question
   value, in their places, are not said again on its cards */
const pathNumberSaid_ = (L, i, n) => { const d = ((L && L.title) || {}).number; return !!d && STUFF.filters.some(c => c.detail === d && c.value !== ANY_ && c.value != null && valueParts_(String(c.value))[i] === n); }; /* the number's own detail, as the card's line names it (kinds.json card.lines) */
const cardNumberParts_ = (x, L) => valueParts_(cardNumber_(x, L));
/* A NUMBER'S PART EVERY CARD IN VIEW SHARES TELLS NONE APART (sweep, 23 Dec: "2" on both of 2(a) and 2(b)): said only where it differs, as any value is (cardAlike_). */
const numberAlike_ = (L, i, n, view) => !!view && view.length > 1 && view.every(y => valueParts_(cardNumber_(y, L))[i] === n);
const cardNumber_ = (x, L) => { const T = L.title || {}; return String(x[T.number] == null ? '' : x[T.number]) + (T.parts || []).map(p => (x[p] == null || x[p] === '' ? '' : '(' + x[p] + ')')).join(''); };
const cardMarks_ = (x, L) => { const m = Number(x[(L.title || {}).marks]) || 0; return m ? sayRaw_({ w: m === 1 ? 'one-mark' : 'n-marks-say', vars: { n: m } }) : ''; };
/* A PHOTO, AS DATA (owner, 7 Dec: one card for every kind): a kind whose card names `photo` (kinds.json tutor, venue) is drawn centred, a large
   round photo first (else its name's initial); a detail the viewer may not see (sees_) is never read. A Drive file's page is not a picture:
   its picture is Drive's own thumbnail of that file id. because: word:notice+should.private+world */
const photoUrl_ = u => { const m = /^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/.exec(u); return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w400' : u; };
/* A FILE PLAYED BY A TAP, NEVER IN A FRAME (owner, 13 Dec, iPhone: Drive's player in a frame needs its third-party cookies, which iOS keeps
   from it even once allowed, so it never played): its picture (Drive's thumbnail of the file), a play mark over it, and a tap opens the file's
   own page in a tab of its own (on an iPhone the Drive app), where it streams. A picture that will not load leaves the play mark. */
const playHref_ = u => u.replace(/^(https:\/\/drive\.google\.com\/file\/d\/[\w-]+)\/(?:preview|edit)\b.*$/, '$1/view');
/* A REEL (owner, 26 Dec: "they click it and scroll up and down"): a file of the tall type (settings.json videos.tall) marks its picture tall; the
   page then draws it a screen high, and a list of nothing but reels snaps one card to a screen as the page scrolls (css/030-card.css), so
   swiping up or down is the page's own scroll through the Finder's selection: no reels page, no list, no touch listener. tools/checks/reels.js */
const playPill_ = (u, title, tall) => { const h = playHref_(u), pic = photoUrl_(h), a = { href: h, 'aria-label': sayRaw_({ w: 'play' }) + (title ? ': ' + title : ''), 'data-tall': tall ? '1' : null };
  return (pic !== h ? pill_('play', { attrs: a, html: '<img alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()" src="' + esc(pic) + '">' }) : '')
    + pill_('row', { html: pill_('play', { attrs: a, text: '\u25b6 ' + sayRaw_({ w: 'play' }) }) }); };
/* A FILE'S OWN PICTURE (owner, 13 Dec: films and videos show a poster or the Drive thumbnail of the video file; no invented pictures): a
   record whose link is a Drive file wears that file's thumbnail; any other link no picture. tools/checks/card-derived.js */
const cardFilePic_ = x => { const l = String((x && sees_(x, 'link') && x.link) || ''), t = /^https:\/\/drive\.google\.com\//.test(l) ? photoUrl_(playHref_(l)) : ''; return /\/thumbnail\?/.test(t) ? t : ''; };
/* A PERSON'S PHOTO IS A DRIVE PHOTO ONLY (owner, 25 Dec): one uploaded through the site, kept in Drive and asked at sz=w400; any other link is
   ignored, and no photo draws nothing (no initial, no placeholder). tools/checks/face-crop.js */
const drivePic_ = t => ((typeof USER === 'undefined' || USER) && /^https:\/\/drive\.google\.com\/thumbnail\?/.test(t) ? photoKept_(t) : ''); /* a person's or place's photo; PRIVATE UNLESS SHARED (owner, 26 Dec): a guest is shown none, so never sent to a Google sign-in (tools/checks/guest-no-photo.js) */
/* A PHOTO BY THE BACKEND, NEVER BY DRIVE'S OWN ADDRESS (owner, 26 Dec: private unless shared; Drive's address sent a phone to a Google sign-in):
   signed in, the photo is asked of backend/photo-drive.gs (`photo:fetch`, sent only if the viewer may see that card) and drawn from the small
   picture it sends, kept for the visit; until it is in, nothing. Off the page (no USER at all, a check's stand-in) the address is as it was.
   tools/checks/photo-signed-in.js */
const PHOTO_KEPT_ = {};
const photoId_ = t => (/[?&]id=([\w-]+)/.exec(t) || [])[1];
const photoAsk_ = (id, who) => { if (PHOTO_KEPT_[id] === undefined) { PHOTO_KEPT_[id] = ''; api({ action: 'task', what: 'photo', door: 'fetch', personId: who || '', file: id }).then(d => { if (d && d.success && /^data:image\//.test(String(d.src || ''))) { PHOTO_KEPT_[id] = d.src; waitPaint_(); } }).catch(() => {}); } };
const photoKept_ = t => { const id = photoId_(t); if (typeof USER === 'undefined') return t; if (!id || !USER || !USER.token) return '';
  photoAsk_(id, USER.personId); return PHOTO_KEPT_[id]; };
/* A TASK'S OWN PICTURE (owner, 26 Dec: a post is a task you make with a picture; its `image`, schema.json): a Drive picture on any card but a
   person's or place's is asked of the backend too (photo:fetch), a guest included, never by Drive's own address; the backend sends it only
   where the viewer's own payload carries it (a public post to anyone). Off the page (no USER at all) the address is as it was. tools/checks/posts.js */
const taskPic_ = t => { const id = /thumbnail\?id=/.test(t) && photoId_(t); /* Drive's thumbnail, as photoUrl_ makes it */ if (!id || typeof USER === 'undefined') return t; photoAsk_(id, USER && USER.personId); return PHOTO_KEPT_[id]; };
/* WITH A PICTURE (schema.json task image `pictured`): what the Finder steps on where the cards in view differ on it; none, nothing. */
function pictureSay_(x) { return x && /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/.test(String(x.image || '')) && sees_(x, 'image') ? { say: label_('task', 'pictured') } /* the step's own word (settings.json words.derived): no word of its own */ : {}; }
const cardPhoto_ = (x, fs) => photoUrl_([].concat(...[].concat(fs || []).map(f => (sees_(x, f) && x[f] != null && x[f] !== '' ? [].concat(x[f]) : []))).map(String).find(u => /^(https?:\/\/|data\/|\/)/.test(u)) || '');
/* A KIND THAT SIGNS IN (owner, 9 Dec: kind is just a detail; was kinds.json person find.self): one whose schema kind adds the detail that lets it
   sign in (schema.json `can.sign_in`: account); one's own row of it is one's own card. tools/checks/kind-derived.js */
const kindSignsIn_ = k => { const S = TASK_KINDS.schema || {}, by = (S.can || {}).signIn; return !!(by && (((S.kinds || {})[k] || {}).adds || []).indexOf(by) !== -1); };
/* YOUR OWN CARD (owner, 7 Dec; a kind that signs in, kindSignsIn_): the viewer's own row in People, drawn by the one card: Sign out and Change PIN
   are in its one row (kinds.json actions `self`), its body their own details as pills (view.js mePart_). because: persons+should.once */
const ownCardOf_ = x => !!(USER && x && kindSignsIn_(x.kind) && String(x.person_id || x.personId || '') === String(USER.personId || USER.person_id || '') && String(x.person_id || x.personId || '') !== '');
/* THE ONE CARD FOR EVERY TASK (owner, 7 Dec): pills its details the path left open, a body of its content only, then the one row; a kind's
   photo, name and body details are its data (kinds.json card `photo`, `name`, `first`, `body`), never a card of its own. tools/checks/one-card.js */
/* A PICTURE'S TAP SHOWS IT FULL SIZE (owner, 13 Dec tag rule): the picture tag is a link to the picture at its full size (Drive's thumbnail asked
   large), opened in its own tab. tools/checks/tag-taps.js */
const cardPicTag_ = u => pill_('picture', { attrs: { href: /^data:/.test(u) ? null : u.replace(/([?&]sz=)w\d+/, '$1w2000'), style: 'background-image:url("' + u.replace(/["\\()]/g, '') + '")', 'aria-label': sayRaw_({ w: 'full-size' }) } });
/* ONE CARD RULE FOR EVERY KIND (owner, 13 Dec card v4; kinds.json details.card): its picture, words and hidden details read alike for every
   kind; a kind's own card (an activity's `play`, `lines`) adds to it. A name the schema says (schema.json kinds.<k>.name: a person's first
   name) is said that way, never more. tools/checks/card-derived.js */
const cardRule_ = x => Object.assign({}, TASK_KINDS.card || {}, (defOf_(x) || {}).card || {});
const cardNameRule_ = x => ((((TASK_KINDS.schema || {}).kinds || {})[x && x.kind] || {}).name) || null;
const cardName_ = x => { const R = cardNameRule_(x); return R ? String(sees_(x, R.detail) && x[R.detail] || nameOf_(x) /* a row with none: its name as any card says it */ || x.first_name || x.full_name /* A PERSON'S ROW WITH NO TITLE STILL SAYS WHO (live walk, 26 Dec: a card of no name, a role pill alone): its own name columns (the people tab's), the first word only. tools/checks/finder-person.js */ || '').trim().split(R.show === 'first' && x.bestRate == null /* a place's whole name */ ? /\s+/ : /\n/)[0] : null; };
/* WHICH CARD IS DRAWN BEFORE THE LEAF (owner, 13 Dec: no card before the leaf): only the Sign in task, never a step's records nor one's own card. tools/checks/leaf-cards.js plants on this name. */
const cardEarly_ = (x, f) => false; /* NO CARD BEFORE ITS BRANCH, THE SIGN IN CARD TOO (owner, 15 Dec: no exception; it is reached through Person's steps like one's own card): tools/checks/leaf-cards.js */
const card_ = (x, same, bare, all, view, tag, o) => { if (signTaskOf_(x)) return signCard_(x); if (unheard_(x)) return ''; /* a question said aloud, only where the browser can listen (Speakable); the typed kinds ask the same word */ /* the Sign in task: its own pill (sign.js) */ const C = cardRule_(x), own = ownCardOf_(x), face = !!cardNameRule_(x); const pics = cardPics_(x).filter(p => cardWords_(x).indexOf(p) === -1), hid = cardHides_(x).concat(pics, cardWords_(x)), L = cardLines_(x),
  f = L ? { head: cardTitle_(x, L), when: [] } : cardFace_(x, same, hid), h = [say_(f.head)].concat(f.when.map(w => ' \u00b7 ' + pill_('time', { text: w }))).join('');
  /* ONE QUESTION ASKED (`bare`): its place, n / N, says which it is; no heading says it again. because: word:notice (a person can notice only so much at once) */
  /* ONE ORDER OF PARTS (form, owner 4 Dec), the same for every kind: its name, its words and details, its own parts, then its last part (the
     answer, or the pill that says it is done). because: site.form */
  const P = cardParts_(x, pics);
  /* THE ONE CARD (view.js taskCardOf_, point 20): a question's number in the slot, its marks the title; its circle as far as its marks were got
     (learnDone_), shown on what is answered or ticked. Its answer is typed inside it. because: should.once+site.form */
  const asked = !!learnAsk_(x) || taskOf_(x);
  const sp = bare ? { title: '', pills: [] } : cardSplit_(x, L, all, view);
  /* ITS NUMBER ONCE (owner, 14 Dec: "1" and "Q1", "9(a)" and "Q9" on every card): where the card says its number with its parts (cardNumber_), the
     details that number is made of are not said again as tags. */
  const numF = L && asked && !bare && cardNumber_(x, L) ? [(L.title || {}).number].concat((L.title || {}).parts || []) : [];
  if (numF.length) sp.pills = sp.pills.filter(h => numF.indexOf(tagDetail_(h)) === -1);
  /* ITS NAME: its own (a person's handle as they write it); a kind with a photo, its name detail as written (`first`: the first name only). */
  const named = own ? handleSay_(USER) : face ? cardName_(x) : null;
  /* A LISTED TASK (a Docket task, a lesson): its key (`o.t`, else its own), its body its words (learn.js tickBody_), its last part the tick
     (learn.js tickAnswer_); one with a meeting link says Join in its pills. because: should.once+persons */
  const tk = tickListed_(x) ? ((o && o.t) || x._t || TICK_HOLD[pickKey_(x)] || learnKeyOf_(x)) : null, now = (o && o.now) || localMinIso_();
  const u = (face ? drivePic_(cardPhoto_(x, C.photo)) : taskPic_(cardPhoto_(x, C.photo))) || cardFilePic_(x), body = [].concat(C.body || []).filter(f => sees_(x, f) && x[f] != null && x[f] !== '').flatMap(f => sayLines_(sentenceEnd_(x[f])).map(l => pill_('line', { text: l })));
  /* A FILE PLAYED IN PLACE (owner, 7 Dec: video is a body, as data): each detail the kind's card names in `play` holding an https player address, the one `play` pill. because: should.once */
  const play = [].concat(C.play || []).filter(f => sees_(x, f) && /^https:\/\//.test(String(x[f] || ''))).map(f => playPill_(String(x[f]), String(x.title || ''), !!x.videoType && x.videoType === ((SHARED_SETTINGS.videos || {}).tall))).join('');
  /* A BODY DRAWN BY ITS ACTIVITY (kinds.json details.activity `draw`: a global function of the task, chess's board, owner 8 Dec); none, nothing. */
  const act = (TASK_KINDS.activity || {})[x.activity] || {}, draw = act.draw, drawn = act.form ? formDraw_(act.form, x) : draw && typeof globalThis[draw] === 'function' ? globalThis[draw](x) : draw ? (lazyJs_(), '') : ''; /* a draw in a file loaded on demand: asked for, the card drawn again once it is in */
  /* ITS PICTURE TAG: a played file's own thumbnail (owner, 13 Dec: a bare "3" said nothing), else its photo; none, no picture tag (taskCardOf_). */
  const thumb = !u && play ? [].concat(C.play).map(f => photoUrl_(playHref_(String(x[f] || '')))).find(t => /\/thumbnail\?/.test(t)) : '';
  return taskCardOf_({ look: face ? 'face' : null, photo: typeof callable_ === 'function' && callable_(x) ? callPic_(x) /* a video lesson's picture is its call (learn.js callPic_) */ : thumb ? cardPicTag_(thumb) : u ? cardPicTag_(u) : null /* no photo, no picture tag (owner, 13 Dec card v4: no invented initial) */,
    tags: (tag ? [sayRaw_(tag)] : []).concat(cardOrdered_([].concat(L && asked && !bare ? cardNumberParts_(x, L).filter((n, i) => (typeof pathNumberSaid_ !== 'function' || !pathNumberSaid_(L, i, n)) && !numberAlike_(L, i, n, view)).map(n => pill_('said', { data: { f: 'questionNumber' }, text: n })) /* A QUESTION'S NUMBER IS A DETAIL (owner, 13 Dec card v4), a description */ : [], sp.pills, bare ? [] : aidTags_(x), tickJoinPill_(x) ? [String(tickJoinPill_(x)).replace(/^<(\w+)/, '<$1 data-f="join"')] : [], fileTags_(x)).concat(insertTags_(x)))), data: (o || {}).data || (x._t ? { at: x._m == null ? '' : x._m, k: x._t } : undefined), title: bare ? '' : named != null ? esc(named) /* a proper name as it is written */ : L || tk ? esc(sp.title || '') /* a listed task: its own name, its times its pills; A QUESTION'S NAME IS ITS WORDS (owner, 13 Dec card v4): no name tag, its number a tag */ : h, done: asked ? learnDone_(x, learnKeyOf_(x)) : null, crossed: !asked && !!x._t && typeof tickRep_ === 'function' && !tickRep_(x) && learnDone_(x, x._t) >= 1 /* a ticked one-off, crossed out until it leaves at midnight (learn.js listRows_) */, lead: [P.parts, play].filter(Boolean) /* its pictures first, in the one order */, html: [
    /* ONE PILL PER TASK (owner, 4 Dec, like a task list): its words and every filled detail, each a line, inside the one card; done fills its circle (taskCardOf_). because: site.form */
    P.words.length || body.length ? pill_('reading', { join: '', html: P.words.concat(body) }) : '', drawn, tk ? tickBody_(x) : '', bare ? '' : doneTags_(x), /* NO HISTORY ON A CARD (owner, 13 Dec card spec): what was typed before is not listed under it */ /* THE BODY IS CONTENT ONLY (owner, 7 Dec): its own words and parts, never a detail as a "Key: value" line; a fact is a pill or a Finder choice. tools/checks/body-content.js */
    !cardPillHere_(x, view, now) ? (CARD_NO_PILL_.add(x), '') : (CARD_NO_PILL_.delete(x), 0) || tk || taskOf_(x) ? tickAnswer_(x, tk || learnKeyOf_(x)) : P.last, own ? mePart_() : '', actsPart_(x)] }); }; /* THE ONE ACTION ROW, last on every card (view.js actsPart_). */
/* WHERE THE PILL SHOWS (owner, 13 Dec card spec): on every card alone; on a list only on what is due now or today (overdue counts as now; the undated, done any time, count as now): never on what is due on a later day. One rule, no kind case. tools/checks/card-spec.js */
const CARD_NO_PILL_ = new WeakSet(); /* a card drawn without its pill has no Submit either (view.js actsPart_) */
const cardPillHere_ = () => true; /* EVERY CARD HAS THE ONE WRITABLE TAG (owner, 13 Dec; was: only what is due today): a dated one-off on a later day too */
/* NO HEADINGS (owner, 13 Dec; supersedes 7 and 12 Dec): a list is one flat list in the one order (overdue and now first, then by time, the
   undated last: learn.js listRows_); each card's date and time tags say when. A detail kinds.json marks `heading` orders the list, never a step
   nor a card pill, and never a heading row. tools/checks/list-order.js. because: site.form+word:time */
/* NO "CARRY ON" TAG (owner, 23 Dec, "Tags on a question card": when marked, only the marks-you-have tag changes; nothing else appears. It
   supersedes 6 Dec's Carry on pill, which appeared on the next card at each answer). Where you left off is the kept path (owner, 21 Dec). tools/checks/card-marked.js § */
const leftOff_ = () => null;
/* A RECORD'S OWN PARTS, EACH ONCE, IN ITS OWN ORDER (form; a question's order is its kind's `answer.form.parts`, the paper's): its words, the
   details its `lib_has` names, its pictures, then the answer place; what marks it only once answered. A part an earlier one already shows (a
   figure the stem draws, the figure the drawing surface lies over) is not drawn again. because: site.form */
const cardParts_ = (x, pics) => { const P = learnForm_(x).parts || {}, B = P.before || [], ans = learnAnswerPart_(x), shown = [];
  const rank = f => (f === 'stem' ? -1 /* its question's stem first (learn.js learnStems_) */ : B.indexOf(f) === -1 ? B.length : B.indexOf(f));
  const grid = x.cells && !cardMarkup_(x.cells) && cardHides_(x).indexOf('cells') === -1 && sees_(x, 'cells') ? ['cells'] : []; /* a table given as its blanks (`cells`, not markup) is shown as its own parts, its labels only: the ways are the answer. because: site.form */
  /* A QUESTION'S CHOICES ARE ITS CONTENT (owner, 14 Dec: "Circle all the cube numbers" drawn with no numbers): its `choices` drawn after its words, as a list. */
  const opts = learnAsk_(x) && typeof x.choices === 'string' && x.choices.trim() && cardHides_(x).indexOf('choices') === -1 && sees_(x, 'choices') ? ['choices'] : [];
  const shownDetails = (x.html ? ['html'] : []).concat(opts, cardWords_(x).filter(f => grid.indexOf(f) === -1), grid, pics).map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(a => a[0]);
  const draw = f => { const h = f === 'choices' && opts.length ? (cs => cs.some(c => /<[a-z][^>]*>|&[a-z]+;|&#\d+;/i.test(c)) ? pill_('line', { html: cs.map(c => learnHtml_(c)).join(', ') }) : pill_('line', { text: cs.join(', ') }))([...new Set(x.choices.split(/\s*\|\s*/).filter(Boolean))]) /* a list, comma-separated (numList_); a choice in markup (<i>a</i> &minus; 10) drawn as markup, never its tags (23 Dec) */ : f === 'cells' && !cardMarkup_(x[f]) ? pill_('table', { join: '', html: cellsOf_(x).map(c => pill_('tr', { join: '', html: [pill_('td', { text: c.label }), pill_('td')] })) }) : cardMarkup_(x[f]) || cardInline_(x[f]) ? learnHtml_(x[f]) : sayLines_(x[f]).map(t => pill_('line', { text: t })).join(''); /* a list detail a line per task (view.js sayLines_). because: site.form */
    if (partSeen_(h, shown) || (f === learnForm_(x).figure && ans.indexOf('class="ans-fig"') !== -1)) return '';
    shown.push(h); return pics.indexOf(f) !== -1 && !partMarks_(h).words.length ? pill_('figure', { html: h }) : h; };
  const drawn = shownDetails.map(draw).filter(Boolean);
  return { words: drawn.filter(h => !/^<figure/.test(h)), parts: drawn.filter(h => /^<figure/.test(h)).join(''),
    last: ans }; }; /* what marks it is never on the question (its mark scheme task is). because: site.form */
/* A CHIP SAYS A PROPER NAME, NEVER AN ID: among every record the viewer holds that answers this detail with this value, the one name they
   share (a paper's id is its paper's name; a question carries no name of its own); else the value as it is. Chosen chips alike. because: word:word (the site uses each word in one sense only) */
const chipName_ = (all, f, v) => { if (f.detail === 'type' || !detailMachine_(f.detail, v)) return sayWords_(v); /* a word value in the person's language */ /* the kind row says kinds only, and a value that is already words (a subject) is itself, never one record's name standing for it (Greek is not 'Paper 1: Listening'). because: should.word */ const ns = chipNames_(all, f.detail).get(v) || [];
  return ns.length === 1 ? chosenOff_(ns[0]) : v; };
/* A PILL DOES NOT SAY AGAIN WHAT THE PATH SAYS (screen-walk mark: "Biology Paper 2" under Biology): a chosen subject that begins a name is left off it. because: should.now */
const chosenOff_ = n => STUFF.filters.filter(f => detailDef_(f.detail).spec).reduce((a, f) => (a.indexOf(f.value + ' ') === 0 && a.length > f.value.length + 1 ? a.slice(f.value.length + 1) : a), String(n));
/* EACH VALUE'S PROPER NAMES, read once per list and detail (one pass, not one per pill: a row of three thousand papers). because: persons (noticing takes time) */
const CHIP_NAMES_ = new WeakMap();
const chipNames_ = (all, detail) => { const by = CHIP_NAMES_.get(all) || CHIP_NAMES_.set(all, new Map()).get(all); if (by.has(detail)) return by.get(detail);
  const m = new Map(), fd = detailDef_(detail); all.forEach(x => { if (!(x.name || x.title)) return; const n = properName_(x); [...new Set(detailOwn_(fd, x))].forEach(v => { const l = m.get(v) || m.set(v, []).get(v); if (l.indexOf(n) === -1) l.push(n); }); });
  /* TWO VALUES, ONE NAME (a Paper 3 of each subject): those names say the subject as well, so each pill differs. because: should.word */
  const said = new Map(); m.forEach(l => { if (l.length === 1) said.set(l[0], (said.get(l[0]) || 0) + 1); });
  if ([...said.values()].some(n => n > 1)) all.forEach(x => { if (!(x.name || x.title)) return; const n = properName_(x); const by = [].concat(x.level || [], x.tier || [], x.subject || []).filter(p => p && n.indexOf(p) === -1 && !STUFF.filters.some(f => f.value === p)); /* never the site's own name (company), never what the path chose. because: site.form */ if (said.get(n) > 1 && by.length)
    [...new Set(detailOwn_(fd, x))].forEach(v => { const l = m.get(v); if (l && l.length === 1 && l[0] === n) l[0] = [...new Set(by)].join(' ') + ', ' + n; }); });
  by.set(detail, m); return m; };
/* A TASK'S PROPER NAME (owner, 3 Dec: P-1MA1-1705-1H is no name; 4 Dec: no "@family GCSE Foundation, …" before every topic): its own
   words alone, first letter capital; level, tier and subject join it (never the board: it is its own choice, owner 4 Dec) only where two values would otherwise share one name (chipNames_). because: site.form+should.word */
const properName_ = x => String(x.name || x.title).replace(/^[a-z]/, c => c.toUpperCase());
/* ONE MEANING, ONE STEP ON THE PATH (owner, 21 Dec: "Task › Questions › … › Question › …"): a path tag whose words say again what an earlier
   tag says (the same words, a plural alike: Questions and Question, Videos and Video) is drawn once, at its LAST place (the later, narrower
   step speaks for both; taken off, the earlier comes back, so no chosen step is ever hidden for good). Derived from the words, never a hand list. tools/checks/path-once.js. because: word:word */
/* A VALUE'S MEANING, THE SAME WHETHER READ AS A TAG'S MARKUP OR AS THE ADDRESS HOLDS IT (sweep, 26 Dec: a topic holding "&", Atomic Structure &
   the Periodic Table, read as "&amp;" in its tag, whose entity was dropped, and as "&" in the address, so the path and the address disagreed on
   what it said once): an escaped "&" is the "&" it stands for, and "&" is "and", as the Finder keys a value (shared-levels.js spellKey_).
   tools/checks/path-amp.js */
const meaning_ = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/&/g, ' and ').trim().toLowerCase().replace(/\s+/g, ' ').replace(/(es|s)$/, '');
const pathOnce_ = () => (h, i, all) => { const m = h && meaning_(h); return !m || !all.slice(i + 1).some(g => g && meaning_(g) === m); };
/* THE SCREEN'S ONE LIST: every record of a kind with a label, a question with lost maths withheld, a list kind's tasks as its rows (learn.js listRows_). */
/* THE SCREEN'S RECORDS, ONCE A BUILD AND MINUTE (15 Dec: a tap built the listed order of ~8,000 records several times, once for the path file's
   question alone): the same build at the same minute with the same answers is the same list (learn.js listRows_ reads the clock to the minute,
   the answers for what is done); a build still being made is never kept. LIST_RUNS_ counts the lists made (tools/checks/tap-work.js). */
/* A CARD THIS BROWSER CANNOT DRAW IS NO CHOICE (live walk, iPhone 13 WebKit, 31 Dec: Spanish › Reading level 1 › a set offered questions 1 and 2,
   both said aloud; with no speech recognition card_ drew nothing, so tapping 1 stepped straight back: a dead tap). Every reason card_ draws
   nothing is a named test the one list leaves out too, so no step offers a value with nothing behind it. tools/checks/card-blank-listed.js */
const unheard_ = x => !!x && x.answer_type === 'spoken' && !(window.SpeechRecognition || window.webkitSpeechRecognition);
const SCREEN_ALL_ = new WeakMap(); let LIST_RUNS_ = 0;
const screenAll_ = () => { const b = stuffTasksBuild_(), k = localMinIso_() + '|' + (typeof TRIED_V_ === 'number' ? TRIED_V_ : '') + '|' + (typeof ANS_V_ === 'number' ? ANS_V_ : ''), c = !STUFF_BUILDING_ && SCREEN_ALL_.get(b);
  if (c && c.k === k) return c.out;
  LIST_RUNS_++; const out = listRows_(stuffTasksBuild_().filter(x => kindOf_(x).label && !lostGlyphs_(x) && !unheard_(x))); /* the build in hand (b, kept) */ if (!STUFF_BUILDING_) SCREEN_ALL_.set(b, { k, out }); return out; };
/* THE KINDS ONE MAY ADD HERE: those of the tasks shown, or an empty list's own. because: should.once */
/* THE ONE ADD CONTROL (owner, 11 Dec: "Tasks +" stood as a hand-added choice): one add pill a screen, for the kind most cards in view are of
   (everything is a task), never a pill per kind. tools/checks/one-what.js */
function paint() { STUFF.base = addrOrder_(STUFF.base); STUFF.filters = STUFF.base.slice(); if (typeof attemptArrive_ === 'function') attemptArrive_(); try { const r = paintPath_(); nextWarmLater_(); return r; } catch (e) { paintFailed_(e); } finally { busyWatch_(); if (typeof cardSayHeld_ === 'function') cardSayHeld_(); /* a reading stops with its tag (view.js) */ } }
/* A DRAW THAT THROWS IS NEVER A DEAD SCREEN (owner, 11 Dec: signed in on his iPhone, Person showed its step row and nothing under it, and no
   tap did anything): the reason is drawn with Sign in again, the screen is live to the touch (no data-was), and the backend's log is told
   once what threw and where (backend postClientError_), so the cause is read, never guessed. tools/checks/signed-person.js. because: should.now+persons */
function paintFailed_(e) {
  const s = document.getElementById('s-stuff'), why = String((e && e.message) || e).slice(0, SHELL_.whySaid);
  if (!paintFailed_.sent) { paintFailed_.sent = true;
    try { get_(API_USE, { method: 'POST', cache: 'no-store', body: JSON.stringify({ action: 'clientError', personId: USER ? USER.personId || '' : '', what: 'paint: ' + why + ' ' + String((e && e.stack) || '').slice(0, SHELL_.stackSent), at: location.hash, ua: navigator.userAgent }) }).catch(() => {}); } catch (x) { /* the screen says it */ } }
  if (!s) return;
  try { s.innerHTML = screen_([MARK_()], [ROW_END_], [taskCardOf_({ title: say_({ w: 'load-failed', vars: { why } }) }), pill_('row', { html: [USER ? pill_('choice', { do: 'reload', text: { w: 'try-again' } }) : '', STUFF.base.length ? pill_('choice', { do: 'unfilter', data: { i: 0 }, text: '@f.' }) : ''].filter(Boolean) })]); }
  catch (x) { s.textContent = why; }
  s.removeAttribute('data-was'); s.removeAttribute('aria-busy');
}
/* NEVER BUSY FOR EVER (owner, 11 Dec): signed in, the screen holds only its path and row while the payload or a request is on its way
   (paintPath_ `busy`); if that lasts past the load limit, it is said as a failed load (store.js loadFailed_), never left as a row that does nothing. */
let BUSY_T_ = 0;
function busyWatch_() { const s = document.getElementById('s-stuff'); if (!s || !s.hasAttribute('aria-busy')) { clearTimeout(BUSY_T_); BUSY_T_ = 0; return; }
  if (!BUSY_T_) BUSY_T_ = setTimeout(() => { BUSY_T_ = 0; const t = document.getElementById('s-stuff'); if (!t || !t.hasAttribute('aria-busy')) return;
    if (typeof WAIT === 'object') WAIT.n = Math.min(WAIT.n, WAIT.shown); if (USER && !window.PAYLOAD_IN && !window.PAYLOAD_KEPT) loadFailed_('no-connection'); else paint(); }, LOAD_WAIT_MS + 1000); }
/* THE NEXT TAP WORKED OUT WHILE THE PERSON READS (live, 9 Dec: the first tap on Learn spent 1.2-1.5 s working out the library's next choices):
   once a paint has settled, each choice in the row (once no file is on its way, store.js STORE.flying) is followed as its tap would (pathReduce_, then the passes of one real choice), off
   screen, and its next choices kept (view.js nextStepsLib_), so the tap itself finds them done. Nothing is drawn and the path is put back. */
let NEXT_WARM_T_ = 0, NEXT_WARM_NOT_ = false, NEXT_WARM_IDLE_ = false; /* idle: every next tap of this screen worked out (tools/checks/owner-tap.js measures a paused person's tap after it) */
const nextWarmLater_ = () => { clearTimeout(NEXT_WARM_T_); NEXT_WARM_IDLE_ = false; NEXT_WARM_T_ = setTimeout(nextWarm_, SHELL_.warmMs); };
function nextWarm_() {
  if (typeof nextStepsLib_ !== 'function' || NEXT_WARM_NOT_) { NEXT_WARM_IDLE_ = true; return; }
  const s = document.getElementById('s-stuff'); if (!s) { NEXT_WARM_IDLE_ = true; return; }
  /* NO DOOR (owner, 9 Dec: the site opens on the Finder for everyone); the home's shelves are warmed as any row's choices. */
  const door = false;
  /* THE FIRST REAL CHOICE OF EVERY ROW IN ONE TURN (live, 9 Dec: sliced, the row under Learn was not ready 1.5 s in, and its first choice is the
     likeliest tap), and every shelf (a type choice: the first tap a visit makes); the rest AT MOST ~25 MS A TURN (a detail's count at a
     time), so the person's own taps, and the page's own work, come between them. Each is [detail, value, whole]. */
  const firsts = new Set();
  const pills = door ? [...new Set([].concat(...screenAll_().map(x => detailOwn_(detailDef_('type'), x))))].map(v => ['type', v, true])
    : [...s.querySelectorAll('[data-do="filter"]')].map(el => { const row = el.parentNode, real = el.dataset.v !== ANY_, first = real && !firsts.has(row);
      if (first) firsts.add(row); return [el.dataset.f, el.dataset.v, first || el.dataset.f === 'type']; });
  const base = STUFF.base.slice(), todo = pills
    .sort((a, b) => (b[2] - a[2]) || (a[1] === ANY_) - (b[1] === ANY_)).slice(0, 6); /* the whole ones, then a real choice before Does not matter */
  let gen = null;
  const one = () => { if (window.closed || JSON.stringify(STUFF.base) !== JSON.stringify(base)) { NEXT_WARM_IDLE_ = true; return; } /* another screen's warming takes over (its paint asks again) */
    /* IT WAITS WHILE A FILE IS ON ITS WAY (a slice of the library, a book; the payload not counted): what comes paints first, so a head start
       never holds back the screen it would change (path-walk under load: slices painting one by one behind it never settled) */
    if (STORE.flying > 0) { NEXT_WARM_T_ = setTimeout(one, SHELL_.warmRetryMs); return; }
    if (!gen) { if (!todo.length) { NEXT_WARM_IDLE_ = true; return; }
      const t = todo.shift();
      /* A NEXT PATH WITH A FILE OF ITS OWN (learn.js learnPathFile_) is that file asked now, never worked out here. */
      const nb = pathReduce_({ base }, { t: 'add', detail: t[0], value: t[1] }).base;
      if (typeof learnPathFile_ === 'function' && learnPathFile_(nb) && (typeof learnPathMayFit_ !== 'function' || learnPathMayFit_(nb))) { learnPathAsk_(nb); NEXT_WARM_T_ = setTimeout(one, 0); return; } /* only a file that can stand for the screen for this viewer */
      /* THE LAST STEP WITH A FILE (its next taps have none): the library is asked now, while the person reads, so the deeper tap finds it in hand */
      if (typeof learnPathFile_ === 'function' && learnPathFile_(base) && !asking_('index')) learnLoad_();
      gen = nextWarmSteps_(base, t[0], t[1]); gen.shelf = t[2]; }
    const was = STUFF.filters, use = typeof LEARN === 'object' ? LEARN.use : null, t0 = Date.now(); let r = { done: false };
    try { while (!r.done && (gen.shelf || Date.now() - t0 < SHELL_.warmSliceMs)) r = gen.next(); } catch (e) { r = { done: true }; } STUFF.filters = was; if (typeof LEARN === 'object') LEARN.use = use; /* the screen's own slices back */
    if (r.done) gen = null;
    NEXT_WARM_T_ = setTimeout(one, 0); };
  one();
}
/* ONE CHOICE FOLLOWED AS ITS TAP WOULD (pathReduce_, then the passes of one real choice), off screen, a detail a step (view.js answerEnds_
   kept by path); the path is put back by the caller after every step. */
function* nextWarmSteps_(base, field, value) {
  const path = pathReduce_({ base }, { t: 'add', detail: field, value }).base.slice();
  for (let i = 0; i < 6; i++) {
    STUFF.filters = path.slice(); DETAIL_PAINT_++;
    /* THE SLICES THE TAP WILL HOLD (its address alone decides them: learn.js learnSlicesAt_), held while this look runs (put back by nextWarm_
       between its turns), so the rows it works out are the very ones the tap will hold, and its kept choices are found (owner's paused tap) */
    const hold = typeof LEARN === 'object' && LEARN.use !== null && typeof learnSlicesAt_ === 'function' ? learnSlicesAt_().use : undefined, held = () => { if (hold !== undefined) LEARN.use = hold; }; held();
    const all = screenAll_(), items = joinedOf_(keptKept_(all)), key = JSON.stringify(STUFF.filters), n = typeof DETAIL_N_ === 'object' ? DETAIL_N_ : null;
    if (items.length < 2 || items.every(tickListed_)) return;
    if (typeof learnSlicesNeed_ === 'function') learnSlicesNeed_(items); /* what the tap will ask of the cards, kept by path (learn.js) */
    if (typeof learnNextFiles_ === 'function') learnNextFiles_(items); /* and its files asked now, while the person reads */
    const lib = nextStepsLib_(items, key, n); if (!lib) return;
    const ends = nextEndsOf_(key, lib), endAt = items.map(endAt_), asked = STUFF.filters.map(c => c.detail);
    const probe = [0, items.length >> 1, items.length - 1].map(j => items[j]).filter(Boolean);
    /* only the details the first look asks (view.js nextStepsNow_ scan: answered by the first, middle and last card, not chosen, its parent open) */
    for (const step of stepOrder_()) { STUFF.filters = path.slice(); if (ends.has(step) || step.heading || asked.indexOf(step.detail) !== -1 || probe.some(x => !detailOwn_(step, x).length) || !underOpen_(step, items)) continue; yield; held();
      STUFF.filters = path.slice(); ENDS_NOW_ = ends; try { answerEnds_(items, step, endAt); } finally { ENDS_NOW_ = null; } }
    yield; held(); STUFF.filters = path.slice();
    const f = nextStep(items.filter(x => !signTaskOf_(x))); /* as the paint asks it: of the real records, the sign-in card left out (paintPath_ `real`) */
    if (!(f && !STUFF.filters.some(x => x.detail === f.detail) && f.detail !== 'type' && !f.first && !learnComing_(items, []) && rowReal_(all, items, f) === 1)) return;
    path.push({ detail: f.detail, value: ANY_ });
  }
}
/* the empty door's step back, remembered (view.js doorEmpty_): always true, so the door still steps back */
const doorTaken_ = tasks => { const L = STUFF.filters[STUFF.filters.length - 1];
  /* AN ADDRESS NAMING A VALUE NOTHING HOLDS DROPS IT (owner's link to a withheld paper, 26 Dec: "Any set", and Any never moved on): on the
     address's own first paint, a step it named that empties the screen leaves the address too, so what it says is what shows. tools/checks/addr-drop.js */
  /* AND ON ANY PAINT, NOT ONLY THE FIRST (Finder sweep, 26 Dec: STA KS2 2013 SPaG Q39, AQA 8464/B/2F Q5: a question offered before its words
     came, tapped, its words unshowable, the screen stepped back and the address kept question=39, so back seemed to do nothing and a fresh load
     came elsewhere): the value leaves the address too, and the entry its tap pushed is gone back over (addrWrite_). tools/checks/addr-follows.js */
  const wait_ = L && ((TASK_KINDS.steps || []).find(f => f.detail === L.detail) || {}).after; /* a step that waits for another (paperSide after its set) is kept till that one comes */
  if (L && STUFF.filters.length === STUFF.base.length && !(wait_ && !STUFF.filters.some(c => c.detail === wait_)) && !(typeof learnPathView_ === 'function' && learnPathView_() === 'coming')) STUFF.base.pop(); /* never while the path's own file is on its way */ if (L && L.value !== ANY_ && tasks.length && tasks.every(collection_) /* only papers with nothing behind them (the Bengali case); a list still arriving is never remembered */ && typeof doorEmpty_ === 'function') doorEmpty_(STUFF.filters.slice());
  /* ANY WITH NOTHING BEHIND IT EMPTIES THE CHOICE BEFORE IT (checks sweep, 30 Dec: OCR Geography › H481/01 › month Any changed nothing, and a fresh
     load of the paper code came back without it): Any keeps every value, so when Any holds only papers with nothing behind them, the value chosen
     before it holds nothing either; that one is remembered as the empty door and leaves the path too, never offered again. tools/checks/empty-any.js */
  else if (L && L.value === ANY_ && STUFF.filters.length > 1 && tasks.length && tasks.every(collection_) && typeof doorEmpty_ === 'function') { const F = STUFF.filters.slice(0, -1), P = F[F.length - 1];
    if (P.value !== ANY_) { doorEmpty_(F); if (STUFF.base.length === F.length && STUFF.base[F.length - 1] === P) STUFF.base.pop(); STUFF.filters.pop(); } }
  return true; };
/* A GUEST'S RECORDS FROM THE BACKEND ARE ON THEIR WAY (audit walk, 29 Dec: atfamily.co.uk/#type=Place opened on the first step, the address
   dropped, because the places come in the backend's answer and the first paint had none): no step leaves the address before that answer, or its
   failure, is in. tools/checks/guest-door.js */
const guestIn_ = () => !!(USER || window.PAYLOAD_IN || window.PAYLOAD_KEPT || (typeof STORE === 'object' && STORE && STORE.said));
function paintPath_() {
  DETAIL_PAINT_++; /* what a record answers is asked afresh each paint (detailOwn_) */
  if (typeof lang_ === 'function' && lang_() !== 'en') lazyJs_(); /* another language: the words the first bundle does not hold come at once (tools/words-lang.js js/words-lang-more.js), then a paint */
  addrWrite_();
  const s = document.getElementById('s-stuff');
  if (!s) return;
  /* NO SIGN-IN SCREEN AND NO GUEST BUTTON (owner, 9 Dec): anyone lands on the Finder's home as a guest; signing in is the People › Sign in
     task (sign.js). because: site.form */
  const door = false, asking = false;
  if (!asking) learnSeed_(); /* the library is asked by the path that needs it (learn.js learnWant_), never here */
  /* THE FIRST STEP IS THE FIRST SPLIT OF THE STORED DATA (owner, 10 Dec; topSplit_): no shelf is typed. because: should.now (fewest parts) */
  /* THE PATH'S OWN FILE (learn.js learnPathView_): its rows stand for the library's, and nothing of the library is counted. because: should.now */
  const pv = asking || door ? null : learnPathView_(), lean = !!pv;
  if (pv && pv !== 'coming' && STUFF.filters.length === STUFF.base.length) (pv.pass || []).forEach(field => STUFF.filters.push({ detail: field, value: ANY_ }));
  if (!lean) learnAdmit_(); /* the slices whose questions are rows: those this address alone fetches (learn.js) */
  const all = asking || door || lean ? [] : screenAll_(), tasks = lean ? [] : joinedOf_(keptKept_(all)), listed = (tasks.length > 0 && tasks.every(tickListed_)) || (!lean && !tasks.length && ownListChosen_()), real = tasks.filter(x => !signTaskOf_(x)) /* signing in is never split on: it adds no step (owner, 9 Dec) */, f = pv && pv !== 'coming' ? detailDef_(pv.f) : real.length > 1 && !listed ? nextStep(real) : null; /* one person's own list is one plain list, never split by a detail (learn.js tickListPart_). because: should.now */ /* the next menu while it still splits what is in view. because: should.now */
  if (!lean) learnWant_(tasks);
  if (!lean && real.length === 1 && real[0]._lazy && typeof learnLazyOn_ === 'function' && !learnLazyOn_(real[0]._lazy)) { /* the stand-in alone: its group comes (learn.js learnLazyOn_) */
    (LEARN.lazyAlone = LEARN.lazyAlone || {})[real[0]._lazy] = learnPathSaid_(STUFF.filters.filter(c => c.value !== ANY_)); learnLazyAsk_(); return paintPath_(); }
  NEXT_WARM_NOT_ = false; /* a screen with a Docket task in it is warmed too (22 Dec): the kept choices know such a task by what it says, with its ticks, held entries and the minute (view.js nextStepsLib_, tools/checks/listed-key.js), so a paused owner's tap finds them worked out */
  /* A ROW OF ONE REAL CHOICE IS NO STEP (owner, 4 Dec): it is passed by itself, as Does not matter (never on the path, never choosing for them:
     every task in view keeps), and the next row shows; never while what is in view is still coming. because: should.now (fewest steps) */
  if (!lean && f && !STUFF.filters.some(x => x.detail === f.detail) && !learnComing_(tasks, []) && !f.some && !f.first && rowReal_(all, tasks, f) === 1) {
    STUFF.filters.push({ detail: f.detail, value: ANY_ }); return paintPath_(); }
  /* ONLY THE FIRST QUESTION UNTIL ONE IS ANSWERED: before any choice the person sees the question alone, never records they did not ask for. because: word:notice (a person can notice only so much at once) */
  /* THE PATH NARROWS, THE END SHOWS ALL (owner, 2 Dec): while a menu still splits what is in view, the menu alone; at the path's end every
     card there, together, in order. No one-at-a-time stepping, no list; no end with steps of its own (owner, 7 Dec: Tutoring's tutors and
     places are a choice like any other). because: should.now+persons */
  /* EVERY DETAIL IN TURN (owner, 6 Dec: the Finder uniform; this replaces "a paper chosen shows all its questions", 4 Dec): while any detail
     still splits what is in view (a question's number, its part, sub-part, marks too), its row is the step and no card is drawn; the cards
     show only at the path's end. because: site.form */
  const cards = listed ? { some: tasks } /* A LIST IS SHOWN WHOLE, in its plan's order (one's own list, never a step) */ : f ? { some: STUFF.filters.length ? tasks.filter(x => cardEarly_(x, f)) : [] } /* NO CARD BEFORE THE LEAF (owner, 13 Dec: "none of the actual tasks need to show until the branch is fully completed"): while a step is offered only its choices are drawn; the one exception, the Sign in task (SIGNING IN NEVER WAITS BEHIND A STEP, owner, 10 Dec), is drawn under the row at once; one's own card waits for its branch like any card (owner, 14 Dec: no own-card exception; its Sign out, Change PIN and Siri address are reached through Person's steps). tools/checks/leaf-cards.js */ : rowOf_('cards', tasks.filter(x => !collection_(x)), pickKey_, x => cardFace_(x, [], cardHides_(x)).head, cardShare_), shown = cards.some || []; /* kind by kind (tutors, then places) */
  STUFF.shown = shown.filter(x => !signTaskOf_(x)).length; /* signing in is not the path's end (it never waits behind a step) */ STUFF.sel = shown; if (typeof toolFrom_ === 'function') toolFrom_(shown); if (typeof printSeen_ === 'function') printSeen_(shown); /* the selection in view; its papers and products what an order task offers (learn.js printSeen_) */ /* how many tasks this draw shows as cards (path-walk: none while a detail still splits) */
  learnWords_(shown); learnPrefetch_(tasks, f);
  const coming = learnComing_(tasks, shown); /* because: should.now (show only what a person needs now; fewest parts) */
  CARD_TWINS_ = new Map(); const same = cardSame_(shown); CARD_TWINS_ = cardTwins_(shown, x => cardFace_(x, same, cardHides_(x)).head); /* because: word:notice (a person can notice only so much at once) */
  /* THE SITE'S NAME only where a person meets it, signed out and not answering; once signed in, or at work on a question, they know where they are. because: word:notice (notices only so much at once; does one task now) */
  /* THE SITE'S MARK IS THE PATH'S ROOT (owner, 4 Dec: one path, form): the first pill of the path, never a row of its own. because: site.form */
  const logo = document.querySelector('#topbar .logo'); if (logo) logo.hidden = true; /* [hidden] is display:none !important (css/020-base.css). because: site.form */
  /* ONE LAYOUT (view.js screen_): the path, the one row, the task's parts. LOAD BEFORE SHOWING (form): while a task a person asked for is
     on its way, the path and the waiting pill alone. (pills) because: site.form */
  /* THE PATH SHOWS ONLY STEPS (owner, 10 Dec, replacing the handle pill of 4 Dec): [@f.] and the Finder's steps, signed in or not; no name or
     handle of the account. Signing in and out is the People › Sign in / Sign out task; one's own card is under People. tools/checks/path-steps.js. because: site.form */
  const path = [MARK_()]
    /* THE PATH HOLDS ONLY REAL CHOICES (owner, 4 Dec): a Does not matter is no step; each step its short value ("Paper 1", its brackets a line on the paper). because: should.now */
    /* A DOES NOT MATTER THE PERSON CHOSE IS A TAG ON THE PATH (owner, 14 Dec, reversing 13 Dec's removal): "Any subject", from the
       detail's own name (label_), tappable like any path tag to go back to that step. Only a chosen step: one the Finder passed by itself
       is not theirs, and no row of unchosen Any is ever drawn; the next step's choices stay below. tools/checks/any-pill.js. because: site.form */
    .concat(STUFF.filters.map((x, i) => i >= STUFF.base.length && x.value !== ANY_ ? '' /* a step the Finder passed by itself is not theirs, so no pill */ : x.value === ANY_ ? (i < STUFF.base.length ? pill_('choice', { do: 'unfilter', data: { i }, on: true, text: sayRaw_({ w: 'any-detail', vars: { detail: label_('', x.detail).toLowerCase() } }) }) : '') : pill_('choice', { do: 'unfilter', data: { i }, on: true, text: x.detail === 'set' ? (b => STUFF.filters.some(c => c !== x && String(c.value) === b) ? String(x.value) /* its brackets kept where the short name is another step's (a set Forces and its topic Forces) */ : b)(String(x.value).replace(/\s*\([^)]*\)\s*$/, '')) : partName_(x, x.value) || chipName_(all, { detail: x.detail }, x.value) })).filter(pathOnce_()))
    /* THE CHOSEN RECORD IS A PILL, filled; tapped again, it is not chosen (form). because: word:choice */
    .concat([waitPill_()]);
  const busy = WAIT.n > WAIT.shown || (!!USER && !window.PAYLOAD_IN && !window.PAYLOAD_KEPT); /* LOAD BEFORE SHOWING (form). because: site.form */
  /* THE LAST-KNOWN SCREEN STAYS while a signed-in person's payload is on its way (index.html drew it before the code came): no blank body, no
     path or menu drawn and then taken back (owner, point 42). because: should.now (all shown is true now: it is replaced the moment the fresh one is in) */
  if (busy && !WAIT.n && s.hasAttribute('data-was')) return;
  /* ONE ROW OF NEXT CHOICES (owner, 4 Dec), in should's order of their ends; then what is not a next choice (a guest signing in, a carer's allowing). because: site.form */
  /* THE ROW NEVER WAITS (owner, 7 Dec: signed in on a library PC, "@f. · HalexD2026" and nothing else for 17 s; live-check: "a digit key
     went missing" while the name was looked up): the next choices and the sign-in keys are drawn from what is in hand (the guest's library,
     the kept copy) whatever is still on its way; only the cards wait, as the one pending outline (pending_). tools/checks/row-waits.js. because: should.now+persons */
  const row0 = (!door ? nextRows_(all, tasks, f || (listed && tasks.length > 1), listed, pv && pv !== 'coming' ? pv : null).filter(Boolean) : [])
    /* ME (owner, 4 Dec): the signed-in home row ends with the person's own card. because: persons+site.form */
    /* NO ME PILL (owner, 7 Dec): oneself is in People, a kind like any other (ownCardOf_, drawn by the one card). */
    .concat([ROW_END_])
    .concat([allowsPart_()].filter(Boolean).flatMap(x => [x, ROW_END_]));
  const row = row0; /* every choice a pill in the row, a paper too (owner, 6 Dec: a collection is never a card) */
  const parts = (busy || coming ? [] : [])
    .concat(coming ? [] : (lo => shown.map((x, i) => card_(x, same, false, all, shown, lo && lo.x === x ? lo.tag : null)))(leftOff_(shown)));
  /* NEVER AN EMPTY BODY (owner, 5 Dec: removing pills down to his handle left nothing until he tapped it again): whatever the path ends on,
     something is drawn under it once in: its next choices, its tasks, or the one empty look; while it loads, the path and the one pending outline (owner, 13 Dec). because: should.now+persons */
  const said = row.concat(parts).some(h => h && h !== ROW_END_ && String(h).replace(/<[^>]*>|\s/g, '') !== '');
  /* NO EMPTY DOOR (owner, 10 Dec: "Nothing here yet" must not exist): a step with nothing behind it for this viewer (a guest at a saved
     Tasks address) is never shown; the path steps back until something is there. tools/checks/no-empty-door.js. because: should.now+persons */
  const offline = typeof offlineNow_ === 'function' && offlineNow_(); /* no signal: what it needs could not come yet, so nothing is taken back (store.js backOnline_ retries) */
  if (!busy && !coming && !offline && !said && tasks.length && tasks.every(collection_) && typeof learnForce_ === 'function' && learnForce_()) return paintPath_(); /* over the slice limit with only sets here: their questions come first (learn.js learnForce_) */
  if (!busy && !coming && !offline && !said && STUFF.filters.length && guestIn_() && !(typeof LEARN === 'object' && !(typeof learnOtherKind_ === 'function' && learnOtherKind_()) /* a path of another kind waits for no library (learn.js learnNeeded_) */ && (!LEARN.index || Object.values(LEARN.slices || {}).some(x => x && x.coming))) && doorTaken_(tasks)) { STUFF.filters.pop(); return paintPath_(); }
  /* THE LOAD FAILED (store.js loadFailed_): its reason and Sign in again, never empty cards. because: should.now+persons */
  /* A FILE MISSED, ITS TRIES SPENT (store.js missAgain_): said, the one failure look, its tap asking again */
  if (missedNow_().some(k => k !== 'games')) parts.unshift(failTag_('miss-again', say_({ w: 'load-failed', vars: { why: say_({ w: 'no-connection' }) } })));
  if (USER && window.LOAD_FAILED) parts.unshift(failTag_('reload', say_({ w: 'load-failed', vars: { why: window.LOAD_FAILED === 'no-connection' ? say_({ w: 'no-connection' }) : window.LOAD_FAILED } }))); /* the one failure look (store.js failTag_) */ /* Me's own rows ride on its path (signRow_) */
  /* WHILE IT COMES, ITS OUTLINE (owner, 13 Dec, replacing "the path alone" of 6 Dec): the body on its way (busy) or the cards and words still
     coming are the one pending row under the path, the same frame as the tap, never a blank body. tools/checks/pending-one.js. because: should.now */
  /* AND A BODY STILL EMPTY WHILE ITS FILES COME (owner, 13 Dec: a guest's first open drew the path, then nothing for a second while the
     library's own files came): nothing yet under the path and a file on its way (store.js STORE.flying) is the same pending row. */
  const filesComing = !said && typeof STORE === 'object' && STORE.flying > 0;
  /* AFTER A TAP, THE OLD CHOICES STAY WHILE THE NEXT COME (owner, 23 Dec: "nothing moves except the tap"; "old choices stay, dimmed"): the tap
     marked the screen waiting (tapSeen_); while what it needs is still coming, only the path is redrawn (the tapped tag joins it) and the
     choices under it stay in place, dimmed and untappable (css [data-waiting]), then swap in one go. No pending row, no fade, no re-layout.
     tools/checks/tap-still.js. because: persons */
  const failed = !!(USER && window.LOAD_FAILED), keepOld = !failed && (busy || coming || filesComing || offline) && s.hasAttribute('data-waiting') && s.children.length > 1;
  if (!keepOld && (busy || coming || filesComing) && !failed && typeof pending_ === 'function') parts.push(pending_());
  const html = screen_(path, row, parts.concat(busy ? [] : [undoPill_()])); /* choices:panes */
  /* A NEW ADDRESS COMES IN WITH A SHORT FADE (owner, 5 Dec); a repaint at the same address (a tick, a entry) does not move. because: persons */
  /* A NEW ADDRESS IS DRAWN WHOLE (its short fade); A REPAINT AT THE SAME ADDRESS CHANGES ONLY WHAT CHANGED (owner, 21 Dec: "intuitive, not
     clanky"; a whole redraw on every answer and tick lost the focus in Write…, jumped the scroll and redrew every card under the finger):
     screenMorph_ keeps each node whose place and tag are the same, so the box being typed in, the scroll and a drawing stay. tools/checks/feel.js */
  /* EVERY SCREEN IS A MORPH, a new address too (owner, 23 Dec: no fade, nothing re-laid but what changed). */
  if (keepOld) { const t = document.createElement(s.tagName); t.innerHTML = html; if (t.firstElementChild && s.firstElementChild) screenMorphKids_(s.firstElementChild, t.firstElementChild); }
  else { s.removeAttribute('data-waiting'); if (s.innerHTML !== html) screenMorph_(s, html); } /* only when the screen differs. (pills) because: site.form */
  if (typeof svgFit_ === 'function') svgFit_(s); /* a figure's words inside it (view.js) */
  if (busy) s.setAttribute('aria-busy', 'true'); else s.removeAttribute('aria-busy'); /* the path alone, its body on its way. because: persons */
  if (!busy) { s.removeAttribute('data-was'); lastKeep_(html); }
}
/* ONE SCREEN CHANGED IN PLACE: `el`'s children made like `html`'s, node by node in order: the same tag in the same place is kept (its
   attributes made the new ones, its children in turn), a text its new words, anything else put in new. A typed box keeps what is being typed
   unless the new screen writes another value into it. because: persons (what is under the finger stays) */
/* the focused box (its data-k) stays focused if the morph gave its node away (live walk, 27 Dec). tools/checks/new-task-own-card.js */
function screenMorph_(el, html) { const t = document.createElement(el.tagName), f = document.activeElement, k = el.contains(f) && f.dataset.k; t.innerHTML = html; screenMorphKids_(el, t);
  if (k && document.activeElement.dataset.k !== k) { const to = [...el.querySelectorAll('input[data-k]')].find(b => b.dataset.k === k); if (to) to.focus({ preventScroll: true }); } }
function screenMorphKids_(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => { const o = A[i];
    if (!o) { a.appendChild(n); return; }
    if (o.nodeType !== n.nodeType || (o.nodeType === 1 && o.tagName !== n.tagName)) { a.replaceChild(n, o); return; }
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    const was = o.getAttribute('value'), wasText = o.tagName === 'TEXTAREA' ? o.defaultValue : null;
    [...o.attributes].forEach(x => { if (!n.hasAttribute(x.name)) o.removeAttribute(x.name); });
    [...n.attributes].forEach(x => { if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value); });
    if (o.tagName === 'TEXTAREA') { if (n.defaultValue !== wasText) { o.defaultValue = n.defaultValue; o.value = n.defaultValue; } return; }
    if (o.tagName === 'INPUT') { if (n.getAttribute('value') !== was) o.value = n.getAttribute('value') || ''; return; }
    screenMorphKids_(o, n); });
  A.slice(B.length).forEach(o => o.remove());
}
/* THE SITE'S MARK, the root of every path (form). because: site.form */
/* WHILE IT LOADS, THE PATH AND THE ONE PENDING OUTLINE (owner, 13 Dec, replacing the path alone of 6 Dec): no loading card, no date heading. because: persons */
/* THE LAST SCREEN A SIGNED-IN PERSON SAW, at its address, kept on this device only for the next first paint (index.html); gone at sign-out
   (store.js saveUser_). because: persons (shown only to them) */
let LAST_T_ = 0;
const lastKeep_ = html => { if (!USER || !window.PAYLOAD_IN) return; clearTimeout(LAST_T_); LAST_T_ = setTimeout(() => { try {
  /* BY ADDRESS, the home's kept beside the last (hotfix 5 Dec): a home-screen app opens at its start address, never the last one left. */
  if (html.length >= SHELL_.lastMax) return; const l = keepGet_('familyLast');
  const p = USER.personId || '', was = l && l.p === p && l.s && typeof l.s === 'object' ? l.s : {}, keep = { [location.hash]: html };
  if (location.hash && was['']) keep[''] = was[''];
  keepSet_('familyLast', { p, s: keep }); } catch (e) { /* this visit only */ } }, SHELL_.lastMs); };
const MARK_ = () => pill_('mark', { on: true, do: 'home', text: '@f.' }); /* ONE FONT (owner, 4 Dec): the root pill is words in the one font, as every pill; mark.svg is only the icons. because: site.form */ /* filled, as every path pill (owner, 4 Dec). because: site.form *//* EACH READS BEST IN THEIR OWN LANGUAGE (owner, 3 Dec: in his settings, not on every screen): a person's language is a fact about them, */
/* A CARER LETS A CHILD SEE ONLY WHAT IS CHOSEN (persons: a child chooses within what those who look after them allow): with Find's choices
   made, each of their children (payload `family`, relation child) is a chip that keeps those choices as the child's limits; a child with
   limits also has one that lifts them. The same choose-and-narrow as Find; no screen of its own. because: word:choose */
const parentKids_ = () => (USER && Array.isArray(DATA.family) ? DATA.family : []).filter(c => c.relation === 'child');
const allowsPart_ = () => { const kids = parentKids_(); if (!kids.length) return '';
  const b = (c, how) => pill_('choice', { do: 'allow', data: { c: c.personId, how }, text: { w: 'allows-' + how, vars: { name: c.title || c.handle || '' } } });
  const row = kids.flatMap(c => (STUFF.filters.length ? [b(c, 'only')] : []).concat((c.allows || []).length ? [b(c, 'all')] : [])); /* the pills. because: site.form */
  return row.length ? pill_('row', { html: row }) : ''; };
const allowSet_ = el => { const c = parentKids_().find(k => k.personId === el.dataset.c); if (!c) return;
  const allows = el.dataset.how === 'only' ? STUFF.filters.map(f => ({ detail: f.detail, value: f.value })) : [];
  api({ action: 'task', door: 'save', what: 'allows', personId: USER.personId || '', childId: c.personId, allows: JSON.stringify(allows) })
    .then(d => { if (d && d.success) { c.allows = d.allows || []; paint(); } }).catch(() => {}); };
const go = () => paint();
const DO_ = {
  /* ONE WAY TO CHANGE (view.js changePills_); nothing is added on the site (owner, 13 Dec). because: should.oneway+site.form */
  change: el => { MAKE_.change = MAKE_.change === el.dataset.f ? '' : el.dataset.f; paint(); },
  'change-v': el => changeSet_(el.dataset.f, el.dataset.v),
  'sign-digit': el => signDigit_(el.dataset.d),
  'new-activity': el => newTaskEdit_('activity', el.dataset.v), /* Make: what the task just added is (js/sign.js NEW_MAKES_) */
  'sign-pin-change': () => signPinChange_(),
  'sign-undigit': el => { if (!SIGN.busy) { SIGN.pin.length = Number(el.dataset.i); SIGN.said = ''; paint(); } }, /* a path pill tapped: back to that point, as on every path. because: should.word (one mould) */
  allow: el => allowSet_(el),
  signout: () => pathGo_({ t: 'signout' }), /* the one way to sign out (owner, 6 Dec) */
  filter: el => pathGo_({ t: 'add', detail: el.dataset.f, value: el.dataset.v }),
  unfilter: el => pathGo_({ t: 'remove', i: Number(el.dataset.i) }),
  home: () => pathGo_({ t: 'clear' }), /* THE BRAND PILL GOES HOME (owner, 26 Dec touch walk: it took off only the first choice, a tap that seemed to do nothing): the whole path cleared. tools/checks/logo-home.js */
  /* the child's answer, checked against the card's own key and kept on their own record when signed in (learn.js learnKeep_). because: should.grow */
  answer: el => { const x = stuffTasksBuild_().find(r => learnKeyOf_(r) === el.dataset.k), g = x && learnGiven_(el, x);
    if (!g) return; const k = el.dataset.k, was = LEARN.tried[k]; LEARN.tried[k] = g;
    learnKeep_(k, x, { undo: () => { if (was) LEARN.tried[k] = was; else delete LEARN.tried[k]; }, again: () => { LEARN.tried[k] = g; learnKeep_(k, x); paint(); },
      back: () => { if (was) LEARN.tried[k] = was; else delete LEARN.tried[k]; done_(k, taskCore_(x).name || k, g.given, 'back'); } }); paint(); },
  /* A FAILED LOAD OFFERS A RETRY ONLY (owner, 13 Dec: a sign-out dressed as "Sign in again" ended sessions that were fine): the load asked again, the session kept. */
  'miss-again': () => missRetry_(),
  reload: () => { window.LOAD_FAILED = ''; window.PAYLOAD_IN = false; loadFailed_.sent = false; paint(); load(); },
  retry: () => { const f = SAVE.again; SAVE.again = null; if (f) f(); },
  undo: () => { const f = SAVE.undo; SAVE.undo = null; if (f) f(); SAVE.undo = null; paint(); }, /* "Done · Undo": the tap taken back, once. because: should.now */ /* the entry pill "Didn't save · tap to retry": the tap again. because: should.now */
  'card-tool': el => cardTool_(el),
  'task-print': el => printTap_(el), /* the order task's tags and the owner's Decline (learn.js orderTask_, printOwnPills_) */
  'task-sheet': el => sheetTap_(el), /* email a sheet to a student, under Share (learn.js sheetPills_) */
  'task-push': () => pushTap_(), /* Docket tasks due now on this phone, under Share (learn.js pushPills_) */
  'task-call': el => callTap_(el), /* a video lesson's picture tapped: its call (learn.js callTap_) */
  'task-epson': el => epsonTap_(el), /* the owner's Epson, under Share (learn.js epsonPills_) */
  'task-eink': el => einkTap_(el), /* the e-ink screen's keys, on the owner's own card (learn.js einkPad_) */
};
/* ONE KEYBOARD RULE FOR A TAPPABLE CARD (owner, 6 Dec): Enter or Space on a card that is a choice (role=button) is its tap. because: world:standards (WAI-ARIA button) */
document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('role') === 'button' && t.dataset && t.dataset.do) { e.preventDefault(); t.click(); } });
document.addEventListener('click', e => { const el = e.target.closest && !e.target.closest('[data-was]') && e.target.closest('[data-do]'); if (el && DO_[el.dataset.do]) { ADDR_TAP_ = true; STORE.said = null; /* ONE ENTRY PER ACTION: the last one goes on the next tap. because: site.form */ if (el.dataset.do !== 'retry') SAVE.again = null; if (el.dataset.do !== 'undo') SAVE.undo = null; tapSeen_(el, () => asked_(() => DO_[el.dataset.do](el))); } });
/* EVERY TAP IS SEEN AT ONCE (owner, 20 Dec: taps felt dead; 23 Dec: nothing else moves): the tag tapped shows chosen and the screen is marked
   waiting (its other choices dim in place, paint keeps them until the next are ready), the browser paints, and only then does the work start. One rule for every tap. because: should.now+persons */
const tapSeen_ = (el, go) => { tapsNow_(); try { el.setAttribute('aria-pressed', 'true'); const s = el.closest && el.closest('#s-stuff'); if (s && TAP_MOVES_[el.dataset.do]) s.setAttribute('data-waiting', ''); pathSeen_(el); } catch (_) { /* the work still runs */ }
  TAPS_.push(go); const later = () => setTimeout(tapsNow_, 0); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(later); else later(); };
/* THE NEW PATH SHOWN AT ONCE (owner, 26 Dec touch walk: a pill taken off stayed up to 1.25 s, only dimming): the pill taken off (the brand pill:
   every path pill) leaves the path row in the same frame, before the work. tools/checks/logo-home.js */
const pathSeen_ = el => { const d = el.dataset.do, row = el.closest && el.closest('p'); if (!row || (d !== 'unfilter' && d !== 'home')) return;
  (d === 'home' ? [...row.querySelectorAll('[data-do="unfilter"]')] : [el]).forEach(p => { p.hidden = true; }); };
/* THE TAPS THAT MOVE THE PATH (a choice, a step back): only these wait on a next screen; an answer, a tool or a tick repaints in place and never dims. */
const TAP_MOVES_ = { filter: 1, unfilter: 1, home: 1 };
/* THE TAPS WAITING FOR THEIR FRAME, run in order: by the frame, by a next tap (so quick taps keep their order), or by a test that has tapped (the one helper). */
const TAPS_ = [];
const tapsNow_ = () => { while (TAPS_.length) TAPS_.shift()(); };
/* THE PATH IS THE ADDRESS (site.form, owner 4 Dec: one address per task): the pills chosen, after the site's pill, are the page's address;
   a tap that changes them is a new address (so back is the path before), and an address opened or gone back to is that path, chosen.
   because: site.form */
let ADDR_TAP_ = false;
/* ONE ORDER FOR AN ADDRESS (25 Dec: an early paperSide dropped every fact after it, since no path file or slice answers a mark scheme before
   its set): a fact whose step is asked after another (`after`, schema.json find) and stands before it, or without it, moves to just after it
   (or to the end); read and written the same, so a link typed in any order is the Finder's own path. tools/path-walk.js */
const addrOrder_ = base => { const S = new Map((TASK_KINDS.steps || []).filter(f => f.after).map(f => [f.detail, f.after])); let out = base.slice();
  base.forEach(c => { const a = S.get(c.detail); if (!a) return; const i = out.indexOf(c), j = out.findIndex(x => x.detail === a); if (j !== -1 && j < i) return;
    out.splice(i, 1); const k = out.findIndex(x => x.detail === a); out.splice(k === -1 ? out.length : k + 1, 0, c); }); return out; };
/* AN ADDRESS SPELT AS IT READS (Finder sweep, 26 Dec: "Any" came back as %E2%88%97): a letter beyond ASCII (∗, ê) is written as itself, never
   %-escaped (pathAddr_); only the marks the address itself uses (& = + # %) and ASCII stay escaped. addrSame_ compares two spellings of one address. */
const addrSame_ = (a, b) => { const n = x => { try { return decodeURIComponent(String(x || '').replace(/\+/g, ' ')); } catch (e) { return String(x || ''); } }; return n(a) === n(b); };
function pathAddr_() { const p = new URLSearchParams(); STUFF.base.forEach(f => p.append(f.detail, typeof wordsEn_ === 'function' ? wordsEn_(f.value) : f.value)); /* in English, whatever the phone's language (wordsEn_) */ const q = p.toString().replace(/(?:%[C-F][0-9A-F](?:%[89AB][0-9A-F])+)+/g, m => { try { return decodeURIComponent(m); } catch (e) { return m; } }); return q ? '#' + q : ''; }
/* ONE KEPT PATH PER PERSON (owner, 21 Dec): each person (or the guest) has their own last path on this device; one never opens another's. */
function pathKey_() { return 'familyPath:' + (USER ? (USER.personId || '_me') : '_guest'); }
let PATH_MOVED_ = false;
/* THE LAST ENTRY A TAP PUSHED (from, to): a paint that takes the address straight back to `from` (its value held nothing) goes back over the
   entry, never replaces it, so no two entries are the same place and back is never a tap that does nothing. */
let ADDR_PUSH_ = null;
function addrWrite_() { const a = pathAddr_(), tap = ADDR_TAP_; ADDR_TAP_ = false; if (tap) { PATH_MOVED_ = true; STUFF.fresh = false; /* a tap: the address is the person's own now */ } keepSet_(pathKey_(), { a }); if (addrSame_(a, location.hash || '')) return;
  const P = ADDR_PUSH_; ADDR_PUSH_ = null;
  if (!tap && P && addrSame_(P.to, location.hash || '') && addrSame_(P.from, a)) { try { history.back(); return; } catch (e) { /* replaced below */ } }
  try { if (tap) ADDR_PUSH_ = { from: location.hash || '', to: a }; history[tap ? 'pushState' : 'replaceState'](null, '', a || location.pathname + location.search); } catch (e) { /* a page with no history keeps its path */ } }
function addrRead_() { const p = new URLSearchParams(String(location.hash || '').slice(1)); STUFF.base = []; STUFF.filters = []; STUFF.fresh = true; /* its first paint may drop what nothing holds (doorTaken_) */
  /* THE SCREEN FROM THE ADDRESS ALONE (form): what is chosen, the record, and the new record being made. because: site.form */
  p.forEach((v, k) => { if (k === '_me') STUFF.base.push({ detail: 'type', value: kindSay_({ kind: Object.keys(KINDS_()).find(kindSignsIn_) || 'person' }) }); /* THE OLD SETTINGS ADDRESS opens People, where your own card is (owner, 7 Dec) */ else if (k === 'kindEnd') STUFF.base.push({ detail: 'type', value: v }); /* AN OLD END ADDRESS (kindEnd=Learn) is the same value of the first detail */ else if (k === '_guest') { /* an old Guest address: everyone is a guest until signed in */ } else if (k === '_make') { /* an old address that was making something: nothing is added on the site (owner, 13 Dec) */ } else STUFF.base.push({ detail: k, value: v }); }); /* a value in any language: chosen by its English word (shared-levels.js spellKey_) */ STUFF.base = addrOrder_(STUFF.base.map(addrKind_)); STUFF.filters = STUFF.base.slice(); }
/* A KIND IN THE ADDRESS IS SAID IN THE READER'S WORDS (pt-BR walk, 31 Dec: #type=Task&category=Answer&madeBy=AQA reloaded to Tarefa alone: the
   address holds the kind's English, the Finder's kind step the reader's word, so nothing held Task and every later step fell away): the kind
   whose word is that English (wordsEn_) stands as the reader says it. tools/checks/addr-lang.js */
const addrKind_ = c => { if (c.detail !== 'type' || c.value === ANY_ || typeof wordsEn_ !== 'function') return c;
  const k = Object.keys(KINDS_()).concat(Object.keys(LIBS_()).map(a => 'task:' + a)).map(k => (k.indexOf('task:') === 0 ? { kind: 'task', activity: k.slice(5) } : { kind: k })).map(kindSay_).find(w => w && w !== c.value && wordsEn_(w) === c.value);
  return k ? { detail: c.detail, value: k } : c; };
window.addEventListener('popstate', () => { addrRead_(); paint(); });
window.addEventListener('popstate', () => { PATH_MOVED_ = true; ADDR_PUSH_ = null; });
/* NO LINK, THE FIRST FINDER STEP (owner, 4, 21 and 24 Dec; replaces reopening where you left off): atfamily.co.uk with no #path opens on the
   first step only, signed in or not; a #path is always honoured. Kept as a name sign.js asks; it never moves you. tools/sweep.js back-lost */
function pathRestore_() { return false; }
document.addEventListener('DOMContentLoaded', () => { pathRestore_(); addrRead_(); paint(); load(); });
/* ONE TYPING BEHAVIOUR (owner, 4 Dec): every answer box is typed as written (no autocorrect, autocapitalise or spellcheck), and Enter sends its form. because: should.oneway */
document.addEventListener('focusin', e => { const t = e.target; if (!t || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
  t.setAttribute('autocorrect', 'off'); t.setAttribute('autocapitalize', 'off'); t.setAttribute('autocomplete', t.getAttribute('autocomplete') || 'off'); t.spellcheck = false; });
document.addEventListener('keydown', e => { const t = e.target; if (e.keyCode !== SHELL_.enterKey || e.shiftKey || e.defaultPrevented || !t || t.tagName !== 'TEXTAREA' || !t.form) return; /* because: world:standards (Enter is key 13) */
  e.preventDefault(); t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit(); });

/* THE FILES LOADED ON DEMAND (owner, 25 Dec: never raise the first screen's budget; index.html window.LAZY, files marked @lazy, tools/files-order.js):
   asked for once, when a card first needs one of their draws (card_ above), as one bundle (bundle/lazy.js) or, with ?dev, file by file; then painted again. */
function lazyJs_() { const L = (typeof LAZY !== 'undefined' && LAZY) || [], F = (window.BUNDLE ? ['bundle/lazy'] : L.map(f => 'js/' + f)).map(f => f + '.js?t=' + (window.LOAD || ''));
  return !L.length || scriptsIn_(F) ? Promise.resolve() : scriptsGet_(F).then(() => paint(), () => {}); }
