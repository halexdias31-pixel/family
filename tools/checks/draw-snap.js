/* @family. — tools/checks/draw-snap.js A DRAWING SNAPS TO THE GRID AND IS MARKED BY CODE (owner, 24 Dec, owner.json "One shape for every
   question": where a question has a grid, that grid is the answering space; you draw with a finger and it snaps to the grid when you lift it;
   every drawing marked mechanically, never by AI). For every generated template with a drawn answer (tools/lib/qgen-draw.js `draw`), over
   SEEDS questions each: the snapping grid is derived from the answer alone (js/mark-draw.js padSnapGrid_: the key wholly on grid points snaps,
   a curve or a measured angle does not, nothing per question); a hand's wobbly drawing of the key's right drawing, lifted stroke by stroke
   through padSnap_, lands every corner on a grid point and is marked full by the one marker (markDrawn_); the near miss, drawn and snapped the
   same way, scores less; a tap is a cross. Reflections, translations and plotting must be among the templates that snap. Planted: the stroke
   never snapped; a curve's key snapped too; a corner rounded the wrong way; a curve marked without its points; any shading marked as the
   region; no grid where the question has no figure. Curves and shaded regions (CASES): the right drawing full, each wrong one less. because: owner */
'use strict';
const path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const SEEDS = 6, MUST = ['draw-reflect', 'draw-translate', 'draw-plot'], NEVER = ['draw-perp-bisector', 'draw-angle'];
const PLANTS = { raw: s => s.replace('if (!S || !s || !s.length) return s ? [s] : [];', 'return [s];'),
  curve: s => s.replace('if (!G || !padOnPoints_(K)) return null;', 'if (!G) return null;'),
  floor: s => s.replace('const rd = (a, n) => Math.min(n, Math.max(0, Math.round(a)))', 'const rd = (a, n) => Math.min(n, Math.max(0, Math.floor(a)))'),
  through: s => s.replace('const ok = P.every(c => pts.some(q => near(q, c) <= tol)) && cov', 'const ok = cov'),
  side: s => s.replace('const ok = edged && filled && pts.filter(inR).length >= pts.length * MARK_DRAW_.shadeIn;', 'const ok = pts.length > 0;'),
  bend: s => s.replace('sineTurns: 3,', 'sineTurns: 0.5,').replace('ring: 0.06,', 'ring: 0.5,'),
  nofig: s => s.replace("svg = svg || padFigOf_(key);\n  const one = drawOne_(key);", "const one = drawOne_(key);") };
/* CURVES, SKETCHES AND SHADED REGIONS DRAWN WITH A FINGER, on a grid worked out from the answer (no figure: js/mark-draw.js padFigOf_), each
   marked by what can be checked exactly: `right` its own drawing in figure units (a hand's wobble added) scores full; every `wrong` scores less. */
const sq = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const CASES = [
  { id: 'parabola through points', key: { items: [{ k: 'thru', at: [[-2, 4], [-1, 1], [0, 0], [1, 1], [2, 4]] }] }, right: [sq(x => x * x, -2, 2, 40)],
    wrong: { 'y = 2x\u00b2': [sq(x => 2 * x * x, -1.5, 1.5, 40)], 'shifted up 1': [sq(x => x * x + 1, -2, 2, 40)], 'half the curve': [sq(x => x * x, 0, 2, 20)], 'a straight line': [[[-2, 4], [2, 4]]] } },
  { id: 'exponential, rising', key: { items: [{ k: 'thru', at: [[0, 1], [1, 2], [2, 4], [3, 8]], test: ['inc'] }] }, right: [sq(x => Math.pow(2, x), 0, 3, 30)],
    wrong: { 'falling': [sq(x => Math.pow(2, 3 - x), 0, 3, 30)], 'through three points': [sq(x => Math.pow(2, x), 0, 2, 20)] } },
  { id: 'region x \u2265 1, y \u2265 1, x + y \u2264 7', key: { items: [{ k: 'shade', box: [0, 0, 8, 8], by: [[1, 1, 7], [-1, 0, -1], [0, -1, -1]] }] }, right: null,
    wrong: { 'the outline only': [[[1, 1], [6, 1], [1, 6], [1, 1]]], 'the other side shaded': [[[5, 7.5], [7.5, 7.5], [7.5, 5], [6, 7.5], [7.5, 6], [4, 7.5], [7.5, 4]]],
      'a scribble in the middle': [[[1.8, 1.8], [2.4, 1.8], [1.8, 2.4], [2.4, 2.4]]] } },
  { id: 'points plotted, no figure', key: { items: [{ k: 'pts', at: [[2, 3], [-1, -2]] }] }, right: [[[1.8, 2.8], [2.2, 3.2]], [[2.2, 2.8], [1.8, 3.2]], [[-1.2, -2.2], [-0.8, -1.8]], [[-0.8, -2.2], [-1.2, -1.8]]],
    wrong: { 'one point a square out': [[[1.8, 2.8], [2.2, 3.2]], [[2.2, 2.8], [1.8, 3.2]], [[-0.2, -2.2], [0.2, -1.8]], [[0.2, -2.2], [-0.2, -1.8]]] } } ];
