#!/usr/bin/env node
/* @step fast — the site's own Finder over the whole library, for each first step under the library's home value -> data/q/path/<key>.json (9 Dec: the first tap on Learn took ~10 s on a phone) */
/* @family. — tools/learn-paths.js EACH OF LEARN'S FIRST STEPS IS ITS OWN SMALL FILE (owner, 9 Dec: the first tap on Learn took ~10 s on an
   iPhone, fetching every paper's card and working out the next choices over ~8,500 records). The guest's page (tools/lib/site-browser.js: the
   site's own scripts in bundle order, nothing copied) holds the whole library, then each address of up to LEARN_PATH_DEPTH_ steps under the
   Learn shelf is painted as a fresh load of it would be (js/shell.js paintPath_), and what that screen needs is written: the steps it passes by
   itself, each next row (view nextRowsData_), how many things it keeps and which papers. An address whose questions would come (learn.js
   learnSlicesNeed_), or that ends in cards, has no file: the Finder asks the library there, as before (learn.js learnPathView_).
   `free`: painted again with an answer to every record in view, the file is the same, so a viewer's answers never change it. Built on deploy,
   not committed. because: should.now (the least work at the tap: done once, by code) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main } = require('./lib/gen.js');
const LIBRARY = require('./lib/site-data.js').library().activities;
const OUT = path.join(ROOT, path.dirname(LIBRARY.question.slices), 'path');

/* IN THE PAGE: every address under the shelf, breadth first, each painted as a fresh load would paint it. */
async function walk() {
  /* nothing here is fetched but the library itself: no path file (this writes them), no warming, no paper's words */
  learnPathView_ = () => null; learnPathAsk_ = () => {}; nextWarm_ = () => {}; learnPrefetch_ = () => {}; learnWords_ = () => {};
  let need = false; learnWant_ = items => { if (learnSlicesNeed_(items).length || learnLazyWant_().length) need = true; }; /* a group not yet in hand (learn.js learnLazyOn_): the Finder asks the library there */
  let cap = null; const rowsWas = nextRows_; nextRows_ = function (all, items, f, listed) { cap = { all, items, f, listed }; return rowsWas.apply(this, arguments); };
  SIGN.step = 'guest';
  learnLoad_(); for (let i = 0; i < 600 && !LEARN.index; i++) await new Promise(r => setTimeout(r, 100));
  if (!LEARN.index) throw new Error('the library did not come');
  /* THE LIBRARY'S VALUES OF EACH FACET (counts.json, learn.js learnCounts_): over the cards and books as the Finder builds them
     (recOf_, as stuffTasksBuild_), and each slice's over its questions (<slice>.counts.json, learn.js learnSliceSets_); every record asked again (the cards,
     the books and a sample of slices) with an answer to each and with each exam chosen. A facet whose answer on any record any of these changes, or a price,
     `moves` (asked afresh each paint, as before); one that moves, or has over 500 values among the cards, is `live` (counted as before). */
  LEARN.use = null; /* every slice in hand is counted, whatever the address (js/learn.js learnRows_) */
  const facets = (TASK_KINDS.steps || []).filter(f => f.active !== false), n = LEARN.index.slices.length;
  for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
  const hash = (h, s) => { for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 0x01000193) >>> 0; } return Math.imul(h ^ 2, 0x01000193) >>> 0; };
  const look1 = (keep, base) => { DETAIL_PAINT_++; if (typeof ANS_V_ === 'number') ANS_V_++; /* LEARN.tried set whole here, past its Proxy */ const col = {}; const recs = learnRows_().map(r => recOf_(r, r.kind)).filter(x => sees_(x)).map(x => [x, recSrc_(x)]) /* the records as stuffTasksBuild_ makes them, without its own count */.filter(([, r]) => (LIB_ROW_.has(r) || SLICE_ROW_.has(r)) && !LEARN_BARE_.has(r)) /* nor a paper with nothing to answer (learn.js; the index alone says so, as any page knows it) */, per = {}, o = {}, sl = {};
    /* each record's kind, slice and place in it asked once a pass, not once a facet (the same answers, a fraction of the lookups) */
    const meta = recs.map(([x, r]) => { const sIn = SLICE_ROW_.has(r), i = sIn ? SLICE_ROW_.get(r) : -1; let at = -1;
      if (keep && sIn) { const c = (col[i] = col[i] || { ids: new Map(), f: {} }); if (!c.ids.has(r.row_id)) c.ids.set(r.row_id, c.ids.size); at = c.ids.get(r.row_id); }
      return { x, kind: detailKind_(x), sIn, i, at, lib: LIB_ROW_.has(r) }; });
    /* A PASS ASKED ONLY WHETHER IT MOVES A FACET (build speed, 31 Dec: ~30 passes, each hashing every answer): the base pass keeps each facet's
       answers in record order; any other compares its answers to those one by one and stops at the first that differs. Only "moved or
       not" is ever read of a pass (`moves`, `tried`, `lang`: each against the base), so the files are the same bytes. tools/checks/learn-paths-same.js */
    const lists = {};
    if (!keep) { facets.forEach(f => { const L = base && base.lists[f.detail], mine = base ? null : (lists[f.detail] = []); let n = 0, same = true;
      for (const R of meta) { if (f.kinds && f.kinds.indexOf(R.kind) === -1) continue; const l = detailOwn_(f, R.x);
        if (mine) { mine.push(l); continue; } const b = L[n++]; if (!b || b.length !== l.length || l.some((t, k) => t !== b[k])) { same = false; break; } }
      per[f.detail] = mine || (same && n === L.length) ? 0 : 1; }); return { o, per, sl, col, lists }; }
    facets.forEach(f => { let h = 0x811c9dc5; const v = keep && new Set(); meta.forEach(R => { if (f.kinds && f.kinds.indexOf(R.kind) === -1) return; /* no record outside a facet's kinds answers it (tools/checks/finder-values.js) */
      const l = detailOwn_(f, R.x); if (!keep) { h = hash(h, l.join('\u0001')); return; }
      if (R.sIn && l.length) { const c = col[R.i], a = (c.f[f.detail] = c.f[f.detail] || { at: new Map(), v: [] }), k = JSON.stringify(l); if (!a.at.has(k)) a.at.set(k, a.at.size + 1); a.v[R.at] = a.at.get(k); }
      if (!l.length) return; if (R.lib) l.forEach(t => v.add(t)); else { const m = (sl[R.i] = sl[R.i] || {}); l.forEach(t => (m[f.detail] = m[f.detail] || new Set()).add(t)); } });
      per[f.detail] = h; if (keep && v.size) o[f.detail] = [...v].sort(); }); return { o, per, sl, col }; };
  const all0 = look1(true), sets = all0.o;
  /* what moves is a fact of the facets' own code over a record, proven on the cards, the books and a sample of slices (every seventh, each
     subject's level by turn): five passes over every question cost two minutes of a build */
  const kept = LEARN.slices; LEARN.slices = Object.fromEntries(Object.keys(kept).filter(i => i % 7 === 0).map(i => [i, kept[i]]));
  const base0 = look1(false), ctx = [];
  LEARN.tried = Object.fromEntries(learnRows_().map(x => [learnKeyOf_(x), Object.assign({ typed: '', given: '', ok: true, v: 'right', at: 1 }, doneScore_('right') || {}) /* a stored right as the next visit has it before its words come: right (a typed one is marked again) */]).filter(e => e[0]));
  ctx.push(look1(false, base0)); LEARN.tried = {};
  /* AND IN EACH OTHER LANGUAGE THE SITE SPEAKS (pt-BR walk, 26 Dec: Answer › Edexcel offered "Reino Unido" and "United Kingdom", the build's English
     country name kept in a slice's column): a facet whose words change with the phone's language moves, so it is said afresh in the reader's. */
  const LANG_CTX_ = [];
  { const was = Object.getOwnPropertyDescriptor(navigator, 'languages'); Object.keys(typeof WORDS_LANG === 'object' ? WORDS_LANG : {}).forEach(l => {
    Object.defineProperty(navigator, 'languages', { configurable: true, get: () => [l] }); ctx.push(look1(false, base0)); LANG_CTX_.push(ctx.length - 1); });
    if (was) Object.defineProperty(navigator, 'languages', was); else delete navigator.languages; DETAIL_PAINT_++; }
  const was = STUFF.filters; facets.filter(f => f.school).forEach(f => (sets[f.detail] || []).forEach(e => { STUFF.filters = [{ detail: f.detail, value: e }]; ctx.push(look1(false, base0)); })); STUFF.filters = was; /* each school word chosen in turn (an exam narrows a record's stages, a stage its exams: shell.js schoolOwn_) */
  const moves = facets.filter(f => f.money || f.spec /* a subject: said by the maker chosen before it (js/view.js subjectMakerOn_) */ || ctx.some(c => c.per[f.detail] !== base0.per[f.detail])).map(f => f.detail);
  /* one moved only by the viewer's answers (`tried`: scoreGot) is counted from the build's values while the viewer has none */
  const tried = facets.filter(f => !f.money && ctx[0].per[f.detail] !== base0.per[f.detail] && ctx.slice(1).every(c => c.per[f.detail] === base0.per[f.detail])).map(f => f.detail);
  /* a facet of a value per paper or so (set: 3,500 names, 170 KB) is counted as before: a list that long costs more to send than to count */
  /* ONE MOVED ONLY BY THE READER'S LANGUAGE (and perhaps their answers): its answer is still the record's own in one language, so the page keeps it
     with the row by language (js/shell.js detailLang_), never works it out again each paint (tap-work, 26 Dec: country, outOf, yourMark, type asked twice a task) */
  const langOnly = (f, t) => !f.money && !f.spec && LANG_CTX_.some(j => ctx[j].per[f.detail] !== base0.per[f.detail]) && ctx.every((c, j) => j === 0 ? (t || c.per[f.detail] === base0.per[f.detail]) : LANG_CTX_.indexOf(j) !== -1 || c.per[f.detail] === base0.per[f.detail]);
  const lang = facets.filter(f => langOnly(f, false)).map(f => f.detail), langTried = facets.filter(f => !langOnly(f, false) && langOnly(f, true)).map(f => f.detail);
  const live = facets.filter(f => (moves.indexOf(f.detail) !== -1 && tried.indexOf(f.detail) === -1) || (sets[f.detail] || []).length > 500).map(f => f.detail);
  const sliceLive = facets.filter(f => moves.indexOf(f.detail) !== -1 && tried.indexOf(f.detail) === -1).map(f => f.detail); /* each slice's own lists are short */
  live.forEach(k => { delete sets[k]; });
  /* AND EACH QUESTION'S OWN ANSWERS (`ids`, the rows by row_id; `cols`, each facet that does not move: its answers once and a place per row), so
     the Finder asks a question that came nothing it was asked at build (learn.js learnSliceAns_) */
  const slices = LEARN.index.slices.map((s, i) => { const m = all0.sl[i] || {}, o = {}, c = all0.col[i] || { ids: new Map(), f: {} }, cols = {};
    Object.keys(m).forEach(k => { if (sliceLive.indexOf(k) === -1) o[k] = [...m[k]].sort(); });
    Object.keys(c.f).forEach(k => { if (moves.indexOf(k) !== -1) return; const a = c.f[k]; cols[k] = [[...a.at.keys()].map(j => JSON.parse(j)), Array.from({ length: c.ids.size }, (_, p) => a.v[p] || 0)]; });
    return { file: s.file, sets: { sets: o, ids: [...c.ids.keys()], cols, moves } }; });
  LEARN.slices = {}; LEARN.sliceCounts = {}; DETAIL_PAINT_++;
  /* EACH SHELF'S OWN VALUES (counts.json `shelves`, js/learn.js learnShelfOut_): for each book file of index.slim, each facet that does not move and
     that every one of its records answers, the values they hold; an address choosing a value none holds never waits for that file. */
  /* only a shelf read by the Finder alone: none whose rows the page reads beside it (a formula sheet, js/cheatsheet.js csSheets_; a work's title, js/view.js WORK_TITLES_) */
  const beside = new Set(LEARN.books.filter(b => (typeof csSheets_ === 'function' && csSheets_().indexOf(b) !== -1) || b.writing).map(b => LEARN_SHELF_.get(b)));
  const shelves = {}; { const by = {}; learnRows_().forEach(r => { const n = LEARN_SHELF_.get(r); if (n && !beside.has(n)) (by[n] = by[n] || []).push(recOf_(r, r.kind)); });
    Object.keys(by).forEach(n => { const o = {}; facets.filter(f => sets[f.detail] && moves.indexOf(f.detail) === -1).forEach(f => { const v = new Set(); let all = true;
      by[n].forEach(x => { const l = f.kinds && f.kinds.indexOf(detailKind_(x)) === -1 ? [] : detailOwn_(f, x); if (!l.length) all = false; l.forEach(t => v.add(t)); });
      if (all) o[f.detail] = [...v].sort(); }); shelves[n] = o; }); }
  /* BY NAME (31 Dec: the books come in as their files load, so two builds of one library wrote the shelves in two orders): the same library, the same bytes */
  { const o = {}; Object.keys(shelves).sort().forEach(n => (o[n] = shelves[n])); Object.keys(shelves).forEach(n => delete shelves[n]); Object.assign(shelves, o); }
  const counts = { sets, live, sliceLive, moves, tried, lang, langTried, shelves };
  const cards = LEARN.index.cards || [], at = new Map(cards.map((c, i) => [String(c.paper_id), i]));
  /* the library's own value of the first split (js/shell.js topSplit_): what a question's task is said as on the home row */
  /* IN EACH LANGUAGE THE SITE SPEAKS (pt-BR walk, 31 Dec: Tarefa drew a topic row from the first bundle, then swapped it for Ler · Responder ·
     Usar a second later; a kind is said in the reader's language, Tarefa not Task, so no English file was ever theirs): every address is walked
     again as a phone in that language says it, each file marked with its language (learn.js learnPathFits_). tools/checks/path-lang.js */
  const out = [], seen0 = [], langWas = Object.getOwnPropertyDescriptor(navigator, 'languages');
  for (const L of [null].concat(Object.keys(typeof WORDS_LANG === 'object' ? WORDS_LANG : {}))) {
  if (L) Object.defineProperty(navigator, 'languages', { configurable: true, get: () => [L] }); DETAIL_PAINT_++;
  const shelf = kindSay_({ kind: 'task', activity: 'question' }), kinds = Object.keys(KINDS_()).filter(k => kindSay_({ kind: k }) === shelf)
    .concat(Object.keys(LIBS_()).filter(a => !KINDS_()[a] && kindSay_({ kind: 'task', activity: a }) === shelf)); /* and each folded activity on that shelf */
  const look = base => {
    STUFF.base = base.slice(); STUFF.make = ''; need = false; cap = null; paint();
    if (need || !cap || !cap.f || cap.listed || cap.items.length < 2) return null;
    const rows = nextRowsData_(cap.all, cap.items, cap.f);
    if (!rows.length) return null;
    const done = rows.map(r => r.v.map(v => doneUnder_(cap.all, detailDef_(r.f), v) ? 1 : 0).join('')).join('|');
    return { pass: STUFF.filters.slice(base.length).map(c => c.detail), f: cap.f.detail, rows, n: cap.items.length, done, items: cap.items };
  };
  /* EVERY HOME VALUE THAT HOLDS THE LIBRARY HAS ITS ROW AHEAD (walk, 31 Dec: Any type drew Read · Use from the first bundle, then swapped them
     for Made by when the index came, 1.6 s later; a tap there landed on the wrong row): the library's own shelf and Any type, whose file
     stands until any other kind's rows come (`kinds` every kind: learn.js learnPathFits_), then the screen counts live. tools/checks/path-any.js */
  const everyKind = Object.keys(KINDS_()).concat(Object.keys(LIBS_()).filter(a => !KINDS_()[a])), kindsOf = base => (base[0].value === ANY_ ? everyKind : kinds);
  const LEARN_PATHS_MAX_ = 48, seen = new Set(), todo = [[{ detail: 'type', value: shelf }], [{ detail: 'type', value: ANY_ }]];
  while (todo.length) {
    const base = todo.shift(), b = JSON.stringify(base); if (seen.has(b)) continue;
    /* NEAREST FIRST, AT MOST LEARN_PATHS_MAX_ (11 Dec: Task's first step became activity, eight ways, and the walk grew from 25 addresses to 122,
       its build past the check's six minutes): the walk is breadth first, so the addresses kept are the nearest; any further one asks the library. */
    if (seen.size >= LEARN_PATHS_MAX_) break; seen.add(b);
    LEARN.tried = {}; const v = look(base); if (!v) continue;
    /* the same address with an answer to every record in view (each a full mark): a file a viewer's answers would change is not `free` */
    LEARN.tried = Object.fromEntries(v.items.map(x => [learnKeyOf_(x), Object.assign({ typed: '', given: '', ok: true, v: 'right', at: 1 }, doneScore_('right') || {}) /* a stored right as the next visit has it before its words come: right (a typed one is marked again) */]).filter(e => e[0]));
    const w = look(base); LEARN.tried = {};
    const said = o => o && JSON.stringify([o.pass, o.f, o.rows, o.n, o.done]);
    const bits = new Uint8Array((cards.length + 7) >> 3);
    v.items.forEach(x => { const i = at.get(String(x.paper_id)); if (i != null) bits[i >> 3] |= 1 << (i & 7); });
    out.push({ key: learnPathKey_(base), file: { base: base.map(c => [c.detail, String(c.value)]), pass: v.pass, f: v.f, rows: v.rows, n: v.n,
      ids: btoa(String.fromCharCode(...bits)), kinds: kindsOf(base), lang: lang_(), free: said(v) === said(w) } });
    if (base.length < LEARN_PATH_DEPTH_) v.rows.forEach(r => r.v.concat([ANY_]).forEach(x => todo.push(pathReduce_({ base, make: '' }, { t: 'add', detail: r.f, value: x }).base)));
  }
  seen0.push(seen.size); }
  if (langWas) Object.defineProperty(navigator, 'languages', langWas); else delete navigator.languages; DETAIL_PAINT_++;
  return { out, depth: LEARN_PATH_DEPTH_, seen: seen0.reduce((a, b) => a + b, 0), counts, slices };
}

