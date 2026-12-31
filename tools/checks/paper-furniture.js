/* @family. — tools/checks/paper-furniture.js A PAGE'S EDGE AND ANSWER LINES ARE NEVER A QUESTION'S WORDS (owner, 22 Dec: ~2,700 board questions
   withheld for a private glyph that was only Pearson's Wingdings 2 margin hatch on the barcode's line, "\uf0a2\uf0a2\uf0a2\uf0a2  *P69554A0328*  Turn over";
   AQA's "*02*" and its "Do not write / outside the / box"; dotted answer lines spaced out, ". . . . ." and "Cost £ … . . ."; OCR's "Your
   answer"; an essay's "using an appropriate diagram(s)" read as a figure it shows). tools/gen/paper-pdfs.js words drops them, js/shared-lost.js
   learnFigNeed_ reads no figure in such an ask; a science paper is read with its maths ("× 10−15" was flat) and a chemical name is no flat maths. Made-up lines; planted: the edge kept, the leaders kept, the ask read as a figure. because: owner */
'use strict';
const KEEP = ['Calculate how much copper is required to make 50 kg of brass.', 'Felted wool fabric hat', 'Give two factors that affect the rate.'];
const DROP = ['\uf0a2\uf0a2\uf0a2\uf0a2        *P69554A0328*          Turn over', 'Answer … . . . . . . . . . . . . kg', 'Cost £ … . . . . . . . . . . .', '(i) … . . . . . . . . .',
  'Driven gear … . . . . . . . . RPM', '*02*', 'Do not write', '3                          outside the', 'box', 'Your answer', 'Answer                  cm2', '1. … . . . . . . . . . . . . . . . . . . .', '\u2032\u2032\u2032\u2032        *P75437A0520*          Turn over',
  /* a publisher's line read mid-line (26 Dec: ~1,464 papers hidden for copyright) */ 'Copyright \u00a9 2019 AQA and its licensors. All rights reserved.', 'UCLES 2021 9709/12/M/J/21', 'P12345A \u00a9 2020 Pearson Education Ltd.', '\u00a9 OCR 2025 H556/01 Jun25',
  /* AQA's page code (29 Dec: AQA 7366 June 2022 2S, "(JUN2273662S01)" in question 1) */ '(JUN2273662S01)', '(NOV2084652F01)'];
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), L = require('../../js/shared-lost.js'), out = [];
  const words = plant === 'edge' ? t => t : P.words, fig = plant === 'ask' ? t => /diagram/.test(t) : L.learnFigNeed_;
  const got = words(KEEP.concat(DROP).join('\n')).split('\n');
  KEEP.forEach(k => { if (got.indexOf(k) < 0) out.push('a line of the question was dropped: ' + JSON.stringify(k)); });
  got.filter(l => KEEP.indexOf(l) < 0).forEach(l => out.push('a page\'s edge or answer line kept as words: ' + JSON.stringify(l)));
  if (/\uf0a2/.test(words('The tank \uf0a2\uf0a2\uf0a2 holds water.'))) out.push('a margin hatch run kept inside a line');
  if (fig('Evaluate, using an appropriate diagram(s) and the information in Extract 2, the impact.')) out.push('"using an appropriate diagram(s)" read as a figure shown');
  if (!/<line[\s\S]*<line[\s\S]*>x<[\s\S]*>y</.test(plant === 'ask' ? '' : L.sketchAxes_('<p>Sketch the graph of <i>y</i> = <i>x</i><sup>2</sup> + 2</p>')) || L.sketchAxes_('<p>Work out the area.</p>')) out.push('a graph to sketch is given no axes to sketch on (an empty box: 1MA1 June 2025 2F 28), or another question is');
  if (fig('Discuss whether or not a frequency polygon would be an appropriate diagram to use.')) out.push('"an appropriate diagram" weighed in the words read as a figure shown');
  if (plant !== 'ask' && (!P.MATHS_PRINT.test('Every 1 mm2 of surface area requires 2 \u00d7 10\u20134 cm3 of paint.') || P.MATHS_PRINT.test('The policy changed in 2010 for 3 regions.'))) out.push('a paper of another subject that prints maths ("2 × 10–4 cm3") is not read with its maths');
  { const pg = P.picturedPages('page   num  type   width height\n----\n   2     0 stencil   396 12696\n   3     1 image    1654  2339'); if (plant !== 'edge' && (pg.has(1) || !pg.has(2))) out.push('a page holding only a margin strip is read by OCR (junk words), or a scanned page is not'); }
  { const w = { html: '<p>Use Fig. 3 to describe the coast.</p>' }, w2 = { html: '<p>Use Fig. 3 again.</p>' }, book = [{ name: '3', png: 'QUJD', mime: 'jpeg' }];
    if (plant !== 'edge') { P.withBookFigs(w, { place: '2' }, [], book, new Set()); P.withBookFigs(w2, { place: '2' }, [{ q: 2, name: '3' }], book, new Set()); }
    if (!/data:image\/jpeg;base64,QUJD/.test(w.html) || /img/.test(w2.html)) out.push('a question naming "Fig. 3" from its resource booklet gets no figure, or gets it beside its own Fig. 3'); }
  { const held = [{ row_id: 'Q-X-1', question: '1' }, { row_id: 'Q-X-2', question: '2' }], g = n => ({ id: 'Q-X-' + n, place: String(n), words: 'Explore how the poet…', marks: 32 });
    const made = plant === 'edge' ? [] : P.newPrinted('P-X', held, [g(1), g(2), g(3), g(4)], new Set()), stray = P.newPrinted('P-X', held, [g(1), g(2), g(7)], new Set());
    if (made.map(c => c.row_id).join() !== 'Q-X-3,Q-X-4' || made[0].marks !== '32' || stray.length) out.push('a held paper\'s printed questions no row holds get no new cards, or a stray number gets one');
    /* a part newly read inside a held question (9BS0 June 2023 1, 2c) gets its row; one with no marks does not */
    { const h2 = [{ row_id: 'Q-X-2a', question: '2', part: 'a' }, { row_id: 'Q-X-2b', question: '2', part: 'b' }], gp = (pl, m) => ({ id: 'Q-X-' + pl, place: pl, words: 'Explain …', marks: m });
      const mid = plant === 'edge' ? [] : P.newPrinted('P-X', h2, [gp('2a', 2), gp('2b', 2), gp('2c', 4), gp('2d', 0)], new Set());
      if (mid.map(c => c.row_id).join() !== 'Q-X-2c') out.push('a part newly read inside a held question gets no row, or a part with no marks does'); }
    const t = P.parts(['1     Robert Browning', 'Explore how Browning presents …   [32]', '2     Emily Dickinson', 'Explore how Dickinson presents …   [32]', '             3            Seamus Heaney', 'Explore how Heaney presents …   [32]'].join('\n'), 'P-X');
    const variant = (from, to) => { const M = require('module'), f = require.resolve('../gen/paper-pdfs.js'), m = new M(f, module); m.filename = f; m.paths = M._nodeModulePaths(require('path').dirname(f));
      const src = require('fs').readFileSync(f, 'utf8'); if (src.indexOf(from) < 0) throw new Error('plant not found: ' + from); m._compile(src.replace(from, to), f); return m.exports; };
    /* THREE RAISED ROWS OVER A LABEL ARE ITS OWN (1MA1 June 2024 1H Q20: "2n", "( 2)", "5" printed over "20 2 x = 3 2y =" were left in Q19) */
    { const Pr = plant === 'raised' ? variant('L.length - k <= 3) { above', 'L.length - k <= 2) { above') : P;
      const r = Pr.parts(['1      Find the ratio AB : AD', '', '(Total for Question 1 is 3 marks)', '         2n', '                           ( 2)', '                                  5', ' 2 2 x = 3          2y =', 'Given that x + y = 8'].join('\n'), 'P-X');
      if (r.length !== 2 || /2n/.test(r[0].text) || !/2n/.test(r[1].text)) out.push('rows raised over a question\'s number (its powers) are left in the question before'); }
    { const Pt = plant === 'time' ? variant("if (m && !loose && !dotted && /^\\s*(?:hours?|minutes?|mins?)\\b/i.test(line.slice(m[0].length))) m = null;", '') : P;
      const c = Pt.parts(['Time allowed:', '  1 hour 30 minutes to complete both papers.', 'Instructions', '1      The discrete random variable X …   [1 mark]'].join('\n'), 'P-X');
      if (c.length !== 1 || !/^\s*The discrete random variable/.test(c[0].text)) out.push('a cover\'s time allowed ("1 hour 30 minutes") is read as question 1'); }
    if (t.length !== 3) out.push('a set text\'s option set in from the margin ("             3            Seamus Heaney") is read into the question before'); }
  { const BP = require('../lib/board-papers.js'), lay = require('../lib/sources.js').load().byId('OCR'), h = '<span>2024 - June series</span><a href="/Images/1-question-paper-x.pdf">Question paper - X</a> <span class="unit-code">J384/03</span><a href="/Images/2-question-paper-x-resource-booklet.pdf">Question paper - X resource booklet</a> <span class="unit-code">J384/03</span>';
    const f = plant === 'edge' ? [] : BP.files(lay, h, 'https://www.ocr.org.uk/a/');
    if (!f.some(x => x.role === 'insert' && /resource-booklet/.test(x.url)) || !f.some(x => x.role === 'qp' && /1-question-paper-x\.pdf/.test(x.url))) out.push('a board\'s resource booklet listed as a question paper is not read as the paper\'s insert'); }
  { const bp = plant === 'edge' ? q => q : P.boxParts, t = 'A farmer is packing eggs.\nHow many boxes can the farmer fill?\n        full boxes\n                                        1 mark\nHow many eggs will be left over?\n        left over\n                                        1 mark';
    const got = bp([{ q: '7', part: '', id: 'Q-X-7', text: t }, { q: '8', part: '', id: 'Q-X-8', text: 'Work out 35% of 400\n        1 mark' }]);
    if (got.map(x => x.id).join() !== 'Q-X-7a,Q-X-7b,Q-X-8' || !/left over/.test(got[1].text) || /left over/.test(got[0].text)) out.push('an STA question of two answer boxes, each its own mark, is not read as parts a and b'); }
  if (!fig('The diagram shows a prism with volume 24 cm3')) out.push('"The diagram shows" no longer read as a figure');
  if (plant !== 'ask' && L.flatMaths_('<p>Prop-2-en-1-ol forms a polymer.</p>')) out.push('a chemical name\'s locant ("en-1-ol") read as flattened maths');
  if (!['Physics', 'Chemistry', 'Biology', 'Combined Science'].every(x => P.MATHS_SUBJECTS.test(x))) out.push('a science paper is not read with its maths (powers and subscripts flattened)');
  const E = require('../lib/paper-maths.js').FONT_MAPS.find(f => f.family.test('SZPFUD+EuclidMathTwo'.replace(/^[A-Z]{6}\+/, '')));
  if (!E || E.map['\uf084'] !== '≤') out.push('Euclid Math Two\'s less-or-equal (its 0x84) is not read, so an inequality is withheld for a private glyph');
  if (!/2x\u27e6p:2\u27e7/.test(require('../lib/paper-maths.js').applyInline(['the graph of y = 2x2   and a line'], [{ base: 'x', pow: '2', next: 'and', y: 1 }])[0])) out.push('a power after a letter with its coefficient ("y = 2x2") is left on the line');
  if (require('../lib/paper-maths.js').fontGlyphs('Tick (\uf0fc) one box.', [{ t: '\uf0fc', family: 'ABCDEF+Wingdings-Regular' }], /Wingdings/i) !== 'Tick (\u2713) one box.') out.push('a science paper read with its maths reads its Wingdings tick as a Symbol piece');
  const X = require('../lib/paper-maths.js').FONT_MAPS.find(f => f.family.test('MT-Extra'));
  if (!X || X.map['\uf072'] !== '→' || X.map['\uf075'] !== '\u23af') out.push('MT Extra\'s over-arrow pieces are not read (a vector withheld for a private glyph)');
  if (!/\(\u2212\u27e6f:1\u241f2\u27e7, \u2212\u27e6f:1\u241f8\u27e7\)/.test(require('../lib/paper-maths.js').page([' \uf8eb 1   1\uf8f6', ' \uf8ec\u2212 , \u2212 \uf8f7', ' \uf8ed 2   8\uf8f8'].join('\n')))) out.push('a point of fractions in tall brackets ("(−1/2, −1/8)") is left as bracket pieces');
  if (!/\(\u22121, \u2212\u27e6f:1\u241f3\u27e7\)/.test(require('../lib/paper-maths.js').page([' \uf8eb      1\uf8f6', ' \uf8ec\u2212 1, \u2212  \uf8f7', ' \uf8ed      3\uf8f8'].join('\n')))) out.push('a point mixing a whole number and a fraction in tall brackets ("(−1, −1/3)") is left as pieces');
  if (!/\u27e6v:2 \+ 3\u03bb\u241f1\u2212\u03bb\u241f4\u27e7/.test(require('../lib/paper-maths.js').page(['\uf8eb 2 + 3\u03bb\uf8f6', '\uf8ec 1 \u2212 \u03bb\uf8f7', '\uf8ed   4  \uf8f8'].join('\n')))) out.push('a column vector of short sums ("2 + 3λ") is left as bracket pieces');
  if (!/for +\u27e6a:DQ\u27e7 =/.test(require('../lib/paper-maths.js').page(['     \u23af\u23af\u2192', 'for  DQ = 1/2'].join('\n')))) out.push('a vector\'s arrow is not set over its letters');
  /* a column vector drawn in a font's named bracket pieces (AQA 7367's AdvP4C4E46, laid out as cmex: "two" its left top piece), read by where
     each piece is on the page; and a matrix's rows of entries in bracket pieces (made-up lines and positions, 8px a column, 12px a row) */
  { const M = require('../lib/paper-maths.js'), at = (t, r, c, h, fam) => ({ pg: 0, top: 100 + 12 * r, left: 10 + 8 * c, width: 8 * t.length, height: h || 12, family: fam || 'ABCDEF+Arial', t });
    const rows = ['Firstline marker', '                 2 3', '                   8', '                 6 7', 'Theline equation 4 9 5 where', '                   c', 'Lastline closing'];
    const E = 'ABCDEF+AdvP4C4E46', pcs = [at('Firstline', 0, 0), at('marker', 0, 10), at('Theline', 4, 0), at('equation', 4, 8), at('where', 4, 23), at('Lastline', 6, 0), at('closing', 6, 9),
      at('8', 2, 19), at('9', 4, 19), at('c', 5, 19), at('2', 1, 17, 19, E), at('6', 3, 17, 19, E), at('4', 4, 17, 19, E), at('3', 1, 21, 19, E), at('7', 3, 21, 19, E), at('5', 4, 21, 19, E)];
    const enc = plant === 'flat' ? [] : [{ family: 'AdvP4C4E46', map: { 50: 'two', 51: 'three', 52: 'four', 53: 'five', 54: 'six', 55: 'seven' } }];
    if (!/equation +\u27e6m:8\u241f9\u241fc\u27e7 +where/.test(M.fontFix(rows.join('\n'), pcs, enc))) out.push('a column vector in a font\'s named bracket pieces is read flat ("r = 4 9 5")');
    if (!/\u27e6x:1\u241e1\u241e2\u241f0\u241e1\u241e0\u241f3\u241e1\u241e1\u27e7/.test(M.page(['    \uf8ee1 1 2\uf8f9', 'U = \uf8ef0 1 0\uf8fa', '    \uf8f03 1 1\uf8fb'].join('\n')))) out.push('a matrix in bracket pieces is not read as a matrix (rows and columns)');
    if (M.toPlain('\u27e6x:1\u241e2\u241f3\u241e4\u27e7') !== '[1, 2; 3, 4]' || !/m-mat/.test(M.toHtml('\u27e6x:1\u241e2\u241f3\u241e4\u27e7'))) out.push('a matrix marker is not typeset (its rows and columns)'); }
  /* an Advent Pi font's Latin letter printed as its Greek glyph ("eigenvalues l1" for λ1), only where that font prints it */
  { const M = require('../lib/paper-maths.js'), pc = [{ pg: 0, top: 100, left: 10, family: 'ABCDEF+AdvArial', t: 'The eigenvalues are' }, { pg: 0, top: 100, left: 200, family: 'ABCDEF+AdvPi1', t: 'l' },
      { pg: 0, top: 100, left: 220, family: 'ABCDEF+AdvArial', t: 'respectively.' }, { pg: 0, top: 112, left: 10, family: 'ABCDEF+AdvArial', t: 'The line' }, { pg: 0, top: 112, left: 80, family: 'ABCDEF+AdvPS2B42', t: 'l' }];
    const got = M.fontFix('The eigenvalues are l respectively.\nThe line l here', plant === 'flat' ? pc.map(x => Object.assign({}, x, { family: 'ABCDEF+AdvArial' })) : pc, []);
    if (!/are \u03bb respectively/.test(got) || !/line l here/.test(got)) out.push('an Advent Pi font\'s Greek letter is read as its Latin code ("eigenvalues l1"), or another font\'s l read as λ'); }
  /* a row of tall brackets the layout squeezed (each bottom piece further right), a signed fraction in tall brackets alone ("i(−3π/4)"),
     and a code only a font other than the one asked for prints, left as it is (it read "\u0000other") */
  { const M = require('../lib/paper-maths.js'), sq = ['                   \uf8ee \u22123\uf8f9 \uf8ee \u22122 \uf8f9 \uf8ee18 \uf8f9', '                  \uf8ef \uf8fa \uf8ef \uf8fa \uf8ef \uf8fa', '        u \u00d7 v   = \uf8ef \u22129 \uf8fa \u00d7 \uf8ef \u22123\uf8fa = \uf8ef \u22126 \uf8fa', '                   \uf8ef\uf8f0 0 \uf8fa\uf8fb \uf8ef\uf8f0 \u22122 \uf8fa\uf8fb \uf8ef\uf8f0 \u22129 \uf8fa\uf8fb'];
    if (plant !== 'flat' && !/\u27e6m:18\u241f\u22126\u241f\u22129\u27e7/.test(M.page(sq.join('\n')))) out.push('a squeezed row of tall brackets pairs a top piece with the wrong bottom piece');
    if (!/\(\u2212\u27e6f:3\u03c0\u241f4\u27e7\)/.test(M.page([' \uf8eb 3\u03c0\uf8f6', 'i\uf8ec \u2212  \uf8f7', ' \uf8ed 4 \uf8f8'].join('\n')))) out.push('a signed fraction alone in tall brackets ("i(−3π/4)") is left as pieces');
    if (M.fontGlyphs('AB \uf075\uf072', [{ t: '\uf075\uf072', family: 'ABCDEF+MT-Extra' }], /Wingdings/i) !== 'AB \uf075\uf072') out.push('a code only another font prints is replaced by a placeholder word'); }
  const T = P.wordsHtml('Index of export prices   Index of import prices\nAustralia     110     108\nNigeria     84     92\nUK     102     96\nA     Australia\nB     Nigeria\nC     UK');
  if (!/<td>Nigeria<\/td><td>84<\/td><td>92<\/td>/.test(T) || /<td>A<\/td>/.test(T)) out.push('a table read as lines (its columns lost), or a choice list made a table');
  /* a figure taken out for third-party copyright: its note stays in the words and the question is withheld, in each board's wording */
  { const lost = plant === 'copy' ? /\bcannot be reproduced\b[^.<]{0,40}\bcopyright\b/i : L.LEARN_LOST_MARK_;
    ['This figure cannot be reproduced due to third-party copyright restrictions.', 'Figure 2 has been removed due to third party copyright restrictions.', 'The image has been omitted for third-party copyright reasons.'].forEach(n => {
      if (words(n) !== n || !lost.test(n)) out.push('a figure taken out for copyright is not withheld (its note dropped, or not read): ' + JSON.stringify(n)); }); }
  /* the note broken across two lines (OCR J352/11 June 2022, 29 Dec): read as one, so the question is withheld */
  { const w = (plant === 'split' ? t => t : words)('Hurley, pp 4 -5. Item removed due to third\nparty copyright restrictions.\nPenguin Books Ltd. Item removed\ndue to third party copyright restrictions.');
    if (w.split('\n').some(l => !L.LEARN_LOST_MARK_.test(l))) out.push('a copyright removal note broken across lines is not read as one (the question shown without its extract)');
    /* a row stored before the reader joined it: the site withholds it all the same */
    const lost = plant === 'para' ? /\bremoved\b[^.<]{0,60}\bcopyright\b/i : L.LEARN_LOST_MARK_;
    ['<p>Hurley, pp 4 -5. Item removed due to third</p><p>party copyright restrictions.</p>', '<p>Item removed due to third<br>party copyright restrictions.</p>'].forEach(h => {
      if (!lost.test(h)) out.push('a stored removal note broken over a paragraph or line is not withheld: ' + JSON.stringify(h)); }); }
  return out;
}
module.exports = { fail: 'a page\'s edge, an answer line or an ask to draw is read as a question\'s words', pass: 'margins, barcodes and answer lines leave the words; an ask to draw names no figure',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the edge and leaders kept', p: 'edge' }, { what: 'a cover\'s time allowed read as a label', p: 'time' }, { what: 'two raised rows at most', p: 'raised' }, { what: 'a font\'s bracket pieces unnamed', p: 'flat' }, { what: 'an ask to draw read as a figure', p: 'ask' }, { what: 'only one wording of a copyright removal read', p: 'copy' }, { what: 'a removal note broken across lines left broken', p: 'split' }, { what: 'a stored note broken over paragraphs not withheld', p: 'para' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('paper-furniture: ' + x)); console.log('paper-furniture: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
