/* @family. — tools/lib/clean.js THE LIBRARY'S NAMES, CLEAN AT THE SOURCE (owner, 12 Dec: data refused at import if it doesn't fit; names as the
   source wrote them). One rule each, applied where the library is written (tools/lib/import.js writeCards) and built (tools/split-library.js,
   tools/lib/text-rows.js, tools/lib/qgen.js), so rebuilt data is clean and the Ledger is never touched. tools/checks/clean-build.js rebuilds
   and fails on each bad pattern. A row no rule can make valid is held back (reported), never shown half-broken.
     entities   an HTML entity in a plain field is its character ("&rsquo;" -> "’"), also when its "&" was already said "and " ("and rsquo;")
     case       a name keeps the case its source wrote (no rule here recases; the check fails on a recased paper word)
     glued      a derived name never starts with its parents' details ("GCSE Foundation Biology, …", "KS1, …", "Maths, …", "GCSE, (9BS0/01) …")
     maker      the maker is its own field, never in a name ("Shakespeare (AQA)" -> "Shakespeare", board AQA)
     statement  a curriculum statement (a sentence) is the row's `objective`, never its name or a topic
     scraps     a topics cell is split on commas only when every piece is a whole topic; else it was one statement, kept whole as the objective
     century    a century value is an ordinal century ("12th", "4th BC"): never a year ("1157") nor a range ("9th or earlier")
   because: word:derive (least work: code does it, not a person) */
'use strict';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”',
  ndash: '–', mdash: '—', hellip: '…', pound: '£', eacute: 'é', egrave: 'è', times: '×', divide: '÷', deg: '°', minus: '−' };
