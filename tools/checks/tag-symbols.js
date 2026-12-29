/* @family. — tools/checks/tag-symbols.js SYMBOLS, NOT WORDS, ON TAGS (owner, 26 Dec, data/settings/owner.json decisions: card tags are small
   grey text symbols, never emoji, forced to text style; only the symbol shows, its word kept as its accessible name). (1) schema.json actions
   carry the one set where the action exists: read-aloud ◁, draw ✐, speak ◉, upload +, share-with @, send ↗; no other action has a symbol and
   no two share one. (2) js/view.js actsPart_ draws every action tag through actSym_, which, run, gives the symbol with U+FE0E as the tag's
   only text and the word as its aria-label; an action with no symbol keeps its word. (3) css/030-card.css draws a symbol tag grey, text style.
   Each break is planted and must be caught. because: owner */
'use strict';
const vm = require('vm');
const ST = require('../lib/schema-text.js');
const WANT = { 'read-aloud': '\u25c1', draw: '\u2710', speak: '\u25c9', upload: '+', 'share-with': '@', send: '\u2197' };
function faults(read, plant) {
  const out = [];
  let K = require('../lib/kinds-text.js').text(read), V = read('js/view.js'), C = read('css/030-card.css');
  if (plant === 'emoji') K = ST.edit(K, j => { ST.tag(j, 'send').sym = '\u2197\ufe0f'; });
  if (plant === 'twice') K = ST.edit(K, j => { ST.tag(j, 'draw').sym = '\u25c1'; });
  if (plant === 'word') V = V.replace("{ text: t.sym + '\\ufe0e', label: { w: t.word }", "{ text: [t.sym + '\\ufe0e', ' ', { w: t.word }], label: { w: t.word }");
  if (plant === 'bypass') V = V.replace('...actSym_(t) })', 'text: { w: t.word } })');
  if (plant === 'css') C = C.replace('.card button.sym {', '.card button.symbol {');
  let A; try { A = (JSON.parse(K).actions || {}).value || []; } catch (e) { return ['schema.json does not parse']; }
  const seen = {};
  A.forEach(a => { const w = String(a.word || ''), s = a.sym;
    if (WANT[w] && s !== WANT[w]) out.push('schema.json actions: ' + w + ' is not shown as ' + WANT[w] + ' (has ' + JSON.stringify(s) + ')');
    if (!WANT[w] && s != null) out.push('schema.json actions: ' + w + ' has a symbol outside the owner\'s set');
    if (s != null) { if (seen[s]) out.push('two actions share the symbol ' + s); seen[s] = 1; } });
  if (V.indexOf('...actSym_(t) })') < 0) out.push('js/view.js actsPart_ does not draw its action tags through actSym_');
  const m = /^const actSym_ = [^\n]*/m.exec(V);
  if (!m) out.push('js/view.js has no actSym_');
  else { const X = {}; try { vm.runInNewContext(m[0] + ';this.a = actSym_({ word: "send", sym: "\\u2197" }); this.b = actSym_({ word: "sign-out" });', X); } catch (e) { out.push('actSym_ throws: ' + e.message); }
    const a = X.a || {}, b = X.b || {};
    if (a.text !== '\u2197\ufe0e') out.push('a symbol tag\'s only text is not its symbol forced to text style: ' + JSON.stringify(a.text));
    if (!a.label || a.label.w !== 'send') out.push('a symbol tag does not keep its word as its accessible name');
    if (!b.text || b.text.w !== 'sign-out' || b.label) out.push('an action with no symbol does not keep its word'); }
  if (!/\.card button\.sym \{[^}]*color: var\(--ink-2\)[^}]*font-variant-emoji: text/.test(C)) out.push('css/030-card.css does not draw a symbol tag grey and as text');
  return out;
}
module.exports = {
  fail: 'a card\'s action tags are not the owner\'s text symbols',
  pass: 'action tags show only their symbol (◁ ✐ ◉ + @ ↗), as grey text, their word their accessible name',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'Send forced to emoji', p: 'emoji' }, { what: 'two actions with one symbol', p: 'twice' }, { what: 'the word shown beside the symbol', p: 'word' },
    { what: 'the action row bypassing actSym_', p: 'bypass' }, { what: 'the symbol tag\'s grey text style gone', p: 'css' }]
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = faults(rd); f.forEach(x => console.error('tag-symbols: ' + x));
  const missed = module.exports.breaks.filter(b => !faults(rd, b.p).length); missed.forEach(b => console.error('tag-symbols: planted break not caught: ' + b.what));
  console.log('tag-symbols: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
