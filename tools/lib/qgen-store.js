/* @family. — tools/lib/qgen-store.js THE QUESTION TEMPLATES' ONE READER AND WRITER (owner, 14 Dec: the qgen files folded into the one settings
   file, one reader, no special case). Each part is a build-only settings.json entry (site: false): `table` (qgen, the hand templates in their own
   layout), `derived` (qgenDerived, tools/spec-formulas.js), `facts` (qgenFacts, tools/spec-facts.js), `ranges` (qgenRanges, tools/qgen-ranges.js);
   and `english`, the one part the fast build makes every time (tools/english-words.js), its own built file, never committed. `made()` is every
   part a tool makes, in one order. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const KEYS = { table: 'qgen', derived: 'qgenDerived', facts: 'qgenFacts', ranges: 'qgenRanges' }, BUILT = { english: 'data/settings/qgen-english.json' };
const FILE = 'data/settings/settings.json', target = part => FILE + '#' + KEYS[part];
let cache = null;
const all = () => { const f = path.join(ROOT, FILE), m = fs.statSync(f).mtimeMs; if (!cache || cache.m !== m) cache = { m, o: JSON.parse(fs.readFileSync(f, 'utf8')) }; return cache.o; };
function read(part) {
  if (BUILT[part]) { try { return JSON.parse(fs.readFileSync(path.join(ROOT, BUILT[part]), 'utf8')); } catch (e) { return null; } }
  if (!KEYS[part]) throw new Error('qgen-store: no part ' + part);
  return (all()[KEYS[part]] || {}).value || null;
}
const write = (part, v) => { const w = require('../gen.js').writeTarget_(target(part), v, {}); cache = null; return w; };
const made = () => ['derived', 'english', 'facts', 'ranges'].map(p => read(p) || {});
module.exports = { read, write, made, target, KEYS, BUILT };