const ENT_RE = /&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z]+);/g, MANGLED_RE = /\s?\band (#x[0-9a-f]+|#\d+|[a-z]*(?:quo|amp|nbsp|dash|apos|hellip|pound));/gi;
const ent1 = (m, e) => { const k = e.toLowerCase(); if (k[0] === '#') { const n = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; } return ENT[k] != null ? ENT[k] : m; };
/* ENTITIES: decoded twice over ("&amp;rsquo;"), and the mangled form a "&" -> "and" pass leaves. */
const decode = s => { let t = String(s); for (let i = 0; i < 3; i++) { const u = t.replace(MANGLED_RE, ent1).replace(ENT_RE, ent1); if (u === t) break; t = u; } return t; };
const hasEntity = s => { const t = String(s || ''); return (t.match(ENT_RE) || []).concat(t.match(MANGLED_RE) || []).some(m => ent1(m, m.replace(/^\s?(&|and )|;$/g, '')) !== m); };
/* THE PLAIN FIELDS (said as words, never markup): the only ones the rules touch. */
const PLAIN = ['name', 'title', 'topics', 'summary', 'objective', 'writing', 'anthology', 'paper'];
/* MAKERS: a row's own board or company, and every board a paper source names. */
let MAKERS = null;
const makers = () => MAKERS || (MAKERS = (() => { const s = new Set(['AQA', 'Edexcel', 'Pearson Edexcel', 'OCR', 'WJEC', 'Eduqas', 'WJEC Eduqas', 'CCEA', 'CIE', 'Cambridge', 'CGP']);
  try { (require('./sources.js').load().list || []).forEach(x => ['board', 'name', 'publisher'].forEach(k => { if (typeof x[k] === 'string' && x[k].length < 30) s.add(x[k]); })); } catch (e) { /* the fixed list */ }
  return s; })());
const madeBy = r => [r.exam_board, r.board, r.company, r.made_by].filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
const MAKER_TAIL = /\s*\(([^()]+)\)\s*$/;
function stripMaker(name, r) {
  const m = MAKER_TAIL.exec(String(name)); if (!m) return { name, maker: '' };
  const who = m[1].trim(); return makers().has(who) || madeBy(r || {}).indexOf(who) !== -1 ? { name: String(name).slice(0, m.index).trim(), maker: who } : { name, maker: '' };
}
/* GLUED: the leading comma-ended part of a name whose every word is one of its parents' details (level, tier, stage, subject, board, code). */
const PARENT_WORDS = /^(gcse|igcse|a-?level|as|ks[1-5]|key|stage|foundation|higher|maths|mathematics|english|science|combined|biology|chemistry|physics|year|\d+|\(?[0-9a-z]{3,6}\/\d+[a-z]?\)?)$/i;
function parentsOf(r) { return [r.subject, r.level, r.key_stage, r.tier, r.exam_board, r.board, r.band_value, r.paper_code].filter(Boolean).join(' ').toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean); } /* its parents' words, for matching a name's front (no detail read as a list here) */
function unglue(name, r) {
  let t = String(name); if (isStatement(t)) return t; /* a statement is its objective, never cut */ const own = new Set(parentsOf(r || {}));
  for (let m; (m = /^([^,]{1,40}),\s+(?=\S)/.exec(t));) {
    const ws = m[1].trim().split(/\s+/);
    if (!ws.every(w => PARENT_WORDS.test(w) || own.has(w.toLowerCase()))) break;
    t = t.slice(m[0].length);
  }
  return t.replace(/^\(?[0-9A-Z]{3,6}\/\d+[A-Z]?\)\s+/, '');
}
const isGlued = (name, r) => unglue(name, r) !== String(name);
/* STATEMENT: a sentence, not a name: many words, or a clause mark (";", a closing ":", "[for example"). */
const isStatement = s => { const t = decode(String(s || '')).replace(/\s+\u2014\s+.*$/, '').trim(), n = t.split(/\s+/).length; return n > 20 || /;|:$|\[for example/i.test(t) || (/^[a-z\u2013-]/.test(t) && n > 5); };
/* SCRAPS: a piece of a comma split that is no topic of its own. */
const isScrap = p => { const t = String(p).trim(); return !t || t.length < 3 || /^[–—-]/.test(t) || /:$/.test(t) || /^(and|or|if|but|including|e\.g\.)\b/i.test(t) || (t.split('(').length !== t.split(')').length) || (t.split('[').length !== t.split(']').length); };
function topicsCell(cell) {
  const t = decode(String(cell || '')).trim(); if (!t) return { topics: [], objective: '' };
  const ps = t.split(',').map(x => x.trim()).filter(Boolean);
  if (ps.some(isScrap)) return { topics: [], objective: t };
  const st = ps.filter(isStatement);
  return { topics: ps.filter(p => !isStatement(p)), objective: st.join('; ') };
}
/* CENTURY: "12th", "4th BC" or none. */
const CENTURY = /^(\d{1,2})(st|nd|rd|th)( BC)?$/;
const isCentury = v => v === '' || v == null || CENTURY.test(String(v));
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const century = v => { const t = String(v == null ? '' : v).trim(); if (isCentury(t)) return t; const y = /^(\d{3,4})( BC)?$/.exec(t); if (y) return ord(Math.floor((+y[1] - 1) / 100) + 1) + (y[2] || ''); return null; };
/* ONE ROW CLEAN: { row, held } — held names why a row could not be made valid. */
function row(r0) {
  if (!r0 || typeof r0 !== 'object') return { row: r0, held: '' };
  const r = Object.assign({}, r0); let changed = false;
  PLAIN.forEach(k => { if (typeof r[k] === 'string' && hasEntity(r[k])) { r[k] = decode(r[k]); changed = true; } });
  ['name', 'title'].forEach(k => {
    if (typeof r[k] !== 'string') return;
    const m = stripMaker(r[k], r); if (m.maker) { r[k] = m.name; if (!madeBy(r).length) r.exam_board = m.maker; changed = true; }
    if (r.kind !== undefined && !(r.chapter === 0) && isGlued(r[k], r)) { r[k] = unglue(r[k], r); changed = true; }
  });
  if (r.kind === 'question' && r.topics) {
    const c = topicsCell(r.topics), t = c.topics.join(', ');
    if (t !== r.topics) { r.topics = t; changed = true; }
    if (c.objective && !r.objective) { r.objective = c.objective; changed = true; }
  }
  if (r.kind === 'document' && isStatement(r.name) && !r.objective) { r.objective = r.name; changed = true; }
  if (r.century != null && !isCentury(r.century)) { const c = century(r.century); if (c == null) return { row: r0, held: 'century "' + r.century + '" is no century' }; r.century = c; changed = true; }
  const nm = r.name != null ? r.name : r.title;
  if ((r.kind === 'document' || r.book_id) && typeof nm === 'string' && !nm.trim() && String(r0.name || r0.title || '').trim()) return { row: r0, held: 'its name was all parents or maker' };
  if (PLAIN.some(k => typeof r[k] === 'string' && hasEntity(r[k]))) return { row: r0, held: 'an entity no rule decodes' };
  return { row: changed ? r : r0, held: '' };
}
/* REAL LISTS (owner, 13 Dec: Science › KS2 offered "KS1, Animals, including humans", one name cut at its commas): a detail settings.json oneSchema
   declares a library list (tools/lib/schema.js listFields) leaves the build as an array. The committed library files write such a cell as
   comma-joined text, so this is the one place it is read as its parts (a topics cell by topicsCell's rule); every reader after the build
   takes the array as it is and never splits a value (tools/checks/real-lists.js), so "Animals, including humans" stays one value. */
let LISTS = null;
const listFields = () => LISTS || (LISTS = require('./schema.js').listFields(null, ['library']));
function lists(r) {
  if (!r || typeof r !== 'object') return r;
  const has = listFields().filter(k => r[k] != null && !Array.isArray(r[k]));
  if (!has.length) return r;
  const o = Object.assign({}, r);
  has.forEach(k => { const v = k === 'topics' ? topicsCell(r[k]).topics : String(r[k]).split(',').map(x => x.trim()).filter(Boolean); if (v.length) o[k] = v; else delete o[k]; });
  return o;
}
/* MANY ROWS, AS THE BUILD SENDS THEM: { rows (each detail list an array), held: [{ id, why }] }. */
function rows(rs) {
  const B = require('./boards.js').keep(rs), out = [], held = B.held.slice(); /* only the boards' own papers (owner, 30 Dec: tools/lib/boards.js) */
  B.rows.forEach(r => { const c = row(r); if (c.held) held.push({ id: r.row_id || r.book_id || r.id, why: c.held }); else out.push(lists(c.row)); });
  return { rows: out, held };
}
/* A TOPIC THAT IS NO TOPIC: a scrap, a sentence (over twelve words), a heading (ends in a colon) or an example list. */
const isBadTopic = t => isScrap(t) || String(t).split(/\s+/).length > 12 || /:$|\[for example/.test(String(t));
module.exports = { isBadTopic, lists, listFields, decode, hasEntity, stripMaker, unglue, isGlued, isStatement, isScrap, topicsCell, isCentury, century, row, rows, PLAIN, makers };
