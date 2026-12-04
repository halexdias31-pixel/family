/* @family. — tools/lib/qgen.js GENERATED MATHS QUESTIONS (owner queue item 6; owner 25 Nov: first-class @family questions). One format,
   data/settings/qgen.json: a template is a country-neutral skill (its `id`), whole-number ranges and conditions, a question pattern and an
   answer key the site's one marker reads (js/find-marking.js markAnswer_). Each country file (data/settings/curriculum/<country>/<subject>.json,
   tools/lib/curriculum.js) maps its sub-topics to skills (`templates`); a template bound to a node is what makes questions. THE VERSION IS A
   FINGERPRINT, never written by hand: 8 hex of the bound template's canonical JSON with its node's record, so the questions are a pure function
   of the two — edit either and they change, revert and they come back exactly. A seed picks the numbers; the numbers make the id
   gen:<node>:<template>.<version>:<n1>,<n2>,... and the id alone makes the question again. emit() is each template's ladder (one question per
   complexity level it allows, lowest to top: owner, 4 Dec, a student stops at the highest complexity; no fixed count) written as ordinary rows of data/questions.json by tools/gen-questions.js, one @family question set per
   country sub-topic (`gen` in the country file: set and row id prefixes; the UK's are the first ones, so its ids never changed). Checked by
   tools/one-gen.js and tools/one-curriculum.js. */
'use strict';
const crypto = require('crypto');
const SD = require('./site-data.js');
const DR = require('./qgen-draw.js');
const PU = require('./premise-uses.js');
const PREM = (SD.json('data/settings/premises.json') || { premises: [] }).premises;

const TABLE = 'data/settings/qgen.json';
/* THE TEMPLATES SERVED (27 Nov): qgen.json's hand ones, less those data/settings/qgen-derived.json retires (a derived template asks the
   same thing: least dynamic wins), then the derived ones (tools/spec-formulas.js, from the government documents' own equations). */
