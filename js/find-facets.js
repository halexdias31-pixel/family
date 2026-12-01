
function spellBetter_(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ga = spellGaps_(a.value), gb = spellGaps_(b.value);
  if (ga !== gb) return ga > gb ? a : b;
  if (a.n !== b.n) return a.n > b.n ? a : b;
  return cmpText(a.value, b.value) <= 0 ? a : b;
}

/* ONE WAY TO SAY A VALUE, FOR EVERY FACET (396): § */
const SAY_AS_IS = /^(?:[a-z]|[ivx]+)$/;
const sayCase_ = v => {
  const s = String(v == null ? '' : v).trim();
  return SAY_AS_IS.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1);
};
function facetSay_(facet, v) {
  let s = v;
  if (facet && typeof facet.showOf === 'function') { try { s = facet.showOf(v) || v; } catch (e) { s = v; } }
  /* A SUBJECT IS SAID BY ITS SHORT NAME (SUBJECTS.short, js/shared.js: Mathematics is Maths), the register's name kept as the value. */
  if (facet && facet.field === 'subject' && typeof SUBJECTS !== 'undefined' && SUBJECTS.short && SUBJECTS.short[s]) s = SUBJECTS.short[s];
  s = sayCase_(s);
  let own = '';
  try { own = facet ? labelOf_('facet-show:' + facet.field, s, '') : ''; } catch (e) { own = ''; }
  return own || s;
}
const showShort_ = s => showForms_(s)[0] || String(s).slice(0, SHOW_MAX);
/* EACH OVER-LONG SHOW TAKES ITS FIRST FORM NO OTHER ANSWER IN THE MENU ALREADY SAYS. */
function showFit_(values) {
  const taken = new Set(values.filter(v => String(v.show || '').length <= SHOW_MAX).map(v => spellKey_(v.show)));
  values.forEach(v => { if (String(v.show || '').length <= SHOW_MAX) return;
    const forms = showForms_(v.show), pick = forms.find(t => !taken.has(spellKey_(t))) || forms[forms.length - 1] || showShort_(v.show);
    taken.add(spellKey_(pick)); v.show = pick; });
}
/* ONE RULE FOR AN ANSWER'S WORDS (940): § */
const ANSWER_SAY = new WeakMap();
function answerSay_(facet, v) {
  const say = showShort_(facetSay_(facet, v));
  if (!facet) return say;
  let items = [];
  try { items = stuffItems() || []; } catch (e) { return say; }
  const pre = answerSaysBuilt_(items);
  if (pre) return (pre[facet.field] && pre[facet.field].get(spellKey_(v))) || say;
  let per = ANSWER_SAY.get(items);
  if (!per) { per = {}; ANSWER_SAY.set(items, per); }
  let m = per[facet.field];
  if (!m || m.facet !== facet) {
    m = { facet: facet, by: new Map() };
    try { facetTally_(items, facet).values.forEach(w => [w.value].concat(w.also || []).forEach(u => m.by.set(spellKey_(u), w.show || w.text || w.value))); } catch (e) { /* said in full, below */ }
    per[facet.field] = m;
  }
  return m.by.get(spellKey_(v)) || say;
}

/* ONE ORDER FOR EVERY FACET'S ANSWERS, BY WHAT THEY ARE (396): § */
const ROMAN_SAY = /^(x{0,3})(ix|iv|v?i{0,3})$/i;
const yearKey_ = v => (/^(?:19|20)\d{2}$/.test(v) ? Number(v) : null);
const dateKey_ = v => {
  const m = /^([A-Za-z]+)\s+((?:19|20)\d{2})$/.exec(String(v));
  if (!m) return null;
  /* A SEASON IS A POSITION IN THE YEAR TOO. */
  const i = SERIES_AT[m[1]] !== undefined ? SERIES_AT[m[1]] - 1 : MONTH_NAMES.indexOf(m[1]);
  return i === -1 ? null : Number(m[2]) * 12 + i;
};
/* LISTS WHOSE OWN ORDER IS THE ORDER (473): § */
/* FIND'S FIRST SCREEN (owner, 28 Nov): exactly the doors on the front, Docket and Find — kinds.json `doors` not `front: false`. */
const FRONT_ORDER = ITEM_KINDS.doors.filter(d => d.front !== false).map(d => d.name);
/* YOUR ACCOUNT (owner, 30 Nov, T1/T3): your @handle chip opens it; its doors are kinds.json `doors` marked `account` (the Docket, Settings), then Sign out. */
const ACCOUNT_ORDER = ITEM_KINDS.doors.filter(d => d.account).map(d => d.name);
const ACCOUNT = { open: false };
/* THE DOORS' OWN MENUS IN THE OWNER'S ORDER (batch C): account types, who. */
/* ONE LEVEL LADDER (owner, 17 Nov: KS3 and GCSE side by side in the alphabet felt wrong): a Level menu steps up settings.json `levels.list`
   by rung; a level off the ladder (rung 0) stands just below the rung that shares its key stage (AS before A-Level, 11+ before SATs), else after the ladder. */
/* NOW THE SCHOOL YEARS' ORDER (owner, 30 Nov): find-levels.js LEVEL_LADDER_, from data/settings/isced.json `school`; said as the menu says them too. */
const LADDER_ORDER = [].concat(...LEVEL_LADDER_().map(v => (stageSay_(v) === v ? [v] : [v, stageSay_(v)])));
const ANSWER_ORDERS = [FRONT_ORDER, LADDER_ORDER];
function answerCmp_(texts) {
  const every = test => texts.length > 0 && texts.every(test);
  if (every(t => yearKey_(t) !== null)) return (a, b) => yearKey_(b) - yearKey_(a);
  if (every(t => dateKey_(t) !== null)) return (a, b) => dateKey_(b) - dateKey_(a);
  if (every(t => /^-?\d+(?:\.\d+)?$/.test(t))) return (a, b) => Number(a) - Number(b);
  if (every(t => MONTH_NAMES.indexOf(t) !== -1)) return (a, b) => MONTH_NAMES.indexOf(a) - MONTH_NAMES.indexOf(b);
  if (every(t => !!t && ROMAN_SAY.test(t))) return (a, b) => romanVal_(a.toLowerCase()) - romanVal_(b.toLowerCase());
  /* ERAS IN TIME ORDER (459), not the alphabet's. */
  const era = t => HIST_ERAS.findIndex(e => e.name === t);
  if (every(t => era(t) !== -1)) return (a, b) => era(a) - era(b);
  for (const list of ANSWER_ORDERS) {
    if (list.length && every(t => list.indexOf(t) !== -1)) return (a, b) => list.indexOf(a) - list.indexOf(b);
  }
  /* ROLE AND AGE WORDS IN THE ROLES TABLE'S ORDER (find-doors.js roleDoorRank_), the alphabet within a role. */
  if (every(t => roleDoorRank_(t) !== -1)) return (a, b) => roleDoorRank_(a) - roleDoorRank_(b) || String(a).localeCompare(String(b));
  /* A SPEC'S NUMBERED HEADINGS IN THE SPEC'S ORDER (16 Nov): 4.2 before 4.10. */
  if (every(t => /^\d+(?:\.\d+)+ /.test(t))) return (a, b) => specNumCmp_(a, b);
  /* NO ORDER OF ITS OWN (owner, 1 Dec): the answers stand by the share of what is left each holds, largest first (the same count that picks the question); null says so. */
  return null;
}

