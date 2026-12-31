/* @family. — tools/lib/curriculum.js THE TOPIC TREES, ONE FILE A COUNTRY AND SUBJECT (owner, 24–25 Nov: "the library's single source of truth
   is the government spec"; 25 Nov: adding a country is ONE data file). Every file found at data/curriculum/<country>/<subject>.json is
   read, none named here: the UK's are uk/maths.json (National Curriculum KS1–KS3 and GCSE subject content, 2013) and uk/science.json (KS1–KS3,
   GCSE combined and single science, 2015). Each holds its tree (`nodes`: id, plain name, parent, `src` lines in its `docs`, a sub-topic's
   `levels`), the maps a question is tagged by (`ideas`, `set`, `topic`, `spec`), and `templates` (node -> data/settings/qgen.json skill ids,
   tools/lib/qgen.js). A question's `dfe` (data/questions.json, space-separated node ids; the field keeps its first name so no stored question
   changes) is the node(s) it tests in every country's tree of its subject, each read in this order: its set (`set`), its idea (`ideas`: the
   24 Nov idea trees, tools/lib/qideas.js), its `spec_ref` points (`statements`: a spec whose points are the document's numbered statements,
   aqa-8300:N2 is GCSE N2; `spec`: a spec point's longest listed section prefix), its source topic names (`topic`, else the idea
   data/settings/question-ideas.json gives that name). An A-Level set is outside these documents and gets none. A worksheet's own name goes to
   the question's `worksheet`, never to a topic. Written by `node tools/content.js qideas --apply`; checked by tools/one-curriculum.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, S } = require('./gen.js');
const SD = require('./site-data.js');
const QI = require('./qideas.js');

const DIR = 'data/curriculum';
/* A COUNTRY'S DOCUMENT HEADINGS (<country>/sources/manifest.json `headings`, 26 Nov): every section heading of each document its subject files cite, exact, as
   { <subject>: { <doc>: { cite, groups, skills } } } (tools/one-curriculum.js holds every `ref` to it). Not a subject file. */
const HEADINGS = 'headings';
function headings(e) {
  const f = path.join(ROOT, path.dirname(e.file), 'sources', 'manifest.json'); /* its `headings` */
  return fs.existsSync(f) ? ((JSON.parse(fs.readFileSync(f, 'utf8'))[HEADINGS] || {})[e.subject] || null) : null;
}
const headingsOf = e => { Object.defineProperty(e, 'H', { value: headings(e), enumerable: false, writable: true, configurable: true }); return e; };
/* THE FIELD a question's nodes are written to, for every country (its first name, so the stored questions stay as they are). */
const FIELD = 'dfe';
/* THE SUBJECTS a country file may be for: its taxonomy.json key and its questions. */
/* THE READING LANGUAGES' ROWS (settings.json readingLanguages): code -> row */
const readingRows = () => (((SD.json('data/settings/settings.json') || {}).readingLanguages || {}).value || {});
const SUBJECTS = {
  maths: { tax: 'Maths', questions: rows => QI.mathsQuestions(rows) },
  science: { tax: 'Science', questions: rows => QI.scienceQuestions(rows) },
  /* English (30 Nov): its papers' questions are tagged by their words (`by_words`, nodesOf) */
  english: { tax: 'English', questions: rows => { const D = docs(rows); return rows.filter(r => r.kind === 'question' && D[r.paper_id] && /^English/.test(S(D[r.paper_id].subject)) && !/ESL/.test(S(D[r.paper_id].level))); } },
  /* HISTORY (29 Dec): its GCSE papers' questions (an A-Level paper is outside the DfE KS1–GCSE documents) */
  history: { tax: 'History', questions: rows => { const D = docs(rows); return rows.filter(r => r.kind === 'question' && D[r.paper_id] && S(D[r.paper_id].subject) === 'History' && !aLevel(D[r.paper_id])); } },
  /* GEOGRAPHY (29 Dec): its GCSE papers' questions */
  geography: { tax: 'Geography', questions: rows => { const D = docs(rows); return rows.filter(r => r.kind === 'question' && D[r.paper_id] && S(D[r.paper_id].subject) === 'Geography' && !aLevel(D[r.paper_id])); } },
  /* RELIGIOUS STUDIES (29 Dec): its GCSE papers' questions (the DfE has GCSE subject content only, no national curriculum) */
  'religious-studies': { tax: 'Religious Studies', questions: rows => { const D = docs(rows); return rows.filter(r => r.kind === 'question' && D[r.paper_id] && S(D[r.paper_id].subject) === 'Religious Studies' && S(D[r.paper_id].level) === 'GCSE'); } },
  /* EACH READING LANGUAGE (owner, 22 Dec: Portuguese; 31 Dec: Spanish): its own reading web on the one engine (settings.json readingLanguages,
     tools/lib/lang-engine.js), named by its row's register name (said Português, Espanhol… by the word table); no papers yet */
  ...Object.fromEntries(Object.values(readingRows()).map(r => [r.name.toLowerCase(), { tax: r.name, questions: () => [] }])),
};

