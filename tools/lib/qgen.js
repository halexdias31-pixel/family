/* @family. — tools/lib/qgen.js GENERATED MATHS QUESTIONS (owner queue item 6; owner 25 Nov: first-class @family questions). One format,
   data/settings/qgen.json: a template is a country-neutral skill (its `id`), whole-number ranges and conditions, a question pattern and an
   answer key the site's one marker reads (js/find-marking.js markAnswer_). Each country file (data/curriculum/<country>/<subject>.json,
   tools/lib/curriculum.js) maps its sub-topics to skills (`templates`); a template bound to a node is what makes questions. THE VERSION IS A
   FINGERPRINT, never written by hand: 8 hex of the bound template's canonical JSON with its node's record, so the questions are a pure function
   of the two — edit either and they change, revert and they come back exactly. A seed picks the numbers; the numbers make the id
   gen:<node>:<template>.<version>:<n1>,<n2>,... and the id alone makes the question again. emit() is the fixed set (seeds 1.. until SET_SIZE
   different questions per template) written as ordinary rows of data/questions.json by tools/gen-questions.js, one @family question set per
   country sub-topic (`gen` in the country file: set and row id prefixes; the UK's are the first ones, so its ids never changed). Checked by
   tools/one-gen.js and tools/one-curriculum.js. */
'use strict';
const crypto = require('crypto');
const fs = require('fs'), path = require('path');
const SD = require('./site-data.js');
const ROOT = path.join(__dirname, '..', '..');
const DR = require('./qgen-draw.js');
const PU = require('./premise-uses.js');
const PREM = (require('./one-settings.js').values().premises || { premises: [] }).premises;

const TABLE = 'data/settings/settings.json#qgen';
/* THE TEMPLATES SERVED (27 Nov; Mark 2, 40: the made ones found by name, no hand list): qgen.json's hand ones, less those any made
   data/settings/qgen-*.json `retired` (a derived template asks the same thing: least dynamic wins), each slot's range laid over by any made
   file's `ranges` (tools/qgen-ranges.js: read from the papers of the topics it teaches), then every made file's `templates` (tools/spec-formulas.js
   from the government documents' equations, tools/english-words.js from Appendix 1, tools/spec-facts.js from the facts tables). */
const QS = require('./qgen-store.js'), MADE = () => QS.made();
function table() {
  const T = QS.read('table'), M = MADE(), gone = Object.assign({}, ...M.map(m => m.retired || {})), RG = Object.assign({}, ...M.map(m => m.ranges || {}));
  const ranged = t => RG[t.id] ? Object.assign({}, t, { vars: Object.assign({}, t.vars, Object.fromEntries(Object.entries(RG[t.id]).filter(([k]) => t.vars && t.vars[k]))) }) : t;
  return { about: T.about, templates: T.templates.filter(t => !(t.id in gone)).map(ranged).concat(...M.map(m => m.templates || [])) };
}
const SET_SIZE = 10, COMPANY = '@family';

