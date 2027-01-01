/* @family. — tools/checks/level-grids.js A PAPER'S SHARED LEVEL GRID REACHES EACH QUESTION THAT USES IT (owner, 1 Jan: essays marked by the
   site, no AI). tools/lib/level-grids.js attach, run by tools/gen/paper-pdfs.js once each key is cleaned, over a made-up scheme in the boards'
   forms: OCR's "Level 6: 13–15 marks" grid printed once for a section's 15-mark parts; AQA RS's "Levels of Response: 10 marks – AO1" and
   "15 marks – AO2" grids for a 25-mark part (two objectives, summed); AQA politics' "Level   Marks" table printed once for its three 9-mark parts; AQA 8702's 30-mark grid for a 34-mark part (its 4 for spelling and
   punctuation). Each such part's key must then read its ladder; a part whose own key has one, or whose marks no grid fits, is left as it was.
   Cached papers, before and after (P-OCR-H472-2111-01, P-AQA-8702-2306-2, P-AQA-7062-2306-2B): parts of 4 marks or more with a ladder 18/18
   (from 0), 28/28 (from 5), 8/8 (from 0). Planted: never attached, any grid whatever its top, the two objectives' pair dropped, unwired. */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '..', '..');
const LONG = ' is accurate, relevant and fully developed in breadth and depth with very good use of detailed evidence';
const lad = (tops, say) => tops.map((t, i) => 'Level ' + (tops.length - i) + ': ' + t + ' marks\n  • ' + say + LONG + '.\n').join('');
const GAPS = '\n'.repeat(14);
const OCR = 'Section 1\nLevels of response grid\n' + lad(['13–15', '8–12', '4–7', '1–3'], 'Insight') + GAPS + '1 Indicative content: the storm as threat; the speaker\'s fear\n9 Indicative content: the market\n';
const RS = 'Levels of Response: 10 marks A-level – AO1\n' + lad(['8–10', '4–7', '1–3'], 'Knowledge') + GAPS + 'Levels of Response: 15 marks A-level – AO2\n' + lad(['11–15', '6–10', '1–5'], 'Evaluation') + GAPS
  + '3.1 Evaluate the claim. Indicative content: free will\n5 Level 3 (5-6 marks) Detailed.\n';
const LIT = 'Section B (30 marks) and AO4 spelling and punctuation (4 marks)\n' + lad(['21–30', '11–20', '1–10'], 'Critical response') + GAPS + '20 Indicative content: power and corruption\n';
const POL = 'Target AO1: 6 marks, AO2: 3 marks\n  Level Marks     Descriptors\n        3    7–9     • detailed knowledge\n        2    4–6     • sound knowledge\n        1    1–3     • limited knowledge\n' + GAPS + '1 Indicative content: human nature\n';
const PARTS = () => [[POL, { place: 'P1', marks: '9', answer: 'Indicative content: human nature' }], [OCR, { place: '1', marks: '15', answer: 'Indicative content: the storm as threat; the speaker\'s fear' }, ], [RS, { place: '3.1', marks: '25', answer: 'Evaluate the claim. Indicative content: free will' },
  ], [LIT, { place: '20', marks: '34', answer: 'Indicative content: power and corruption' }, ], [RS, { place: '5', marks: '6', answer: 'Level 3 (5-6 marks) Detailed. Level 2 (3-4 marks) Some. Level 1 (1-2 marks) Basic. Indicative content: osmosis' },
  ], [OCR, { place: '9', marks: '12', answer: 'Indicative content: the market' }]];
const WANT = { P1: [9, 3], 1: [15, 4], '3.1': [25, 6], 20: [30, 3], 5: [6, 3], 9: [0, 0] };
const PLANTS = { never: ['const G = grids(text); if (!G.length) return 0;', 'const G = []; if (!G.length) return 0;'], anytop: ['let fit = G.filter(x => x.top === of)', 'let fit = G.slice(0, 1)'],
  table: ['if (TABLE.test(L[i])) {', 'if (0) {'],
  nopair: ['if (pairs.length) {', 'if (0) {'], unwired: ["if (ms && !shape) require('../lib/level-grids.js').attach(got, pdfText(path.join(CACHE, pid + '.ms.pdf')));", ''] };
function load(src, file) { const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; }
function faults(read, plant) {
  const out = [], P = PLANTS[plant] || ['\u0000', ''];
  let src = read('tools/lib/level-grids.js'); if (plant !== 'unwired') src = src.replace(P[0], P[1]);
  const pdfs = read('tools/gen/paper-pdfs.js'), wire = PLANTS.unwired[0];
  if ((plant === 'unwired' ? pdfs.replace(wire, '') : pdfs).indexOf(wire) === -1) out.push('tools/gen/paper-pdfs.js no longer gives a paper\'s level grid to its parts');
  const G = load(src, path.join(ROOT, 'tools/lib/level-grids.js')), { mwScheme_ } = require(path.join(ROOT, 'js/mark-words.js')), got = [];
  PARTS().forEach(([ms, ...gs]) => { G.attach(gs, ms); got.push(...gs); });
  got.forEach(g => { const S = mwScheme_(g.answer, +g.marks), lv = S ? (S.blocks ? [].concat(...S.blocks.map(b => b.levels)) : S.levels) : [], top = S && S.blocks ? S.blocks.reduce((n, b) => n + b.of, 0) : lv.length ? Math.max(...lv.map(l => l.hi)) : 0;
    const w = WANT[g.place]; if (top !== w[0] || lv.length !== w[1]) out.push('part ' + g.place + ' (' + g.marks + ' marks) reads a ladder of ' + lv.length + ' levels to ' + top + ', not ' + w[1] + ' to ' + w[0]); });
  return out;
}
module.exports = { fail: 'a paper\'s shared level grid does not reach the questions that use it', pass: 'each levelled part holds its paper\'s grid where its own key has none',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['never', 'grids never attached'], ['anytop', 'a grid given whatever its top'], ['nopair', 'two objectives\' grids never paired'], ['table', 'a levels table never read as a grid'], ['unwired', 'the reader not calling it']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('level-grids: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('level-grids: break "' + b.what + '" not caught'); });
  console.log('level-grids: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