/* EVERY COUNTRY FILE IN `dir` (default the live folder): [{ country, subject, file, T }], countries A–Z, subjects in SUBJECTS order. */
function entries(dir) {
  dir = dir || DIR;
  const abs = path.join(ROOT, dir), out = [];
  if (!fs.existsSync(abs)) return out;
  fs.readdirSync(abs).sort().forEach(c => {
    const cd = path.join(abs, c); if (!fs.statSync(cd).isDirectory()) return;
    const files = fs.readdirSync(cd).filter(f => /\.json$/.test(f)).map(f => f.replace(/\.json$/, '')).filter(f => f !== HEADINGS);
    const order = Object.keys(SUBJECTS).filter(k => files.includes(k)).concat(files.filter(f => !SUBJECTS[f]).sort());
    /* only a subject's tree (a file with `nodes`): a country's other files (england/chain.json) are not subjects */
    order.forEach(k => { const file = dir + '/' + c + '/' + k + '.json', T = SD.json(file); if (T && Array.isArray(T.nodes)) out.push(headingsOf({ country: c, subject: k, file, T })); });
  });
  /* THE @FAMILY ENGLISH WEB (owner 21 Dec): a tree of its own premises, read as one more curriculum file (settings.json englishWeb, country web) */
  if (dir === DIR) { const W = ((SD.json('data/settings/settings.json') || {}).englishWeb || {}).value; if (W && Array.isArray(W.nodes)) out.push(headingsOf({ country: 'web', subject: 'english', file: 'data/settings/settings.json#englishWeb', T: W })); }
  /* THE @FAMILY MATHS WEB (owner 22 Dec): derived every time from its one premise (tools/lib/maths-derive.js), never stored */
  if (dir === DIR && (SD.json('data/settings/settings.json') || {}).mathsWeb) out.push(headingsOf({ country: 'web', subject: 'maths', file: 'data/settings/settings.json#mathsWeb', T: require('./maths-derive.js').web() }));
  /* THE @FAMILY SCIENCE WEB (owner 22 Dec): derived from its premise and recorded observations (tools/lib/science-derive.js), never stored */
  if (dir === DIR && (SD.json('data/settings/settings.json') || {}).scienceWeb) out.push(headingsOf({ country: 'web', subject: 'science', file: 'data/settings/settings.json#scienceWeb', T: require('./science-derive.js').web() }));
  /* THE ENGLISH WEB'S READING (owner 22 Dec): derived every time from the one English premise and the code (tools/lib/english-derive.js), never stored */
  if (dir === DIR && (SD.json('data/settings/settings.json') || {}).englishPhonics) out.push(headingsOf({ country: 'web', subject: 'english', file: 'data/settings/settings.json#englishPhonics', T: require('./english-derive.js').web() }));
  /* EACH READING LANGUAGE'S WEB (owner 22 Dec): the same engine on its row (tools/lib/lang-engine.js), never stored */
  if (dir === DIR) Object.entries(readingRows()).forEach(([c, r]) => { if ((SD.json('data/settings/settings.json') || {})[r.phonics]) out.push(headingsOf({ country: 'web', subject: r.name.toLowerCase(), file: 'data/settings/settings.json#' + r.phonics, T: require('./lang-engine.js').engine(c).web() })); });
  return out;
}
const ofSubject = (E, k) => (E || entries()).filter(e => e.subject === k);
/* ONE SUBJECT'S TABLE IN ONE COUNTRY (default: the first country that has it). */
function table(k, country, E) { const e = ofSubject(E, k || 'maths').find(x => !country || x.country === country); return e ? e.T : null; }

