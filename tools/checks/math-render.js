/* @family. — tools/checks/math-render.js MATHS IS DRAWN AS MATHS, AND MARKED THE SAME (owner, 22 Dec: 1st Class Maths' Iteration "looks goofy",
   a fraction set with a slash and a root with brackets). js/shared-typeset.js mathml_ over the ways the site stores maths (a printed fraction
   <sup>a</sup>&frasl;<sub>b</sub>, a paper's stacked spans and root bar, √(…), a⁄b, an index, a subscript, a generated question's words, an
   info card's formula through typeset_) gives MathML of the right shape: <mfrac> with its top and bottom, <msqrt>/<mroot> over what the root
   holds, <msub>/<msup>, each <math> with its plain reading (data-say) for Readable; a slash whose reach is not certain stays inline; prose
   comes back untouched. The stored words never change, so each sample's key still scores full marks (markTyped_) on its own words. Planted:
   the printed fraction left a slash, the root left in brackets, an ambiguous slash stacked. because: should.true+owner */
'use strict';
const SAMPLES = [
  { what: 'Iteration 1(ai): x_{n+1} = ((x_n)² + 3)/5, x_0 = √3', key: '1.2', accept: '1.2 | 6/5 | x1 = 1.2',
    html: '<p>Use the iteration formula &nbsp; <i>x</i><sub><i>n</i>&thinsp;+&thinsp;1</sub> = <sup>(<i>x</i><sub><i>n</i></sub>)<sup>2</sup> + 3</sup>&frasl;<sub>5</sub></p><p>Start with <i>x</i><sub>0</sub> = &radic;3</p>',
    want: [/<msub><mi>x<\/mi><mrow><mi>n<\/mi><mo>\+<\/mo><mn>1<\/mn><\/mrow><\/msub>/, /<mfrac><mrow><msup><mrow><mo>\(<\/mo><msub><mi>x<\/mi><mi>n<\/mi><\/msub><mo>\)<\/mo><\/mrow><mn>2<\/mn><\/msup><mo>\+<\/mo><mn>3<\/mn><\/mrow><mn>5<\/mn><\/mfrac>/, /<msqrt><mn>3<\/mn><\/msqrt>/] },
  { what: 'a root over a bracket holding a fraction: √(x_n⁄10 + 2)', key: '2.1', accept: '',
    html: '<p><i>x</i><sub><i>n</i>+1</sub> = √(<i>x</i><sub><i>n</i></sub>⁄10 + 2)</p>',
    want: [/<msqrt><mrow><mfrac><mrow><msub><mi>x<\/mi><mi>n<\/mi><\/msub><\/mrow><mrow><mn>10<\/mn><\/mrow><\/mfrac><mo>\+<\/mo><mn>2<\/mn><\/mrow><\/msqrt>/], not: [/<mo>\(<\/mo>/] },
  { what: "a paper's stacked fraction and root bar (tools/lib/paper-maths.js toHtml)", key: '4', accept: '',
    html: '<p>Work out <span class="m-frac" style="display:inline-flex"><span style="border-bottom:1px solid currentColor">3</span><span>64</span></span> of √<span style="border-top:1px solid currentColor">16</span></p>',
    want: [/<mfrac><mn>3<\/mn><mn>64<\/mn><\/mfrac>/, /<msqrt><mn>16<\/mn><\/msqrt>/] },
  { what: 'powers, a cube root and a superscript character', key: '27', accept: '',
    html: '<p>Work out <sup>3</sup>√<span style="border-top:1px solid currentColor">729</span> and 3<sup>2</sup> &times; <i>y</i>²</p>',
    want: [/<mroot><mrow><mn>729<\/mn><\/mrow><mn>3<\/mn><\/mroot>/, /<msup><mn>3<\/mn><mn>2<\/mn><\/msup>/, /<msup><mi>y<\/mi><mn>2<\/mn><\/msup>/] },
  { what: 'a generated question (tools/lib/qgen.js html): √17 and a written fraction', key: '4.12', accept: '',
    html: '<p>Use a calculator to work out √17. Give your answer to 2 decimal places. What is 3/4 of 20?</p>',
    want: [/<msqrt><mn>17<\/mn><\/msqrt>/], not: [/<mfrac><mn>3/] },
  { what: 'an uncertain slash stays inline: x + 3⁄5 and 2x⁄3', key: '1', accept: '',
    html: '<p><i>x</i> + 3⁄5 and 2<i>x</i>⁄3</p>', want: [/<mn>3<\/mn><mo>⁄<\/mo><mn>5<\/mn>/, /<mi>x<\/mi><mo>⁄<\/mo><mn>3<\/mn>/], not: [/<mfrac>/] },
  { what: 'a unit upright, a variable italic (owner, 25 Dec: Edexcel 2025 P2 Q22b "11m²")', key: '11', accept: '',
    html: '<p>Each bag covers an area of 11m<sup>2</sup>. Simplify 3<i>m</i> + 2</p>', want: [/<msup><mi mathvariant="normal">m<\/mi><mn>2<\/mn><\/msup>/, /<mn>3<\/mn><mi>m<\/mi><mo>\+/] },
  { what: 'terms set apart stay apart (owner, 25 Dec: Edexcel 2025 P2 Q29 "a3a4a")', key: '13', accept: '',
    html: '<p>The first three terms are <i>a</i> &nbsp; 3<i>a</i> &nbsp; 4<i>a</i></p>', want: [/<mi>a<\/mi><mtext>\u2003<\/mtext><mn>3<\/mn><mi>a<\/mi><mtext>\u2003<\/mtext><mn>4<\/mn>/] },
];
/* a part's label is words, never the maths face (owner, 25 Dec: "part (a)" italic) */
const PART = '<p>How does this affect your answer to part (<i>a</i>)? And (<i>ii</i>)?</p>', PART_UP = '<p>How does this affect your answer to part (a)? And (ii)?</p>';
const PROSE = '<p>Explain why the answer is reasonable &mdash; give a reason.</p>';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({}), out = [];
  if (plant && plant.code) B.$(plant.code);
  const M = B.$('mathml_'), typed = B.$('markTyped_'), ty = B.$('typeset_');
  SAMPLES.forEach(s => {
    let h; try { h = M(s.html); } catch (e) { return out.push(s.what + ': mathml_ throws: ' + e.message); }
    if (!/<math display="inline" data-say="[^"]+">/.test(h)) out.push(s.what + ': no <math> with its plain reading: ' + h);
    (s.want || []).forEach(re => { if (!re.test(h)) out.push(s.what + ': not drawn as ' + re + ': ' + h); });
    (s.not || []).forEach(re => { if (re.test(h)) out.push(s.what + ': drawn as ' + re + ', which it is not: ' + h); });
    /* the stored words are what the marker reads: they are not changed, and the key scores itself */
    if (!typed(s.key, s.key, s.accept)) out.push(s.what + ': its key ' + s.key + ' does not score full marks');
  });
  if (M(PART) !== PART_UP) out.push('a part label was set as maths: ' + M(PART));
  /* a choice's letter opening a line of maths, on a card holding a root (live walk, 28 Dec: ENEM 2023 Q170's "(A) 6,7%") */
  { const c = M('<p>Use 5,29 for √28 .</p><p>(A) 6,7%</p><p>(B) 2<i>x</i></p>'); if (!/<p>\(A\) 6,7%<\/p>/.test(c) || !/<p>\(B\) <math/.test(c)) out.push('a choice\'s letter before maths was set as maths: ' + c.slice(0, 200)); }
  { const c = M('<p>(A) hexágono regular, pois a área será (k² √3)/24 .</p>'); if (!/^<p>\(A\) hex/.test(c)) out.push('a choice\'s letter was set as maths: ' + c.slice(0, 120)); }
  if (M(PROSE) !== PROSE) out.push('prose was changed: ' + M(PROSE));
  const card = M(ty('v^2 = u^2 + 2as &amp; x^(1/2) and 3&frasl;4'), true);
  if (!/<msup><mi>v<\/mi><mn>2<\/mn><\/msup>/.test(card) || !/<mfrac><mn>3<\/mn><mn>4<\/mn><\/mfrac>/.test(card)) out.push("an info card's formula (typeset_ then mathml_) is not drawn as maths: " + card);
  return out;
}
module.exports = {
  fail: 'maths is not drawn as MathML of the right shape', pass: 'fractions stacked, roots under their bar, indices set, uncertain slashes inline, prose untouched, keys unchanged',
  run: (text, tracked, plant) => faults(plant),
  breaks: [
    { what: 'the printed fraction left a slash', code: 'mmlParse_ = (f => t => f(t.map(x => (x.k === "sl" ? Object.assign({}, x, { v: "/" }) : x))))(mmlParse_);' },
    { what: 'the root left in brackets', code: 'MML_SHAPE.test = (f => function (s) { return s === "rad" ? false : f.call(this, s); })(MML_SHAPE.test); mmlParse_ = (f => t => f(t.filter(x => x.k !== "rad")))(mmlParse_);' },
    { what: 'a unit set italic as a variable', code: 'MML_UNIT.test = () => false;' },
    { what: 'spaced terms squashed together', code: 'mmlParse_ = (f => t => f(t.filter(x => x.k !== "sp")))(mmlParse_);' },
    { what: 'a part label set as maths', code: 'MML_PART.test = () => false;' },
    { what: 'an ambiguous slash stacked', code: 'MML_REL.test = () => true; MML_ADD.test = () => true;' },
  ],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('math-render: ' + x));
  const bad = module.exports.breaks.filter(b => !faults(b).length); bad.forEach(b => console.error('math-render: a planted break was not caught: ' + b.what));
  console.log('math-render: ' + (f.length || bad.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || bad.length ? 1 : 0); }