/* TWO ANSWERS DRAWN THE SAME ARE ONE ANSWER (owner, 12 Nov): what another facet tells apart is that facet's own question, never glued on as ` · 2017`. § */
function tellApart_(items, facet, values) {
  const by = {};
  values.forEach(v => { const k = spellKey_(v.show || v.text || v.value); (by[k] = by[k] || []).push(v); });
  const groups = Object.keys(by).map(k => by[k]).filter(g => g.length > 1);
  if (!groups.length) return;
  /* ONE WALK FOR EVERY COLLISION: the items of each colliding answer. */
  const of = new Map();
  groups.forEach(g => g.forEach(v => of.set(spellKey_(v.value), [])));
  items.forEach(x => facetOwn_(facet, x).forEach(w => { const l = of.get(spellKey_(w)); if (l) l.push(x); }));
  const one = (g, list) => {
    const seen = new Set();
    list.forEach(x => { let v = []; try { v = asList_(g.of(x)); } catch (e) { v = []; } seen.add(v.length === 1 ? v[0] : ''); });
    return seen.size === 1 ? [...seen][0] : '';
  };
  const facets = facetList().filter(g => g.field !== facet.field);
  /* SPLIT BY ANOTHER FACET: one answer, its values `also` (a press chips them all), and that facet is asked on its own. */
  groups.forEach(same => {
    const lists = same.map(v => of.get(spellKey_(v.value)) || []);
    const splits = facets.some(g => { const said = lists.map(l => one(g, l)); return new Set(said.filter(Boolean).map(spellKey_)).size > 1; });
    if (!splits) return;
    const head = same[0];
    head.also = (head.also || []).concat(...same.slice(1).map(v => [v.value].concat(v.also || [])));
    head.n = same.reduce((a, v) => a + (v.n || 0), 0);
    same.slice(1).forEach(v => values.splice(values.indexOf(v), 1));
  });
  /* STILL TWIN, NO FACET SPLITS THEM: § */
  const left = {};
  values.forEach(v => { const k = spellKey_(v.show || v.text || v.value); (left[k] = left[k] || []).push(v); });
  Object.keys(left).forEach(k => { const g = left[k];
    if (g.length < 2) return;
    /* ITS OWN NAME (`nameOf`, a paper's title) where the facet has one, else what it is called: § */
    const names = v => { let n = []; try { n = facet.nameOf ? asList_(facet.nameOf(v.value)) : []; } catch (e) { n = []; } return n.concat([v.text || v.value]); };
    const rungs = g.map(names), deep = Math.max(...rungs.map(r => r.length));
    for (let i = 0; i < deep; i++) { const at = rungs.map(r => String(r[Math.min(i, r.length - 1)] || ''));
      if (at.every(Boolean) && new Set(at.map(spellKey_)).size === g.length) { g.forEach((v, j) => { v.show = at[j]; }); return; } } });
}

/* `facetTally_` — ONE WALK OF THE LIST PER QUESTION, NOT THREE. § */
const FACET_TALLY = new WeakMap();