/* A COUNTRY'S NUMBERED STATEMENTS (`statements`: the document, the code pattern, the spec whose points are the codes, how many of each). */
const stmt = T => (T && T.statements) || null;
const codeRe = T => (stmt(T) ? new RegExp(stmt(T).pattern) : null);

/* THE TREE, indexed: node by id, children, each numbered statement's first sub-topic. */
function index(T) {
  const by = {}, kids = {}, code = {}, st = stmt(T), re = codeRe(T);
  T.nodes.forEach(n => { by[n.id] = n; (kids[n.parent] = kids[n.parent] || []).push(n.id); });
  Object.keys(T.alias || {}).forEach(a => { if (!by[a] && by[T.alias[a]]) by[a] = by[T.alias[a]]; }); /* an old id is its node (ids never change) */
  if (st) T.nodes.forEach(n => { if (!kids[n.id]) n.src.forEach(s => { if (s.doc === st.doc && re.test(s.ref) && !code[s.ref]) code[s.ref] = n.id; }); });
  return { by, kids, code };
}
/* A NODE'S PATH, broad → narrow (ids). */
function path_(id, X) { const out = []; for (let n = X.by[id]; n; n = X.by[n.parent]) out.unshift(n.id); return out; }
const LEVELS = ['KS1', 'KS2', 'KS3', 'GCSE Foundation', 'GCSE Higher'];
const levelsList = T => T.levels || LEVELS;
function levelsOf(id, X, T) {
  const n = X.by[id]; if (n.levels) return n.levels.slice();
  const all = new Set(); (X.kids[id] || []).forEach(k => levelsOf(k, X, T).forEach(l => all.add(l)));
  return levelsList(T || {}).filter(l => all.has(l));
}

function docs(rows) { const d = {}; rows.forEach(r => { if (r.kind === 'document') d[r.paper_id] = r; }); return d; }
const aLevel = doc => !!doc && (S(doc.key_stage) === 'KS5' || /a-?level/i.test(S(doc.band_value) + ' ' + S(doc.level)));

/* A SPEC POINT'S NODE: by its statement code where the spec numbers its points so; else the longest of its section prefixes `spec` lists. */
function specNode(ref, T, X) {
  const i = ref.indexOf(':'), st = stmt(T);
  if (st && i > 0 && ref.slice(0, i) === st.spec && codeRe(T).test(ref.slice(i + 1))) return X.code[ref.slice(i + 1)] || '';
  if (i < 0 || !T.spec) return '';
  const f = ref.slice(0, i), parts = ref.slice(i + 1).split('.');
  for (let j = parts.length; j > 0; j--) { const v = T.spec[f + ':' + parts.slice(0, j).join('.')]; if (v) return v; }
  return '';
}

/* A SOURCE TOPIC'S NODE, DERIVED (owner 30 Nov: no hand topic map): the node whose name says the topic — every content word of the topic
   (lemmatised, or sharing its first six letters: trigonometry / trigonometric; '&' is 'and') stands in the node's name, and of those the node with the fewest other words, then the broadest, then the
   earliest. A topic no node name holds maps to none. Cached per tree. */
const TSTOP = new Set('a an the of and or in to for with on by as at from into its their'.split(' '));
const tlem = require('./patterns.js').singular;
const twords = x => String(x).toLowerCase().replace(/&/g, ' and ').replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w && !TSTOP.has(w)).map(tlem);
const TOPIC_CACHE = new WeakMap();
/* how many of a topic's words a node's name says (a 6-letter stem counts): the papers' node yields to the name rule's when that says more of
   the topic ("Area of 2-D Shapes": the papers' "area of triangles ...; volume of cuboids" says one word, "perimeters of 2-D shapes ... areas" all) */
const twMatch = (w, x) => x === w || (w.length >= 6 && x.length >= 6 && x.slice(0, 6) === w.slice(0, 6));
const shared = (t, name) => { const nw = twords(name); return twords(t).filter(w => nw.some(x => twMatch(w, x))).length; };
/* A SOURCE TOPIC'S NODE FROM THE PAPERS (owner 30 Nov): the questions that carry the topic AND a parsed spec reference say where it sits —
   the topic's node is the deepest node that is (or is above) the spec node of at least half of them and shares a word with its name. Set per tree by idsIn. */
