/* @family. — tools/checks/fig-named-early.js A FIGURE NAMED BEFORE ITS PART IS SHOWN WHERE IT IS NAMED, AND ON ITS PART (31 Dec: AQA 8464B
   Nov 2021 1F 04.4's words end "Figure 5 shows the surface of a leaf.", the lead-in of 04.5, whose micrograph the paper sets under 04.5; 04.4
   was withheld as a figure lost). tools/gen/paper-pdfs.js withFigs run on made-up parts: 4(d) naming Figure 5 is shown it, and 4(e), its own
   part, still is. Planted: the figure held back until its part; the figure taken by the naming part alone. because: should.now */
'use strict';
const P = require('../gen/paper-pdfs.js');
const SVG = '<svg viewBox="0 0 10 10"><path d="M0 0H10"/></svg>';
function faults(plant) {
  const fig = { q: 4, part: 'e', name: '5', page: 3, clip: [0, 0, 1, 1], svg: SVG, words: [] }, done = new Set(), out = [];
  const d = { html: '<p>Give one use of sugars in a plant.</p><p>Figure 5 shows the surface of a leaf.</p>' }, e = { html: '<p>What is cell X?</p>' };
  const W = plant === 'held' ? (w, g) => P.withFigs(w, Object.assign({}, g, { words: '' }), [fig], done) : (w, g) => P.withFigs(w, g, [fig], done);
  W(d, { place: '4d', words: 'Give one use of sugars in a plant. Figure 5 shows the surface of a leaf.' });
  if (plant === 'taken') done.add(fig);
  W(e, { place: '4e', words: 'What is cell X?' });
  if (!/<svg/.test(d.html)) out.push('4(d), naming Figure 5, is not shown it');
  if (!/<svg/.test(e.html)) out.push('4(e), the part Figure 5 is set under, is not shown it');
  return out;
}
const PLANTS = ['held', 'taken'];
module.exports = { fail: 'a figure named before its part is not shown where it is named, or not on its part', pass: 'a figure named before its part is shown where it is named and on its part',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('fig-named-early: ' + x)); console.log('fig-named-early: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
