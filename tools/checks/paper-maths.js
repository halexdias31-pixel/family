/* @family. — tools/checks/paper-maths.js A PAPER'S MATHS SURVIVES ITS IMPORT (owner, 6 Dec: a vector's brackets showed as boxes, a cube root
   read "3 64"). A made-up page, as pdftotext -layout, -bbox and pdftocairo -svg give it (its rows, its words with positions, its drawn lines),
   holding a column vector in Symbol's private-use bracket pieces, a fraction over a drawn bar, a power on the row above, and a cube root with
   its drawn radical, is read by tools/lib/paper-maths.js; each must come out as its marker and then as the site's markup
   (tools/gen/paper-pdfs.js html), with no private-use glyph left. Planted breaks: a lost bottom piece, a missing bar, a power set too far
   off, a markup step that drops the markers. because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const P = { tl: '\uf8eb', ml: '\uf8ec', bl: '\uf8ed', tr: '\uf8f6', mr: '\uf8f7', br: '\uf8f8' };
/* the made-up page: one column is 6pt, one row 14pt, a word's box 12pt high from its row's top */
function fixture(plant) {
  const rows = [
    '                   ' + P.tl + ' \u2212 4' + P.tr,
    '1      The vector ' + P.ml + P.ml + ' ' + P.mr + P.mr + ' moves P to Q.',
    '                   ' + (plant && plant.bottom ? ' ' : P.bl) + ' 5 ' + P.br,
    '',
    '                                     7',
    '2      Work out the value of                 [1 mark]',
    '                                     8',
    '',
    '                        ' + (plant && plant.far ? '        ' : '') + '2',
    '3      Expand    (x + 1)',
    '4      Work out      3 27 + 1',
    '5      A table of values         x       y',
    '                                 1       2',
    '                                 3       4',
    '                    1',
    '6      Find',
    '                    4',
    '                    3',
    '7      Find',
    '                    2',
    '9      y = x2 + 1'];
  const words = [], at = (t, col, row, o) => words.push(Object.assign({ t, x0: col * 6, x1: (col + t.length) * 6, y0: row * 14, y1: row * 14 + 12 }, o || {}));
  rows.forEach((r, i) => { if ([4, 6, 8, 10, 14, 16, 17, 19, 20].includes(i)) return; const re = /\S+/g; let m; while ((m = re.exec(r))) at(m[0], m.index, i); });
  at('7', 37, 4, { y0: 60, y1: 70 }); at('8', 37, 6, { y0: 72, y1: 82 });
  const pc = rows[8].indexOf('2'); at('2', pc, 8, { y0: 122, y1: 131 });
  ['4', 'Work', 'out'].forEach((t, k) => at(t, [0, 7, 12][k], 10));
  words.push({ t: '3', x0: 120, x1: 125, y0: 140, y1: 148 }, { t: '27', x0: 132, x1: 144, y0: 140, y1: 152 }, { t: '+', x0: 150, x1: 156, y0: 140, y1: 152 }, { t: '1', x0: 162, x1: 168, y0: 140, y1: 152 });
  /* a square root over a fraction: its bar, the fraction's bar, the stroke */
  at('1', 20, 14, { y0: 196, y1: 208 }); at('4', 20, 16, { y0: 214, y1: 224 });
  /* a power the layout kept on its base's row: y = x² + 1 */
  ['9', 'y', '='].forEach((t, k) => at(t, [0, 7, 9][k], 20)); at('x', 11, 20); at('+', 14, 20); at('1', 16, 20);
  words.push(plant && plant.flatpow ? { t: '2', x0: 72, x1: 78, y0: 280, y1: 292 } : { t: '2', x0: 72, x1: 77, y0: 278, y1: 286 });
  const segs0 = [{ x0: 119, y0: 250, x1: 127, y1: 250 }];
  /* a fraction whose numerator is a root (the square root of 3, over 2) */
  at('3', 20, 17, { y0: 238, y1: 248 }); at('2', 20, 19, { y0: 252, y1: 262 });
  if (!(plant && plant.rootless)) segs0.push({ x0: 116, y0: 249, x1: 119, y1: 236 }, { x0: 119, y0: 236, x1: 127, y1: 236 });
  const segs = segs0.concat([{ x0: 114, y0: 238, x1: 117, y1: 194 }, { x0: 117, y0: 194, x1: 129, y1: 194 }, { x0: 119, y0: 212, x1: 127, y1: 212 }, { x0: 127, y0: 152, x1: 130, y1: 139 }, { x0: 130, y0: 139, x1: 145, y1: 139 }]);
  if (!(plant && plant.nobar)) segs.push({ x0: 221, y0: 71, x1: 229, y1: 71 });
  /* a table's rule under its heading: words over and under it, but no fraction */
  segs.push({ x0: 190, y0: 165, x1: 260, y1: 165 });
  return { text: rows.join('\n'), geo: { words: [words], segs: [segs] } };
}
function faults(plant) {
  const out = [], M = require(path.join(ROOT, 'tools/lib/paper-maths.js')), html = require(path.join(ROOT, 'tools/gen/paper-pdfs.js')).html;
  const f = fixture(plant), got = M.layout(f.text, f.geo), rows = got.split('\n');
  const want = [[1, '1      The vector \u27e6v:\u22124\u241f5\u27e7 moves P to Q.', 'the column vector'],
    [5, '\u27e6f:7\u241f8\u27e7', 'the fraction 7 over 8'], [9, '(x + 1)\u27e6p:2\u27e7', 'the power of (x + 1)'], [10, '\u27e6r:3\u241f27\u27e7 + 1', 'the cube root of 27'], [15, '\u27e6s:\u27e6f:1\u241f4\u27e7\u27e7', 'the square root of a quarter'], [18, '\u27e6f:\u27e6s:3\u27e7\u241f2\u27e7', 'the square root of 3 over 2'], [20, 'y = x\u27e6p:2\u27e7 + 1', 'the power on its base\'s row']];
  want.forEach(([r, w, what]) => { if ((rows[r] || '').indexOf(w) === -1) out.push(what + ' was not read: row ' + r + ' is ' + JSON.stringify(rows[r])); });
  if (require('../lib/site-re.js')('js/shared-lost.js', 'LOST_GLYPH_').test(got)) out.push('a private-use glyph is left in the text');
  if (/\u27e6f:/.test(rows.slice(11, 14).join('\n'))) out.push('a table\'s column was read as a fraction');
  const h = (plant && plant.html ? plant.html : html)(rows.filter(r => r.trim()).join('\n'));
  [['m-vec', 'a vector'], ['m-frac', 'a fraction'], ['<sup>2</sup>', 'a power'], ['<sup>3</sup>\u221a', 'a root'], ['\u221a<span style="border-top:1px solid currentColor"><span class="m-frac"', 'a root over a fraction']].forEach(([w, what]) => { if (h.indexOf(w) === -1) out.push(what + ' is not in the markup'); });
  if (/\u27e6|\u27e7/.test(h)) out.push('a marker is left in the markup');
  /* a font read by its own map: MT Extra's recurring dot at U+F026 */
  const pieces = [{ pg: 0, top: 10, left: 10, family: 'AB+Arial', t: 'accept' }, { pg: 0, top: 10, left: 50, family: plant && plant.font ? 'AB+Arial' : 'CD+MT-Extra', t: '\uf026' }];
  /* and a code other fonts share ("1"), read only where that font prints it */
  /* a bracket font whose /Differences names its line-break code: the layout's breaks stay; a barcode's run and a stray control code go */
  const E46 = [{ family: 'AdvP4C4E46', map: { 10: 'C2', 3: 'C3' } }], brk = [{ pg: 0, top: 5, left: 5, family: 'X+AdvP4C4E46', t: 'a' }];
  if (M.fontFix('x\ny', brk, E46) !== 'x\ny') out.push('a line break was read as a glyph');
  /* a bar set ahead of its letter follows it (x̄, not ̄x) */
  const bar = M.page(plant && plant.bar ? 'their x\u0305 here' : 'their \u0305\ud835\udc65 here');
  if (bar !== 'their \ud835\udc65\u0305 here') out.push('a mean bar is not after its letter: ' + JSON.stringify(bar));
  /* MT Extra's empty glyph between two bracketed columns is the scalar product's dot */
  const sp = M.page(plant && plant.dot ? '\u23a2 0 \u23a5 x\ufffd\u23a2 1 \u23a5 = 2' : '\u23a2 0 \u23a5 \ufffd\u23a2 1 \u23a5 = 2');
  if (sp !== '\u23a2 0 \u23a5 \u22c5\u23a2 1 \u23a5 = 2') out.push('a scalar product dot was not read: ' + JSON.stringify(sp));
  if (M.page('q \u0008\ufffd\ufffd\ufffd\ufffd r\u0007s') !== 'q  rs') out.push('a barcode run or stray control code was kept: ' + JSON.stringify(M.page('q \u0008\ufffd\ufffd\ufffd\ufffd r\u0007s')));
  /* Cambria Math's ToUnicode as Word writes it: a tall bracket as <FFFD>, a math letter twice; mended by glyph number */
  const CM = '<0D6B> <FFFD>\n<' + (plant && plant.cid ? '0D99' : '0D6F') + '> <FFFD>\n<074E> <D835DC5FD835DC5F>\n<0066> <00660066>';
  const cm = require(path.join(ROOT, 'tools/lib/pdf-encodings.js')).cmapFix(CM, require(path.join(ROOT, 'tools/lib/pdf-encodings.js')).CAMBRIA_GLYPHS);
  if (cm !== '<0D6B> <0028>\n<0D6F> <0029>\n<074E> <D835DC5F>\n<0066> <00660066>') out.push('Cambria Math\'s ToUnicode was not mended: ' + JSON.stringify(cm));
  /* one code, two fonts: \u0002 is ≤ in the maths font and ° in the degree font of the same paper; each read where its font prints it */
  const two = [{ family: 'AdvP4C4E74', map: { 2: 'C20' } }].concat(plant && plant.degree ? [] : [{ family: 'AdvPS0601', map: { 2: 'C176' } }]);
  const tp = [{ pg: 0, top: 5, left: 5, family: 'X+Arial', t: 'sin 30' }, { pg: 0, top: 5, left: 40, family: 'X+AdvPS0601', t: '' }, { pg: 0, top: 5, left: 50, family: 'X+Arial', t: ')' },
    { pg: 0, top: 30, left: 5, family: 'X+Arial', t: 'x' }, { pg: 0, top: 30, left: 20, family: 'X+AdvP4C4E74', t: '' }, { pg: 0, top: 30, left: 40, family: 'X+Arial', t: 'y' }];
  const tw = M.fontFix('sin 30\u0002)\nx \u0002 y', tp, two);
  if (tw !== 'sin 30\u00b0)\nx \u2264 y') out.push('a code two fonts share was read as one: ' + JSON.stringify(tw));
  /* a piece with no words beside it (∞ over a ∑) is read where the page's positions put it on its rows */
  const lr = ['alpha     beta', 'gamma     delta', '          1', 'epsilon   zeta', 'theta     iota'], lp = [];
  lr.forEach((r, i) => { const re = /\S+/g; let m; while ((m = re.exec(r))) if (m[0] !== '1') lp.push({ pg: 0, top: i * 20, left: m.index * 5, family: 'X+Arial', t: m[0] }); });
  lp.push({ pg: 0, top: 100, left: 0, family: 'X+Arial', t: 'section 1' });
  lp.push({ pg: 0, top: plant && plant.lone ? 80 : 40, left: 50, family: 'X+AdvP4C4E74', t: '1' });
  const lone = M.fontFix(lr.join('\n') + '\nsection 1', lp, [{ family: 'AdvP4C4E74', map: { 49: 'one' } }]);
  if (lone.split('\n')[2] !== '          \u221e' || !/section 1$/.test(lone)) out.push('a lone piece was not read in place: ' + JSON.stringify(lone));
  /* two glyphs named one letter: Cambria's italic n named l takes the letter its glyph number stands for */
  const E2 = require(path.join(ROOT, 'tools/lib/pdf-encodings.js')), two2 = E2.cmapFix('<0747> <D835DC58D835DC58>\n<0748> <D835DC59D835DC59>\n<' + (plant && plant.nstep ? '08FF' : '074A') + '> <D835DC59D835DC59>\n<0749> <D835DC5AD835DC5A>', E2.CAMBRIA_GLYPHS);
  if (!/<074A> <D835DC5B>/.test(two2 || '')) out.push('a glyph named as another letter was kept: ' + JSON.stringify(two2));
  /* Word's ActualText naming a math letter as another, twice, is emptied (the glyph's own map then reads) */
  const at = '/Span<</ActualText<FEFFD835DC51D835DC51>>> BDC <0723>Tj EMC /Span<</ActualText<FEFF0041>>> BDC';
  if (E2.actualFix('/Span<</ActualText<FEFFD835DC34D835DC34D835DC34D835DC34>>> BDC') !== '/Span <<>> BDC') out.push('a run of doubled ActualText letters was kept');
  if (E2.actualFix('/Span <</ActualText (\u00fe\u00ff\u00d85\u00dcQ\u00d85\u00dcQ)>>BDC') !== '/Span <<>> BDC') out.push('a doubled ActualText written as a literal string was kept');
  if (E2.actualFix(plant && plant.actual ? at.replace('D835DC51D835DC51', 'D835DC51D835DC52') : at) !== '/Span <<>> BDC <0723>Tj EMC /Span<</ActualText<FEFF0041>>> BDC') out.push('a doubled ActualText was kept');
  /* a radical set as a glyph (a 3B2 font's p) whose top meets a bar: a root over what the bar covers */
  const gr = M.drawn([{ t: 'p', x0: plant && plant.sign ? 80 : 100, x1: plant && plant.sign ? 88 : 108, y0: 100, y1: 111 }, { t: 'n', x0: 109, x1: 114, y0: 108.2, y1: 118 }], [{ x0: 108.5, y0: 108, x1: 114.5, y1: 108, glyph: true }]);
  if (!gr.roots.length || gr.roots[0].under.join() !== 'n') out.push('a glyph radical was not read: ' + JSON.stringify(gr.roots));
  /* PEARSON'S NUMBERING (1MA1): a backspace after a number, a page pushed right by an upright margin note, a number before a small letter
     or a figure, a page's own number at its foot: every question read, in order */
  const pp = ['1   Work out 3 + 4', '      2', '*P1*', '\f2\t\b   y', '   Find y.', '\f          3 (a) Write 7', 'DO NOT WRITE IN THIS AREA', '          (b) Write 8',
    '\f' + (plant && plant.pearson ? '6' : '4') + ' y is directly proportional to x.', '\f5 7 kg of carrots cost 480p'].join('\n');
  const pids = require(path.join(ROOT, 'tools/gen/paper-pdfs.js')).parts(pp, 'P-1MA1-X').map(x => x.id.split('-').pop()).join(' ');
  if (pids !== '1 2 3a 3b 4 5') out.push('Pearson\'s numbering was not read: ' + pids);
  /* a part's marks are a bracket standing apart, never a function's argument ("Find f(23)") */
  const mk = require(path.join(ROOT, 'tools/gen/paper-pdfs.js')).marksOf('Find f(23)\nFind g (7)\n        . . . . .(' + (plant && plant.arg ? '2' : '1') + ')');
  if (mk !== 1) out.push('a part\'s marks read as ' + mk + ', not 1');
  /* its codes by this paper's /Differences: 33 and 49 draw the glyphs the font names exclam and one (→ and ∞) */
  const ENC = [{ family: 'AdvP4C4E74', map: { 33: 'exclam', 49: 'one' } }];
  const adv = [{ pg: 0, top: 5, left: 5, family: 'X+Arial', t: 'as n' }, { pg: 0, top: 5, left: 40, family: 'X+AdvP4C4E74', t: '!' }, { pg: 0, top: 5, left: 60, family: plant && plant.font ? 'X+Arial' : 'X+AdvP4C4E74', t: '1' }, { pg: 0, top: 30, left: 5, family: 'X+Arial', t: 'part 1' }];
  if (M.fontFix('as n ! 1\npart 1', adv, ENC) !== 'as n \u2192 \u221e\npart 1') out.push('a shared code was not read by its font: ' + JSON.stringify(M.fontFix('as n ! 1\npart 1', adv, ENC)));
  if (M.fontFix('accept 6.53\uf026 ]', pieces) !== 'accept 6.53\u0307 ]') out.push('a font\'s own map was not read: ' + JSON.stringify(M.fontFix('accept 6.53\uf026 ]', pieces)));
  /* A SUBSCRIPT SET ON ITS BASE'S ROW (owner, 21 Dec: Iteration's "un + 1"): u with n + 1 lowered, then u with 1 lowered; two statements a wide gap apart are two lines */
  const sw = [{ t: 'u', x0: 132, x1: 138, y0: 189, y1: 200 }, { t: 'n', x0: 138, x1: 142, y0: plant && plant.flatsub ? 189 : 194.8, y1: plant && plant.flatsub ? 200 : 202 }, { t: '+', x0: 144, x1: 148.6, y0: 194.4, y1: 201.3 }, { t: '1', x0: 150.5, x1: 154.7, y0: 194.4, y1: 201.3 },
    { t: '=', x0: 159, x1: 166, y0: 189.8, y1: 199.8 }, { t: '3', x0: 170, x1: 176, y0: 189, y1: 200 }, { t: 'u', x0: 276, x1: 282, y0: 189, y1: 200 }, { t: '1', x0: 282.3, x1: 286.5, y0: 194.4, y1: 201.3 }, { t: '=', x0: 288, x1: 295, y0: 189.8, y1: 199.8 }, { t: '4', x0: 297, x1: 303, y0: 189, y1: 200 }];
  const sp2 = M.page('   un + 1 = 3                      u1 = 4', sw, []).split('\n').map(r => r.trim());
  if (sp2[0] !== 'u\u27e6d:n+1\u27e7 = 3' || sp2[1] !== 'u\u27e6d:1\u27e7 = 4') out.push('a subscript on its base\'s row was not read: ' + JSON.stringify(sp2));
  if (!require(path.join(ROOT, 'js/shared-lost.js')).flatMaths_(plant && plant.flatsub ? '<p>u<sub>n+1</sub> = 3</p>' : '<p>un + 1 = 3</p>')) out.push('flattened notation ("un + 1 =") is not withheld (js/shared-lost.js flatMaths_)');
  /* a held figure the paper's own "[1 mark]" contradicts is corrected, not left (tools/gen/paper-pdfs.js judge) */
  const J = require(path.join(ROOT, 'tools/gen/paper-pdfs.js'));
  const jr = J.judge([{ row_id: 'Q-X-1-1', marks: '4' }], [{ place: '1', id: 'Q-X-1-1', marks: 1, sure: !(plant && plant.unsure), words: 'w', answer: 'a' }], true);
  if (!jr.fix || String(jr.fix) !== 'Q-X-1-1,1') out.push('held marks the paper contradicts were not corrected: ' + JSON.stringify(jr.fix));
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  fail: 'past-paper maths is lost at import', pass: 'vectors, fractions, powers and roots read from the page',
  breaks: [{ what: 'a vector lost its bottom piece', bottom: true }, { what: 'a fraction with no drawn bar', nobar: true }, { what: 'a power set far from its base', far: true }, { what: 'a font not known by its name', font: true }, { what: 'a root over a numerator not drawn', rootless: true }, { what: 'a figure set level with its base', flatpow: true }, { what: 'a Cambria glyph not in the map', cid: true }, { what: 'the degree font not known', degree: true }, { what: 'a lone piece set on another row', lone: true }, { what: 'a glyph far off the letters\' step', nstep: true }, { what: 'an ActualText of two letters', actual: true }, { what: 'a bar on the wrong letter', bar: true }, { what: 'a radical sign away from its bar', sign: true }, { what: 'a box not between two columns', dot: true }, { what: 'a question number out of order', pearson: true }, { what: 'marks of 2 where 1 is printed', arg: true }, { what: 'a root that loses its fraction', html: s => require(path.join(ROOT, 'tools/gen/paper-pdfs.js')).html(s.replace(/\u27e6s:\u27e6f:1\u241f4\u27e7\u27e7/, '\u27e6s:1 4\u27e7')) },
    { what: 'printed marks not sure', unsure: true }, { what: 'a subscript set on the line', flatsub: true }, { what: 'markup that drops the markers', html: s => s.split('\n').map(l => '<p>' + l.replace(/\u27e6[^\u27e7]*\u27e7/g, '') + '</p>').join('') }]
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('paper-maths: ' + x));
  const missed = module.exports.breaks.filter(b => !faults(b).length).map(b => b.what);
  missed.forEach(w => console.error('paper-maths: a planted break was not caught: ' + w));
  console.log('paper-maths: ' + (f.length || missed.length ? 'FAIL' : 'vectors, fractions, powers and roots read; ' + module.exports.breaks.length + ' planted breaks caught'));
  process.exit(f.length || missed.length ? 1 : 0);
}