function curveFaults(M) {
  const out = [];
  CASES.forEach(c => {
    const key = JSON.stringify(c.key), svg = M.padFigOf_(key), fig = M.drawFig_(svg);
    if (!svg || !fig.grid) return out.push(c.id + ': no grid worked out from the answer');
    if (!M.markDrawnSound_(key, '', 1)) out.push(c.id + ': the key fails its own self-test (Can not be marked yet)');
    const F = M.DRAW_MARK.frameOf({}, fig), r = rng(c.id.length * 31);
    const pad = p => { const v = F.v(p); return [(v[0] - fig.vb[0]) / fig.vb[2] * 1000 + (r() - 0.5) * 3, (v[1] - fig.vb[1]) / fig.vb[3] * 1000 + (r() - 0.5) * 3]; };
    const ink = polys => polys.map(pl => pl.map(p => pad(p).map(Math.round).join(',')).join(' ')).join(';');
    const right = c.right ? ink(c.right) : M.DRAW_MARK.example(M.drawOne_(key), fig).map(s => { const o = []; for (let i = 0; i + 1 < s.length; i += 2) o.push(Math.round(s[i] / 0.34) + ',' + Math.round(s[i + 1] / 0.34)); return o.join(' '); }).join(';');
    const a = M.markDrawn_(right, key, '', 1); if (!a || a.marks !== a.of) out.push(c.id + ': the right drawing got ' + (a && a.marks) + ' of ' + (a && a.of));
    /* WHAT IS SENT IS WHAT IS MARKED (owner, 25 Dec: the tidied shape is the answer): with no snapping grid the phone tidies each stroke on lift
       (padTidy_, the pad's own shape) and sends that; the same right drawing, tidied so, still scores full, and the marker reads it as sent */
    if (!M.padSnapGrid_(svg, key)) { const ar = fig.vb[2] / fig.vb[3], tidied = right.split(';').map(s => { const st = s.split(' ').map(q => q.split(',').map(Number)), g = M.padTidy_(st, ar); return (g.is !== 'free' ? g.pts : st).map(q => q.join(',')).join(' '); }).join(';');
      const t = M.markDrawn_(tidied, key, '', 1); if (!t || t.marks !== t.of) out.push(c.id + ': the right drawing, tidied as the phone sends it, got ' + (t && t.marks) + ' of ' + (t && t.of)); }
    Object.keys(c.wrong).forEach(w => { const b = M.markDrawn_(ink(c.wrong[w]), key, '', 1); if (!b || b.marks >= b.of) out.push(c.id + ': "' + w + '" got full marks'); });
  });
  return out;
}
const rng = seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
function load(read, plant) {
  let src = read('js/mark-draw.js'); if (plant) src = PLANTS[plant](src);
  const box = {}; vm.runInNewContext('const NUMBER_TEXT_RE = /^-?\\d+(\\.\\d+)?$/;\n' + src + '\nthis.M = { markDrawn_, markDrawnSound_, padTidy_, padSnap_, padSnapGrid_, padFigOf_, drawFig_, drawOne_, DRAW_MARK };', box); return box.M;
}
function faults(read, plant) {
  let M; try { M = load(read, plant); } catch (e) { return ['js/mark-draw.js does not load: ' + e.message]; }
  const G = require(path.join(ROOT, 'tools/lib/qgen.js')), out = [], snapped = new Set();
  const T = G.table().templates.filter(t => t.draw);
  MUST.forEach(id => { if (!T.some(t => t.id === id)) out.push('no generated template ' + id + ' with a drawn answer'); });
  T.forEach(t0 => {
    for (let seed = 1; seed <= SEEDS && !out.length; seed++) { /* the first fault is enough */
      const q = G.generate(Object.assign({ _node: 'check', _largest: Infinity }, t0), seed), key = JSON.stringify(q.draw), svg = q.diagram.svg;
      const S = M.padSnapGrid_(svg, key); if (!S) continue; snapped.add(t0.id);
      const fig = M.drawFig_(svg), F = M.DRAW_MARK.frameOf({ is: 'grid', at: 'grid' }, fig), r = rng(seed * 7919 + t0.id.length);
      const pad = p => { const v = F.v(p); return [(v[0] - fig.vb[0]) / fig.vb[2] * 1000, (v[1] - fig.vb[1]) / fig.vb[3] * 1000]; };
      const wob = () => (r() - 0.5) * 0.24; /* a hand's wobble, a quarter of a square at most */
      const hand = pl => { const o = []; for (let i = 0; i + 1 < pl.length; i++) { const a = pl[i], b = pl[i + 1], n = Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 10));
        for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n + wob(), a[1] + (b[1] - a[1]) * k / n + wob()]); } o.push(pl[pl.length - 1].map(v => v + wob())); return o.map(pad); };
      const isCross = pl => pl.length === 2 && Math.hypot(pl[0][0] - pl[1][0], pl[0][1] - pl[1][1]) < 1;
      const draw = polys => { const st = []; polys.forEach(pl => { const raw = isCross(pl) ? [pad([(pl[0][0] + pl[1][0]) / 2 + wob(), (pl[0][1] + pl[1][1]) / 2 + wob()])] : hand(pl); st.push(...M.padSnap_(raw, S, st)); }); return st; };
      const ink = st => st.map(s => s.map(p => p.map(Math.round).join(',')).join(' ')).join(';');
      const right = draw(q.draw.eg), where = t0.id + ' (seed ' + seed + ')';
      const off = right.some(s => s.length > 2 && s.some(p => { const u = (p[0] - S.x0) / S.sx, v = (p[1] - S.y0) / S.sy; return Math.abs(u - Math.round(u)) > 0.02 || Math.abs(v - Math.round(v)) > 0.02; }));
      if (off) out.push(where + ': a lifted stroke kept a corner off the grid\'s points');
      const a = M.markDrawn_(ink(right), key, svg, q.marks); if (!a || a.marks !== a.of) out.push(where + ': the right drawing, snapped, got ' + (a && a.marks) + ' of ' + (a && a.of));
      const b = M.markDrawn_(ink(draw(q.miss)), key, svg, q.marks); if (!b || b.marks >= b.of) out.push(where + ': the near miss, snapped, got full marks');
      const tap = M.padSnap_([pad([1.1, 0.9])], S, []); if (tap.length !== 2) out.push(where + ': a tap is not a cross');
    }
  });
  MUST.forEach(id => { if (T.some(t => t.id === id) && !snapped.has(id)) out.push(id + ': its grid is not derived as the answering space (no snap)'); });
  NEVER.forEach(id => { if (snapped.has(id)) out.push(id + ': a curve or measured angle was snapped to grid points'); });
  out.push(...curveFaults(M));
  return out.slice(0, 12);
}
module.exports = { MUST, NEVER, fail: 'a drawing does not snap to the grid or is not marked by code', pass: 'drawings snap to the grid when lifted, derived from the answer, and are marked by code',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the stroke never snapped', p: 'raw' }, { what: 'a curve\'s key snapped', p: 'curve' }, { what: 'a corner rounded the wrong way', p: 'floor' }, { what: 'a curve marked without its points', p: 'through' }, { what: 'any shading marked as the region', p: 'side' }, { what: 'no grid worked out where the question has no figure', p: 'nofig' }, { what: 'tidying bends a sketched curve into another shape', p: 'bend' }] };
if (require.main === module) { const fs = require('fs'); const f = faults(p => fs.readFileSync(path.join(ROOT, p), 'utf8'), null); f.forEach(x => console.error('draw-snap: ' + x)); console.log('draw-snap: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
