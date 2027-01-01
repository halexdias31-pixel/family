/* @family. — tools/checks/glyph-brackets.js A TALL BRACKET READ FROM WHERE ITS GLYPHS ARE (tools/lib/glyph-brackets.js), on the real
   glyphs, words and rows of two pages (tools/checks/glyph-brackets.json, dumped 1 Jan by tools/glyph-dump.py and pdftotext): 8300 Nov 2018
   2H Q20, its bracket's rows set out of order and apart by the layout, read whole, "2n²(3/n + n) + 6n(n² − 1)", its powers and the "(" the layout set a row apart; 7367 June 2025 2 Q9c, a fraction of raised
   fractions, read "(e^(2πi/3) / (1 − e^(2πi/3)))"; and a page whose text no longer holds exactly the bracket's characters is left as it
   was. 7367 Q9b "(w/(w + 1))³ = 1", its cube set fourteen columns off; 7367's line "r = (5, 2, 11) + λ(2, −1, 3)", two columns on one line (a column's middle entry on a bar never a fraction). Planted: a column not read; the power's further columns not searched; a middle entry on a bar allowed; its whole line not read; a rectangle that cuts a word (the x² of 1ST0's standard deviation); the rows searched only where the fit puts them; a raised fraction not a power; the characters not required to match. */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const FILE = path.join(__dirname, '..', 'lib', 'glyph-brackets.js'), PAGES = require('./glyph-brackets.json');
const WANT = { '8300 Nov 2018 2H Q20': '2n\u27e6p:2\u27e7 (\u27e6f:3\u241fn\u27e7 + n) + 6n(n\u27e6p:2\u27e7 \u2212 1)', '7367 June 2025 2 Q9b': '(\u27e6f:w\u241fw + 1\u27e7)\u27e6p:3\u27e7 = 1', '7367 June 2025 2 line': 'r = \u27e6m:5\u241f2\u241f11\u27e7 + \u03bb\u27e6m:2\u241f\u22121\u241f3\u27e7', '7367 June 2025 2 Q9c': 'Re(\u27e6f:e\u27e6q:2\u03c0i\u241f3\u27e7\u241f1 \u2212 e\u27e6q:2\u03c0i\u241f3\u27e7\u27e7)' };
/* (the mark schemes' brackets, 1 Jan: 930 keys withheld as flattened maths, their brackets left as pieces: AQA 7367 June 2025 2's matrix, a middle
   piece set left of it, "B=⎢", its entries closer than a size apart; its AB, one line's entries closer than the other's; its integrand one row shorter than its glyphs, read twice on its page; its Q11a's two columns set row by row, each row shifted, "⎢ 3 – λ ⎥ • ⎢ –1⎥", read on the row of their "•"; its Q9b's "(1 – e^(2πi/3))", its right piece a row off its left; Pearson 1MA1 June 2024 2H's "(= 0.84 or 21/25 oe)", Symbol's own pieces at F0E6, no glyph of theirs dumped before) */
const SCHEME = { '7367 June 2025 2 scheme Q7 matrix': [['\u27e6x:1\u241e1\u241f2\u241e2\u27e7', 1], ['=\u27e6x:4a \u2013 2c\u241e4b \u2013 2d\u241f\u20136a + 3c\u241e\u20136b + 3d\u27e7 = \u27e6x:0\u241e0\u241f0\u241e0\u27e7', 1]], '7367 June 2025 2 scheme Q11': [['(\u27e6f:1\u241fx + 1\u27e7 \u2013 \u27e6f:2\u241f2x + 3\u27e7) dx', 2]],
  '7367 June 2025 2 scheme Q11a': [['\u27e6m:4 + 2\u03bb\u241f3 \u2013 \u03bb\u241f17 + 3\u03bb\u27e7 \u2022 \u27e6m:2\u241f\u20131\u241f3\u27e7 = 0', 1]],
  '7367 June 2025 2 scheme Q9b': [['w (1 \u2013 e\u27e6q:2\u03c0i\u241f3\u27e7) = e 3', 1]],
  '1MA1 June 2024 2H scheme Q4': [['(=0.84 or \u27e6f:21\u241f25\u27e7 oe)', 1]] };