async function run() {
  const SB = require('./lib/site-browser.js');
  /* a counts.json of an earlier build is never read while this one is counted */
  fs.rmSync(path.join(OUT, '..', 'counts.json'), { force: true });
  const old = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) old(p); else if (/\.counts\.json$/.test(e.name)) fs.rmSync(p); });
  old(path.join(OUT, '..'));
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnPathKey_ === 'function', timeout: 90000, settle: 0 });
  let r; try { r = await pg.evaluate(walk); r = await r; } finally { await pg.close(); await SB.done(); }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  let bytes = 0;
  r.out.forEach(o => { const t = JSON.stringify(o.file); bytes += t.length; fs.writeFileSync(path.join(OUT, o.key + '.json'), t); });
  fs.writeFileSync(path.join(OUT, '..', 'path-keys.json'), JSON.stringify(r.out.map(o => o.key))); /* the files written, beside them: js/learn.js asks no other */
  fs.writeFileSync(path.join(OUT, '..', 'counts.json'), JSON.stringify(r.counts));
  let sb = 0; r.slices.forEach(x => { const t = JSON.stringify(x.sets); sb += t.length; fs.writeFileSync(path.join(ROOT, x.file.replace(/\.json$/, '.counts.json')), t); });
  console.log('learn-paths: ' + r.slices.length + ' slices counted (' + Math.round(sb / 1024) + ' KB of values beside them)');
  const free = r.out.filter(o => o.file.free).length;
  console.log('learn-paths: ' + r.out.length + ' of ' + r.seen + ' addresses up to ' + r.depth + ' steps have a file (' + Math.round(bytes / 1024) + ' KB in all, '
    + free + ' free of answers); the rest ask the library. counts.json: ' + Object.keys(r.counts.sets).length + ' facets counted, live: ' + (r.counts.live.join(', ') || 'none'));
  if (!r.out.length) throw new Error('learn-paths: no path has a file, so every tap on Learn asks the whole library');
}
module.exports = { run, walk, OUT };
module.exports.io = { reads: ['data/q/index.json', 'data/q/find.json', 'data/q/textbooks.json', 'data/q/texts.json', 'bundle/**', 'js/**', 'data/settings/**', 'index.html#files'], writes: ['data/q/path/**', 'data/q/path-keys.json', 'data/q/counts.json', 'data/q/**/*.counts.json'] };
main(module, run);