const TOPIC_OF = new WeakMap();
function topicsFromPapers(rows, qs, T, X) {
  const seen = {};
  rows.forEach(r => {
    if (!qs.has(r)) return;
    const ns = S(r.spec_ref).split(/[\s,]+/).filter(Boolean).map(ref => specNode(ref, T, X)).filter(Boolean);
    if (!ns.length) return;
    QI.atoms(r.topics).forEach(t => { (seen[t] = seen[t] || []).push(ns); });
  });
  const out = {};
  Object.keys(seen).forEach(t => {
    const qn = seen[t], n = qn.length, count = {};
    qn.forEach(ns => { const up = new Set(); ns.forEach(id => path_(id, X).forEach(a => up.add(a))); up.forEach(a => { count[a] = (count[a] || 0) + 1; }); });
    const ok = Object.keys(count).filter(a => count[a] * 2 >= n).sort((a, b) => path_(b, X).length - path_(a, X).length || count[b] - count[a] || (a < b ? -1 : 1));
    const tw = twords(t), pick = ok.find(a => { const nw = twords(X.by[a].name); return tw.some(w => nw.some(x => x === w || (w.length >= 6 && x.length >= 6 && x.slice(0, 6) === w.slice(0, 6)))); });
    if (ok.length) out[t] = { pick: pick || '', keep: ok[0] }; /* the node must share a word with the topic's name (1 Dec: "Area of 2-D Shapes" fell under volume); else the name rule; where that finds nothing, the papers' node all the same (no tag lost) */
  });
  return out;
}
function topicNode(t, T, X) {
  let c = TOPIC_CACHE.get(T); if (!c) { c = { memo: {}, nodes: T.nodes.map((n, i) => ({ id: n.id, w: new Set(twords(n.name)), depth: path_(n.id, X).length, i })) }; TOPIC_CACHE.set(T, c); }
  if (c.memo[t] !== undefined) return c.memo[t];
  const tw = twords(t); if (!tw.length) return (c.memo[t] = '');
  const has = (set, w) => set.has(w) || (w.length >= 6 && [...set].some(x => x.length >= 6 && x.slice(0, 6) === w.slice(0, 6)));
  const fit = c.nodes.filter(n => tw.every(w => has(n.w, w))).sort((a, b) => (a.w.size - tw.length) - (b.w.size - tw.length) || a.depth - b.depth || a.i - b.i);
  return (c.memo[t] = fit.length ? fit[0].id : '');
}

/* A BOARD PAPER'S SPEC POINT, FROM ITS COMPONENT (29 Dec: a question with no spec_ref of its own is on the part of the board's spec its paper
   is): the paper's spec_code "<code>/<paper n>[<section letter>]" read against the board's own spec (data/spec/<board>-<code>.json). Paper n's
   section: the one the point "Paper <n>: <title>" names, else the spec's nth section (AQA geography: paper 1 is 3.1). Its part: the point
   "Section <letter>: …" under it, else its letter's child point in order (A the first: AQA RS 2A, 2B); with no letter, the section itself. */
const SPECS = {};
const specFile = id => { if (SPECS[id] === undefined) { const f = path.join(ROOT, 'data/spec', id + '.json'); SPECS[id] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; } return SPECS[id]; };
function boardRef(doc) {
  const m = /^(\w+)\/(\d)([A-Z])?/.exec(S(doc && doc.spec_code)), id = m && S(doc.exam_board || doc.company).toLowerCase() + '-' + m[1], P = id && specFile(id);
  if (!P) return '';
  const pts = P.points || [], secs = P.sections || [], paper = pts.find(x => new RegExp('^Paper ' + m[2] + ':\\s*').test(x.text)), title = paper && paper.text.replace(/^Paper \d+:\s*/, '');
  const sec = paper ? secs.find(x => x.title === title) : secs[+m[2] - 1];
  if (!sec) return '';
  if (!m[3]) return id + ':' + sec.id;
  const kids = pts.filter(x => x.parent === sec.id), pt = kids.find(x => new RegExp('^Section ' + m[3] + ':').test(x.text)) || kids[m[3].charCodeAt(0) - 'A'.charCodeAt(0)];
  return pt ? id + ':' + pt.id : '';
}
/* A SPEC PART'S NODES BY ITS NAME (29 Dec), at the paper's level, for a board part no `spec` entry places. First, the one statement whose name
   says the part's title as one study ("Section A: Period studies": "a period study …"; the one saying it first, "a period study …" before
   "… medium (period study)"; none where two say it at one place). Else the headings over that level's statements sharing most of the title's
   words (lemmatised, a 6-letter stem counts; "Living with the physical environment": "Physical geography: …" and "People and environment: …"). */