/* Each item's weight in a split: 1, or 1/n for the n cards of one writing. Memoised per list. */
const WRITING_WEIGHTS = new WeakMap();
function writingWeights_(items) {
  let w = WRITING_WEIGHTS.get(items);
  if (w) return w;
  const n = {};
  items.forEach(x => { if (x && x.libBook) n[x.libBook] = (n[x.libBook] || 0) + 1; });
  w = items.map(x => x && x.libBook ? 1 / n[x.libBook] : 1);
  WRITING_WEIGHTS.set(items, w);
  return w;
}
function facetTally_(items, facet) {
  let perList = FACET_TALLY.get(items);
  if (!perList) { perList = {}; FACET_TALLY.set(items, perList); }
  const had = perList[facet.field];
  /* KEYED ON THE FACET OBJECT AS WELL AS ITS NAME. § */
  if (had && had.facet === facet) return had;

  const by = {};
  let answered = 0;
  /* ONE READ PER ITEM (930): § */
  const wt = writingWeights_(items);
  let top = 0, whole = 0;
  const wBy = {};
  items.forEach((x, i) => {
    /* COUNTED ONCE PER VALUE, NOT ONCE PER ITEM. § */
    const vals = facetOwn_(facet, x);
    whole += wt[i];
    if (vals.length === 1) { const k = spellKey_(vals[0]); if (k) wBy[k] = (wBy[k] || 0) + wt[i]; }
    else if (vals.length) new Set(vals.map(spellKey_).filter(Boolean)).forEach(k => { wBy[k] = (wBy[k] || 0) + wt[i]; });
    if (!vals.length) return;
    answered++;
    /* ONE VALUE IS THE OVERWHELMING CASE and a `Set` of one is an allocation to prove it. § */
    if (vals.length === 1) { by[vals[0]] = (by[vals[0]] || 0) + 1; return; }
    new Set(vals).forEach(v => { by[v] = (by[v] || 0) + 1; });
  });

  /* ---------- THE VARIANTS ARE FOLDED HERE, BEFORE ANYTHING COUNTS THEM § */
  const folded = {};
  Object.keys(by).forEach(v => {
    const k = spellKey_(v);
    if (!k) return;
    const seen = folded[k];
    const best = spellBetter_(seen && seen.best, { value: v, n: by[v] });
    folded[k] = { best: best, n: (seen ? seen.n : 0) + by[v] };
  });
  /* `value` IS WHAT IS MATCHED, `text` WHAT IT IS CALLED, `show` WHAT IS DRAWN — the shortest unique form § */
  /* NAMED AND SORTED ONLY WHEN READ: § */
  let values = null;
  const named = () => {
    if (values) return values;
    values = Object.keys(folded).map(k => ({ value: String(folded[k].best.value), n: folded[k].n, w: wBy[k] || 0, text: facetSay_(facet, String(folded[k].best.value)) }));
    const own = answerCmp_(values.map(v => v.text)), cmp = own || ((a, b) => 0);
    const share = own ? () => 0 : (a, b) => b.w - a.w || b.n - a.n;
    const ordOf = v => (typeof TOPIC_ORD_ !== 'undefined' && TOPIC_ORD_[v] != null ? TOPIC_ORD_[v] : null);
    const byNeeds = values.length && values.every(v => ordOf(v.value) != null);
    values.sort((a, b) => (byNeeds ? ordOf(a.value) - ordOf(b.value) : share(a, b)) || cmp(a.text, b.text) || cmpText(a.text, b.text) || cmpText(a.value, b.value));
    values.forEach(v => { delete v.w; });
    /* A SPEC HEADING IS SAID WHOLE (`full`): "4.6 Inheritance, variation and evolution", never cut at its comma. */
    if (facet.full) values.forEach(v => { v.show = v.text || v.value; }); else shortLabels_(values);
    tellApart_(items, facet, values); if (!facet.full) showFit_(values);
    return values;
  };

  /* THE SPLIT IS MEASURED IN THINGS, NOT CARDS (517): § */
  Object.keys(wBy).forEach(k => { if (wBy[k] > top) top = wBy[k]; });

  const out = {
    facet: facet,
    get values() { return named(); },
    count: Object.keys(folded).length,
    coverage: items.length ? answered / items.length : 0,
    /* ---------- HOW MUCH OF THE LIST THE COMMONEST ANSWER DOES *NOT* KEEP § */
    split: Object.keys(folded).length < 2 || !whole ? 0 : (whole - top) / whole,
  };
  perList[facet.field] = out;
  return out;
}

/* THE ANSWERS EVERY CARD OF A LIST CARRIES (spelt once), or an empty set the moment one card lacks them all. */
function everyCarries_(items, facet) {
  let s = null;
  for (const x of items) {
    const k = new Set(facetOwn_(facet, x).map(spellKey_));
    s = s ? new Set([...s].filter(v => k.has(v))) : k;
    if (!s.size) break;
  }
  return s || new Set();
}
/** The distinct values of one facet across a set, with how many each would leave. */
/* AN ANSWER SPELT LIKE A CHOSEN CHIP IS NEVER OFFERED (830), under any question: § */
function facetValues(items, facet) {
  /* RULE 4 (owner, 28 Nov): AN ANSWER EVERY CARD IN THE LIST CARRIES CHANGES NOTHING, so it is never offered (a topic on all ten cards beside the others).
     The doors are the exception: the first screen is always both. */
  const tally = facetTally_(items, facet).values, every = facet.field === 'kindLabel' ? null : everyCarries_(items, facet);
  const all = !every || !every.size ? tally : tally.filter(v => ![v.value].concat(v.also || []).some(u => every.has(spellKey_(u))));
  /* THE FIRST SCREEN OFFERS ONLY THE FRONT DOORS (kinds.json `front`): with one front door (Find) the doors are no question there, so it is
     never asked with a single answer (owner, 1 Dec) and the next question is asked instead; the other doors stay reachable deeper. */
  if (facet.field === 'kindLabel' && !((STUFF && STUFF.filters) || []).length) return all.filter(v => FRONT_ORDER.indexOf(v.value) !== -1);
  const chips = ((STUFF && STUFF.filters) || []).filter(c => c && !c.any && c.field !== facet.field).map(c => spellKey_(c.value));
  if (!chips.length) return all;
  const said = v => chips.includes(spellKey_(v.value)) || chips.includes(spellKey_(v.show || v.text || v.value));
  return all.some(said) ? all.filter(v => !said(v)) : all;
}

/* ---------- A QUESTION WITH FORTY ANSWERS IS NOT A QUESTION, IT IS THE LIST § */
/* NO ANSWER-COUNT LIMIT (owner, 29 Nov): a question is asked as long as it narrows the list, however many answers it has. */

/* KINDS UNDER KINDS (546, 610): § */
/* What kind offers the one above (`kindLabel`); the kind itself is asked after it (`kindOwn`). */
/* EACH KIND'S DOOR, GENERATED (owner, 28 Nov: two doors): the first kinds.json door that claims it by name (`kinds`) or by its What-for group (`groups`),
   else the door that claims nothing (Find). No kind says where it stands. */
const kindUnder_ = k => { const m = kindMap_()[k]; if (!m) return '';
  const D = ITEM_KINDS.doors, own = asList_(m.group);
  const d = D.find(d => asList_(d.kinds).indexOf(m.kind) !== -1 || asList_(d.groups).some(g => own.indexOf(g) !== -1)) || D.find(d => !d.kinds && !d.groups);
  return d ? d.name : ''; };
function kindTop_(x) { return (x && x.top) || (x && kindUnder_(x.kind)) || ''; }
/* 680: a kind spelt like the kind above it is never offered twice (What kind, then Which). */
function notTop_(x, v) { const top = asList_(kindTop_(x)).map(spellKey_); const l = [].concat(v || []).filter(k => k && top.indexOf(spellKey_(k)) === -1); return l.length > 1 ? l : (l[0] || ''); }


