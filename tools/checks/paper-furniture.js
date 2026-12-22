/* @family. — tools/checks/paper-furniture.js A PAGE'S EDGE AND ANSWER LINES ARE NEVER A QUESTION'S WORDS (owner, 22 Dec: ~2,700 board questions
   withheld for a private glyph that was only Pearson's Wingdings 2 margin hatch on the barcode's line, "\uf0a2\uf0a2\uf0a2\uf0a2  *P69554A0328*  Turn over";
   AQA's "*02*" and its "Do not write / outside the / box"; dotted answer lines spaced out, ". . . . ." and "Cost £ … . . ."; OCR's "Your
   answer"; an essay's "using an appropriate diagram(s)" read as a figure it shows). tools/gen/paper-pdfs.js words drops them, js/shared-lost.js
   learnFigNeed_ reads no figure in such an ask; a science paper is read with its maths ("× 10−15" was flat) and a chemical name is no flat maths. Made-up lines; planted: the edge kept, the leaders kept, the ask read as a figure. because: owner */
'use strict';
const KEEP = ['Calculate how much copper is required to make 50 kg of brass.', 'Felted wool fabric hat', 'Give two factors that affect the rate.'];
const DROP = ['\uf0a2\uf0a2\uf0a2\uf0a2        *P69554A0328*          Turn over', 'Answer … . . . . . . . . . . . . kg', 'Cost £ … . . . . . . . . . . .', '(i) … . . . . . . . . .',
  'Driven gear … . . . . . . . . RPM', '*02*', 'Do not write', '3                          outside the', 'box', 'Your answer', 'Answer                  cm2', '1. … . . . . . . . . . . . . . . . . . . .'];
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), L = require('../../js/shared-lost.js'), out = [];
  const words = plant === 'edge' ? t => t : P.words, fig = plant === 'ask' ? t => /diagram/.test(t) : L.learnFigNeed_;
  const got = words(KEEP.concat(DROP).join('\n')).split('\n');
  KEEP.forEach(k => { if (got.indexOf(k) < 0) out.push('a line of the question was dropped: ' + JSON.stringify(k)); });
  got.filter(l => KEEP.indexOf(l) < 0).forEach(l => out.push('a page\'s edge or answer line kept as words: ' + JSON.stringify(l)));
  if (/\uf0a2/.test(words('The tank \uf0a2\uf0a2\uf0a2 holds water.'))) out.push('a margin hatch run kept inside a line');
  if (fig('Evaluate, using an appropriate diagram(s) and the information in Extract 2, the impact.')) out.push('"using an appropriate diagram(s)" read as a figure shown');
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
  const T = P.wordsHtml('Index of export prices   Index of import prices\nAustralia     110     108\nNigeria     84     92\nUK     102     96\nA     Australia\nB     Nigeria\nC     UK');
  if (!/<td>Nigeria<\/td><td>84<\/td><td>92<\/td>/.test(T) || /<td>A<\/td>/.test(T)) out.push('a table read as lines (its columns lost), or a choice list made a table');
  return out;
}
module.exports = { fail: 'a page\'s edge, an answer line or an ask to draw is read as a question\'s words', pass: 'margins, barcodes and answer lines leave the words; an ask to draw names no figure',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the edge and leaders kept', p: 'edge' }, { what: 'an ask to draw read as a figure', p: 'ask' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('paper-furniture: ' + x)); console.log('paper-furniture: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