function pointNode(ref, T, lv, X, subject) {
  const i = ref.indexOf(':'), P = specFile(ref.slice(0, i)), k = ref.slice(i + 1), pt = P && ((P.points || []).find(x => x.id === k) || (P.sections || []).find(x => x.id === k));
  if (!pt) return [];
  const title = S(pt.text || pt.title).replace(/^(Section|Theme|Component) [A-Z0-9]+:\s*/, ''), say = title.toLowerCase().replace(/ies\b/g, 'y').replace(/([^s])s\b/g, '$1');
  const same = T.nodes.filter(n => n.name.toLowerCase() === title.toLowerCase()).map(n => n.id);
  if (same.length === 1) return same; // the tree's node of that very name (AQA RS 2B "Textual studies": the DfE heading "Textual studies")
  const at = T.nodes.filter(n => (n.levels || []).includes(lv) && n.name.toLowerCase().includes(say)).map(n => [n.name.toLowerCase().indexOf(say), n.id]).sort((a, b) => a[0] - b[0]);
  if (at.length) return at[1] && at[1][0] === at[0][0] ? [] : [at[0][1]];
  const heads = T.nodes.filter(n => (X.kids[n.id] || []).some(c => (X.by[c].levels || []).includes(lv)));
  /* a word that only names the subject itself ("Geographical applications": geography) says no part of it, so it never counts */
  const sub = twords(title).filter(w => !twords(subject).some(x => twMatch(w, x))).join(' ');
  const sc = heads.map(n => [shared(sub, n.name), n.id]), top = Math.max(0, ...sc.map(x => x[0]));
  if (top) return sc.filter(x => x[0] === top).map(x => x[1]);
  /* no heading shares a word: the level's opening heading, the document's own statement of the whole subject (GCSE geography's "Scope of
     study"; AQA 8035/3 "Geographical applications") */
  const open = T.nodes.find(n => !n.parent && (X.kids[n.id] || []).some(c => (X.by[c].levels || []).includes(lv)));
  return open ? [open.id] : [];
}
/* ONE QUESTION'S NODES IN ONE COUNTRY'S TREE (ids), most specific kept: a node whose descendant is also listed goes. */
function nodesOf(r, e, X, D, QT, others) {
  const T = e.T;
  if (aLevel(D[r.paper_id])) return [];
  /* A GENERATED @family SET (tools/lib/qgen.js, owner 25 Nov) is one country's sub-topic, read from its id: that node alone there, none elsewhere. */
  const QG = require('./qgen.js');
  const g = QG.nodeOfSet(r.paper_id, e); if (g) return [g];
  if ((others || []).some(o => QG.nodeOfSet(r.paper_id, o))) return [];
  const want = [];
  if ((T.set || {})[r.paper_id]) want.push(T.set[r.paper_id]);
  if ((T.ideas || {})[S(r.idea_id)]) want.push(T.ideas[S(r.idea_id)]);
  S(r.spec_ref).split(/[\s,]+/).filter(Boolean).forEach(ref => { const v = specNode(ref, T, X); if (v) want.push(v); });
  if (!S(r.spec_ref) && !want.length) { const ref = boardRef(D[r.paper_id]), v = ref && specNode(ref, T, X); (v ? [v] : ref ? pointNode(ref, T, S(D[r.paper_id].level), X, (SUBJECTS[e.subject] || {}).tax) : []).forEach(x => want.push(x)); }
  QI.atoms(r.topics).forEach(t => { const P = (TOPIC_OF.get(T) || {})[t] || {}, nm = topicNode(t, T, X), pp = P.pick && !(nm && shared(t, X.by[nm].name) > shared(t, X.by[P.pick].name)) ? P.pick : '', v = (T.topic || {})[t] || pp || nm || P.keep || (T.ideas || {})[(QT.topic || {})[t]]; if (v) want.push(v); });
  if (!want.length && T.by_words) byWords(r, T, X, D[r.paper_id]).forEach(v => want.push(v));
  const u = [...new Set(want)];
  return u.filter(id => !u.some(o => o !== id && path_(o, X).includes(id)));
}
/* A QUESTION TAGGED BY ITS WORDS (a tree with `by_words`, 30 Nov: English, whose papers name topics, not spec points): the nodes taught at
   the paper's level whose name holds a word of the question's topics or section (words of 4+ letters, a plural s off), less the words of
   the paper's own subject and any word in over half the level's nodes. The level: the paper's key stage, a GCSE paper's "GCSE <its subject's
   last word>" (English Language -> GCSE Language). */