/* THE ONE RULE EVERY FACET IS ASKED BY (396), as a reason it is NOT asked, or '' when it may be: § */
/* A NUMBERED RUN IS DRAWN AS A GRID (396): § */
const FACET_MAX_GRID = 200;
const runNumber_ = v => (/^(?:([A-Za-z]+) )?(\d+)$/.exec(String(v.show || v.value)) || []);
const numberedRun_ = values => values.length > 1 && values.every(v => runNumber_(v)[2]) && new Set(values.map(v => runNumber_(v)[1] || '')).size === 1;
function facetWhy_(items, facet, over) {
  /* COUNTED BEFORE NAMED: § */
  const all = facetValues(items, facet), vals = all.length;
  if (vals < 2) return (vals ? 'one answer' : 'nobody can answer it') + ' — nothing to decide';
  /* ONE FIXED ORDER (owner, 24 Nov: "remove it"): no thin, lopsided or local skips — a tag is asked in the facets tab's order whenever it has 2+ answers. */
  const echo = facetEcho_(items, facet);
  if (echo) return echo + ' asked finer, and it was answered Any — each answer sits inside one of that question\'s';
  return '';
}

/* A QUESTION THAT RE-ASKS ONE ANSWERED ANY (499, 660): § */
function facetEcho_(items, facet) {
  const skipped = (STUFF.filters || []).filter(f => f.any && f.field !== facet.field);
  for (const g of skipped) {
    const G = facetList().find(f => f.field === g.field);
    if (!G) continue;
    /* FINER BY WHAT IT IS, NOT BY THIS LIST (8 Nov): § */
    const to = echoInside_(facet, G) && echoTo_(items, facet, G), ok = !!to && Object.keys(to).length > 1;
    /* A skipped question the list answers one way was never a choice, so nothing re-asks it § */
    const gAll = new Set();
    if (ok) for (const x of items) { facetOwn_(G, x).forEach(v => gAll.add(spellKey_(v))); if (gAll.size > 1) break; }
    if (ok && gAll.size > 1) return G.label || G.field;
  }
  return '';
}
/* Each F answer's one G answer over a list, or null when one F answer spans two G answers or a card holds § */
function echoTo_(items, F, G) {
  const to = {};
  for (const x of items) {
    const a = facetOwn_(F, x);
    if (!a.length) continue;
    const b = facetOwn_(G, x);
    if (b.length !== 1) return null;
    const kb = spellKey_(b[0]);
    if (a.some(v => { const ka = spellKey_(v); if (to[ka] && to[ka] !== kb) return true; to[ka] = kb; return false; })) return null;
  }
  return to;
}
const ECHO_MEMO_ = { from: null, m: {} };
function echoInside_(F, G) {
  const all = stuffItems();
  if (ECHO_MEMO_.from !== all) { ECHO_MEMO_.from = all; ECHO_MEMO_.m = {}; }
  const k = F.field + '>' + G.field;
  if (!(k in ECHO_MEMO_.m)) ECHO_MEMO_.m[k] = !!echoTo_(all, F, G);
  return ECHO_MEMO_.m[k];
}



/* THE NEXT QUESTION, or nothing — ONE PRINCIPLE (owner, 24 Nov): GENERAL BEFORE SPECIFIC. The first facet in the door's one fixed order (facetOrder_) that splits the list. */
function nextFacet(items) {
  const asked = STUFF.filters.map(f => f.field);
  /* NO FIXED DOOR STEP (owner, 30 Nov): the doors are a question like any other, asked when the rule picks them. */
  /* ONE NEXT QUESTION, THE ONE THAT SPLITS WHAT IS LEFT MOST (owner, 30 Nov): the entropy of its answers over the remaining cards, per answer
     the eye must read (bits / chips: seventy question numbers carry more bits than practice-or-paper, but each chip says far less).
     A question must apply to every card left (year, month, day, sub-part wait until past papers are chosen) and have two answers or more;
     only when none applies to all is the best-covered one asked, its entropy weighted by how many cards it covers. facetOrder_ breaks a tie. */
  /* A FINER QUESTION WAITS FOR THE ONE IT NESTS IN (rule 2, counted on what is left): B nests in A when each B answer sits inside one A answer
     and A has fewer answers, so Learning is asked before Questions and a strand before its sub-topics; entropy chooses among the rest. */
  const live = [], probe = [0, items.length >> 1, items.length - 1].map(i => items[i]).filter(Boolean);
  const scan = full => facetOrder_().forEach((facet, rank) => {
    if (asked.indexOf(facet.field) !== -1 || live.some(c => c.facet === facet)) return;
    /* a facet that must answer every card is tried on three first: most fail there, and the long count is spared (a phone's main thread) */
    if (!full && probe.some(x => !facetOwn_(facet, x).length)) return;
    const n = new Map(), per = []; let covered = 0;
    for (const x of items) { const l = [...new Set(facetOwn_(facet, x).map(spellKey_))]; per.push(l); if (!l.length) continue; covered++; l.forEach(v => n.set(v, (n.get(v) || 0) + 1)); }
    if (n.size < 2 || !covered || facetWhy_(items, facet) || !facetValues(items, facet).length) return;
    let h = 0; n.forEach(c => { const p = c / covered; h -= p * Math.log2(p); });
    if (!full && covered !== items.length) return;
    live.push({ facet, rank, per, size: n.size, covered, h });
  });
  scan(false);
  if (!live.length) scan(true);
  const nests = (B, A) => { if (A.size >= B.size) return false; const up = new Map();
    for (let i = 0; i < items.length; i++) { if (!B.per[i].length) continue; if (A.per[i].length !== 1) return false;
      for (const v of B.per[i]) { if (up.has(v) && up.get(v) !== A.per[i][0]) return false; up.set(v, A.per[i][0]); } }
    return up.size > 0; };
  const best = { all: null, some: null };
  live.filter(B => !live.some(A => A !== B && nests(B, A))).forEach(c => {
    const all = c.covered === items.length, score = (all ? c.h : c.h * c.covered / items.length) / c.size, slot = all ? 'all' : 'some';
    if (!best[slot] || score > best[slot].score + 1e-9) best[slot] = { facet: c.facet, score };
  });
  if (best.all) return best.all.facet;
  if (best.some) return best.some.facet;
  return null;
}

/* THE DOOR a list is under: its first chip (Docket, Find), or '' before one is chosen. */
const facetDoor_ = () => ((STUFF && STUFF.filters) || []).filter(f => f.field === 'kindLabel' && !f.any).map(f => f.value).join('|');