/* THE HELPERS an expression may call. */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const HELP = {
  gcd, lcm: (a, b) => Math.abs(a * b) / gcd(a, b),
  sgn: n => (n < 0 ? '- ' + -n : '+ ' + n),            /* the sign and size of a term after the first: + 3, - 3 */
  co: n => (n === 1 ? '' : n === -1 ? '-' : String(n)), /* a coefficient: 1x is x */
  fix: n => String(+n.toFixed(10)),
  sqrt: Math.sqrt, abs: Math.abs,
  pow: (a, b) => Math.pow(a, b),
  nth: (i, ...xs) => xs[i],                           /* the i-th of its arguments: a facts table's row (tools/spec-facts.js) */                       /* a power, for an equation rearranged (tools/spec-formulas.js) */
  tight: s => String(s).replace(/ /g, ''),
  /* WORDS (English, tools/english-words.js): pick(i, 'a|b|c') is the i-th of a template's own list; gap(w) is w with its vowels after the
     first letter shown as _ (a word with none, its y) */
  pick: (i, list) => String(list).split('|')[i],
  alts: s => String(s).split('/').join(' | '),            /* a term's forms (compound/compounding) as a key's accepted answers */
  /* a word with no vowel or y after its first letter (off, buzz) has its last letter shown as _, so the gap is never the word itself */
  gap: w => { const g = w[0] + w.slice(1).replace(/[aeiou]/g, '_'); if (g !== w) return g; const y = w[0] + w.slice(1).replace(/y/g, '_'); return y !== w ? y : w.slice(0, -1) + '_'; },
  unquote: s => String(s).replace(/['\u2019]/g, ''),     /* a word with its apostrophe left out (don't as dont) */
  /* right-angled trigonometry in degrees, as a GCSE question gives them; rd(n, d) is n to d decimal places as written (2 to 1 d.p. is 2.0) */
  sin: d => Math.sin(d * Math.PI / 180), cos: d => Math.cos(d * Math.PI / 180), tan: d => Math.tan(d * Math.PI / 180),
  asin: r => Math.asin(r) * 180 / Math.PI, acos: r => Math.acos(r) * 180 / Math.PI, atan: r => Math.atan(r) * 180 / Math.PI,
  rd: (n, d) => { const k = 10 ** d; return (Math.round((n + Number.EPSILON * Math.abs(n)) * k) / k).toFixed(d); },
  /* POINTS ON A DRAWING GRID (tools/lib/qgen-draw.js `draw`), [x, y] in squares, y up. gp: from the centre (cx, cy), u along an axis and v across it,
     the axis by `o` (0 up, 1 right, 2 and 3 the diagonals), so one shape is drawn in four orientations on grid points; off: d from a point at a
     heading (degrees, anticlockwise from the x axis); dir: the heading from A to B; mid: halfway; seg: two points as x1, y1, x2, y2. */
  gp: (o, cx, cy, u, v) => { const a = [[0, 1], [1, 0], [1, 1], [1, -1]][o], n = [[1, 0], [0, -1], [1, -1], [-1, -1]][o]; return [cx + u * a[0] + v * n[0], cy + u * a[1] + v * n[1]]; },
  off: (P, d, deg) => [P[0] + d * Math.cos(deg * Math.PI / 180), P[1] + d * Math.sin(deg * Math.PI / 180)],
  dir: (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI,
  mid: (A, B) => [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
  seg: (A, B) => [A[0], A[1], B[0], B[1]],
  plain(m, e) { /* the integer m times 10^e written out in full, no float error */
    const neg = m < 0, d = String(Math.abs(m));
    let s;
    if (e >= 0) s = d + '0'.repeat(e);
    else { const p = d.length + e; s = p > 0 ? d.slice(0, p) + '.' + d.slice(p) : '0.' + '0'.repeat(-p) + d; s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); }
    return (neg ? '-' : '') + s;
  },
};

/* AN EXPRESSION, only names, numbers, quoted words and arithmetic: anything else is refused, never run. */
const SAFE = /^(?:\s|\d+(?:\.\d+)?|[A-Za-z_]\w*|'[^'\\]*'|[-+*/%()?:<>=!&|,])*$/;
/* each expression checked and compiled once (the same few hundred are run hundreds of thousands of times a build) */
const SAFE_OK = new Map(), COMPILED = new Map(), HELP_V = Object.values(HELP);
function evaluate(src, env) {
  const own = Object.keys(env).filter(k => !(k in HELP)), key = src + '\u0000' + own.join(',');
  let fn = COMPILED.get(key);
  if (!fn) {
    let words = SAFE_OK.get(src);
    if (!words) { if (!SAFE.test(src)) throw new Error('expression "' + src + '" has a character outside the allowed set');
      words = src.replace(/'[^']*'/g, '').match(/[A-Za-z_]\w*/g) || []; SAFE_OK.set(src, words); }
    /* every name it uses is a value it is given (the same names give the same answer to this, so it is asked once per names) */
    words.forEach(n => { if (!(n in env) && !(n in HELP)) throw new Error('expression "' + src + '": no value "' + n + '"'); });
    fn = Function(...Object.keys(HELP), ...own, '"use strict"; return (' + src + ');'); COMPILED.set(key, fn);
  }
  return fn(...HELP_V, ...own.map(n => env[n]));
}
/* THE ONE FORMATTER every generated word goes through (owner, 30 Nov: what the student sees, right at the source): each slot's value as
   written, a term's coefficient of 1 left unwritten (1x is x, - 1y is - y), and a slot that cannot be filled refuses the template here, never
   reaching a student as {x}, undefined or NaN. */
/* a unit letter (1p coin, 1m long, 1g of salt, in 1s) keeps its 1: only a term over a number (1p/5) is p/5 (gen-mark: "a p coin"; gen-solve 25 Dec: "go up in s", change "p") */
const TERM_ONE = /(^|[\s(=+\-−])1([a-z])(?![a-z\d(])(?<![pmgslh])|(^|[\s(=+\-−])1([pmgslh])(?=\s*\/)/g;
const fill = (pat, env) => {
  const out = String(pat).replace(/\{([^{}]+)\}/g, (m, e) => { const v = evaluate(e, env);
    if (v === undefined || v === null || (typeof v === 'number' && !isFinite(v))) throw new Error('qgen: the slot {' + e + '} has no value (' + v + ')');
    return String(v); });
  if (/\{[^{}]*\}|\bundefined\b|\bNaN\b|\[object /.test(out.replace(/\{x\s*:|= \{/g, ''))) throw new Error('qgen: a slot stayed unfilled in "' + out.slice(0, 80) + '"');
  return out.replace(TERM_ONE, (m, a, b, c, d) => (a != null ? a + b : c + d));
};

/* A FILLED TEXT'S DECIMALS IN A LANGUAGE'S OWN MARK (Intl.NumberFormat): 3.5 is 3,5 where the language writes a comma. because: world:cldr */
const inLangNums = (lang, s) => { const mark = new Intl.NumberFormat(lang).formatToParts(1.5).find(p => p.type === 'decimal').value; return mark === '.' ? s : s.replace(/(\d)\.(\d)/g, '$1' + mark + '$2'); };
/* THE SEEDED DRAW: the same template and seed always give the same numbers. */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const varNames = t => Object.keys(t.vars || {});
/* whole numbers drawn; a fixed value (a derived science reading, 0.89 dm³) may be a decimal */
const inRange = (t, k, n) => { const [lo, hi, ...not] = t.vars[k]; return (Number.isInteger(n) || lo === hi) && n >= lo && n <= hi && !not.includes(n); };
const meets = (t, env) => (t.where || []).every(w => evaluate(w, env));
/* THE FINGERPRINT: keys sorted at every depth, so the same content is the same text whatever order it was written in. */
const canon = x => Array.isArray(x) ? '[' + x.map(canon).join(',') + ']'
  : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}' : JSON.stringify(x);
/* A TEMPLATE BOUND TO ONE COUNTRY'S NODE: the template, its node under the country's key (`gen.key`: the UK's is `dfe`, so its fingerprints and
   ids are the ones it always had), and `_node`, `_key`, `_cc`, `_sub` (outside the fingerprint, kept through a JSON copy). */
const CU = () => require('./curriculum.js');
/* A KEY STAGE'S ROW (KS1–KS3: its own key stage, band and level), derived from its name; `gen.rows` may say otherwise */
const ksRows = L => [].concat(L || []).filter(l => /^KS[1-3]$/.test(l)).reduce((o, l) => { o[l] = { key_stage: l, band_type: 'stage', band_value: l, level: l }; return o; }, {});
function cfg(e) {
  /* a web's country view (tools/lib/maths-derive.js `view.uk`): its stages, never on the web's own ideas */
  const V = (e && e.T && e.T.view && e.T.view.uk) || null, g = (e && e.T && e.T.gen) || {}, CC = String(e.country).toUpperCase();
  return { set_prefix: g.set_prefix || SET_PREFIX + CC + '-', row_prefix: g.row_prefix || 'Q-GEN-' + CC + '-', strip: g.strip != null ? g.strip : stem(e.T),
    key: g.key || 'node', levels: [].concat((V && V.level) || [], g.level || []), tiers: g.tiers || {}, rows: Object.assign(ksRows(g.level), (V && V.rows) || {}, g.rows || {}), view: V, subject: g.subject || '', largest: g.largest || {},
    row: Object.assign({ key_stage: 'KS4', band_type: 'stage', band_value: 'GCSE', level: 'GCSE', tier: require('./one-settings.js').tierByLetter('GCSE').F }, g.row || {}) };
}
/* THE DOTTED STEM every node id of a tree shares ("xx.ma." for xx.ma, xx.ma.num, ...), cut from its set ids. */
function stem(T) {
  const ids = ((T && T.nodes) || []).map(n => n.id.split('.'));
  if (!ids.length) return '';
  let k = 0; while (ids.every(p => p.length > k && p[k] === ids[0][k])) k++;
  return k ? ids[0].slice(0, k).join('.') + '.' : '';
}
function bind(t, node, e) {
  const c = cfg(e), b = Object.assign({}, t);
  b[c.key] = node; b._node = node; b._key = c.key; b._cc = e.country; b._sub = e.subject;
  /* THE LEVEL'S LARGEST NUMBER (owner, 30 Nov: a question's numbers come from its level, one fact a level, `gen.largest`, the national
     curriculum's own wording): the first level the node is taught at; none (KS3, GCSE) is unbounded. Not part of the version: ids stay. */
  const n = (e.T.nodes || []).find(x => x.id === node), l = c.levels.find(x => lvOf(n, c).includes(x));
  Object.defineProperty(b, '_largest', { value: l && c.largest[l] ? +c.largest[l] : Infinity });
  return b;
}
const liveTable = t => { const e = CU().entries().find(x => x.country === t._cc && x.subject === (t._sub || 'maths')); return e ? e.T : { nodes: [] }; };
const nodeOf = (t, D) => ((D || liveTable(t)).nodes || []).find(n => n.id === t._node) || null;
const NODE_LABELS = ['level_word', 'ladder_born']; /* a node's shown words, added after its ids were born; a new label joins here, never the version */
function version(t, D) {
  if (t._v && t._D === (D || null)) return t._v;
  const own = {}; Object.keys(t).filter(k => k[0] !== '_' && k !== 'words').forEach(k => { own[k] = t[k]; }); /* its words in other languages are a view, never a new question (owner, 22 Dec) */
  /* AN ID NEVER HANGS ON A LABEL (owner, 26 Dec: a learner's history is kept for life; renaming a ladder's shown words made new ids and left
     answers behind): a node's display-only words (NODE_LABELS) are no part of its questions' version. tools/checks/id-stable.js */
  const nd = nodeOf(t, D), node = nd && Object.assign(Object.fromEntries(Object.entries(nd).filter(([k]) => NODE_LABELS.indexOf(k) === -1)), nd.ladder_born != null ? { level_word: nd.ladder_born } : {}); /* a ladder's name as born stands in its old place */
  const v = crypto.createHash('sha1').update(canon(own) + '\n' + canon(node)).digest('hex').slice(0, 8);
  Object.defineProperty(t, '_v', { value: v, configurable: true, writable: true });
  Object.defineProperty(t, '_D', { value: D || null, configurable: true, writable: true });
  return v;
}
const tplId = (t, D) => t.id + '.' + version(t, D);

/* ONE QUESTION FROM ITS NUMBERS (a bound template): { id, node, template, text, key, typed, wrong, answer_type, marks, nums }. */
function make(t, nums, D) {
  const env = {};
  varNames(t).forEach((k, i) => { env[k] = nums[i]; });
  /* A TEMPLATE THAT NAMES ITS STATEMENT (`stmt`, 30 Nov: English unmarked tasks): `stmt` the node's words as the document prints them, `ks`
     its first level's stage (KS1 1, KS2 2, KS3 3, KS4 and GCSE 4); both in the version already, through the node */
  if (t.stmt) { const n = nodeOf(t, D) || {}, l = String((n.levels || [])[0] || ''); env.stmt = String(n.name || ''); env.ks = /^KS([1-3])/.test(l) ? +l[2] : 4; }
  Object.keys(t.let || {}).forEach(k => { env[k] = evaluate(t.let[k], env); });
  const q = {
    id: 'gen:' + t._node + ':' + tplId(t, D) + ':' + nums.join(','), node: t._node, template: tplId(t, D), version: version(t, D), nums: nums.slice(),
    text: fill(t.text, env), key: fill(t.key, env), typed: (t.typed || []).map(p => fill(p, env)), wrong: t.wrong == null ? null : fill(t.wrong, env),
    say: t.say ? fill(t.say, env) : null, answer_type: t.answer_type, marks: t.marks, env, diagram: DR.ofTemplate(t, env, evaluate, fill),
  };
  /* THE SAME QUESTION IN EACH LANGUAGE (owner, 22 Dec: any country, any language): the template's `words.<lang>.text`, filled from the same
     numbers, each decimal written with that language's own mark (Intl: 3,5 in pt-BR); the maths, the key and the marking are one. because: persons+world:cldr */
  q.words = Object.fromEntries(Object.entries(t.words || {}).map(([l, w]) => [l, Object.assign({ text: inLangNums(l, fill(w.text, env)) }, w.say ? { say: inLangNums(l, fill(w.say, env)) } : {})]));
  /* A DRAWN ANSWER (`draw`, tools/lib/qgen-draw.js): its grid is the diagram, its key the one drawing form (`draw_answer`), its near miss kept for the check */
  if (t.draw) { const g = DR.ofDraw(t.draw, env, evaluate); q.diagram = { kind: 'grid', svg: g.svg }; q.draw = g.key; q.miss = g.miss; }
  return q;
}
/* ONE QUESTION FROM A SEED: numbers drawn until the conditions hold (a template that cannot meet them in 5000 draws is broken). */
const OVER_LEVEL = new Set();
function generate(t, seed, D) {
  const r = rng(hash(tplId(t, D)) ^ seed);
  let over = null;
  for (let i = 0; i < 5000; i++) {
    const nums = varNames(t).map(k => { const [lo, hi] = t.vars[k]; return lo + Math.floor(r() * (hi - lo + 1)); });
    if (!nums.every((n, j) => inRange(t, varNames(t)[j], n))) continue;
    const env = {}; varNames(t).forEach((k, j) => { env[k] = nums[j]; });
    if (!meets(t, env)) continue;
    const q = make(t, nums, D);
    /* every number the question shows or answers (its words and its key), within its level's largest */
    if (t._largest !== Infinity && (numbersIn((String(q.text) + ' ' + String(q.key)).replace(/(\d),(?=\d{3})/g, '$1'))).some(v => +v > t._largest)) { over = over || q; continue; }
    return q;
  }
  /* A TEMPLATE THAT CANNOT FIT ITS LEVEL at all is bound to the wrong level: its own numbers, and named (OVER_LEVEL). */
  if (over) { OVER_LEVEL.add(t.id + ' @ ' + t._node); return over; }
  throw new Error('template ' + tplId(t, D) + ' found no numbers meeting its conditions');
}

/* EVERY TEMPLATE EVERY COUNTRY MAPS, BOUND: [{ b, e, t, node }], countries in order, nodes A–Z, a node's skills in its list's order. A skill id
   no template has is `t: null` (tools/one-curriculum.js reports it). `E`: curriculum entries (default every live country file). */
function bindings(T, E) {
  T = T || table(); E = E || CU().entries();
  const out = [];
  E.forEach(e => Object.keys((e.T && e.T.templates) || {}).sort().forEach(node => [].concat(e.T.templates[node]).forEach(id => {
    const t = T.templates.find(x => x.id === id) || null;
    out.push({ e, node, t, b: t ? bind(t, node, e) : null });
  })));
  return out;
}
/* THE QUESTION AN ID NAMES, or null if no template of that version makes it. */
function fromId(id, T, E) {
  const m = /^gen:([^:]+):([^:]+)\.([0-9a-f]{8}):(-?\d+(?:,-?\d+)*)$/.exec(String(id));
  if (!m) return null;
  const x = bindings(T, E).find(y => y.b && y.node === m[1] && y.t.id === m[2] && version(y.b, y.e.T) === m[3]);
  if (!x) return null;
  const t = x.b, nums = m[4].split(',').map(Number);
  if (nums.length !== varNames(t).length || !nums.every((n, j) => inRange(t, varNames(t)[j], n))) return null;
  const env = {}; varNames(t).forEach((k, j) => { env[k] = nums[j]; });
  return meets(t, env) ? make(t, nums, x.e.T) : null;
}

/* ---------- THE ROWS (owner, 25 Nov): one @family question set per country sub-topic, never mixed into a past paper ---------- */
const SET_PREFIX = 'P-FAM-GEN-';
/* A SET'S SHORT NAME (owner, 5 Dec, Mark 2 step 23): the learning web's name for its node (concepts.json: the concept whose `statements` hold
   the node, else one of its parts; the most particular concept, then the shortest label), never the curriculum's sentence; none found keeps
   the node's own words. because: should.word+persons (a person finds one by what it shares; a short proper name) */
let CONCEPT_OF = null;
const SHORT_NAME = 5; /* words: a name, not a sentence */
const conceptOfNode = (node, e) => {
  if (!CONCEPT_OF) { CONCEPT_OF = new Map(); ((SD.json('data/concepts.json') || {}).concepts || []).forEach(c => (c.statements || []).forEach(st => { if (!CONCEPT_OF.has(st)) CONCEPT_OF.set(st, []); CONCEPT_OF.get(st).push(c); })); }
  const short = c => String(c.label || '').trim().split(/\s+/).length <= SHORT_NAME;
  const best = cs => cs.filter(short).sort((a, b) => a.statements.length - b.statements.length || String(a.label).length - String(b.label).length)[0];
  /* the node itself, else its parts; never a node above it (its name would say more than the set holds: all shown is true). */
  const k = (e.country || 'uk') + ':' + node, own = best(CONCEPT_OF.get(k) || []);
  return own || best([...CONCEPT_OF.keys()].filter(st => st.startsWith(k + '.')).flatMap(st => CONCEPT_OF.get(st))) || null;
};
const conceptName = (node, e) => (conceptOfNode(node, e) || {}).label || null;
/* A SET'S TOPIC PATH (owner, 22 Dec: topics nest as the learning web nests): the names of the headings its node rests in, general to
   specific, each a short name (never a statement), the subject itself left out; as deep as the web's own structure goes. */
const TOPIC_COLS = ['topic', 'sub_topic', 'topic_part', 'topic_detail', 'topic_point'];
const topicPath = (node, e, subject) => { const out = [];
  for (let n = nodeOf({ _node: node }, e.T), p = n && n.parent ? nodeOf({ _node: n.parent }, e.T) : null; p; p = p.parent ? nodeOf({ _node: p.parent }, e.T) : null)
    if (p.name && !CLEAN.isStatement(p.name) && String(p.name) !== String(subject)) out.unshift(String(p.name));
  return out.slice(0, TOPIC_COLS.length); };
/* A STATEMENT IS ITS OBJECTIVE, NEVER ITS NAME (owner, 12 Dec; tools/lib/clean.js statement): with no concept's name, a node whose own words are
   a curriculum sentence names its set by the nearest node above it that has a short name, and keeps the sentence whole as the set's `objective`. */
const CLEAN = require('./clean.js');
function setName(node, n, e) {
  const name = conceptName(node, e); if (name) return { name, objective: n && CLEAN.isStatement(n.name) ? String(n.name) : '' };
  const own = n ? String(n.name) : String(node); if (!CLEAN.isStatement(own)) return { name: own, objective: '' };
  for (let p = n && n.parent ? nodeOf({ _node: n.parent }, e.T) : null; p; p = p.parent ? nodeOf({ _node: p.parent }, e.T) : null)
    if (p.name && !CLEAN.isStatement(p.name) ) return { name: String(p.name), objective: own };
  return { name: '', objective: own };
}
const setOf = (node, e) => { const c = cfg(e), s = String(node); return c.set_prefix + (s.startsWith(c.strip) ? s.slice(c.strip.length) : s).replace(/\./g, '-'); };
/* THE NODE A GENERATED SET IS FOR in one country's tree, read back from its id (null: not that country's generated set). */
const SET_IDS = new WeakMap();
function nodeOfSet(pid, e) {
  if (!String(pid || '').startsWith(SET_PREFIX) || !e || !e.T) return null;
  /* one map per country tree (a find per row was 78k x nodes: spec-tree never finished) */
  const m = SET_IDS.get(e.T) || SET_IDS.set(e.T, new Map(e.T.nodes.map(x => [setOf(x.id, e), x.id]))).get(e.T);
  return m.get(pid) || null;
}
/* THE COUNTRY AND NODE A GENERATED SET IS FOR, in every country file: { e, node } or null. */
function setNode(pid, E) {
  if (!String(pid || '').startsWith(SET_PREFIX)) return null;
  for (const e of E || CU().entries()) { const node = nodeOfSet(pid, e); if (node) return { e, node }; }
  return null;
}
const rowId = (q, e) => cfg(e).row_prefix + q.template.replace('.', '-') + '-' + q.nums.map(n => (n < 0 ? 'm' + -n : String(n))).join('-');
/* A GENERATED QUESTION'S ID IS ITS WORDS' FACTS (coordinator for owner, 30 Nov: a question whose wording changes is a new question): its
   template's id and version and its numbers, so a child's answer never sits under different words. A question no longer made keeps its id,
   inactive, its last words kept (tools/gen-questions.js), so a saved answer still shows what the child answered. */
const esc = require('./gen.js').escText;
const html = s => esc(s).replace(/\^(-?\d+|\?|[a-z]\b|\(([^()]*)\))/g, (m, p, g) => '<sup>' + (g != null ? g : p) + '</sup>');   /* a number, a letter or a bracket raised (r^(n − 1): n − 1 raised) */

/* THE FIXED SET OF ONE BOUND TEMPLATE: seeds 1, 2, ... until SET_SIZE different questions (two seeds may draw the same numbers). */
/* KEPT FOR ONE emit OR ladders CALL ONLY (CI's six minutes: homed and rungs made each template's set again, ~40% of an emit): within the call
   nothing changes a template, so its set is the same; between calls nothing is kept, so a template changed after (a check's plant) is made afresh */
let FIXED_KEEP_ = null;
const keptFixed_ = f => function (...a) { if (FIXED_KEEP_) return f.apply(this, a); FIXED_KEEP_ = new Map(); try { return f.apply(this, a); } finally { FIXED_KEEP_ = null; } };
function fixed(t, D) {
  if (FIXED_KEEP_) { let m = FIXED_KEEP_.get(t); if (!m) FIXED_KEEP_.set(t, (m = new Map())); if (!m.has(D)) m.set(D, fixed0_(t, D)); return m.get(D).slice(); }
  return fixed0_(t, D);
}
function fixed0_(t, D) {
  const out = [], seen = new Set();
  for (let s = 1; out.length < SET_SIZE && s <= SET_SIZE * 20; s++) { const q = generate(t, s, D); if (!seen.has(q.id)) { seen.add(q.id); out.push(q); } }
  return out;
}
/* A TOPIC'S LADDER (owner, 22 Dec: "a topic's set is a ladder: every kind of question the topic has, simplest to hardest, then more practice"):
   its kinds (the distinct templates its node is bound to, [{ b, d }] with d the premise depth) in order, derived, never written: the kind worth
   fewer marks first (an exam's own measure of how much a question asks), then the one standing on fewer premises (tools/lib/premise-uses.js
   depth: what it rests on), then the one with fewer worked steps (its `let` values), the country file's order between equals. */
const steps = t => Object.keys(t.let || {}).length;
const ladder = L => L.map((x, i) => Object.assign({ i }, x)).sort((a, b) => (+a.b.marks || 0) - (+b.b.marks || 0) || a.d - b.d || steps(a.b) - steps(b.b) || a.i - b.i).map(x => x.b);
/* A LADDER'S SET: one question of each kind in ladder order, then round again with each kind's next numbers, so the question number walks the
   ladder and a set is never ten of one kind unless its topic has one kind (tools/checks/ladder.js). [{ t, q }] */
function rungs(list, D, shown) {
  const said = q => String(q.text).replace(/\s+/g, ' ').trim(); /* the words as shown: one already shown under the set's name is left out first, so the rungs stay in step */
  const sets = list.map(t => fixed(t, D).filter(q => !(shown && shown.has(said(q))))), out = [], most = Math.max(0, ...sets.map(x => x.length));
  for (let j = 0; j < most; j++) list.forEach((t, k) => { if (sets[k][j]) out.push({ t, q: sets[k][j] }); });
  return out;
}
/* EVERY NODE'S LADDER: [{ e, node, kinds: [bound template] }] in emit's order (tools/checks/ladder.js, the report of how many topics have one). */
const ladders = keptFixed_(function ladders(T, E) {
  const groups = [], at = new Map();
  bindings(T || table(), E || CU().entries()).filter(x => x.b).forEach(x => { const k = x.e.file + '|' + x.node;
    if (!at.has(k)) { at.set(k, { e: x.e, node: x.node, list: [] }); groups.push(at.get(k)); } at.get(k).list.push({ b: x.b, d: PU.depth(x.t, PREM) }); });
  return homed(groups).map(g => ({ e: g.e, node: g.node, kinds: ladder(g.list) })); /* its own kinds only (homed) */
});
/* EVERY GENERATED QUESTION AS DATA: { rows (per country, per node: its set row, then its questions in skill order), words: {row_id: words} }.
   A set's idea: the one its country file's `ideas` (or `gen_ideas`) gives its node (ideaOfNode), or none. */
/* A QUESTION'S WORDS, NUMBERS ASIDE: two questions of one template that differ only in their numbers say the same. */
const sansNumbers = s => String(s).replace(/-?\d+(\.\d+)?/g, '#');
function homed(groups) {
  /* A SET HOLDS ONLY ITS OWN NODE'S TEMPLATES (owner, 22 Dec: "Similar shapes" held Pythagoras from question 21): a template bound to several
     nodes, making the same questions there, has one home in each key stage, the most particular of them (the node binding the fewest templates, then the first); a node left
     with none makes no set. tools/checks/gen-sets-own.js */
  const R0 = g => rowOf(nodeOf({ _node: g.node }, g.e.T), cfg(g.e)).key_stage, homeOf = new Map(), said0 = new Map();
  /* the same questions are the same template's, whatever node binds it: its first question's words, numbers aside (a fact template says its own node's words) */
  const same = (g, x) => { if (!said0.has(x.b)) said0.set(x.b, sansNumbers(String((fixed(x.b, g.e.T)[0] || {}).text || ''))); return g.e.file + '|' + R0(g) + '|' + x.b.id + '|' + said0.get(x.b); };
  groups.forEach((g, i) => g.list.forEach(x => { const k = same(g, x), h = homeOf.get(k);
    if (!h || g.list.length < h.n) homeOf.set(k, { i, n: g.list.length }); }));
  return groups.map((g, i) => ({ e: g.e, node: g.node, list: g.list.filter(x => homeOf.get(same(g, x)).i === i) })).filter(g => g.list.length);
}
function emit(T, E, rows0) {
  T = T || table(); E = E || CU().entries();
  const rows = [], words = {}, wrongs = {}, figs = {}, groups = [], at = new Map();   /* figs: each figure's kind and own numbers (tools/checks/gen-all.js) */   /* wrongs: each question's planted wrong answer (tools/checks/gen-all.js) */
  bindings(T, E).filter(x => x.b).forEach(x => {
    const k = x.e.file + '|' + x.node;
    if (!at.has(k)) { at.set(k, { e: x.e, node: x.node, list: [] }); groups.push(at.get(k)); }
    at.get(k).list.push({ b: x.b, d: PU.depth(x.t, PREM) });
  });
  const ideas = new Map();
  /* ONE LIST, ONE COUNT (owner, 14 Dec: Geometry – position and direction showed eight cards numbered 1, eight numbered 2, and the same question
     twice): sets that share a name are one list on the site, so their questions are numbered on through the list, and a question whose words
     a set of that name has already shown is not made again. tools/checks/list-unique.js */
  const count = new Map(), shown = new Map();
  const parts = homed(groups);
  parts.forEach(({ e, node, list: L }) => {
    const list = ladder(L);
    const c = cfg(e), D = e.T, pid = setOf(node, e), n = nodeOf({ _node: node }, D);
    if (!ideas.has(e)) ideas.set(e, ideaOfNode(D));
    const idea = ideas.get(e);
    const R = rowOf(n, c);
    const said = setName(node, n, e), subject = subjectOf(node, e, c);
    /* NO TIER (owner, 22 Dec): Higher and Foundation are a UK curriculum view, never a property of @family content. ITS LEVEL is derived from
       the web: the depth above the premises of its deepest template (tools/lib/premise-uses.js depth, the longest chain of rests-on), "Level N". */
    const depth = Math.max(...L.map(x => x.d)), topics = topicPath(node, e, subject), web = {};
    /* a derived web's idea says its own steps from the premise (tools/lib/maths-derive.js), the one measure of its level */
    if (n && n.steps) web.web_level = (n.level_word || 'Level') + ' ' + n.steps;   /* a web may name its own ladder (tools/lib/english-derive.js: Reading level) */ else if (isFinite(depth)) web.web_level = 'Level ' + depth;
    topics.forEach((t, i) => { web[TOPIC_COLS[i]] = t; });
    rows.push(Object.assign({ row_id: 'D-' + pid, paper_id: pid, kind: 'document', name: said.name, subject, key_stage: R.key_stage,
      band_type: R.band_type, band_value: R.band_value, level: R.level, company: COMPANY, document_type: 'Question set',
      trackable: 'True', printable: 'False', active: 'True' }, web, said.objective ? { objective: said.objective } : {}));
    const seen = shown.get(said.name) || shown.set(said.name, new Set()).get(said.name);
    rungs(list, D, seen).forEach(({ t, q }) => {
      const said1 = String(q.text).replace(/\s+/g, ' ').trim(); if (seen.has(said1)) return; seen.add(said1); /* the words as shown */
      count.set(said.name, (count.get(said.name) || 0) + 1);
      const id = rowId(q, e), r = { row_id: id, paper_id: pid, question: String(count.get(said.name)), kind: 'question', marks: String(t.marks), answer_type: t.answer_type,
        active: 'True', lib_has: t.scheme ? 'html answer scheme_points' : q.draw ? 'html diagram answer draw_answer' : q.diagram ? 'html diagram answer accept' : 'html answer accept', function_verified: 'True', lib_pending: 'True' };
      if (q.diagram) r.figure = q.diagram.kind;
      if (D.gen && D.gen.lang) r.language = D.gen.lang;   /* the language its words are in (a reading web's: Read aloud and Speakable say and hear it) */
      if (idea[node]) r.idea_id = idea[node];
      r[CU().FIELD] = node;
      Object.assign(r, web); /* its set's level and topic path, on the question itself (the Finder asks them of questions) */
      rows.push(r);
      /* A DIAGRAM (tools/lib/qgen-draw.js) is the words' `diagram`, placed before them by `<!--fig-->`, as every question figure is. */
      const para = (text, say) => (q.diagram ? '<!--fig-->' : '') + (say ? '<p data-say="' + require('./gen.js').escAttr(say) + '">' : '<p>') + html(text) + '</p>';
      /* each other language's words beside the English (`words_lang`, js/learn.js shows the person's): the same figure, its own sentence */
      const langs = Object.keys(q.words || {});
      if (q.wrong != null) wrongs[id] = String(q.wrong);
      if (q.diagram && q.diagram.size) figs[id] = { kind: q.diagram.kind, size: q.diagram.size, svg: q.diagram.svg };
      words[id] = Object.assign({ html: para(q.text, q.say) }, langs.length ? { words_lang: JSON.stringify(Object.fromEntries(langs.map(l => [l, { html: para(q.words[l].text, q.words[l].say) }]))) } : {}, q.diagram ? { diagram: q.diagram.svg } : {}, t.scheme ? { answer: '<p>' + html(q.key) + '</p>' } : { answer: '<b>' + html(q.key.split('|')[0].trim()) + '</b>' }, t.scheme ? { scheme_points: JSON.stringify(q.key.split(/(?<=\.)\s+/).map(x => x.trim()).filter(Boolean)) } : q.draw ? { draw_answer: JSON.stringify(q.draw) } : { accept: q.key });
      /* AN UNMARKED TASK (`scheme`): its key is the mark scheme (the document's own objectives), shown after answering; its points (`scheme_points`, one marker rule each, as data) are marked by code, never a tutor or AI (owner, 4 Dec) */
    });
  });
  return { rows, words, wrongs, figs };
}
/* A SET'S ROW FIELDS (concept web step 4, 28 Nov): `gen.rows` gives a below-GCSE level its own key stage and band, taken when that is the first
   `gen.level` its node is taught at (GCSE first, so a GCSE set is as it was); else the country's `gen.row`. */
/* a node's levels: its country view's stage first (a web's idea holds none), then its own */
const lvOf = (n, c) => ((c.view && n && c.view.of[n.id]) ? [c.view.of[n.id]] : []).concat((n && n.levels) || []);
function rowOf(n, c) {
  const l = c.levels.find(x => lvOf(n, c).includes(x));
  return (l && c.rows[l]) || c.row;
}
/* A SET'S SUBJECT: the country file's subject (Maths), or with `gen.subject` "root" the name of the node's top topic (science sets are
   Biology, Chemistry or Physics, as every other science set is). */
function subjectOf(node, e, c) {
  if (c.subject !== 'root') return CU().SUBJECTS[e.subject].tax;
  /* the nearest heading at or above the node that is a subject on the one subject list (a generated tree's top heading may be a topic) */
  const list = require('../lib/library-schema.js').SUBJECT_LIST();
  for (let n = nodeOf({ _node: node }, e.T); n; n = n.parent ? nodeOf({ _node: n.parent }, e.T) : null) if (list.has(n.name)) return n.name;
  return CU().SUBJECTS[e.subject].tax;
}
/* A NODE'S IDEA IN ONE COUNTRY FILE: the first (A–Z) idea its `ideas` maps to exactly that node; else the idea its `gen_ideas` names for a
   sub-topic no idea maps to (the card that teaches it); none if neither does. */
function ideaOfNode(D) {
  const out = {};
  Object.keys(D.ideas || {}).sort().forEach(i => { const n = D.ideas[i]; if (!out[n]) out[n] = i; });
  Object.keys(D.gen_ideas || {}).forEach(n => { if (!out[n]) out[n] = D.gen_ideas[n]; });
  return out;
}
/* A GENERATED SET'S IDEA ('' when none, null when the set is no country's generated set). */
function ideaOfSet(pid, E) { const s = setNode(pid, E); return s ? ideaOfNode(s.e.T)[s.node] || '' : null; }

/* every number written in a text, in order (the one reader of numbers out of words) */
function numbersIn(s) { return (String(s).match(/\d+(?:\.\d+)?/g) || []).map(Number); }
const emitKept_ = keptFixed_(emit);
module.exports = { NODE_LABELS, numbersIn, hash, sansNumbers, ladder, rungs, ladders, TABLE, table, cfg, bind, bindings, generate, fromId, make, evaluate, tplId, version, canon, HELP, SET_SIZE, SET_PREFIX, setOf, nodeOfSet,
  setNode, ideaOfSet, rowId, fixed, keep: f => keptFixed_(f)(), emit: emitKept_, ideaOfNode, stem, html, setName };
