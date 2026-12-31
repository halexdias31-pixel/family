/* @family. — tools/lib/qgen-store.js THE QUESTION TEMPLATES' ONE READER AND WRITER (owner, 14 Dec: the qgen files folded into the one settings
   file, one reader, no special case). Each part is a build-only settings.json entry (site: false): `table` (qgen, the hand templates in their own
   layout), `derived` (qgenDerived, tools/spec-formulas.js), `facts` (qgenFacts, tools/spec-facts.js), `ranges` (qgenRanges, tools/qgen-ranges.js);
   and `english`, the one part the fast build makes every time (tools/english-words.js), its own built file, never committed. `made()` is every
   part a tool makes, in one order. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const KEYS = { table: 'qgen', derived: 'qgenDerived', facts: 'qgenFacts', ranges: 'qgenRanges', web: 'englishWeb' }, BUILT = { english: 'data/settings/qgen-english.json' };
const FILE = 'data/settings/settings.json', target = part => FILE + '#' + KEYS[part];
let cache = null;
const all = () => { const f = path.join(ROOT, FILE), m = fs.statSync(f).mtimeMs; if (!cache || cache.m !== m) cache = { m, o: JSON.parse(fs.readFileSync(f, 'utf8')) }; return cache.o; };
/* A HAND LIST (the English web, settings.json englishWeb `questions`): `cols` and `items` laid out as the one format's `vars` (i, the row) and `let` (each column picked by i) */
const listed = t => !t.items ? t : Object.assign({}, ...Object.keys(t).filter(k => k !== 'cols' && k !== 'items').map(k => ({ [k]: t[k] })), {
  vars: { i: [0, t.items.length - 1] }, let: Object.assign(Object.fromEntries(t.cols.map((c, j) => [c, "pick(i, '" + t.items.map(r => String(r[j])).join('|') + "')"])), t.let || {}) });
function read(part) {
  if (BUILT[part]) { try { return JSON.parse(fs.readFileSync(path.join(ROOT, BUILT[part]), 'utf8')); } catch (e) { return null; } }
  if (!KEYS[part]) throw new Error('qgen-store: no part ' + part);
  const v = (all()[KEYS[part]] || {}).value || null;
  return part === 'web' && v ? { templates: (v.questions || []).map(listed) } : v;
}
const write = (part, v) => { const w = require('../gen.js').writeTarget_(target(part), v, {}); cache = null; return w; };
/* the maths web's templates, derived from its one premise each time (tools/lib/maths-derive.js), never stored */
let RET = null;
const mathsWeb = () => { if (!all().mathsWeb) return {}; const D = require('./maths-derive.js'), hand = (read('table') || {}).templates || [];
  const k = JSON.stringify(hand.map(t => t.id)) + cache.m; if (!RET || RET.k !== k) { RET = { k, r: {} }; RET.r = D.retired(hand); } /* RET set first: retired() reads the table again */
  return { templates: D.web().questions, retired: RET.r }; };
/* the science web's templates and the hand science templates it covers, derived the same way (tools/lib/science-derive.js) */
let SRET = null;
const scienceWeb = () => { if (!all().scienceWeb) return {}; const D = require('./science-derive.js'), hand = (read('table') || {}).templates || [];
  const k = JSON.stringify(hand.map(t => t.id)) + cache.m; if (!SRET || SRET.k !== k) { SRET = { k, r: {} }; SRET.r = D.retired(hand); }
  return { templates: D.web().questions, retired: SRET.r }; };
const englishRead = () => (all().englishPhonics ? { templates: require('./english-derive.js').web().questions } : {});   /* tools/lib/english-derive.js */
/* each reading language's questions, on the one engine (settings.json readingLanguages, tools/lib/lang-engine.js) */
const langRead = () => Object.entries((all().readingLanguages || {}).value || {}).filter(([, r]) => all()[r.phonics]).map(([c]) => ({ templates: require('./lang-engine.js').engine(c).web().questions }));
const made = () => ['derived', 'english', 'facts', 'ranges', 'web'].map(p => read(p) || {}).concat([mathsWeb(), englishRead()], langRead(), [scienceWeb()]);
module.exports = { read, write, made, target, KEYS, BUILT };