/* ONE FIXED ORDER PER DOOR, GENERATED (owner, 24 and 28 Nov), counted ONCE from every item of the door — never the narrowed list — so it is the same whatever was tapped.
   RULE 2, NESTING BY IMPLICATION: B NESTS IN A when every card with a B answer has exactly one A answer and each B answer sits inside exactly one A answer,
   and not the other way round (the same split twice is a tie). A is asked before every B that nests in it.
   RULE 3, MOST GENERAL FIRST: of the tags free to go next, the one on the most cards; between equals, the one that splits them most evenly
   (the fewest cards left, on average, after one tap). No hand order: `sort_order` only breaks an exact tie. */
const ORDER_MEMO_ = { from: null, m: {}, why: {} };
function facetOrder_(door) {
  const all = stuffItems();
  door = door === undefined ? facetDoor_() : door;
  if (ORDER_MEMO_.from !== all) { ORDER_MEMO_.from = all; ORDER_MEMO_.m = {}; ORDER_MEMO_.why = {}; }
  if (ORDER_MEMO_.m[door]) return ORDER_MEMO_.m[door];
  /* COUNTED AT BUILD TIME (tools/finder-tags.js `#order`): a phone reads its door's order rather than tally the library; the walk itself counts live (ORDER_LIVE). */
  const built = !window.ORDER_LIVE && FINDER === FINDERS.stuff && typeof finderTagsView_ === 'function' && typeof FINDER_TAGS !== 'undefined' && FINDER_TAGS
    && FINDER_TAGS.facets === facetList().map(f => f.field).join(',') && ((finderTagsView_() || {})['#order'] || {})[door];
  if (built) return (ORDER_MEMO_.m[door] = built.map(facetBy).filter(Boolean));
  const list = facetList(), K = facetBy('kindLabel'), doors = door ? door.split('|') : [];
  const items = !doors.length || !K ? all : all.filter(x => facetOwn_(K, x).some(v => doors.indexOf(v) >= 0));
  /* Each facet's answers on the cards that have one, spelt once; only a facet with 2+ answers in the door can hold another. */
  const has = {}, live = [];
  list.forEach(F => {
    const at = new Map(), seen = new Set();
    for (let i = 0; i < items.length; i++) { const l = facetOwn_(F, items[i]); if (!l.length) continue; const k = l.map(spellKey_); at.set(i, k); k.forEach(v => seen.add(v)); }
    has[F.field] = at;
    if (seen.size > 1) live.push(F);
  });
  const inside = (B, A) => {
    const b = has[B.field], a = has[A.field], to = new Map();
    if (b.size > a.size) return false;
    for (const [i, kb] of b) {
      const ka = a.get(i);
      if (!ka || ka.length !== 1) return false;
      for (const k of kb) { const t = to.get(k); if (t !== undefined && t !== ka[0]) return false; to.set(k, ka[0]); }
    }
    return b.size > 0;
  };
  const over = new Map(list.map(F => [F.field, []]));
  for (const B of live) for (const A of live) if (A !== B && inside(B, A) && !inside(A, B)) over.get(B.field).push(A.field);
  /* How general (cards with an answer) and how even (cards left after a tap, on average; cards with no answer stay as one heap). */
  const N = items.length || 1, score = new Map(list.map(F => {
    const at = has[F.field], n = new Map();
    for (const k of at.values()) k.forEach(v => n.set(v, (n.get(v) || 0) + 1 / k.length));
    let left = (N - at.size) * (N - at.size);
    for (const c of n.values()) left += c * c;
    return [F.field, { on: live.indexOf(F) !== -1 ? at.size : -1, left: left / N }];
  }));
  const better = (F, G) => { const a = score.get(F.field), b = score.get(G.field); return a.on !== b.on ? a.on > b.on : a.left !== b.left ? a.left < b.left : false; };
  const out = [], done = new Set(), left = list.slice();
  while (left.length) {
    let i = -1;
    left.forEach((F, j) => { if (over.get(F.field).every(f => done.has(f)) && (i < 0 || better(F, left[i]))) i = j; });
    if (i < 0) i = 0;
    const F = left.splice(i, 1)[0];
    out.push(F); done.add(F.field);
  }
  ORDER_MEMO_.why[door] = over;
  return (ORDER_MEMO_.m[door] = out);
}

/* AND WHEN NOTHING QUALIFIES, THE CLOSEST THING TO A QUESTION RATHER THAN A DEAD END: § */
function overFacet_(items) {
  /* With no answer-count limit (owner, 29 Nov) every question that narrows is already nextFacet's, so there is nothing closer to offer. */
  return null;
}

/* THE CARD. Small — a reference, the marks, and the first line of the question, because a list of ninety § */
/* THE RECORD IS THE FACE OF IT. § */
/* ---------- ONE BOUT (batch D): the two fighters' portraits facing each other under the tags, and nothing else § */
/* Its card is its item map (ITEM_MAPS.fight, cards-parts.js); these portraits are its body. */
const fightBody_ = f => [{ type: 'figure', ...personPicSpec_(f.aId, f.a) }, { type: 'figure', ...personPicSpec_(f.bId, f.b, true) }];

/* WHO WON A BOUT, by id where there is one (as the card frames the face), else by the name the row gives. */
function boutWinner_(x) {
  const f = x && isFight_(x) ? x.row : null;
  if (!f) return '';
  if (f.winnerId && String(f.winnerId) === String(f.aId)) return f.a || '';
  if (f.winnerId && String(f.winnerId) === String(f.bId)) return f.b || '';
  return String(f.winner || '').trim();
}
/* A BOUT'S MONTH AND YEAR, off its `YYYY-MM-DD` date; blank for anything else. */
function boutDate_(x) {
  const m = x && isFight_(x) && x.row ? /^(\d{4})(?:-(\d{2}))?/.exec(String(x.row.date || '')) : null;
  return m ? { year: m[1], month: m[2] ? (MONTH_NAMES[Number(m[2]) - 1] || '') : '' } : { year: '', month: '' };
}

/* ---------- ONE DIVISION, HOWEVER IT WAS TYPED § */
function divisionOf_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/* ---------- EVERY DECADE A CAREER TOUCHED § */
const DECADE_MAX = 9;