/* A topic that is a text of the library (data/pdtexts, its title): the words of its source line (its author) and its century ("1843": 19th century) */
let LIB = null;
function libText(t) {
  if (!LIB) { LIB = {}; const dir = path.join(ROOT, 'data/pdtexts'); if (fs.existsSync(dir)) fs.readdirSync(dir).filter(f => /^TX-\d+\.json$/.test(f)).forEach(f => {
    const x = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), src = S((x.sources[0] || {}).text), y = /\((\d{4})\)/.exec(src);
    LIB[S(x.title).toLowerCase().replace(/^the /, '')] = src + (y ? ' ' + (Math.floor(+y[1] / 100) + 1) + 'th century' : ''); }); }
  return LIB[S(t).toLowerCase().replace(/^the /, '')] || '';
}
const wordsOf = t => new Set((S(t).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.replace(/(?<!s)s$/, '')));
function byWords(r, T, X, doc) {
  if (!doc) return [];
  const sub = S(doc.subject), lv = /GCSE/.test(S(doc.level) + S(doc.band_value)) ? 'GCSE ' + sub.split(' ').pop() : S(doc.key_stage) || S(doc.level);
  const at = T.nodes.filter(n => (n.levels || []).includes(lv)), lvIds = new Set(at.map(n => n.id));
  if (!at.length) return [];
  const heads = new Set(); at.forEach(n => path_(n.id, X).forEach(id => heads.add(id)));
  const cand = T.nodes.filter(n => lvIds.has(n.id) || heads.has(n.id)), nw = {}, df = {};
  cand.forEach(n => { nw[n.id] = wordsOf(n.name); nw[n.id].forEach(w => { df[w] = (df[w] || 0) + 1; }); });
  const lib = QI.atoms(r.topics).map(t => libText(t)).join(' ');
  const skip = wordsOf(sub), q = [...wordsOf(S(r.topics) + ' ' + lib + ' ' + S(r.section).replace(/^Section [A-Z]:/, ''))].filter(w => !skip.has(w) && (df[w] || 0) <= cand.length / 2);
  return q.length ? cand.filter(n => q.some(w => nw[n.id].has(w))).map(n => n.id) : [];
}

/* ONE COUNTRY'S NODES FOR A SUBJECT'S QUESTIONS: a question shown in a second set (`same_as`) is one question, it and its source wearing the
   same nodes, both sets' read together. */
function idsIn(rows, qs, e, QT, D, others) {
  const X = index(e.T), ids = new Map(), byId = {};
  if (!TOPIC_OF.has(e.T)) TOPIC_OF.set(e.T, topicsFromPapers(rows, qs, e.T, X));
  rows.forEach(r => { if (qs.has(r)) { ids.set(r, nodesOf(r, e, X, D, QT, others)); byId[r.row_id] = r; } });
  const root = r => { const seenR = new Set(); while (r && byId[S(r.same_as)] && !seenR.has(r)) { seenR.add(r); r = byId[S(r.same_as)]; } return r; };
  const groups = new Map();
  rows.forEach(r => { if (!qs.has(r) || !byId[S(r.same_as)]) return; const g = root(r); if (!groups.has(g)) groups.set(g, new Set([g])); groups.get(g).add(r); });
  groups.forEach(m => { const u = [...new Set([].concat(...[...m].map(x => ids.get(x))))], v = u.filter(id => !u.some(o => o !== id && path_(o, X).includes(id)));
    m.forEach(x => ids.set(x, v)); });
  return ids;
}

