/* @family. — tools/checks/tag-symbols.js SYMBOLS, NOT WORDS, ON TAGS (owner, 26 Dec, data/settings/owner.json decisions: card tags are small
   grey text symbols, never emoji, forced to text style; only the symbol shows, its word kept as its accessible name). (1) schema.json actions
   carry the one set where the action exists: read-aloud ◁, draw ✐, speak ◉, upload +, share-with @, send ↗, delete × (one's own, owner.json); no other action has a symbol and
   no two share one. (2) RUN: on a made-up child's own tasks (tools/lib/site-browser.js), every action tag with a symbol shows only
   that symbol with U+FE0E (text style, never emoji) and keeps its word as its aria-label (js/view.js actSym_).
   Each break is planted and must be caught. because: owner */
'use strict';
const ST = require('../lib/schema-text.js');
const WANT = { 'read-aloud': '\u25c1', draw: '\u2710', speak: '\u25c9', upload: '+', 'share-with': '@', send: '\u2197', delete: '\u00d7' };
const AT = '#type=Task&whose=Made%20by%20me';
const PAGE_PLANTS = { word: ["{ text: t.sym + '\\ufe0e', label: { w: t.word }", "{ text: [t.sym + '\\ufe0e', ' ', { w: t.word }], label: { w: t.word }"],
  bypass: ['...actSym_(t) })', 'text: { w: t.word } })'], emoji: ["t.sym + '\\ufe0e'", "t.sym + '\\ufe0f'"] };
/* A MADE-UP CHILD'S OWN TASKS (tools/lib/site-browser.js): every card's action tags, as drawn: [data-t, text, aria-label] */
async function page(plant) {
  const SB = require('../lib/site-browser.js'), P = PAGE_PLANTS[plant];
  const pg = await SB.open({ as: 'child', at: AT, js: P ? t => t.replace(P[0], P[1]) : null, ready: () => !!document.querySelector('#s-stuff article.card [data-do="card-tool"]'), timeout: 90000 });
  try { await SB.settled(pg);
    return await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card [data-do="card-tool"][data-t]')].map(b => [b.getAttribute('data-t'), b.textContent.trim(), b.getAttribute('aria-label') || '', b.className]));
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
const INPUTS = [{ plant: '' }].concat(Object.keys(PAGE_PLANTS).map(plant => ({ plant })));
function faults(read, plant) {
  const out = [];
  let K = require('../lib/kinds-text.js').text(read);
  if (plant === 'twice') K = ST.edit(K, j => { ST.tag(j, 'draw').sym = '\u25c1'; });
  let A; try { A = (JSON.parse(K).actions || {}).value || []; } catch (e) { return ['schema.json does not parse']; }
  const seen = {}, bySym = {};
  A.forEach(a => { const w = String(a.word || ''), s = a.sym;
    if (WANT[w] && s !== WANT[w]) out.push('schema.json actions: ' + w + ' is not shown as ' + WANT[w] + ' (has ' + JSON.stringify(s) + ')');
    if (!WANT[w] && s != null) out.push('schema.json actions: ' + w + ' has a symbol outside the owner\'s set');
    if (s != null) { if (seen[s]) out.push('two actions share the symbol ' + s); seen[s] = 1; bySym[a.tap] = s; } });
  if (plant === 'twice') return out;
  /* RUN: the child's own cards, each action tag as drawn */
  const g = require('../lib/site-browser.js').pages(__filename, INPUTS)[Math.max(0, INPUTS.findIndex(i => i.plant === (plant || '')))];
  if (!g || g.error || !Array.isArray(g)) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  const sends = g.filter(b => b[0] === 'send');
  if (!sends.length) out.push('no Send tag on the child\'s cards');
  g.forEach(([t, text, label, cls]) => { const s = bySym[t]; if (!s) return;
    if (text !== s + '\ufe0e') out.push('the ' + t + ' tag shows ' + JSON.stringify(text) + ', not only its symbol ' + s + ' forced to text style');
    if (!label || label === text) out.push('the ' + t + ' tag has no word as its accessible name');
    if (!/\bsym\b/.test(cls)) out.push('the ' + t + ' tag is not drawn as a symbol tag (class sym)'); });
  return [...new Set(out)];
}
module.exports = {
  fail: 'a card\'s action tags are not the owner\'s text symbols',
  pass: 'action tags show only their symbol (◁ ✐ ◉ + @ ↗ ×), as text, their word their accessible name',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'Send forced to emoji', p: 'emoji' }, { what: 'two actions with one symbol', p: 'twice' }, { what: 'the word shown beside the symbol', p: 'word' },
    { what: 'the action row bypassing actSym_', p: 'bypass' }]
};
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = faults(rd); f.forEach(x => console.error('tag-symbols: ' + x));
  const missed = module.exports.breaks.filter(b => !faults(rd, b.p).length); missed.forEach(b => console.error('tag-symbols: planted break not caught: ' + b.what));
  console.log('tag-symbols: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