function decadeOf_(v) {
  const m = /\b(1[89]\d{2}|20\d{2})\b/.exec(String(v == null ? '' : v));
  return m ? (Math.floor(Number(m[1]) / 10) * 10) : 0;
}

function decadesOf_(x) {
  const r = (x && x.row) || {};
  if (!r || (x && !isBoxer_(x) && !isFight_(x))) return [];
  const one = d => d ? String(d) + 's' : '';
  /* A BOUT IS ONE DAY. `date` is the fight; everything else on the row is about the fighters. */
  if (isFight_(x)) return [one(decadeOf_(r.date))].filter(Boolean);
  const from = decadeOf_(r.activeFrom);
  const to = decadeOf_(r.activeTo) || decadeOf_(r.recordAsOf) || from;
  if (!from && !to) return [];
  if (!from || !to || to < from) return [...new Set([one(from), one(to)])].filter(Boolean);
  const out = [];
  for (let d = from; d <= to && out.length <= DECADE_MAX; d += 10) out.push(one(d));
  return out;
}

/* ---------- A PRACTICAL § */
/* ---------- THE TWO SHAPES A PRACTICAL COMES IN § */
const PRAC_TYPE = { experiment: 'Experiment', build: 'Build' };
/* THE `required` FACET'S THREE ANSWERS, IN THE ORDER A TUTOR READS THEM: § */
const PRAC_NEED = ['Required practical', 'Extra', 'Not for now'];

/* A FACTS CARD (master template): each line plain words, said in the order a tutor reads them; a refused one says why first. Drawn by its item map (cards-parts.js). */
function practicalBody_(p) {
  const off = p.excluded;
  /* THE STRIP SAID "lab · needs a lab" AND A SCREENSHOT IS WHAT CAUGHT IT. § */
  const kit = /with kit/i.test(p.feasible) ? 'needs kit' : '';
  /* A PRICE ONLY FOR WHO MAY SEE PRICES (data-who.js may_): a child's card never names one (tree-walk, child). */
  const money = p.costPerRun == null || (typeof may_ === 'function' && !may_('prices')) ? '' : p.costPerRun === 0 ? 'free to run' : fmtMoney_(p.costPerRun) + ' a run';
  const strip = [p.minutes ? p.minutes + ' min' : '', p.ageMin ? p.ageMin + '+' : '', p.groupSize > 1 ? p.groupSize + ' students' : '',
    p.venue, kit, money].filter(Boolean).join(' · ');
  const lines = [off ? 'Why not ' + off + (p.reconsiderAt ? ' Worth another look at ' + p.reconsiderAt + ', in a lab.' : '') : '', p.aim,
    [strip, p.hazard ? p.hazard + ' hazard' : ''].filter(Boolean).join(' '), p.outcome ? 'You end up with ' + p.outcome : '',
    !off && (p.wow === 'high' || p.wow === 'very high') ? 'Worth opening a session with.' : ''];
  return [{ type: 'text', paras: lines }];
}

/* THE GUIDE — WHAT A PRACTICAL NEEDS AROUND IT BEFORE ANYBODY RUNS ONE. § */

/* A GUIDE'S SLOT IS THE ONE ANSWER BOX's (find-cells.js ansBox_, `o.slot`): no answer box of its own (UI derive, 29 Nov). */
CARD_EMBEDS['guide-box'] = a => (a.x ? ansBox_(a.x, false, { slot: a.slot, ask: a.ask, hint: a.hint }) : '');

/* A PART IS A PAGE: its title the tag, whose page it is the first line, then its blocks (the master template). */
const partPage_ = (look, part, kick, what, body, tiles) => renderCard({ kind: 'part', look: look + ' prac-part is-' + part, name: what,
  tags: [{ text: what }], body: [{ type: 'text', look: 'fc-kick', text: kick }].concat(body.filter(Boolean)), tiles: tiles || [] });
/* ---------- THE KIT, AS A LIST AGAIN § */
const kitList_ = list => ({ type: 'list', items: (list || []).map(e => e.name + (e.qty ? ': ' + e.qty : '')) });
const gdSec_ = (look, blocks) => ({ type: 'section', look: 'gd' + (look ? ' ' + look : ''), blocks });
const figPage_ = svg => gdSec_('', [{ type: 'figure', svg }]);
const stepsList_ = steps => gdSec_('prac-steps', [{ type: 'list', ordered: true, items: steps || [] }]);
const guideSlot_ = (x, slot, ask, hint) => ({ type: 'embed', tool: 'guide-box', args: { x, slot, ask, hint } });

function practicalPart_(x, part) {
  const p = x.row;
  /* ---------- FIVE THINGS, IN THIS ORDER, AND NOTHING ELSE FOR NOW § */
  /* ---------- ONE PAGE EACH, HEADED WITH WHOSE PAGE IT IS § */
  const page = (what, body) => partPage_('prac', part, x.name, what, body);
  /* THE DRAWING, ON A PAGE OF ITS OWN. `.gd` round it so every `.gd figure` rule applies. */
  if (part === 'fig') return page('Diagram', [figPage_(p.diagram)]);
  /* The one-off cost is about the KIT, so it is on the kit's page rather than the first. */
  if (part === 'kit') return page('Equipment', [gdSec_('prac-kit', [kitList_(p.equipment)]),
    p.setupCost ? { type: 'text', look: 'prac-cost', text: 'About ' + fmtMoney_(p.setupCost) + ' of kit to set up, and it is bought once.' } : null]);
  if (part === 'steps') return page('Steps', [stepsList_(p.steps)]);
  /* ---------- THE WORKSHEET, AND THE CANDIDATE LISTS ARE PART OF IT § */
  if (part === 'work') return page('Worksheet', [gdSec_('fc-sec', [
    p.variables.length ? { type: 'section', look: 'prac-tab', head: 'Things you could change', blocks: [{ type: 'list', items: p.variables }] } : null,
    p.log.length ? { type: 'section', look: 'prac-tab', head: 'Things you could measure', blocks: [{ type: 'list', items: p.log }] } : null,
    guideSlot_(x, 'iv', 'Independent variable — the one thing you will change', 'One only. Everything else has to stay still, or you will not know which of them did it.'),
    guideSlot_(x, 'dv', 'Dependent variable — what you will measure', 'How will you measure it, and in what units?'),
    guideSlot_(x, 'cv', 'Control variables — what you must keep the same', 'Usually the longest of the 3. Everything you are NOT changing.'),
  ].filter(Boolean))]);
  return '';
}