function load(src) { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(/^\.\//.test(x) ? path.join(path.dirname(FILE), x) : x), console }); return m.exports; }
function bad(G, quick) { const out = [], memo = {}, read = k => memo[k] || (memo[k] = G.glyphBrackets(PAGES[k].rows.slice(), PAGES[k].glyphs, PAGES[k].segs, PAGES[k].words)); /* (each page read once a run) */
  Object.keys(WANT).forEach(k => { const P = PAGES[k], got = G.glyphBrackets(P.rows, P.glyphs, P.segs, P.words).join('\n');
    if (got.indexOf(WANT[k]) < 0) out.push(k + ' is not read as ' + JSON.stringify(WANT[k]));
    /* (a page whose rows lost one of the bracket's characters: left exactly as it was) */
    if (/line$/.test(k)) return; /* (one bracket a page: a page of two reads the other) */
    const P2 = P.rows.map(r => r.replace(/[\uf8f6\uf8f9\uf8fc]/, ' ')), kept = G.glyphBrackets(P2, P.glyphs, P.segs, P.words);
    if (kept.join('\n') !== P2.join('\n')) out.push(k + ': a bracket whose characters the rows do not hold exactly is written all the same'); });
  Object.keys(SCHEME).forEach(k => { const P = PAGES[k], got = read(k).join('\n');
    SCHEME[k].forEach(([w, n]) => { if (got.split(w).length - 1 < n) out.push(k + ' is not read as ' + JSON.stringify(w) + (n > 1 ? ' ' + n + ' times' : '')); }); });
  if (quick && out.length) return out;
  /* (7367 June 2025 1 Q8's "(13/5, 0) and (−3/5, 0)": the first, read loosely and wider than its place, is not written over the second's line) */
  const q8 = PAGES['7367 June 2025 1 scheme Q8'];
  if (read('7367 June 2025 1 scheme Q8').some(r => /Obtains .*\u27e6.* and /.test(r) && !/ and \([\u2013\u2212]\u27e6f:3\u241f5\u27e7, 0\)/.test(r))) out.push('7367 June 2025 1 scheme Q8: a bracket read loosely is written over the line of the bracket after it');
  if (quick && out.length) return out;
  /* (a bracket read row by row leaves the columns around it in their places: Q8's "x = 1 ± 8/5" a row under it, its 8 and 5 still over each other) */
  const q8o = read('7367 June 2025 1 scheme Q8'), r8 = q8o.findIndex(r => r.trim() === '8');
  if (r8 < 0 || q8o[r8].lastIndexOf('8') !== q8.rows[r8].lastIndexOf('8')) out.push('7367 June 2025 1 scheme Q8: the rows around a bracket read row by row are moved');
  if (quick && out.length) return out;
  /* (one read row by row and written wider than its place, another bracket after it: each of its rows made as much wider, so that bracket's
     pieces keep their columns one to another, 7367 June 2025 2 Q13a's "⎡ r 0 ⎤ ⎡cos θ … / ⎢0 r ⎥ ⎢ sin θ") */
  const PC = /[\u239b-\u23ad\uf8eb-\uf8fe]/, nth = (r, n) => { let k = 0; const a = [...r]; for (let x = 0; x < a.length; x++) if (PC.test(a[x]) && ++k === n) return x; return -1; };
  const q13 = PAGES['7367 June 2025 2 scheme Q13a'], q13o = read('7367 June 2025 2 scheme Q13a'), h = q13o.findIndex(r => r.indexOf('\u27e6m:r 0\u241f0 r\u27e7') >= 0);
  if (h < 0 || nth(q13o[h], 1) - nth(q13o[h + 1], 1) !== nth(q13.rows[h], 3) - nth(q13.rows[h + 1], 3)) out.push('7367 June 2025 2 scheme Q13a: the matrix after one read row by row is pushed out of line');
  if (quick && out.length) return out;
  /* (a matrix read row by row only where its own rows hold its entries in order: 7367 June 2025 1 Q12d's (3 −1; 1 3), printed again beside it) */
  const m12 = '\u27e6x:3\u241e\u20131\u241f1\u241e3\u27e7', q12 = read('7367 June 2025 1 scheme Q12d').filter(r => r.indexOf(m12) >= 0);
  if (q12.some(r => /^\s*1 \u27e6x/.test(r)) || !q12.some(r => r.trim().indexOf('10 ' + m12) === 0)) out.push('7367 June 2025 1 scheme Q12d: a matrix is read from another matrix\'s rows: ' + JSON.stringify(q12.map(r => r.trim())));
  if (quick && out.length) return out;
  /* (a glyph of Symbol read by Symbol's table, its × as the rows print it; another font's same code left) */
  const sx = G.glyph(['\uf0b4', 0, 0, 1, 1, 10, 1, 'ABCDEF+SymbolMT']).c, wx = G.glyph(['\uf0b4', 0, 0, 1, 1, 10, 1, 'Wingdings']).c;
  if (sx !== '\u00d7' || wx !== '\uf0b4') out.push('Symbol\'s U+F0B4 is read as ' + JSON.stringify(sx) + ' and Wingdings\' as ' + JSON.stringify(wx) + ', not × and kept');
  if (quick && out.length) return out;
  /* (the dump and the reader look for every such piece, Symbol's own too) */
  const dump = fs.readFileSync(path.join(__dirname, '..', 'glyph-dump.py'), 'utf8'), pdfs = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8');
  if (dump.indexOf("\\uf0e6-\\uf0ef\\uf0f6-\\uf0fe") < 0) out.push('tools/glyph-dump.py does not dump a page whose pieces are Symbol\'s own');
  if (!/if \(geo && TALL_PIECE\.test\(t\)\)/.test(pdfs)) out.push('tools/gen/paper-pdfs.js dumps glyphs for private pieces only, not the Unicode pieces a scheme prints');
  if (quick && out.length) return out;
  /* (a formula sheet's x², its 2 beside the x, never taken for the bracket's power printed above: 1ST0's standard deviation, its bracket read, its x² kept) */
  const S = PAGES['Edexcel 1ST0 June 2022 1H formulae'], sd = G.glyphBrackets(S.rows, S.glyphs, S.segs, S.words);
  if (!sd.some(l => /\u2211 x2 \u2212\(\u27e6f:\u2211 x\u241fn\u27e7\)\u27e6p:2\u27e7/.test(l))) out.push('1ST0\'s standard deviation, under a root with a denominator beside it, is not read with its x² kept whole: ' + JSON.stringify(sd.filter(l => /deviation =/.test(l))));
  if (quick && out.length) return out;
  /* (a piece is never taken from another bracket: every page whose rows held as many left pieces as right of each kind still does, 7367 June 2025 1
     Q8's "(13/5, 0)" beside "(−3/5, 0)") */
  const PM = { '\uf8eb': '\u239b', '\uf8ec': '\u239c', '\uf8ed': '\u239d', '\uf8f6': '\u239e', '\uf8f7': '\u239f', '\uf8f8': '\u23a0', '\uf0e6': '\u239b', '\uf0e7': '\u239c', '\uf0e8': '\u239d', '\uf0f6': '\u239e', '\uf0f7': '\u239f', '\uf0f8': '\u23a0' };
  const even = rs => { const t = [...rs.join('')].map(c => PM[c] || c); return t.filter(c => '\u239b\u239c\u239d'.indexOf(c) >= 0).length === t.filter(c => '\u239e\u239f\u23a0'.indexOf(c) >= 0).length; };
  Object.keys(PAGES).forEach(k => { const P = PAGES[k], r0 = P.rows.slice(); if (even(r0) && !even(read(k))) out.push(k + ': a round bracket\'s piece taken from another bracket'); });
  return out; }
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = bad(load(src));
  [['span <= r1 - r0 + 8', 'span <= r1 - r0 + 1'], ['pow.length === 1 && pow[0].frac', 'false'], ['wants.indexOf(bag(inRect)) !== -1) hit', 'true) hit'], ['if (text && !stray)', 'if (false)'], ['if (!cuts && wants.indexOf', 'if (wants.indexOf'], ['if (hit.loose && T0.said.length > hit.to - hit.from', 'if (false'], ['const grid = inner0 ? null : gridOf(inside, inBars)', 'const grid = null'], ['more <= 12', 'more <= 0'], ['span(g) && over.indexOf(g) < 0 && under.indexOf(g) < 0', 'false'],
    /* (the mark schemes' brackets, 1 Jan: a piece set off its rectangle; a shorter span; Symbol's own pieces and signs) */
    ['else if (!cuts && wants.length > 1', 'else if (false && wants.length > 1'], ['Math.max(1, r1 - r0 - 2)', 'r1 - r0'], ['left.forEach(W => bounded(rows, W, f));', ''], ["if (lines && said.join('|') !== lines.join('|')) continue;", ''], ['rows = cut(big - big / 3);', 'rows = cut(big);'], ['for (let z = a + 1; z <= a + 8 && z < rows.length; z++)', 'for (let z = a + 1; z < a; z++)'], ["' '.repeat(j - i + more)", "' '.repeat(j - i)"], ['segs.filter(g => out(g)).sort(', 'segs.filter(g => !out(g)).sort('], ["(r === mid[0] ? W.c.padEnd(j - i) : ' '.repeat(j - i + more))", "(r === mid[0] ? W.c : '')"], ['if (rows.every(r => nums(r) &&', 'if (false && rows.every(r => nums(r) &&'], [' else need.push(null);', ';'], ["'\\uf0e6': '\\u239b',", ''],
    ['const read1 = (ch, font) => PRIVATE[ch] || symbolOf(ch, font) || ch;', 'const read1 = (ch, font) => PRIVATE[ch] || ch;']].forEach(([a, z]) => { const p = src.replace(a, z);
    if (p === src) out.push('the planted break found no rule to remove: ' + a); else if (!bad(load(p), true).length) out.push('the check passes with the rule removed: ' + a); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('glyph-brackets: ' + x)); console.log('glyph-brackets: ' + (o.length ? 'FAIL' : 'a tall bracket read from where its glyphs are')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
