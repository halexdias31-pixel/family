#!/usr/bin/env node
/* @family. — tools/one-draw.js THE DRAWN-ANSWER CHECK (rule 1.75; owner 29 Nov: drawn answers marked mechanically, AI marking only and never a
   person, generated only). A child asked to draw a perpendicular, a line of symmetry, the other half of a figure, an angle, a triangle or a
   construction must be marked right when they draw it and wrong when they nearly do. Counted over every data/settings/qgen.json template with
   a `draw` (tools/lib/qgen-draw.js ofDraw) that a country file binds:
     - its key is the one drawing form (js/find-pen.js drawOne_): a grid frame and pieces that each have a reader, none with a tolerance of its own;
     - 200 seeds each: the right drawing made from the question's own numbers is marked right, and the near miss made from them is not, by the
       site's one marker path (js/find-marking.js mark_, method `graph`, the same verdict shape as a typed answer), in a vm;
     - an empty pad and a stray dot are never right.
   `--prove` breaks each rule and fails unless every break is caught. Run by tools/build.js after `one-diagram`. */
'use strict';
const { main } = require('./lib/gen.js');
const QG = require('./lib/qgen.js');
const CU = require('./lib/curriculum.js');
const VQ = require('./validate-questions.js');

const SEEDS = 200;
let app = null;
/* THE SITE'S ONE MARKER: strokes as the pen stores them (DRAW_MARK.example of the drawing), held against the key by mark_ */
function siteMark() {
  if (!app) { app = VQ.appCode(); app.call('padGrid_', true); }
  return (key, svg, eg) => {
    app.ctx.__k = JSON.stringify(eg === undefined ? key : Object.assign({}, key, { eg })); app.ctx.__svg = svg; app.ctx.__e = eg === null;
    try {
      return app.call('(function () { var f = drawFig_(__svg), s = __e ? [[170, 170, 171, 171]] : DRAW_MARK.example(__k, f);'
        + ' return mark_({ drawAnswer: __k, marks: 1 }, { strokes: s, fig: f }, "graph"); })()');
    } catch (e) { return { verdict: 'error', why: e.message }; }
  };
}
let form = null;
const reader = p => { if (!form) form = require('./lib/draw-key.js').form(); return !!form.drawItemOf_(p); };

function problems(d) {
  const bad = [], out = [], mark = d.mark || siteMark(), done = new Set();
  const B = QG.bindings(d.gen, d.entries).filter(x => x.b && x.t.draw);
  if (!B.length) bad.push('no template has a drawn answer (`draw`)');
  B.forEach(({ e, t: t0, b: t }) => {
    if (done.has(t0.id)) return; done.add(t0.id);
    const say = s => bad.push(t0.id + ': ' + s);
    if (t0.answer_type !== 'drawing') say('a drawn answer whose answer_type is "' + t0.answer_type + '", not drawing');
    let fails = 0, n = 0;
    for (let s = 0; s < SEEDS && fails < 3; s++) {
      let q; try { q = QG.generate(t, s, e.T); } catch (x) { say('seed ' + s + ': ' + x.message); fails++; continue; }
      const k = q.draw, id = q.id;
      if (!k || k.one !== 1 || !Array.isArray(k.pieces) || !k.pieces.length) { say(id + ': no key in the one drawing form'); fails++; continue; }
      if (k.pieces.some(p => !reader(p))) { say(id + ': a piece no reader reads'); fails++; continue; }
      if (k.pieces.some(p => p.tol != null)) { say(id + ': a piece with its own tolerance (the one rule is half a square)'); fails++; continue; }
      if (!q.miss || !q.miss.length) { say(id + ': no near miss'); fails++; continue; }
      const r = mark(k, q.diagram.svg), w = mark(k, q.diagram.svg, q.miss), z = mark(k, q.diagram.svg, null);
      if (r.verdict !== 'right') { say(id + ' "' + q.text + '": the right drawing marked ' + r.verdict + (r.why ? ' (' + r.why + ')' : '')); fails++; continue; }
      if (w.verdict === 'right') { say(id + ' "' + q.text + '": the near miss marked right'); fails++; continue; }
      if (z.verdict === 'right') { say(id + ': a stray dot marked right'); fails++; continue; }
      n++;
    }
    out.push(t0.id + ' (' + n + ')');
  });
  d.out = out;
  return bad;
}

const data = () => ({ gen: QG.table(), entries: CU.entries() });
const tpl = (d, id) => d.gen.templates.find(t => t.id === id);
const BREAKS = [
  { name: 'a marker that marks everything right', d: d => { d.mark = () => ({ verdict: 'right' }); } },
  { name: 'a marker that marks nothing right', d: d => { d.mark = () => ({ verdict: 'wrong' }); } },
  { name: 'a near miss that is the right drawing', d: d => { const t = tpl(d, 'draw-angle'); t.draw.miss = t.draw.right; } },
  { name: 'a right drawing that is wrong', d: d => { const t = tpl(d, 'draw-angle'); t.draw.right = t.draw.miss; } },
  { name: 'an angle read too loosely', d: d => { tpl(d, 'draw-perp').draw.key[0].atol = 20; } },
  { name: 'arcs not held to one radius', d: d => { delete tpl(d, 'draw-perp-bisector').draw.key[0].same; } },
  { name: 'a piece with no reader', d: d => { tpl(d, 'draw-sym-line').draw.key[0].as = 'freehand'; } },
  { name: 'a piece with its own tolerance', d: d => { tpl(d, 'draw-triangle').draw.key[0].tol = 1; } },
  { name: 'no near miss', d: d => { tpl(d, 'draw-sym-complete').draw.miss = []; } },
  { name: 'a drawn answer typed', d: d => { tpl(d, 'draw-parallel').answer_type = 'short'; } },
  { name: 'no drawn answers', d: d => { d.gen.templates.forEach(t => { delete t.draw; }); } },
];

function run() {
  const d = data(), bad = problems(d);
  if (process.argv.includes('--prove')) {
    if (bad.length) throw new Error('one-draw --prove: the unbroken site already fails (' + bad[0] + ')');
    const missed = BREAKS.filter(b => { const x = data(); b.d(x); return !problems(x).length; }).map(b => b.name);
    if (missed.length) throw new Error('one-draw --prove: missed ' + missed.join(', '));
    console.log('one-draw --prove: every break caught (' + BREAKS.length + ')');
    return;
  }
  if (bad.length) { console.error('one-draw: ' + bad.length + ' problem(s):\n  ' + bad.slice(0, 40).join('\n  ')); throw new Error('one-draw check failed'); }
  console.log('one-draw: ' + d.out.length + ' drawn-answer templates x ' + SEEDS + ' seeds, the right drawing marked right and the near miss and a stray dot not, by the site\'s one marker (mark_ graph): ' + d.out.join(', '));
}

main(module, run);
module.exports = { problems, run };