/* A PROJECT — THREE OR FOUR SESSIONS THAT END IN SOMETHING A CHILD MADE. § */
/* ---------- A PROJECT OR A COURSEWORK § */
const PROJ_TYPE = { project: 'Project', coursework: 'Coursework' };
const projType_ = p => PROJ_TYPE[(p && p.projectType) || 'project'] || String(p.projectType);

/* Drawn by its item map (cards-parts.js). */
function projectBody_(p) {
  /* AGES AS A RANGE, because "8+" on a podcast for sixteen-year-olds would be true and useless. */
  const ages = p.ageMin && p.ageMax ? 'ages ' + p.ageMin + '–' + p.ageMax : p.ageMin ? p.ageMin + '+' : '';
  const strip = [p.sessions ? p.sessions + (p.sessions === 1 ? ' session' : ' sessions') : '', ages].filter(Boolean).join(' · ');
  /* THE BOARD AND THE SPEC (`AQA 8552`): which qualification the work counts towards. */
  const qual = [p.board, p.specRef].filter(Boolean).join('\u00a0');
  return [{ type: 'text', paras: [qual, p.summary, strip, p.makes ? 'You end up with ' + p.makes : ''] }];
}

function projectPart_(x, part) {
  const p = x.row;
  /* THE PRACTICAL'S PAGE HEADING, for its reason: § */
  const page = (what, body, tiles) => partPage_('prac proj', part, x.name, what, body, tiles);
  if (part === 'kit') return page('Materials', [gdSec_('prac-kit', [kitList_(p.materials)])]);
  /* THE SAFETY LINE IS UNDER THE STEPS, ONE PARAGRAPH, which is `jobAdminOpts_`'s rule. § */
  /* A COURSEWORK'S STEPS ARE ITS STAGES -- brief, research, specification, ideas, development, models § */
  if (part === 'steps') return page(p.projectType === 'coursework' ? 'Stages' : 'Steps', [stepsList_(p.steps),
    p.safety ? { type: 'text', look: 'fc-note', text: [{ b: 'Before you start' }, ' ', p.safety] } : null]);
  if (part !== 'share') return '';
  /* ---------- AND ON A COURSEWORK, WHOSE WORK IT IS § */
  const own = p.projectType === 'coursework' ? { type: 'text', look: 'fc-note', text: [{ b: 'Your real coursework' }, ' This brief is practice. The one you hand in '
    + 'starts from the context your exam board sets, and it must be your own work: a tutor can teach the stages on this brief, but must not comment on, '
    + 'correct or improve work that will be handed in. Tell your teacher about any help you have outside school.'] } : null;
  return page('Share it', [p.share ? { type: 'text', look: 'fc-say', text: [{ b: 'What to send' }, ' ', p.share] } : null, own]);
}

/* THE @family. TEXTBOOK — A CONTENTS CARD, THEN ONE PAGE PER CHAPTER. § */
/* A FORMULA IS TYPESET BY THE RENDERER (`{ typeset, frac }`, cardFrac_ in cards-render.js): its slashes stacked, its subscripts drawn as such. */
const tbMath_ = s => ({ typeset: s, frac: true });
/* A SUBSCRIPT IS DRAWN AS ONE, NOT AS THE FONT'S OWN GLYPH. § */
const TB_SUB = '₀₁₂₃₄₅₆₇₈₉ₐₑₒₓₙₛₜ', TB_SUB_AS = '0123456789aeoxnst';
const tbSub_ = s => String(s).split(/([₀-₉ₐₑₒₓₙₛₜ]+)/).map((run, i) => (i % 2 ? { sub: [...run].map(c => TB_SUB_AS[TB_SUB.indexOf(c)]).join('') } : run)).filter(r => r !== '');

/* ---------- A CONTENT CARD: ONE CHAPTER, WHOLE, WITH THE QUESTIONS' TAGS ON IT § */
/* ONE WIDGET PER THING (408): § */
const tbMark_ = on => (on ? [' ', { badge: 'H', hint: 'Higher tier only' }] : []);
/* Drawn by its item map (cards-parts.js). */
/* THE TOPIC CARD (rule 1.80): kinds.json `content.card.slots` names the three slots and their order — the idea in one line,
   the animation or figure, the content (key words, formulas, points) — and an empty slot is not drawn. */
const TOPIC_SLOTS = () => ((((typeof ITEM_KINDS !== 'undefined' && ITEM_KINDS.kinds.content) || {}).card || {}).slots || { order: [] });
function contentBody_(c) {
  const draw = {
    idea: () => (c.idea ? [{ type: 'text', look: 'fc-kick tb-idea', text: [{ b: c.idea }] }] : []),
    figure: () => animPage_(c).slice(0, 1),
    content: () => tbSections_(Object.assign({ words: [], formulas: [] }, c, { points: infoPoints_(c) }), null, {}),
  };
  return [].concat(...TOPIC_SLOTS().order.map(s => (draw[s] ? draw[s]() : []))).filter(Boolean);
}

/* A CONTENT CARD'S OTHER PAGES AND THEIR TITLES, ONE PLACE (408): § */
const CONTENT_PAGE = { fig: 'Diagram', formulas: 'Formulas', worked: 'Worked examples', info: 'Information', anim: 'Animation' };
function contentPart_(x, part) {
  if (!CONTENT_PAGE[part]) return '';
  const c = x.row;
  return renderCard({ kind: 'part', look: 'prac prac-part tb tb-page is-' + part, name: CONTENT_PAGE[part], tags: [{ text: CONTENT_PAGE[part] }],
    body: [{ type: 'text', look: 'fc-kick', text: [[c.subject, c.title].filter(Boolean).join(' · ')].concat(tbMark_(c.higher)) }]
      .concat(part === 'fig' ? [figPage_(c.diagram)] : part === 'anim' ? [gdSec_('', animPage_(c))]
        : part === 'info' ? tbSections_(Object.assign({}, c, { points: infoPoints_(c) }), null, { only: 'points', bare: true })
        : tbSections_(c, null, { only: part === 'worked' ? 'points' : 'formulas', bare: true })) });
}

