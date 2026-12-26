/* @family. — tools/checks/draw-either.js A DRAWING ON EITHER SURFACE IS MARKED; A DOUBLE TAP TAKES BACK ONE LINE (owner, 26 Dec, owner.json
   "Drawing answers"): on a card whose figure is the drawing space, the figure and the Draw tool's pad (a copy of it) both stay, and what is
   sent is one line of strokes per surface (js/shared-marking.js givenInks_), marked by the one geometric marker (js/shared-mark-one.js markDrawnOf_):
   a right drawing on the pad scores full marks whatever is on the figure, and the other way round. On a card whose answer is not drawn the pad
   is scratch, never sent (js/learn.js learnInkSoon_, learnPadIs_). A double tap on any surface removes exactly its last line and draws nothing
   (js/mark-draw.js padTapUndo_). Planted: only the last surface marked; the pad on a no-drawing card sent; the double tap taking back nothing;
   the double tap's dot kept. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
let SVG = '<svg viewBox="0 0 200 200">'; for (let i = 0; i <= 10; i++) SVG += '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="200" stroke-opacity="0.3"/><line x1="0" y1="' + i * 20 + '" x2="200" y2="' + i * 20 + '" stroke-opacity="0.3"/>';
SVG += '</svg>';
const KEY = JSON.stringify({ one: 1, frame: { is: 'grid', at: 'grid' }, pieces: [{ is: 'line', at: [[[0, 0], [5, 5]]] }] });
const pad = (x, y) => Math.round(x * 100) + ',' + Math.round(1000 - y * 100), seg = (a, b) => [0, 0.25, 0.5, 0.75, 1].map(u => pad(a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]))).join(' ');
const RIGHT = seg([0, 0], [5, 5]), WRONG = seg([6, 1], [9, 1]);
const PLANTS = { last: ['js/shared-mark-one.js', 'givenInks_(given).inks,', 'givenInks_(given).inks.slice(-1),'], scratch: ['js/learn.js', 'if (!(pad && pad.dataset.sends)) return;', ''],
  none: ['js/mark-draw.js', 'rest.pop();', ''], dot: ['js/mark-draw.js', 'x !== s && (prev.made', '(prev.made'], key: ['js/view.js', '(learnPadIs_(x) ? learnWire_(x) : k)', 'k'] };
function faults(read, plant) {
  const src = f => { const t = read(f), P = PLANTS[plant]; return P && P[0] === f ? t.replace(P[1], P[2]) : t; }, out = [];
  /* (a) the pad's drawing scores: the marker over every surface's line */
  let B = {}; try { vm.runInNewContext(src('js/shared-marking.js') + '\n' + src('js/mark-draw.js') + '\n' + /function markDrawnOf_[\s\S]*?\n\}/.exec(src('js/shared-mark-one.js'))[0] + '\nthis.O = markDrawnOf_; this.T = padTapUndo_; this.G = givenInks_;', B); } catch (e) { return ['the draw marker does not load: ' + e.message]; }
  const x = { k: KEY, f: SVG, marks: 1 }, F = { drawn: 'k', figure: 'f' }, got = g => { const r = B.O(x, g, F); return r && r.C ? r.C.marks : null; };
  [['the pad right, the figure wrong', '\n' + WRONG + '\n' + RIGHT], ['the figure right, the pad wrong', '\n' + RIGHT + '\n' + WRONG], ['only the pad, right', RIGHT], ['typed words then the pad', 'my line\n' + RIGHT]]
    .forEach(([n, g]) => { if (got(g) !== 1) out.push(n + ': scored ' + got(g) + ', not full marks'); });
  if (got('\n' + WRONG + '\n' + WRONG) !== 0) out.push('both surfaces wrong did not score 0');
  if (B.G('60,000').inks.length !== 1 || B.G('60,000\n' + RIGHT).typed !== '60,000' || B.G('60,000', true).inks.length) out.push('typed numbers taken for strokes');
  /* (b) a double tap removes exactly one line and draws nothing */
  const L1 = [[0, 0], [500, 500]], L2 = [[100, 900], [900, 900]], t1 = [[300, 300]], cross = [[290, 290], [310, 310]], t2 = [[305, 302], [306, 303]];
  const a = B.T([L1, L2, t1], t1, null, 1000, 1500); if (!a.tap || a.undone) out.push('a single tap was taken for a double tap');
  const all = [L1, L2, cross, t2], b = B.T(all, t2, { at: 1000, p: [300, 300], made: [cross] }, 1200, 1500);
  if (!b.undone || b.all.length !== 1 || b.all[0] !== L1) out.push('a double tap left ' + (b.all || []).length + ' strokes, not exactly the line before the last');
  if ((b.all || []).some(s => s === t2 || s === cross)) out.push('a double tap drew a dot');
  if (B.T(all, t2, { at: 1000, p: [300, 300], made: [cross] }, 5000, 1500).undone) out.push('two taps seconds apart taken for a double tap');
  /* (c) the pad on a card whose answer is not drawn stays scratch */
  const L = src('js/learn.js'), sent = [], m = /function learnInkSoon_[^\n]*\n[^\n]*/.exec(L);
  if (!m) return out.concat(['js/learn.js has no learnInkSoon_']);
  const C = { sent, LEARN_SCRATCH_: 'scratch:', learnInkT_: null, LEARN_INK_REST_MS: 0, learnInk_: () => '1,1 2,2', clearTimeout: () => {}, setTimeout: f => f(), CSS: { escape: s => s },
    document: { activeElement: null, querySelector: () => null }, learnSubmit_: () => {}, learnSend_: t => sent.push(t) };
  vm.runInNewContext('let learnInkT_ = null;\n' + m[0] + '\nthis.S = learnInkSoon_;', C);
  C.S('scratch:q1', { dataset: {} }); if (sent.length) out.push('the Draw pad on a card whose answer is not drawn was sent');
  C.S('scratch:q2', { dataset: { sends: '1' } }); if (sent.join() !== 'q2') out.push('the Draw pad on a drawn answer was not sent as that answer (sent ' + sent.join() + ')');
  if (!/sends: done == null && String\(t\)\.indexOf\(LEARN_SCRATCH_\) === 0 && learnPadIs_\(x\)/.test(L)) out.push('the pad says it sends without asking whether its answer is drawn (learnPadIs_)');
  /* the Draw tool's pad on a drawn answer is keyed by the answer's own key (learnWire_), the one learnGiven_ reads, not the card's (live, 26 Dec: `task:q:…`) */
  if (!/learnPad_\(x, LEARN_SCRATCH_ \+ \(learnPadIs_\(x\) \? learnWire_\(x\) : k\)\)/.test(src('js/view.js'))) out.push('the Draw pad on a drawn answer is not keyed by the answer (js/view.js learnPad_ with learnWire_)');
  return out;
}
module.exports = { fail: 'a drawing on the Draw pad is not marked, or a double tap does not take back one line', pass: 'the figure and the Draw pad both marked (right on either), the pad scratch on other cards, a double tap one line back',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'only the last surface marked', p: 'last' }, { what: 'the pad on a no-drawing card sent', p: 'scratch' }, { what: 'a double tap takes back nothing', p: 'none' }, { what: 'the double tap\'s dot kept', p: 'dot' }, { what: 'the pad keyed by the card, not the answer', p: 'key' }] };
if (require.main === module) { const f = faults(p => fs.readFileSync(path.join(ROOT, p), 'utf8'), null); f.forEach(x => console.error('draw-either: ' + x)); console.log('draw-either: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