/* ONE SUBJECT'S QUESTIONS GIVEN THEIR NODES (every country's, countries in order) AND, FROM A WORKSHEET, THEIR `worksheet` NAME. Returns the counts. */
function assignOne(rows, k, es, QT, D, seen) {
  const qs = new Set(SUBJECTS[k].questions(rows));
  const t = { subject: k, questions: qs.size, tagged: 0, changed: 0, untagged: {} };
  const per = es.map(e => idsIn(rows, qs, e, QT, D, es.filter(o => o !== e)));
  rows.forEach(r => {
    if (!qs.has(r)) return;
    seen.add(r);
    const want = [...new Set([].concat(...per.map(m => m.get(r))))].join(' ');
    const ws = /^W-/.test(S(r.paper_id)) && D[r.paper_id] ? S(D[r.paper_id].name || D[r.paper_id].title) : '';
    if (want) t.tagged++;
    else { const why = aLevel(D[r.paper_id]) ? 'A-Level (outside the DfE KS1–GCSE lists)' : /^P-CBM-5AD/.test(r.paper_id) ? 'Corbettmaths 5-a-day, no topic'
      : QI.atoms(r.topics).length ? 'source topic ' + QI.atoms(r.topics).join(', ') : 'no topic, idea or spec point';
      t.untagged[why] = (t.untagged[why] || 0) + 1; }
    if (S(r[FIELD]) !== want) { t.changed++; if (want) r[FIELD] = want; else delete r[FIELD]; }
    if (S(r.worksheet) !== ws) { t.changed++; if (ws) r.worksheet = ws; else delete r.worksheet; }
  });
  t.untaggedN = t.questions - t.tagged;
  return t;
}
/* EVERY SUBJECT IN EVERY COUNTRY; no other row wears the field or `worksheet`. `E`: entries() to use instead of the files. */
function assign(rows, E) {
  E = E || entries();
  const D = docs(rows), QT = QI.table(), seen = new Set(), out = {};
  const keys = Object.keys(SUBJECTS).filter(k => ofSubject(E, k).length);
  keys.forEach(k => { out[k] = assignOne(rows, k, ofSubject(E, k), QT, D, seen); });
  let stray = 0;
  rows.forEach(r => { if (seen.has(r)) return; if (r[FIELD] != null) { delete r[FIELD]; stray++; } if (r.worksheet != null) { delete r.worksheet; stray++; } });
  out.changed = keys.reduce((a, k) => a + out[k].changed, stray);
  return out;
}

/* A SUBJECT'S TREES AS FIND READS THEM (taxonomy.json <Subject>.dfe): id -> [name, parent], every country's, countries in order. */
function forFind(k, E) { const o = {}; ofSubject(E, k || 'maths').forEach(e => e.T.nodes.forEach(n => { o[n.id] = [n.name, n.parent]; })); return o; }

/* A STATEMENT AS THE GOVERNMENT PDF LEFT IT, CLEANED ONCE (owner, 21 Dec: an info card showed bullet boxes and "x + bx + c"): a private-use
   bullet glyph (js/shared-lost.js LOST_GLYPH_) between items is a list break ("; "); a statement whose maths the reading lost (a glyph left
   inside it, a power or root dropped: "x + bx + c", "ax bx c++", "= 2 3)") is not sure, and is never shown as if it were. { text, sure } */
const LOST_MATHS = [/[\ue000-\uf8ff]/, /\b([a-z]) \+ [a-z]\1 \+ [a-z]\b/, /[a-z]\+\+/, /\b[a-z]{2} [a-z]{2} [a-z]\b(?=[^a-z]|$)/, /= \d+ \d+\)/, /\b\d+ = \d+×\d+ = \d+ × \d+ = \d+ \d+\b/, /\b[a-z] \+ [a-z] = [a-z]\b/, /\b(?:opposite|adjacent) (?:hypotenuse|adjacent)\b/, /\b([a-z]) in place of \1 × \1\b/];
function cleanStatement(t) {
  const text = String(t == null ? '' : t).replace(/\s*[\ue000-\uf8ff](?=\s*[a-z])\s*/gi, (m, i) => i === 0 ? '' : '; ').replace(/;\s*;/g, ';').replace(/:\s*;\s*/g, ': ').replace(/\s+/g, ' ').trim();
  return { text, sure: !LOST_MATHS.some(re => re.test(text)) };
}
module.exports = { cleanStatement, topicNode, topicsFromPapers, idsIn, DIR, HEADINGS, headings, FIELD, SUBJECTS, entries, ofSubject, table, index, path: path_, levelsOf, levelsList, LEVELS, nodesOf, specNode, assign, forFind, aLevel, docs, stmt, codeRe };