/* ---------- A CHAPTER'S KEY WORDS, FORMULAS AND WORKED LINES — ALL OF THEM, OR THE ONES ASKED FOR § */
/* `opt.only` draws one section ('words' | 'formulas' | 'points'); `opt.bare` drops its heading, as the § */
function tbSections_(c, keep, opt) {
  opt = opt || {};
  const want = s => !opt.only || opt.only === s;
  const sec = (look, head, items) => (items.length ? { type: 'section', look: 'fc-sec ' + look, head: opt.bare ? '' : head, blocks: [{ type: 'list', items }] } : null);
  const named = i => !keep || keep.indexOf(i.name) !== -1;
  /* A WORKED LINE IS NAMED BY HOW IT OPENS — "Exact values: sin 30° …" is about Exact values — and the next § */
  const opens = p => !keep || keep.some(k => p.text.indexOf(k) === 0 && !/[A-Za-z0-9]/.test(p.text.charAt(k.length)));
  const words = want('words') ? c.words.filter(named) : [], formulas = want('formulas') ? c.formulas.filter(named) : [];
  const points = want('points') ? c.points.filter(opens) : [];
  /* THE MARK ON THE FORMULA'S NAME, not after the formula: § */
  return [sec('tb-words', 'Key words', words.map(w => [{ b: w.name }, ' — '].concat(tbSub_(w.text), tbMark_(w.higher)))),
    sec('tb-math', 'Formulas', formulas.map(f => [{ b: f.name }].concat(tbMark_(f.higher), ' ', tbMath_(f.text)))),
    sec('tb-points', 'Information', points.map(p => [tbMath_(p.text)].concat(tbMark_(p.higher))))].filter(Boolean);
}

/* ---------- THE SPEC IS THE TOPIC TREE (owner, 16 Nov: "topics should follow the exam board's spec exactly") ---------- */
/* One source, data/spec/<board>-<code>.json (DATA.specs): a card's `spec` and `spec_ref` answer Spec topic and Spec point. § */
function specNumCmp_(a, b) {
  const x = String(a).split(' ')[0].split('.').map(Number), y = String(b).split(' ')[0].split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const SPEC_TOPIC_NONE = { topic: '', point: '' };
function specTreeOf_(x) {
  if (!x || !isContent_(x) || !x.row) return SPEC_TOPIC_NONE;
  if (x.specTree) return x.specTree;
  const c = x.row, ref = String(c.specRef || '').trim();
  const sp = ref && c.spec ? ((typeof DATA !== 'undefined' && DATA.specs) || []).find(s => String(s.code) === String(c.spec) && s.board === c.board) : null;
  if (!sp) return (x.specTree = SPEC_TOPIC_NONE);
  const a = ref.split('.'), pt = (sp.points || []).find(p => p.id === a.slice(0, 3).join('.'));
  /* A MATHS REFERENCE (N1…S6) IS ONE PART: its section is its point's parent, the letter. */
  const sec = sp.sections.find(s => s.id === a.slice(0, 2).join('.')) || (a.length === 1 && pt ? sp.sections.find(s => s.id === pt.parent) : null);
  return (x.specTree = { topic: sec ? sec.id + ' ' + sec.title : '', point: pt ? pt.id + ' ' + pt.text : '' });
}
/* THE LIBRARY IS INFORMATION AND ANIMATIONS (owner, 16 Nov): no worked examples, no self-tests, no still pictures on its door. */
/* What the topic card refuses (kinds.json `content.card.slots.refuse`) is never drawn, whatever an old row still holds. */
const sciNotInfo_ = p => (TOPIC_SLOTS().refuse || ['Worked example', 'Check', 'Example']).some(h => new RegExp('^' + h + '\\b', 'i').test(String(p.text || '')));
const infoPoints_ = c => (c.points || []).filter(p => !sciNotInfo_(p))
  .map(p => Object.assign({}, p, { text: String(p.text || '').replace(/^Explanation\s+—\s+/, '') }));
/* ONE ANIMATION FORMAT: an `sa` SVG (s1..s8 steps, mv-* motion; style.css). A still diagram plays as one (`sa-auto`). § */
const saSvg_ = svg => String(svg || '').replace(/^(\s*<svg)\b(?![^>]*class="sa)/, '$1 class="sa sa-auto"');
function animPage_(c) {
  if (typeof libAnimsWant_ === 'function') libAnimsWant_(c);   /* the animations' SVG comes with the chapter, not at boot */
  const list = (c.anims || []).filter(a => a.svg).map(a => ({ type: 'figure', svg: a.svg, caption: [{ b: a.title }] }));
  if (!list.length && c.diagram) list.push({ type: 'figure', svg: saSvg_(c.diagram) });
  return list;
}

/* ---------- ONE CHAPTER, AS AN ITEM THE FUNNEL ASKS THE QUESTIONS' QUESTIONS OF § */
/* ONE SUBJECT STAYS A WORD; A COMMA LIST IS AN ARRAY, ONE ANSWER EACH (1213). */
function subjectsOf_(s) { const a = String(s || '').split(/\s*,\s*/).filter(Boolean); return a.length > 1 ? a : (a[0] || ''); }
function contentItem_(b, c) {
  return {
    kind: 'content', name: c.title, key: 'ct:' + b.id + '-' + c.n,
    sub: [c.subject, c.level].filter(Boolean).join(' · '),
    image: '',
    /* A CHAPTER CAN SIT IN SEVERAL SUBJECTS ("Biology, Chemistry, Physics"): one answer each, never an umbrella "Science" (12 Nov). */
    subject: subjectsOf_(c.subject), level: c.level, keystage: c.keystage, topics: c.topics, years: c.years || [],
    examBoard: c.board || '', tier: c.tier || '',
    text: contentText_(c) + ' ' + topicAtoms_(c.topics).join(' '),
    row: c,
  };
}

/* `contentText_` — `projectText_`'s move for one content card: § */
function contentText_(c) {
  const parts = [c.title, c.subject, c.level, c.board, c.spec];
  c.words.concat(c.formulas, c.points).forEach(i => parts.push(i.name, i.text));
  return plainText_(parts.filter(Boolean).join(' '));
}
