/* @family. — tools/checks/drawn.js A DRAWN ANSWER IS MARKED BY ITS GEOMETRY (owner, 7 Dec; docs/derive.md "One marker", the `drawn` rule): the
   Draw pad's strokes (thousandths of the pad, as js/learn.js learnInk_ sends them) against a drawn key on a made-up grid (js/mark-draw.js
   markDrawn_): a point and a line drawn where the key has them get both marks, one drawn a square off gets none of that piece, a sketch is
   not marked (no AI). Where the private words are held (never in CI), every drawn key's own worked example (`eg`) must score full marks.
   Planted: the tolerance widened to the whole figure; a sketch let through. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
let SVG = '<svg viewBox="0 0 200 200">'; for (let i = 0; i <= 10; i++) SVG += '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="200" stroke-opacity="0.3"/><line x1="0" y1="' + i * 20 + '" x2="200" y2="' + i * 20 + '" stroke-opacity="0.3"/>';
SVG += '</svg>';
const KEY = JSON.stringify({ one: 1, frame: { is: 'grid', at: 'grid' }, pieces: [{ is: 'point', at: [[2, 3]] }, { is: 'line', at: [[[0, 0], [5, 5]]] }] });
const SKETCH = JSON.stringify({ one: 1, frame: { is: 'grid' }, pieces: [{ is: 'curve', as: 'sketch' }] });
const pad = (x, y) => Math.round(x * 100) + ',' + Math.round(1000 - y * 100), seg = (a, b) => [0, 0.25, 0.5, 0.75, 1].map(u => pad(a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]))).join(' ');
const ROWS = [[KEY, pad(2, 3) + ' ' + pad(2.05, 3) + ';' + seg([0, 0], [5, 5]), 2], [KEY, pad(4, 3) + ' ' + pad(4.05, 3) + ';' + seg([0, 0], [5, 5]), 1], [KEY, pad(7, 1) + ' ' + pad(7.05, 1), 0]];
function load(read, plant) {
  let src = read('js/mark-draw.js');
  if (plant === 'wide') src = src.replace('const drawTol_ = (one, F) =>', 'const drawTol_ = (one, F) => F.vb[2] * 10 ||');
  if (plant === 'sketch') src = src.replace("it.k !== 'sketch' &&", '');
  const box = {}; vm.runInNewContext(src + '\nthis.D = markDrawn_; this.O = drawOne_; this.F = drawFig_; this.M = DRAW_MARK;', box); return box;
}
function faults(read, plant, words) {
  let B; try { B = load(read, plant); } catch (e) { return ['the draw marker does not load: ' + e.message]; }
  const out = [];
  ROWS.forEach(([k, ink, want]) => { const r = B.D(ink, k, SVG, 2); if (!r || r.marks !== want) out.push('strokes ' + ink.slice(0, 30) + ' got ' + (r && r.marks) + ', not ' + want); });
  if (B.D(pad(1, 1) + ' ' + pad(2, 2), SKETCH, SVG, 1) !== null) out.push('a sketch was marked: it must say it can not be marked yet');
  if (words) { let n = 0, ok = 0; Object.keys(words).forEach(id => { const x = words[id]; if (!x.draw_answer || !B.D('', x.draw_answer, x.diagram, x.marks)) return;
      const K = B.O(x.draw_answer); if (!K.eg) return; n++; const fig = B.F(x.diagram), F = B.M.frameOf({ frame: K.frame.at, sq: K.frame.sq }, fig), vb = fig.vb;
      const r = B.M.mark(K.eg.map(s => [].concat(...s.map(p => { const v = F.v(p); return [(v[0] - vb[0]) / vb[2] * 340, (v[1] - vb[1]) / vb[3] * 340]; }))), K, fig, x.marks);
      if (r && r.got >= r.of) ok++; else console.log('drawn: ' + id + ': its own example does not score (it says it can not be marked yet)'); });
    console.log('drawn: ' + ok + ' of ' + n + ' held drawn keys score their own example'); }
  return out;
}
const held = () => { try { return JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/questions.json'), 'utf8')); } catch (e) { return null; } };
module.exports = { fail: 'a drawn answer is not marked by its geometry', pass: 'drawn answers marked by their geometry, part marks a piece, a sketch not marked',
  run: (read, tracked, plant) => faults(read, plant && plant.p, null), breaks: [{ what: 'the tolerance the whole figure', p: 'wide' }, { what: 'a sketch marked', p: 'sketch' }] };
if (require.main === module) { const f = faults(p => fs.readFileSync(path.join(ROOT, p), 'utf8'), null, held()); f.forEach(x => console.error('drawn: ' + x)); console.log('drawn: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
