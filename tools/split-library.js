#!/usr/bin/env node
/* @step fast — data/questions.json + data/question-status.json -> data/q/index.json and one slice per subject/level/source (1 Dec: a screen downloads only what it shows) */
/* @family. — tools/split-library.js A SCREEN DOWNLOADS ONLY WHAT IT SHOWS (1 Dec, the 27 MB file on the owner's iPhone): data/questions.json and
   data/question-status.json -> data/q/index.json (every paper's card, the papers that hold questions, and one entry per slice) and one file per
   slice, data/q/<subject>/<level>/<source>.json, with that slice's question rows and their status. A slice is Find's own first facets read off the
   row's paper card (subject, level, source = exam board, else company, else @family); never a hand list. Built on deploy, not committed. because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
/* WHERE THE INDEX GOES: the question kind's own fact (kinds.json `library.activities.question.slices`), which the page reads too; the slices sit beside it. */
const ROOT = path.join(__dirname, '..');
const INDEX = require('./lib/site-data.js').library().activities.question.slices;
const cardIds = rows => rows.map(r => r && r.row_id).filter(Boolean);
const OUT = path.join(ROOT, path.dirname(INDEX)), REL = path.dirname(INDEX) + '/';
const slug = s => String(s == null || s === '' ? 'any' : s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'any';
/* THE FACETS A SLICE IS CUT BY, read off a card: the client reads the same names from index.json, so the two never drift. */
const FACETS = { subject: c => [].concat(c.subject || []).join(' '), level: c => [].concat(c.level || c.band_value || []).join(' '), source: c => c.exam_board || c.company || '@family' };
/* A MISSING LEVEL FROM THE PAPER'S OWN FACTS (root plan, 1 Dec): the one school stage its key stage, its band (a stage, an exam, a school
   year) names, through data/settings/isced.json school.uk; the stage's exam is the level when no other stage sits it (GCSE, A-Level), else
   the stage (KS2: SATs end KS1 too). Two stages are each one's level, a list ("KS3, GCSE": owner, 7 Dec, 200 1st Class Maths worksheets
   for KS3 and KS4 were under no level, so never under GCSE); none: no level. because: word:derive (least work: code does it, not a person) */
const SCHOOL = require('./lib/one-settings.js').values().iscedLevels.school.uk;
const STAGES = [...new Set(SCHOOL.years.map(y => y.stage))];
const word = (t, w) => new RegExp('(^|[^a-z0-9])' + w.toLowerCase().replace(/[^a-z0-9]/g, m => '\\' + m) + '($|[^a-z0-9])').test(String(t || '').toLowerCase());
function levelOf(c) {
  const st = new Set(), band = c.band_type === 'year' ? '' : c.band_value;
  STAGES.forEach(s => { if (word(c.key_stage, s) || word(band, s) || (SCHOOL.exams[s] && word(band, SCHOOL.exams[s]) && STAGES.filter(x => SCHOOL.exams[x] === SCHOOL.exams[s]).length === 1)) st.add(s); });
  if (c.band_type === 'year') SCHOOL.years.filter(y => String(y.year) === String(c.band_value)).forEach(y => st.add(y.stage));
  const one = s => { const ex = SCHOOL.exams[s]; return ex && STAGES.filter(x => SCHOOL.exams[x] === ex).length === 1 ? ex : s; };
  return STAGES.filter(s => st.has(s)).map(one); /* a list: one value a stage (tools/lib/schema.js library `level`) */
}
/* A PAPER'S TIER IS ITS CODE'S (owner, 6 Dec: tier its own step; the Ledger's cards said Foundation for every AQA Higher paper, so tier never
   split and was never asked): a paper numbered with a tier letter (1H, 8300/2F) is that tier, whatever its row typed; any other keeps its own. */
const TIER_LETTER = require('./lib/one-settings.js').tierByLetter('GCSE'); /* F, H: the register's tiers */
const tierOf = c => { const m = /(?:^|\/)\d+([FH])$/i.exec(String(c.paper_code || c.paper || '').trim()); return m ? TIER_LETTER[m[1].toUpperCase()] : c.tier; };
const TOPIC = require('./lib/topic-of.js'), CLEAN = require('./lib/clean.js');
/* HELD BACK (owner, 12 Dec: data refused if it doesn't fit): every row passes tools/lib/clean.js first; a row no rule can make valid stays out of
   every file this writes, and is reported (data/q/held.json, the console). because: should.once */
const HELD = [];
const clean = (rs, what) => { const c = CLEAN.rows(rs); c.held.forEach(h => HELD.push(Object.assign({ from: what }, h))); return c.rows; };
function split(rows, status, tax) {
  const names = TOPIC.ideaNames(tax || require('./lib/one-settings.js').values().taxonomy);
  const cards = new Map(), slices = {}, held = new Set(), tops = {};
  rows.forEach(r => { if (!r || r.kind !== 'document') return; const lv = r.level ? [] : levelOf(r), t = tierOf(r), mk = r.exam_board || r.company ? {} : { company: FACETS.source(r) };
    /* EVERY CARD SAYS WHO MADE IT (owner, 11 Dec: made by, automatically): a card naming no board or company is its slice's source, @family */
    cards.set(r.paper_id, lv.length || (t && t !== r.tier) || mk.company ? Object.assign({}, r, lv.length ? { level: lv } : {}, t ? { tier: t } : {}, mk) : r); });
  oneSubject(cards);
  rows.forEach(r => {
    if (!r || r.kind === 'document') return;
    const c = cards.get(r.paper_id) || {};
    if (r.kind === 'question') { const t = TOPIC.topicsOf(r, c, names); if (JSON.stringify(t) !== JSON.stringify(r.topics || [])) r = Object.assign({}, r, t.length ? { topics: t } : { topics: undefined }); } /* a document's own title is never its topic */
    const f = Object.fromEntries(Object.entries(FACETS).map(([k, of]) => [k, String(of(c))]));
    const key = [f.subject, f.level, f.source].map(slug).join('/');
    const s = slices[key] || (slices[key] = Object.assign({ file: REL + key + '.json', rows: [], status: {} }, f));
    s.rows.push(c.tier && r.tier && r.tier !== c.tier && tierOf(c) === c.tier ? Object.assign({}, r, { tier: c.tier }) : r); /* its paper's tier, from the paper's code */
    if (status[r.row_id] === 'broken') s.status[r.row_id] = 'broken'; /* the one word the site reads (tools/checks/status-words.js) */
    if (String(r.active) === 'True' && r.kind === 'question') held.add(r.paper_id);
    /* A PAPER IS ABOUT ITS QUESTIONS' TOPICS (owner, 3 Dec: topic before paper): each card lists, as places in index.topics, the topic each
       of its questions is written for (its first), so Find can ask the topic before any slice is fetched. because: persons (a person notices only a few things at once) */
    const t = String(r.active) === 'True' && (r.topics || [])[0];
    if (t && cards.has(r.paper_id)) (tops[r.paper_id] = tops[r.paper_id] || new Set()).add(t);
  });
  /* A PAPER'S CARD STANDS FOR ITS QUESTIONS (sweep seed 249045: Edexcel A-Level › Paper 3 › 2017 was offered by the Sample paper's questions,
     whose year is their own, the paper having none; the card, holding no year, was put out at 2017 (js/learn.js learnSlicesAt_), its slice
     never came and the screen stepped back): a joined detail the card lacks and every one of its active questions holds the same is the card's
     too, so whatever its questions answer, the card answers before its slice is fetched. */
  const J = require('./lib/lib-full.js').defs().files.questions.joined, own = {};
  rows.forEach(r => { if (!r || r.kind !== 'question' || String(r.active) !== 'True' || !cards.has(r.paper_id)) return; const c = cards.get(r.paper_id), o = own[r.paper_id] || (own[r.paper_id] = {});
    (J && J.details || []).forEach(f => { if (c[f] != null && c[f] !== '') return; const v = r[f] == null || r[f] === '' ? '' : JSON.stringify(r[f]); (o[f] = o[f] || new Set()).add(v); }); });
  Object.keys(own).forEach(id => { const add = {}; Object.keys(own[id]).forEach(f => { const vs = [...own[id][f]]; if (vs.length === 1 && vs[0] !== '') add[f] = JSON.parse(vs[0]); });
    if (Object.keys(add).length) cards.set(id, Object.assign({}, cards.get(id), add)); });
  const topics = [...new Set([].concat(...Object.values(tops).map(x => [...x])))].sort();
  cards.forEach((c, id) => { if (tops[id]) cards.set(id, Object.assign({}, c, { tops: [...tops[id]].map(t => topics.indexOf(t)) })); });
  return { cards: [...cards.values()], held: [...held].sort(), slices, topics };
}
/* A PAPER CARD'S FIELDS NO SCREEN READS (the print and the link are the backend's own, from the Ledger): never sent to a phone. */
const FIND_DROP = ['source_url', 'description', 'printable', 'trackable', 'print_required', 'pages_checked'];
/* THE CARDS AS COLUMNS: { n, cols: { detail: [values, places] } }, a place 0 for a card without the field, else 1 + its value's place; read
   back by js/learn.js learnFind_ into the same cards. */
function findColumns(cards) {
  const cols = {};
  cards.forEach((c, i) => Object.keys(c).forEach(k => { if (FIND_DROP.indexOf(k) !== -1 || c[k] === undefined) return;
    const col = cols[k] || (cols[k] = { vals: [], at: new Map(), v: new Array(cards.length).fill(0) }), key = JSON.stringify(c[k]);
    if (!col.at.has(key)) { col.at.set(key, col.vals.length + 1); col.vals.push(c[k]); }
    col.v[i] = col.at.get(key); }));
  return { n: cards.length, cols: Object.fromEntries(Object.entries(cols).map(([k, c]) => [k, [c.vals, c.v]])) };
}
/* THE WEB'S CARDS AS CONTENT ROWS: each takes its set's facets (subject, level, keystage, tier) and its questions' topics. */
const WEB_HAS = { subject: 'subject', level: 'level', keystage: 'key_stage', tier: 'tier' };
function webCards(byId, topics) {
  return require('./lib/web-cards.js').cards().map(({ topic, row }) => { const c = byId.get(topic.pid) || {};
    return Object.assign({ title: String(c.name || topic.n.name || topic.node) }, row, Object.fromEntries(Object.entries(WEB_HAS).map(([k, f]) => [k, String(c[f] || '')])),
      { topics: (c.tops || []).map(i => topics[i]) }); });
}
/* A TEXTBOOK CHAPTER A WEB CARD COVERS (the same subject, level and topic) is hidden, never deleted: the derived card is preferred. */
const facetKey = r => [r.subject, r.level, [].concat(r.topics || [])[0]].map(x => String(x || '').toLowerCase()).join('|');
function supersede(slim, web) {
  const by = new Map(); web.forEach(w => { if (String(w.topics || '').trim() && !by.has(facetKey(w))) by.set(facetKey(w), w.book_id); });
  slim.forEach((r, i) => { if (!r || +r.chapter === 0 || String(r.active) !== 'True') return; const w = by.get(facetKey(r));
    if (w) slim[i] = Object.assign({}, r, { active: 'False', superseded: w }); });
  return web;
}
/* EVERY ROW THE SITE LISTS HAS WORDS FROM SOME SOURCE, OR IS NOT LISTED (live, 25 Dec: 1,491 rows the backend holds no words for, never
   imported, were listed: Edexcel's 1MA1 specimen papers offered and showed no card): a row the public words (data/q/w, restored and topped up
   before this step by pages.yml) keep as {} is the backend's own "no words", and with no file of its own (a generated set's) it is left out,
   with any paper all of whose questions went. Where no words were fetched (the checks), nothing is left out. tools/checks/listed-words.js */
/* `has`: the wire ids the served files hold words for; a row in none of them is not listed either (its words not yet fetched: a dead tap) */
function unlisted(rows, none, act, has) {
  const PW = require('./lib/public-words.js'), A = require('./lib/schema-text.js').object().activities[act];
  if ((!none.size && !(has && has.size)) || !A) return rows;
  /* a row with words (`lib_has`) the backend lacks goes; a row without (a paper's card, a book itself) goes once every worded row of its group did */
  const worded = r => r && String(r.active) !== 'False' && /\S/.test(String(r.lib_has || '')), out = r => worded(r) && !PW.ownFile(r) && (none.has(PW.wire(r, A)) || !!(has && has.size && !has.has(PW.wire(r, A))));
  const gone = new Set(), kept = new Set(); rows.forEach(r => { if (worded(r)) (out(r) ? gone : kept).add(PW.group(r, A)); });
  return rows.filter(r => r && !out(r) && !(!worded(r) && gone.has(PW.group(r, A)) && !kept.has(PW.group(r, A))));
}
function run() {
  const PW = require('./lib/public-words.js'), held = PW.heldFiles(ROOT), none = PW.unheld(held), has = PW.served(held);
  const rows = unlisted(clean(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), 'questions'), none, 'question', has);
  let status = {}; try { status = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/question-status.json'), 'utf8')).status || {}; } catch (e) { /* none yet */ }
  /* A KEY THAT DOES NOT MARK ITS OWN ANSWER IS WITHHELD (31 Dec, tools/validate-questions.js's judge back): the server's marker says so in the public
     words (PW.asked selfWrong), or that it can not mark it at all (unmarked: owner, nothing half-made shows); each such question set broken with its cause, here, where those words are (the deploy). tools/checks/key-self-withheld.js */
  PW.ASKED.forEach(([flag, cause]) => { const bad = PW.asked(held, flag, true); if (!bad.size) return; /* with the server's own why, where it said one (markAsks_) */
    const sf = path.join(ROOT, 'data/question-status.json'); let st = { status: {} }; try { st = JSON.parse(fs.readFileSync(sf, 'utf8')); } catch (e) { /* none yet */ }
    const A = require('./lib/schema-text.js').object().activities.question; let n = 0;
    rows.forEach(r => { if (r && r.kind === 'question' && bad.has(PW.wire(r, A)) && require('./lib/status-why.js').broken(st, r.row_id, cause + (bad.get(PW.wire(r, A)) ? ': ' + bad.get(PW.wire(r, A)) : ''))) n++; });
    fs.writeFileSync(sf, JSON.stringify(st)); status = st.status; console.log('split-library: ' + n + ' question(s) withheld: ' + cause); });
  const { cards, slices, topics } = split(rows, status);
  fs.rmSync(OUT, { recursive: true, force: true });
  if (Object.keys(held).length) { const d = path.join(ROOT, PW.DIR); fs.mkdirSync(d, { recursive: true }); Object.keys(held).forEach(n => fs.writeFileSync(path.join(d, n), held[n])); } /* the public words, put back as they came */
  const index = { slices: [], topics };
  Object.values(slices).forEach(s => {
    const body = JSON.stringify({ rows: s.rows, status: s.status });
    fs.mkdirSync(path.dirname(path.join(ROOT, s.file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, s.file), body);
    index.slices.push({ file: s.file, subject: s.subject, level: s.level, source: s.source, n: s.rows.length, bytes: body.length });
  });
  index.slices.sort((a, b) => a.file < b.file ? -1 : 1);
  /* THE TEXTBOOKS' ANIMATIONS (1.8 MB of SVG, 1 Dec) go to one file per book, data/q/tb/<book>.json, fetched when a chapter is opened;
     the rows the boot reads keep everything else (data/q/textbooks.json, named in index.slim so the client reads it there). */
  const tb = unlisted(clean(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/textbooks.json'), 'utf8')), 'textbooks'), none, 'content', has), svg = {};
  /* ONE NAME, NO CODE (owner, 4 Dec phone: "P6 Sets, Venn diagrams and outcomes"): a chapter's title carries no spec code in front of it; its
     code is its own field (spec_ref). because: site.form+should.word */
  const named = r => { const c = r && String(r.spec_ref || '').trim(), t = r && String(r.title || '');
    return c && t.indexOf(c + ' ') === 0 ? Object.assign({}, r, { title: t.slice(c.length + 1).trim() }) : r; };
  /* EACH CHAPTER AN INFO CARD (owner, 13 Dec: Textbooks fold into info cards): an ordinary task with text that is read, found under its
     subject, level and topic like everything else; its book is just a detail (`book`, schema.json task, a Finder step when it splits), its chapters in their order (`_at`), and a
     detail the chapter leaves empty is its book's (chapter 0, the book itself). tools/checks/info-cards.js. because: should.once */
  const BOOK_HAS = ['subject', 'level', 'keystage', 'board', 'spec', 'tier', 'format'], books = {};
  tb.forEach(r => { if (r && +r.chapter === 0) books[String(r.book_id).trim()] = r; });
  const booked = r => { const b = r && books[String(r.book_id).trim()]; if (!b) return r; const o = Object.assign({}, r, { book: String(b.title || '').trim(), _at: +r.chapter || 0 }); /* `_at`: its place in its book, so its chapters keep their order (js/shell.js orderOf_), the book itself first */
    BOOK_HAS.forEach(k => { const e = v => v == null || v === '' || (Array.isArray(v) && !v.length); if (e(o[k]) && !e(b[k])) o[k] = b[k]; }); return o; };
  const slim = tb.map(named).map(booked).map(r => {
    if (!r || !r.anim || !r.html) return r;
    const b = String(r.book_id).trim(), f = 'data/q/tb/' + slug(b) + '.json';
    (svg[f] = svg[f] || {})[String(r.anim).trim()] = r.html;
    return Object.assign({}, r, { html: '', svg_in: f, svg_is: /^\s*<svg class="sa[ "]/.test(r.html) });
  });
  /* THE WEB'S INFO CARDS (owner, 21 Dec: nothing hand-written that can be derived): one per learning-web topic (tools/lib/web-cards.js), with
     its set's subject, level, tier and topics read off the set's own card, so the Finder reaches it beside its questions; a textbook chapter
     on the same subject, level and topic is superseded (kept, hidden: `superseded`, the web card's id). tools/checks/web-cards.js */
  const byId = new Map(cards.map(c => [c.paper_id, c])), web = webCards(byId, topics);
  supersede(slim, web).forEach(r => slim.push(r));
  fs.mkdirSync(path.join(OUT, 'tb'), { recursive: true });
  Object.entries(svg).forEach(([f, m]) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(m)));
  fs.writeFileSync(path.join(OUT, 'textbooks.json'), JSON.stringify(slim));
  index.slim = { textbooks: REL + 'textbooks.json' };
  /* THE PRACTICALS AND THE INSERTS (owner, 10 Dec: activity values like any other, reached under Task by `activity`): their public rows as
     they are kept (their private half is the Ledger's), read with the textbooks. */
  ['practicals', 'inserts'].forEach(n => { fs.writeFileSync(path.join(OUT, n + '.json'), JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/' + n + '.json'), 'utf8')).map(CLEAN.lists))); index.slim[n] = REL + n + '.json'; });
  /* THE BOOKLET CARDS DERIVED FROM THE CHAINS (tools/lib/insert-cards.js): the ids the reader sends a booklet under and the backend takes it
     by (backend/library-drive.gs libPublicIds_); not in the index, so no screen lists them */
  fs.writeFileSync(path.join(OUT, 'insert-cards.json'), JSON.stringify(require('./lib/insert-cards.js').derived(ROOT))); /* each detail list an array (tools/lib/clean.js lists) */
  /* THE QUESTION CARDS' IDS, ALONE (1 Jan: data/questions.json served at 54 MB, past the 50 MB an Apps Script fetch takes, so the backend's
     read of it always failed and a pack holding a hand-made row, Q-1MA1-SAM-3H-7c, was refused as "not a card"): the ids the backend checks
     a pack's rows against (backend/library-drive.gs libPublicIds_), 3 MB. tools/checks/card-ids.js */
  fs.writeFileSync(path.join(OUT, 'card-ids.json'), JSON.stringify(cardIds(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')))));
  /* AND A PAPER'S WAY TO ITS BOOKLET (owner, 27 Dec: a derived booklet card reached from its paper's card): paper id -> its booklets' own
     links, hand cards and derived alike, asked only once a paper's card is drawn (js/shell.js insertTags_). tools/checks/insert-links.js */
  { const links = {}; require('./lib/insert-cards.js').all(ROOT).forEach(c => String(c.for_papers || '').split(',').map(x => x.trim()).filter(Boolean).forEach(pid => {
      (Array.isArray(c.official) ? c.official : []).filter(o => o && o.label && /^https:\/\//.test(String(o.url || ''))).forEach(o => { (links[pid] = links[pid] || []).some(u => u[1] === o.url) || links[pid].push([String(o.label), o.url]); }); })); /* [its label as its card says it, its link] */
    fs.writeFileSync(path.join(OUT, 'insert-links.json'), JSON.stringify(links)); }
  /* THE RECORDED COLLECTIONS (owner, 26 Dec: taxonomy is knowledge too): each library activity naming a `collection` (schema.json), its rows as
     records under their subject and collection (tools/lib/collection-rows.js), read with the practicals. tools/checks/collections.js */
  const CR = require('./lib/collection-rows.js'), CR_GEN = {};
  /* EACH COLLECTION, AND EACH WRITING BEYOND THE BIBLE, COMES WHEN ITS STEP IS CHOSEN (tap-work, 26 Dec: their ~5,100 records were asked
     every detail at the first Task tap, 168,000 details more than before): the boot file holds one stand-in a group, the details its records
     all share (its subject, collection or writing, what it holds), so every step that reaches it still offers it; its records are a file of
     their own (data/q/lazy/<group>.json, index.lazy: the file and the step that admits it), fetched once the address chooses that step's
     value (js/learn.js learnLazyOn_). tools/checks/tap-work.js */
  index.lazy = {}; const LAZY = {}; fs.mkdirSync(path.join(OUT, 'lazy'), { recursive: true });
  const lazy = (rs, name, field) => { const by = new Map(); rs.forEach(r => { const v = String(r[field] == null ? '' : r[field]); if (!by.has(v)) by.set(v, []); by.get(v).push(r); });
    return [...by.entries()].map(([v, g]) => { const k = slug(name + '-' + v), f = REL + 'lazy/' + k + '.json';
      LAZY[k] = g; index.lazy[k] = { file: f, at: [field, v], slim: name };
      const one = {}; Object.keys(g[0]).filter(c => c !== '_in' && c !== 'row_id' && c !== 'name' && c[0] !== '_' && g.every(r => JSON.stringify(r[c]) === JSON.stringify(g[0][c]))).forEach(c => { one[c] = g[0][c]; });
      return Object.assign(one, { _lazy: k, _in: 'lazy-' + k, row_id: 'lazy', name: v }); }); };
  CR.collections().forEach(c => { const S = CR.split(clean(CR.rows(c), c.name)), w = REL + 'texts/' + CR.inOf(c) + '.json'; fs.mkdirSync(path.join(OUT, 'texts'), { recursive: true });
    fs.writeFileSync(path.join(OUT, c.name + '.json'), JSON.stringify(lazy(S.rows.map(CLEAN.lists), c.name, 'genre'))); fs.writeFileSync(path.join(ROOT, w), JSON.stringify(S.words)); index.slim[c.name] = REL + c.name + '.json'; CR_GEN[CR.inOf(c)] = w; });
  /* EACH PAPER'S SLICE (its place in index.slices) and, for a generated set, the file of its words (tools/gen-questions.js, data/gen/<set>.json),
     so the page finds both by the paper's id and never works out a path itself. */
  const at = {};
  /* A PAPER WHOSE EVERY QUESTION IS WITHHELD HAS NO PLACE (live, 26 Dec: STA KS1 2024 Maths, all withheld at the deploy, its subject offered
     from its card before its slice came, then dropped when tapped): only a question that is not `broken` gives its paper a slice, so the card
     alone says it holds nothing to answer (js/learn.js bare_) before any slice is asked. tools/checks/withheld-never-offered.js */
  Object.assign(at, placeOf(index.slices, slices));
  /* (and where a withheld paper's slice is, never read by the site: the paper walk, re-walking the papers it hid, gives them back their
     place in its own page, else a hidden paper could never be reached again: 30 Dec, 1,363 papers "not-in-finder" walk after walk) */
  index.withheld = {}; { const all = placeOf(index.slices, slices, true); Object.keys(all).forEach(p => { if (at[p] == null) index.withheld[p] = all[p]; }); }
  const genDir = path.join(ROOT, 'data/gen');
  index.gen = Object.fromEntries((fs.existsSync(genDir) ? fs.readdirSync(genDir) : []).filter(f => /\.json$/.test(f)).map(f => [f.slice(0, -5), 'data/gen/' + f]));
  Object.assign(index.gen, CR_GEN); /* each collection's words (above) */
  /* THE TEXTS (owner, 4 Dec: the Bible read by the one path; 6 Dec: the set texts by the same): their chapters as records the boot reads
     (index.slim.texts), each book's words a file fetched once a chapter of it is shown (index.gen, by the book's key). tools/lib/bible-rows.js,
     tools/lib/text-rows.js. because: site.form */
  const BR = require('./lib/bible-rows.js'), TR = require('./lib/text-rows.js');
  const BRS = BR.rows(), TX = clean(BRS.concat(TR.rows()), 'texts'), WS = JSON.stringify((TX.find(r => r.writing === BR.WORK) || {}).subject), BIBLE = r => r.writing === BR.WORK || JSON.stringify(r.subject) !== WS; /* the Bible and the set texts at boot, as before */
  fs.writeFileSync(path.join(OUT, 'texts.json'), JSON.stringify(TX.filter(BIBLE).concat(lazy(TX.filter(r => !BIBLE(r)), 'texts', 'writing'))));
  index.slim.texts = REL + 'texts.json';
  fs.mkdirSync(path.join(OUT, 'texts'), { recursive: true });
  BR.books().forEach(b => BR.files(b).forEach(([k, w, ins]) => { const f = REL + 'texts/' + k + '.json'; fs.writeFileSync(path.join(ROOT, f), JSON.stringify(w)); ins.forEach(i => { index.gen[i] = f; }); })); /* one file a run of chapters, each chapter pointed at it */
  /* each group's file: its records and where their words are (their index.gen entries, moved out of the boot index: the Talmud's, the
     Orthodox texts' ... thousands of chapter files), laid on the index when the group comes (js/learn.js learnLazyAsk_) */
  Object.keys(LAZY).forEach(k => { const g = LAZY[k], gen = {}; g.forEach(r => { if (index.gen[r._in]) { gen[r._in] = index.gen[r._in]; delete index.gen[r._in]; } });
    fs.writeFileSync(path.join(ROOT, index.lazy[k].file), JSON.stringify({ rows: g, gen })); });
  TR.books().forEach(b => { const f = REL + 'texts/' + b.key + '.json'; fs.writeFileSync(path.join(ROOT, f), JSON.stringify(TR.words(b))); index.gen[b.key] = f; });
  /* THE FINDER'S OWN FILE, ASKED ONLY WHEN A PATH NEEDS IT (owner, 9 Dec: the phone app hung on a 6.6 MB index read at every open): index.json
     is the small root (the slices, the topics, the texts' files, where find.json is); every paper's card goes to data/q/find.json, column by
     column, each column its values once and a number per paper (findColumns), its slice (`at`) and generated words (`gen`) two more columns.
     The fields no screen reads (FIND_DROP) and `held`, which nothing reads, are not sent; row_id is the paper's own id with `D-` before it. */
  const papers = new Set(cards.map(c => c.paper_id));
  const gen = {}, find = findColumns(cards.map(c => Object.assign({}, c, { at: at[c.paper_id], gen: index.gen[c.paper_id], row_id: c.row_id === 'D-' + c.paper_id ? undefined : c.row_id }))); 
  Object.keys(index.gen).forEach(k => { if (!papers.has(k)) gen[k] = index.gen[k]; });
  index.gen = gen;
  index.at = Object.fromEntries(Object.keys(at).filter(k => !papers.has(k)).map(k => [k, at[k]])); /* a paper with questions and no card */
  index.find = REL + 'find.json';
  fs.writeFileSync(path.join(OUT, 'find.json'), JSON.stringify(find));
  fs.writeFileSync(path.join(ROOT, INDEX), JSON.stringify(index));
  const big = index.slices.reduce((m, s) => Math.max(m, s.bytes), 0);
  const noLv = cards.filter(c => !c.level).length, derived = cards.filter(c => c.level && !(rows.find(r => r.row_id === c.row_id) || {}).level).length;
  console.log('split-library: levels: ' + derived + ' derived from the papers\' own facts, ' + noLv + ' still none');
  fs.writeFileSync(path.join(OUT, 'held.json'), JSON.stringify(HELD, null, 1));
  console.log('split-library: ' + HELD.length + ' row(s) held back (data/q/held.json)' + HELD.slice(0, 5).map(h => '; ' + h.id + ': ' + h.why).join(''));
  console.log('split-library: ' + index.slices.length + ' slices, index ' + (fs.statSync(path.join(ROOT, INDEX)).size >> 10) + ' KB, find ' + (fs.statSync(path.join(OUT, 'find.json')).size >> 10) + ' KB, largest slice ' + (big >> 10) + ' KB');
}
/* each paper's slice, by a question of it not withheld (above, in run). because: word:shows */
/* ONE SUBJECT A SERIES (live walk, 31 Dec: STA KS2 2025 GPS Paper 1 said "English Language" where every other year of that paper says "English",
   and KS1 2024 and 2025 Reading Paper 2 said "History", so a subject appeared and went as slices came, and the Finder's first step flipped): a
   paper's subject is its series', the one its specification says (data/spec), else the one most of its years say (a series: the paper's id without its date, P-STA-KS2-2025-GPS1 -> P-STA-KS2-*-GPS1),
   never one card's free text. A series too small to say (fewer than SUBJECT_SERIES_MIN, or no subject most say) keeps its own. Each change is
   said (data/q/held.json `subject`). tools/checks/one-subject.js */
const SUBJECT_SERIES_MIN = 3, SUBJECT_SERIES_OF = [2, 3]; /* at least three papers, and more than two thirds of them saying it */
const PID_ = require('./lib/paper-id.js'), seriesOf = id => { const m = PID_.parse(id); return m ? 'P-' + (m[1] ? m[1] + '-' : '') + m[2] + '-*-' + m[5] : null; }; /* the paper's id without its date (tools/lib/paper-id.js, the one parser) */
/* a specification's own subject (data/spec/<board>-<code>.json, read from the board's specification), where the paper's id names one */
const SPEC_SUBJECT_ = (() => { const D = path.join(__dirname, '..', 'data', 'spec'), m = {}; try { fs.readdirSync(D).forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); if (j.subject && j.code && j.board) m[String(j.board).toUpperCase() + '-' + String(j.code).toUpperCase()] = j.subject; }); } catch (e) { /* none */ } return m; })();
const COMPONENT_SUBJECTS_ = (() => { try { return require('./lib/one-settings.js').values().componentSubjects || {}; } catch (e) { return {}; } })();
const specSubject = id => { const m = PID_.parse(id); if (!m || !m[1]) return undefined; if (SPEC_SUBJECT_[m[1] + '-' + m[2]]) return SPEC_SUBJECT_[m[1] + '-' + m[2]];
  const c = COMPONENT_SUBJECTS_[m[1]] || {}, k = Object.keys(c).find(re => new RegExp(re).test(m[2])); return k ? c[k] : undefined; }; /* a component's code: its board's range (settings componentSubjects) */
function oneSubject(cards) {
  cards.forEach((c, id) => { const sp = specSubject(id); if (sp && JSON.stringify(c.subject) !== JSON.stringify(sp) && JSON.stringify(c.subject) !== JSON.stringify([sp])) { HELD.push({ from: 'subject', id, why: 'subject ' + JSON.stringify(c.subject) + ' is its specification\'s ' + JSON.stringify(sp) }); cards.set(id, Object.assign({}, c, { subject: Array.isArray(c.subject) ? [sp] : sp })); } });
  const by = new Map(); cards.forEach((c, id) => { const k = seriesOf(id); if (k && c.subject != null) (by.get(k) || by.set(k, []).get(k)).push(id); });
  by.forEach((ids, k) => { if (ids.length < SUBJECT_SERIES_MIN) return; const n = new Map(); ids.forEach(id => { const v = JSON.stringify(cards.get(id).subject); n.set(v, (n.get(v) || 0) + 1); });
    const [top, c] = [...n].sort((a, b) => b[1] - a[1])[0]; if (c * SUBJECT_SERIES_OF[1] <= ids.length * SUBJECT_SERIES_OF[0]) return; /* most by far: a series split near evenly says nothing */
    ids.forEach(id => { const x = cards.get(id); if (JSON.stringify(x.subject) === top) return; HELD.push({ from: 'subject', id, why: 'subject ' + JSON.stringify(x.subject) + ' is its series\' ' + top + ' (' + k + ')' }); cards.set(id, Object.assign({}, x, { subject: JSON.parse(top) })); }); });
  return cards; }
function placeOf(list, slices, any) { const at = {}; list.forEach((s, i) => { const S = slices[s.file.slice(REL.length, -5)] || { rows: [], status: {} }; S.rows.forEach(r => { if (any || ((S.status || {})[r.row_id] !== 'broken' && r.kind !== 'preamble' /* a stem is no question (js/learn.js learnRowsNow_; live, 31 Dec: Edexcel Greek 1H) */)) at[r.paper_id] = i; }); }); return at; }
module.exports = { run, split, placeOf, oneSubject, seriesOf, FACETS, slug, tierOf, findColumns, FIND_DROP, webCards, supersede, facetKey, cardIds };
module.exports.unlisted = unlisted;
module.exports.io = { reads: ['data/questions.json', 'data/question-status.json', 'data/textbooks.json', 'data/settings/settings.json#oneSchema', 'data/settings/settings.json', 'data/gen/*.json', 'data/texts/index.json', 'data/texts/*/*.json', 'data/texts/*/*/*.json', 'data/chemistry/*.json', 'data/manuscripts.json', 'data/figures.json', 'data/timeline.json', 'data/mechanics/*.json', 'data/texts/bible/*.json', 'data/texts/aqa-*/*.json', 'data/concepts.json', 'data/settings/settings.json#englishWeb', 'data/curriculum/*/*.json', 'data/inserts.json', 'data/practicals.json'], writes: ['data/q/**'] };
if (require.main === module) run();
