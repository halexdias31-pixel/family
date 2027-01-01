/* @family. — tools/checks/glyph-brackets.js A TALL BRACKET READ FROM WHERE ITS GLYPHS ARE (tools/lib/glyph-brackets.js), on the real
   glyphs, words and rows of two pages (tools/checks/glyph-brackets.json, dumped 1 Jan by tools/glyph-dump.py and pdftotext): 8300 Nov 2018
   2H Q20, its bracket's rows set out of order and apart by the layout, read whole, "2n²(3/n + n) + 6n(n² − 1)", its powers and the "(" the layout set a row apart; 7367 June 2025 2 Q9c, a fraction of raised
   fractions, read "(e^(2πi/3) / (1 − e^(2πi/3)))"; and a page whose text no longer holds exactly the bracket's characters is left as it
   was. 7367 Q9b "(w/(w + 1))³ = 1", its cube set fourteen columns off; 7367's line "r = (5, 2, 11) + λ(2, −1, 3)", two columns on one line (a column's middle entry on a bar never a fraction). Planted: a column not read; the power's further columns not searched; a middle entry on a bar allowed; its whole line not read; a rectangle that cuts a word (the x² of 1ST0's standard deviation); the rows searched only where the fit puts them; a raised fraction not a power; the characters not required to match. */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'glyph-brackets.js'), PAGES = require('./glyph-brackets.json');
const WANT = { '8300 Nov 2018 2H Q20': '2n\u27e6p:2\u27e7 (\u27e6f:3\u241fn\u27e7 + n) + 6n(n\u27e6p:2\u27e7 \u2212 1)', '7367 June 2025 2 Q9b': '(\u27e6f:w\u241fw + 1\u27e7)\u27e6p:3\u27e7 = 1', '7367 June 2025 2 line': 'r = \u27e6m:5\u241f2\u241f11\u27e7 + \u03bb\u27e6m:2\u241f\u22121\u241f3\u27e7', '7367 June 2025 2 Q9c': 'Re(\u27e6f:e\u27e6q:2\u03c0i\u241f3\u27e7\u241f1 \u2212 e\u27e6q:2\u03c0i\u241f3\u27e7\u27e7)' };
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require, console }); return m.exports; }
function bad(G) { const out = [];
  Object.keys(WANT).forEach(k => { const P = PAGES[k], got = G.glyphBrackets(P.rows, P.glyphs, P.segs, P.words).join('\n');
    if (got.indexOf(WANT[k]) < 0) out.push(k + ' is not read as ' + JSON.stringify(WANT[k]));
    /* (a page whose rows lost one of the bracket's characters: left exactly as it was) */
    if (/line$/.test(k)) return; /* (one bracket a page: a page of two reads the other) */
    const P2 = P.rows.map(r => r.replace(/[\uf8f6\uf8f9\uf8fc]/, ' ')), kept = G.glyphBrackets(P2, P.glyphs, P.segs, P.words);
    if (kept.join('\n') !== P2.join('\n')) out.push(k + ': a bracket whose characters the rows do not hold exactly is written all the same'); });
  /* (a formula sheet's x², its 2 beside the x, never taken for the bracket's power printed above: 1ST0's standard deviation, its bracket read, its x² kept) */
  const S = PAGES['Edexcel 1ST0 June 2022 1H formulae'], sd = G.glyphBrackets(S.rows, S.glyphs, S.segs, S.words);
  if (!sd.some(l => /\u2211 x2 \u2212\(\u27e6f:\u2211 x\u241fn\u27e7\)\u27e6p:2\u27e7/.test(l))) out.push('1ST0\'s standard deviation, under a root with a denominator beside it, is not read with its x² kept whole: ' + JSON.stringify(sd.filter(l => /deviation =/.test(l))));
  return out; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src));
  [['span <= r1 - r0 + 8', 'span <= r1 - r0 + 1'], ['pow.length === 1 && pow[0].frac', 'false'], ['=== want) hit', '!== null) hit'], ['if (text && !stray)', 'if (false)'], ['if (!cuts && bag', 'if (bag'], ['const grid = inner0 ? null : gridOf(inside, inBars)', 'const grid = null'], ['more <= 12', 'more <= 0'], ['|| items.some(g => span(g) && over.indexOf(g) < 0 && under.indexOf(g) < 0)', '']].forEach(([a, z]) => { const p = src.replace(a, z);
    if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p)).length) out.push('the check passes with the rule removed: ' + a); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('glyph-brackets: ' + x)); console.log('glyph-brackets: ' + (o.length ? 'FAIL' : 'a tall bracket read from where its glyphs are')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
