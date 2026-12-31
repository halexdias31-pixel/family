/* @family. — tools/checks/fig-named-early.js A FIGURE NAMED BEFORE ITS PART IS SHOWN WHERE IT IS NAMED, AND ON ITS PART (31 Dec: AQA 8464B
   Nov 2021 1F 04.4's words end "Figure 5 shows the surface of a leaf.", the lead-in of 04.5, whose micrograph the paper sets under 04.5; 04.4
   was withheld as a figure lost). tools/gen/paper-pdfs.js withFigs run on made-up parts: 4(d) naming Figure 5 is shown it, and 4(e), its own
   part, still is. Planted: the figure held back until its part; the figure taken by the naming part alone. because: should.now */
'use strict';
const P = require('../gen/paper-pdfs.js');
const SVG = '<svg viewBox="0 0 10 10"><path d="M0 0H10"/></svg>';
/* the reader as it is, or with the stem's unnamed-figure rule taken out (planted: "unnamed") */
function reader(plant) {
  if (plant !== 'unnamed') return P;
  const M = require('module'), f = require.resolve('../gen/paper-pdfs.js'), src = require('fs').readFileSync(f, 'utf8').replace('&& f.name /* (never an unnamed', '&& f.name != null /* (never an unnamed');
  const m = new M(f, module); m.filename = f; m.paths = M._nodeModulePaths(require('path').dirname(f)); m._compile(src, f); return m.exports;
}
function faults(plant) {
  const fig = { q: 4, part: 'e', name: '5', page: 3, clip: [0, 0, 1, 1], svg: SVG, words: [] }, done = new Set(), out = [];
  const d = { html: '<p>Give one use of sugars in a plant.</p><p>Figure 5 shows the surface of a leaf.</p>' }, e = { html: '<p>What is cell X?</p>' };
  const W = plant === 'held' ? (w, g) => P.withFigs(w, Object.assign({}, g, { words: '' }), [fig], done) : (w, g) => P.withFigs(w, g, [fig], done);
  W(d, { place: '4d', words: 'Give one use of sugars in a plant. Figure 5 shows the surface of a leaf.' });
  if (plant === 'taken') done.add(fig);
  W(e, { place: '4e', words: 'What is cell X?' });
  if (!/<svg/.test(d.html)) out.push('4(d), naming Figure 5, is not shown it');
  if (!/<svg/.test(e.html)) out.push('4(e), the part Figure 5 is set under, is not shown it');
  /* a shared start read from under the question before ("from") takes only a figure it names, never an unnamed one (OCR H060 June 2023 02:
     Q16's case study, "Using Fig. 1", took Q15's unnamed supply diagram, and Q15 was withheld) */
  { const R = reader(plant), un = { q: 15, part: '', name: '', page: 8, clip: [0, 0, 1, 1], svg: SVG, words: [] }, st = { html: '<p>Using Fig. 1, explain the debt.</p>' };
    R.withFigs(st, { place: '16', stem: true, from: 15, words: 'Using Fig. 1, explain the debt.' }, [un], new Set());
    if (/<svg/.test(st.html)) out.push('a shared start took the question before\'s unnamed figure'); }
  return out;
}
const PLANTS = ['held', 'taken', 'unnamed'];
module.exports = { fail: 'a figure named before its part is not shown where it is named, or not on its part', pass: 'a figure named before its part is shown where it is named and on its part',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('fig-named-early: ' + x)); console.log('fig-named-early: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