const DERIVED = 'data/settings/qgen-derived.json', ENGLISH = 'data/settings/qgen-english.json';
const FACTS = 'data/settings/qgen-facts.json', RANGES = 'data/settings/qgen-ranges.json';   /* the facts tables' forms (tools/spec-facts.js) */
function table() {
  const T = SD.json(TABLE), D = SD.json(DERIVED) || {}, gone = D.retired || {};
  /* and the English ones (tools/english-words.js, words read from the government's Appendix 1, each template's words in it) */
  const EN = SD.json(ENGLISH) || {}, F = SD.json(FACTS) || {};
  /* and each slot's range read from the papers of the topics it teaches (tools/qgen-ranges.js), over the template's own pick */
  const RG = (SD.json(RANGES) || {}).ranges || {};
  const ranged = t => RG[t.id] ? Object.assign({}, t, { vars: Object.assign({}, t.vars, Object.fromEntries(Object.entries(RG[t.id]).filter(([k]) => t.vars && t.vars[k]))) }) : t;
  return { about: T.about, templates: T.templates.filter(t => !(t.id in gone)).map(ranged).concat(D.templates || [], EN.templates || [], F.templates || []) };
}
const COMPANY = '@family';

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
  gap: w => { const g = w[0] + w.slice(1).replace(/[aeiou]/g, '_'); return g !== w ? g : w[0] + w.slice(1).replace(/y/g, '_'); },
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
function evaluate(src, env) {
  if (!SAFE.test(src)) throw new Error('expression "' + src + '" has a character outside the allowed set');
  (src.replace(/'[^']*'/g, '').match(/[A-Za-z_]\w*/g) || []).forEach(n => { if (!(n in env) && !(n in HELP)) throw new Error('expression "' + src + '": no value "' + n + '"'); });
  const names = Object.keys(HELP).concat(Object.keys(env).filter(k => !(k in HELP)));
  return Function(...names, '"use strict"; return (' + src + ');')(...names.map(n => (n in HELP ? HELP[n] : env[n])));
}
/* THE ONE FORMATTER every generated word goes through (owner, 30 Nov: what the student sees, right at the source): each slot's value as
   written, a term's coefficient of 1 left unwritten (1x is x, - 1y is - y), and a slot that cannot be filled refuses the template here, never
   reaching a student as {x}, undefined or NaN. */
const TERM_ONE = /(^|[\s(=+\-−])1([a-z])(?![a-z\d(])/g;
const fill = (pat, env) => {
  const out = String(pat).replace(/\{([^{}]+)\}/g, (m, e) => { const v = evaluate(e, env);
    if (v === undefined || v === null || (typeof v === 'number' && !isFinite(v))) throw new Error('qgen: the slot {' + e + '} has no value (' + v + ')');
    return String(v); });
  if (/\{[^{}]*\}|\bundefined\b|\bNaN\b|\[object /.test(out.replace(/\{x\s*:|= \{/g, ''))) throw new Error('qgen: a slot stayed unfilled in "' + out.slice(0, 80) + '"');
  return out.replace(TERM_ONE, '$1$2');
};

/* THE SEEDED DRAW: the same template and seed always give the same numbers. */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const varNames = t => Object.keys(t.vars || {});
const inRange = (t, k, n) => { const [lo, hi, ...not] = t.vars[k]; return Number.isInteger(n) && n >= lo && n <= hi && !not.includes(n); };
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
  const g = (e && e.T && e.T.gen) || {}, CC = String(e.country).toUpperCase();
  return { set_prefix: g.set_prefix || SET_PREFIX + CC + '-', row_prefix: g.row_prefix || 'Q-GEN-' + CC + '-', strip: g.strip != null ? g.strip : stem(e.T),
    key: g.key || 'node', levels: [].concat(g.level || []), tiers: g.tiers || {}, rows: Object.assign(ksRows(g.level), g.rows || {}), subject: g.subject || '', largest: g.largest || {},
    row: Object.assign({ key_stage: 'KS4', band_type: 'stage', band_value: 'GCSE', level: 'GCSE', tier: 'Foundation' }, g.row || {}) };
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
  const n = (e.T.nodes || []).find(x => x.id === node), l = c.levels.find(x => ((n && n.levels) || []).includes(x));
  Object.defineProperty(b, '_largest', { value: l && c.largest[l] ? +c.largest[l] : Infinity });
  return b;
}
const liveTable = t => { const e = CU().entries().find(x => x.country === t._cc && x.subject === (t._sub || 'maths')); return e ? e.T : { nodes: [] }; };
const nodeOf = (t, D) => ((D || liveTable(t)).nodes || []).find(n => n.id === t._node) || null;
function version(t, D) {
  if (t._v && t._D === (D || null)) return t._v;
  const own = {}; Object.keys(t).filter(k => k[0] !== '_').forEach(k => { own[k] = t[k]; });
  const v = crypto.createHash('sha1').update(canon(own) + '\n' + canon(nodeOf(t, D))).digest('hex').slice(0, 8);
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
    answer_type: t.answer_type, marks: t.marks, env, diagram: DR.ofTemplate(t, env, evaluate, fill),
  };
  /* A DRAWN ANSWER (`draw`, tools/lib/qgen-draw.js): its grid is the diagram, its key the one drawing form (`draw_answer`), its near miss kept for the check */
  if (t.draw) { const g = DR.ofDraw(t.draw, env, evaluate); q.diagram = { kind: 'grid', svg: g.svg }; q.draw = g.key; q.miss = g.miss; }
  return q;
}
/* ONE QUESTION FROM A SEED: numbers drawn until the conditions hold (a template that cannot meet them in 5000 draws is broken). */
const OVER_LEVEL = new Set();
/* A QUESTION'S COMPLEXITY FROM ITS NUMBERS (owner, 4 Dec: a student stops when the question reaches its highest complexity): each number
   costs one step per digit it is written with (a bigger number is more steps of place value), summed over the template's numbers. A
   template's levels are the sums its ranges allow, lowest to top; the topic's are its templates' in the web's order (fewer premises first).
   because: keeper.says+number */
const digits = n => String(Math.abs(Math.trunc(n))).length;
const size = (t, nums) => nums.reduce((a, n) => a + digits(n), 0);
const bands = (t, k) => { const [lo, hi] = t.vars[k], out = []; for (let d = digits(lo < 0 && hi > 0 ? 0 : Math.min(Math.abs(lo), Math.abs(hi))); d <= Math.max(digits(lo), digits(hi)); d++) out.push(d); return out; };
/* a draw within one digit length of a slot's range (uniform over the numbers of that length it holds) */
function drawAt(r, lo, hi, d) {
  const xs = []; const a = d === 1 ? 0 : 10 ** (d - 1), b = 10 ** d - 1;
  [[a, b], [-b, -a]].forEach(([x, y]) => { const L = Math.max(lo, x), H = Math.min(hi, y); if (L <= H) xs.push([L, H]); });
  if (!xs.length) return null;
  const n = xs.reduce((s, [L, H]) => s + H - L + 1, 0); let k = Math.floor(r() * n);
  for (const [L, H] of xs) { if (k <= H - L) return L + k; k -= H - L + 1; }
  return null;
}
function generate(t, seed, D, level) {
  const r = rng(hash(tplId(t, D) + (level == null ? '' : '@' + level)) ^ seed);
  let over = null;
  for (let i = 0; i < 5000; i++) {
    const nums = level == null ? varNames(t).map(k => { const [lo, hi] = t.vars[k]; return lo + Math.floor(r() * (hi - lo + 1)); })
      : varNames(t).map(k => { const B = bands(t, k); return { k, d: B[Math.floor(r() * B.length)] }; }).map(x => (x.d ? drawAt(r, t.vars[x.k][0], t.vars[x.k][1], x.d) : null));
    if (level != null && (nums.some(n => n == null) || size(t, nums) !== level)) continue;
    if (!nums.every((n, j) => inRange(t, varNames(t)[j], n))) continue;
    const env = {}; varNames(t).forEach((k, j) => { env[k] = nums[j]; });
    if (!meets(t, env)) continue;
    const q = make(t, nums, D);
    /* every number the question shows or answers (its words and its key), within its level's largest */
    if (t._largest !== Infinity && ((String(q.text) + ' ' + String(q.key)).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).some(v => +v > t._largest)) { over = over || q; continue; }
    return q;
  }
  /* A TEMPLATE THAT CANNOT FIT ITS LEVEL at all is bound to the wrong level: its own numbers, and named (OVER_LEVEL). */
  if (over) { OVER_LEVEL.add(t.id + ' @ ' + t._node); return over; }
  if (level != null) return null;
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
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const html = s => esc(s).replace(/\^(-?\d+)/g, '<sup>$1</sup>');

/* A TEMPLATE'S LEVELS: every complexity its ranges allow (each slot's shortest to longest number) that numbers meeting its conditions
   reach, lowest first; the top is the most complex its source allows. */
const LEVELS = new WeakMap();
function levels(t, D) {
  const ks = varNames(t); if (!ks.length) return [0];
  const m = LEVELS.get(t) || LEVELS.set(t, new Map()).get(t), k0 = tplId(t, D);
  if (m.has(k0)) return m.get(k0);
  const lo = ks.reduce((a, k) => a + bands(t, k)[0], 0), hi = ks.reduce((a, k) => a + bands(t, k).slice(-1)[0], 0), out = [];
  for (let l = lo; l <= hi; l++) if (generate(t, 1, D, l)) out.push(l);
  if (!out.length) out.push(size(t, generate(t, 1, D).nums));
  m.set(k0, out);
  return out;
}
/* ONE NEW QUESTION AT A LEVEL, on demand: the seed's question at that level (template fingerprint + level + seed make it, so its id is the
   same each time); null when no numbers of that complexity meet the template's conditions. */
const at = (t, level, seed, D) => varNames(t).length ? generate(t, seed, D, level) : generate(t, seed, D);
/* THE LADDER OF ONE BOUND TEMPLATE: seed 1's question at each level, lowest to top; the top is the last (no fixed count: owner, 4 Dec). */
function ladder(t, D) {
  const out = [], seen = new Set();
  levels(t, D).forEach(l => { const q = at(t, l, 1, D); if (q && !seen.has(q.id)) { seen.add(q.id); q.level = l; out.push(q); } });
  return out;
}
/* EVERY GENERATED QUESTION AS DATA: { rows (per country, per node: its set row, then its questions in skill order), words: {row_id: words} }.
   A set's idea: the one its country file's `ideas` (or `gen_ideas`) gives its node (ideaOfNode), or none. */
function emit(T, E, rows0) {
  T = T || table(); E = E || CU().entries();
  const rows = [], words = {}, groups = [], at = new Map();
  bindings(T, E).filter(x => x.b).forEach(x => {
    const k = x.e.file + '|' + x.node;
    if (!at.has(k)) { at.set(k, { e: x.e, node: x.node, list: [] }); groups.push(at.get(k)); }
    at.get(k).list.push({ b: x.b, d: PU.depth(x.t, PREM) });
  });
  const ideas = new Map();
  groups.forEach(({ e, node, list: L }) => {
    /* A SET'S QUESTIONS IN THE WEB'S ORDER (owner 29 Nov): the template standing on fewer premises first (tools/lib/premise-uses.js depth), file order between equals */
    const list = L.map((x, i) => Object.assign({ i }, x)).sort((a, b) => a.d - b.d || a.i - b.i).map(x => x.b);
    const c = cfg(e), D = e.T, pid = setOf(node, e), n = nodeOf({ _node: node }, D);
    if (!ideas.has(e)) ideas.set(e, ideaOfNode(D));
    const idea = ideas.get(e);
    const R = rowOf(n, c);
    rows.push({ row_id: 'D-' + pid, paper_id: pid, kind: 'document', name: n ? n.name : node, subject: subjectOf(node, e, c), key_stage: R.key_stage,
      band_type: R.band_type, band_value: R.band_value, level: R.level, tier: R === c.row ? tierOf(n, c) : R.tier, company: COMPANY, document_type: 'Question set',
      trackable: 'True', printable: 'False', active: 'True' });
    let k = 0;
    list.forEach(t => ladder(t, D).forEach((q, j) => {
      const id = rowId(q, e), r = { row_id: id, paper_id: pid, question: String(++k), kind: 'question', marks: String(t.marks), answer_type: t.answer_type,
        active: 'True', lib_has: t.scheme ? 'html answer scheme_points' : q.draw ? 'html diagram answer draw_answer' : q.diagram ? 'html diagram answer accept' : 'html answer accept', function_verified: 'True', lib_pending: 'True' };
      if (q.diagram) r.figure = q.diagram.kind;
      if (idea[node]) r.idea_id = idea[node];
      r[CU().FIELD] = node;
      rows.push(r);
      /* A DIAGRAM (tools/lib/qgen-draw.js) is the words' `diagram`, placed before them by `<!--fig-->`, as every question figure is. */
      words[id] = Object.assign({ html: (q.diagram ? '<!--fig-->' : '') + '<p>' + html(q.text) + '</p>' }, q.diagram ? { diagram: q.diagram.svg } : {}, t.scheme ? { answer: '<p>' + html(q.key) + '</p>' } : { answer: '<b>' + html(q.key.split('|')[0].trim()) + '</b>' }, t.scheme ? { scheme_points: JSON.stringify(q.key.split(/(?<=\.)\s+/).map(x => x.trim()).filter(Boolean)) } : q.draw ? { draw_answer: JSON.stringify(q.draw) } : { accept: q.key });
      /* AN UNMARKED TASK (`scheme`): its key is the mark scheme (the document's own objectives), shown after answering; its points (`scheme_points`, one marker rule each, as data) are marked by code, never a tutor or AI (owner, 4 Dec) */
    }));
  });
  return { rows, words };
}
/* A SET'S TIER: `gen.level` is the level (or levels, in order) a generated set is taught at; the set takes the tier `gen.tiers` gives the
   first of them its node is taught at (26 Nov: a GCSE Higher-only node's set is a Higher set), else the row's own tier. */
/* A SET'S ROW FIELDS (concept web step 4, 28 Nov): `gen.rows` gives a below-GCSE level its own key stage and band, taken when that is the first
   `gen.level` its node is taught at (GCSE first, so a GCSE set is as it was); else the country's `gen.row`. */
function rowOf(n, c) {
  const l = c.levels.find(x => ((n && n.levels) || []).includes(x));
  return (l && c.rows[l]) || c.row;
}
function tierOf(n, c) {
  const l = c.levels.find(x => ((n && n.levels) || []).includes(x));
  return (l && c.tiers[l]) || c.row.tier;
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

/* ONE STUDENT ON ONE TEMPLATE (owner, 4 Dec): `was` = { level, seen: [ids shown], done } (none: start at the lowest level), `right` how the
   last was marked (null: the first ask). Right moves up one level, wrong stays; each question is new (the next seed with an id not yet seen,
   so a wrong one never comes back); right at the top is done, and nothing more is offered. Nothing moves by itself: called on the tap. */
function step(t, D, was, right) {
  const L = levels(t, D), top = L[L.length - 1], w = Object.assign({ level: L[0], seen: [], done: false }, was || {});
  if (w.done) return w;
  if (right === true && w.level >= top) return Object.assign({}, w, { done: true, q: null });
  const level = right === true ? L[L.indexOf(w.level) + 1] : w.level, seen = new Set(w.seen);
  for (let seed = 1; seed <= seen.size + 1 + 5000; seed++) {
    const q = at(t, level, seed, D);
    if (!q) break;
    if (!seen.has(q.id)) return { level, seen: w.seen.concat(q.id), done: false, q };
  }
  /* a level with no new question left: the next one up, or done at the top */
  return level >= top ? Object.assign({}, w, { level, done: true, spent: true, q: null }) : step(t, D, Object.assign({}, w, { level }), true);
}

module.exports = { step, TABLE, table, cfg, bind, bindings, generate, fromId, make, evaluate, tplId, version, canon, HELP, SET_PREFIX, levels, at, ladder, size, setOf, nodeOfSet,
  setNode, ideaOfSet, rowId, emit, ideaOfNode, stem };
