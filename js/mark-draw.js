/* @family. — js/mark-draw.js THE DRAWN ANSWER MARKED BY ITS GEOMETRY (docs/derive.md "One marker": the `drawn` rule type; owner, 7 Dec: all
   marking mechanical, no AI): the Draw pad's strokes, sent with the typed words through the one answer save, held against the question's
   `draw_answer` in the one form ({ one: 1, frame, pieces }): points within a tolerance of required coordinates, a line through given points, a
   shape's vertices or angle, a graph's plotted points, bars, sectors, intervals, arcs. Its frame (grid squares, the figure's own units, an axis
   read from the figure's labels) and its tolerances are data; part marks a piece. A shape-only sketch is not marked (no AI). Brought back
   whole from js/find-pen.js (060ee600), unchanged but for the sketch. because: owner */
const SVG_TRANSFORM_RE = /\btransform\s*=/; /* an SVG transform attribute, said once */
const SVG_VIEWBOX_RE = /viewBox\s*=\s*["']\s*([-\d.eE+]+)[\s,]+([-\d.eE+]+)[\s,]+([\d.eE+]+)[\s,]+([\d.eE+]+)/; /* an SVG viewBox and its four numbers, said once */
/* ---------- A DRAWN ANSWER IS MARKED BY ITS GEOMETRY (366) */
/* The figure as numbers: its viewBox, its ruled grid (`padGrid_`) and its numeric labels, which give an axis its scale. */
function drawFig_(svg) {
  const s = String(svg || '');
  const m = SVG_VIEWBOX_RE.exec(s);
  const vb = m ? [+m[1], +m[2], +m[3], +m[4]] : [0, 0, MARK_DRAW_.vb, MARK_DRAW_.vb];
  /* a figure wrapped whole in one translate (the metric-units dial): its tasks are in the group's units, so the frame shifts by it */
  const tm = /^<svg\b[^>]*>\s*<g\s+transform\s*=\s*["']\s*translate\(\s*([-\d.eE+]+)(?:[\s,]+([-\d.eE+]+))?\s*\)\s*["']\s*>/.exec(s.trim());
  const shift = tm ? [+tm[1], +(tm[2] || 0)] : [0, 0];
  const labels = [];
  (s.match(/<text\b[^>]*>[\s\S]*?<\/text>/g) || []).forEach(t => {
    /* a number moved or hidden by the figure's placement (fig-place.js `data-fp`: its own transform before, `-` for none) is read where it was drawn */
    const fp = /\bdata-fp\s*=\s*["']([^"']*)["']/.exec(t);
    if (fp ? fp[1] !== '-' : SVG_TRANSFORM_RE.test(t)) return;
    const num = k => { const r = new RegExp('\\s' + k + '\\s*=\\s*["\']\\s*([-\\d.eE+]+)').exec(t); return r ? +r[1] : NaN; };
    /* a tick drawn as a dash after the number ("40 \u2212") is not part of it */
    const words = t.replace(/<[^>]*>/g, '').replace(/&minus;|\u2212|&#8722;/g, '-').replace(/&[a-z#0-9]+;/gi, '').trim().replace(/\s+-$/, '');
    if (NUMBER_TEXT_RE.test(words) && isFinite(num('x')) && isFinite(num('y'))) labels.push([+words, num('x') + shift[0], num('y') + shift[1]]);
  });
  return { vb: vb, grid: typeof padGrid_ === 'function' ? padGrid_(s) : null, labels: labels, shift: shift };
}
/* THE MARKER IN STAGES, each handed the names of those before it: geometry, frame, ink, shapes, the kinds (drawKinds1_ to 5_), the example; `drawMarker_` joins them. */
/* THE TOOLS THE TOLERANCES COME FROM (owner 29 Nov: derived from the tools, nothing typed per question): a protractor is marked in whole
   degrees, so it reads to ±1°; the pen snaps a corner to a grid point within PEN_TOOLS.snapSq of a square, which can turn a line by up to the
   angle that snap makes over its length; a fingertip touches about 1 cm of glass, so a tap lands within half that of where it was meant,
   on a picture shown at most --pic-w (style.css, 34rem = 544 CSS px) wide, 96 CSS px to the inch. */
/* THE MARKER'S OWN MEASURES, ONE TABLE (owner, 14 Dec: a module's numbers named once): `kite` how near a kite's pairs of sides are to count as equal; `areaTol` an area's tolerance (a fraction of it); `niceSteps`
   the steps an axis is read in (times a power of ten); `simplify` how far a stroke is smoothed (squares); `stepTol` the default
   tolerance a frame's step is made from; `arrowBack` and `arrowWide` an arrowhead's length and half-width (times the square);
   `vb` a figure's default drawing box (its side, in its own units); `ends` how near an interval's ends must be (times the tolerance);
   `dialReach` how far out from a dial's centre ink still counts (times its radius); `cover` how much of a line ink must cover, between
   `coverFrom` and `coverTo` of the way along; `same` how near two values are the same (a fraction of the larger); `sides` how near a shape's shortest and longest sides are to count as equal; `cross` a cross's arm (times the square);
   `exBand` how far round a drawn mark (times the
   tolerance) its "ex" highlight reaches; `minRun` the shortest straight run read as a line (squares); `fitStretch` the heights a sketch on an
   unnumbered axis is fitted at (times its own height); `shade*` a shaded region's fill, share inside and reach (squares); `fig*` the grid
   worked out from an answer (padFigOf_): its margin in squares, least side, width, and its rules', labels' and margin's sizes. */
const MARK_DRAW_ = { kite: 0.08, areaTol: 0.08, niceSteps: [1, 2, 2.5, 5, 10], simplify: 0.15, stepTol: 0.3, arrowBack: 0.6, arrowWide: 0.45, vb: 340, ends: 1.6, dialReach: 1.6, cover: 0.85, coverFrom: 0.15, coverTo: 0.85, same: 0.06, sides: 0.07, cross: 0.2, exBand: 1.5, minRun: 1.5, fitStretch: [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4], inkRun: 0.4, minuteHand: 0.8, hourHand: 0.5, lineLift: 1.5, ringR: 0.35, headBack: 0.8, stretch: 1.4, axisSlant: 0.05, axisSpan: 0.25, evenGap: 0.15, minuteOver: 1.05, dialEx: 1.05, tickOut: 1.12, tickIn: 0.9, own: ['marks', 'loose', 'eg'], shadeInset: 0.85, shadeDrawn: 0.6, handRay: [0.3, 0.2], pointerRay: [0.35, 0.3], inkScale: 0.34, fillY: 0.7, fillX: 0.85, barY: 0.35, barH: 0.8, labelGap: 0.75, acuteBelow: 87, notAcuteFrom: 88, perpFrom: 86, notPerpBelow: 84, radiusAt: 60, curveSteps: 40, sqDefault: 20, labelLift: 3.5, axisFit: 0.04, nlRing: 0.9, nlNear: 1.5, nlSize: 2.5, nlFilled: 1.2, nlRun: 2.5, shadeLen: 1.2, fitBand: 1.5, strayMax: 0.12, sameSq: 1.5, fillCross: 0.8, fillRing: 0.75, headNear: 1.2, headOff: 0.4, headEx: 1.4, fullTurn: 360, gridSnap: 0.4, dupTol: 0.3, graphRun: 0.3, pointEx: 0.7, sharedTol: 0.1, lineEx: 0.4, dotMax: 0.6, sectorRay: 0.18, sectorEx: 1.1, wholeTol: 0.15, topGap: 0.4, curveMin: 0.8, curveEx: 0.3, longShare: 0.25, spanMin: 0.8, shadeFill: 0.7, shadeIn: 0.9, shadeReach: 0.4, figPad: 1, figMin: 6, figPx: 300, figMargin: 1.2, figFont: 0.45, figAxis: 1.6, figRule: 0.6, figFade: 0.25, figGap: 1.2, figBack: 0.5 };
const FULL_TURN = MARK_DRAW_.fullTurn, HALF_TURN = FULL_TURN / 2, QUARTER_TURN = FULL_TURN / 4; /* a whole turn in degrees */
const PEN_TOOLS = { protractorDeg: 1, snapSq: 0.22, fingerCm: 1, picCssPx: 544, cssPxPerCm: 96 / 2.54 };
function drawGeom_() {
  const H = Math.hypot, R = Math.PI / HALF_TURN;
  const near = (a, b) => H(a[0] - b[0], a[1] - b[1]);
  function dSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
    return H(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function dLine(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = H(dx, dy) || 1;
    return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L;
  }
  const dPoly = (p, pl) => pl.length === 1 ? near(p, pl[0]) : pl.slice(1).reduce((m, q, i) => Math.min(m, dSeg(p, pl[i], q)), Infinity);
  const len = pl => pl.slice(1).reduce((s, q, i) => s + near(q, pl[i]), 0);
  function rdp(pl, eps) {
    if (pl.length < 3) return pl.slice();
    let k = 0, dm = 0;
    for (let i = 1; i < pl.length - 1; i++) { const d = dSeg(pl[i], pl[0], pl[pl.length - 1]); if (d > dm) { dm = d; k = i; } }
    if (dm <= eps) return [pl[0], pl[pl.length - 1]];
    return rdp(pl.slice(0, k + 1), eps).slice(0, -1).concat(rdp(pl.slice(k), eps));
  }
  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  const area = poly => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  /* clockwise from straight up, in degrees, as a clock and a protractor on screen read it */
  const bearing = (c, p) => ((Math.atan2(p[0] - c[0], c[1] - p[1]) / R) + FULL_TURN) % FULL_TURN;
  const dirOf = (a, b) => ((Math.atan2(b[1] - a[1], b[0] - a[0]) / R) + HALF_TURN) % HALF_TURN;
  const dDir = (a, b) => { const d = Math.abs(a - b) % HALF_TURN; return Math.min(d, HALF_TURN - d); };
  /* a dotted grid as two steps from one dot, so the row does not list every dot */
  function latSnap(q, L) {
    const d = L[2] * L[5] - L[3] * L[4], x = q[0] - L[0], y = q[1] - L[1];
    const i = Math.round((x * L[5] - y * L[4]) / d), j = Math.round((L[2] * y - L[3] * x) / d);
    return [L[0] + i * L[2] + j * L[4], L[1] + i * L[3] + j * L[5]];
  }
  const onDots = (q, on, F, tol) => on.lat ? near(latSnap(q, on.lat), q) <= tol : on.some(o => near(F.v(o), q) <= tol);
  function convex(P) {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((q, i, a) => !i || near(q, a[i - 1]) > 1e-6);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    p.forEach(q => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-6) lo.pop(); lo.push(q); });
    p.slice().reverse().forEach(q => { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 1e-6) hi.pop(); hi.push(q); });
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  function cross(s, t) {
    const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    return o(s[0], s[1], t[0]) !== o(s[0], s[1], t[1]) && o(t[0], t[1], s[0]) !== o(t[0], t[1], s[1]);
  }
  /* THE LEAST-SQUARES POLYNOMIAL of degree `deg` through points, as y of x (x scaled to 0..1 over the points, so the sums stay well-sized) */
  function lsq(P, deg) {
    const X = P.map(p => p[0]), x0 = Math.min.apply(null, X), w = Math.max.apply(null, X) - x0 || 1, n = Math.min(deg, P.length - 1) + 1, A = [], b = [];
    for (let i = 0; i < n; i++) { A.push(new Array(n).fill(0)); b.push(0); }
    P.forEach(p => { const t = (p[0] - x0) / w; for (let i = 0; i < n; i++) { b[i] += p[1] * Math.pow(t, i); for (let j = 0; j < n; j++) A[i][j] += Math.pow(t, i + j); } });
    for (let i = 0; i < n; i++) {
      let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
      [A[i], A[k]] = [A[k], A[i]]; [b[i], b[k]] = [b[k], b[i]];
      for (let j = 0; j < n; j++) if (j !== i) { const m = A[j][i] / A[i][i]; for (let c = i; c < n; c++) A[j][c] -= m * A[i][c]; b[j] -= m * b[i]; }
    }
    const c = b.map((v, i) => v / A[i][i]);
    return x => c.reduce((s, k, i) => s + k * Math.pow((x - x0) / w, i), 0);
  }
  /* THE ONE ANGLE RULE: the protractor's reading, plus the turn the pen's grid snap can give a line this long (none off a grid) */
  const atol = (L, F) => PEN_TOOLS.protractorDeg + (F.grid && L > 0 ? Math.atan2(2 * PEN_TOOLS.snapSq * F.sq, L) / R : 0);
  return { atol, H, R, near, dSeg, dLine, dPoly, len, rdp, inside, area, bearing, dirOf, dDir, latSnap, onDots, convex, cross, lsq };
}
function drawFrame_() {
  /* THE FRAME: figure units to the picture's. Labels give an axis its scale; a grid alone counts squares from its bottom-left corner, y up. */
  function fitAxis(fig, axis, not) {
    const L = (fig.labels || []).filter(l => !(not && not.indexOf(l) !== -1)), by = {};
    L.forEach(l => { const key = Math.round((axis === 'x' ? l[2] : l[1]) / 8); (by[key] = by[key] || []).push(l); });
    let best = null;
    Object.keys(by).forEach(k => {
      const g = by[k].filter((l, i, a) => a.findIndex(o => o[0] === l[0]) === i);
      if (g.length < 3) return;
      /* a y label's number sits on its baseline, about a third of a line below the grid line it names */
      const vs = g.map(l => l[0]), ps = g.map(l => axis === 'x' ? l[1] : l[2] - MARK_DRAW_.labelLift);
      const n = vs.length, mv = vs.reduce((a, b) => a + b) / n, mp = ps.reduce((a, b) => a + b) / n;
      const sxx = vs.reduce((s, v) => s + (v - mv) * (v - mv), 0);
      if (!sxx) return;
      const b = vs.reduce((s, v, i) => s + (v - mv) * (ps[i] - mp), 0) / sxx, a = mp - b * mv;
      const res = Math.max.apply(null, vs.map((v, i) => Math.abs(a + b * v - ps[i])));
      const span = Math.abs(b) * (Math.max.apply(null, vs) - Math.min.apply(null, vs));
      if (!b || res > span * MARK_DRAW_.axisFit + 3) return;
      if (axis === 'x' ? b < 0 : b > 0) return;
      if (!best || n > best.n) best = { a: a, b: b, n: n, v0: vs[0], g: g };
    });
    if (!best) return null;
    const G = fig.grid, lines = G ? (axis === 'x' ? G.xs : G.ys) : null;
    if (lines && lines.length > 1) {
      const pitch = (lines[lines.length - 1] - lines[0]) / (lines.length - 1);
      /* a square is a round number of units: 1, 2, 2.5 or 5 times a power of ten */
      const u = pitch / Math.abs(best.b), e = Math.pow(10, Math.floor(Math.log10(u)));
      const nice = MARK_DRAW_.niceSteps.map(f => f * e).find(n => Math.abs(n - u) <= MARK_DRAW_.same * n);
      if (nice) best.b = Math.sign(best.b) * pitch / nice;
      const p0 = best.a + best.b * best.v0;
      const g = lines.reduce((m, l) => Math.abs(l - p0) < Math.abs(m - p0) ? l : m, lines[0]);
      if (Math.abs(g - p0) < pitch * MARK_DRAW_.gridSnap) best.a += g - p0;
    }
    return best;
  }
  function frameOf(spec, fig) {
    const G = fig.grid, vb = fig.vb;
    const sq = G && G.xs.length > 1 ? (G.xs[G.xs.length - 1] - G.xs[0]) / (G.xs.length - 1) : (spec.sq || MARK_DRAW_.sqDefault);
    let o, u;
    const f = spec.frame;
    const sh = fig.shift || [0, 0];
    if (f && f.o && f.u) { o = [f.o[0] + sh[0], f.o[1] + sh[1]]; u = f.u; }
    else if (f === 'vb') { o = sh.slice(); u = [1, 1]; }
    else {
      /* each axis by its own numbers where it has them; one without counts squares (or the picture's units) */
      const ax = f === 'grid' ? null : fitAxis(fig, 'x'), ay = f === 'grid' ? null : fitAxis(fig, 'y', ax && ax.g);
      const at = (f && f.grid) || [0, 0], py = G ? (G.ys[G.ys.length - 1] - G.ys[0]) / (G.ys.length - 1) : 1;
      o = [ax ? ax.a : G ? G.xs[0] - at[0] * sq : 0, ay ? ay.a : G ? G.ys[G.ys.length - 1] + at[1] * py : 0];
      u = [ax ? ax.b : G ? sq : 1, ay ? ay.b : G ? -py : 1];
    }
    return { o: o, u: u, sq: sq, vb: vb, grid: G,
      v: p => [o[0] + p[0] * u[0], o[1] + p[1] * u[1]],
      f: p => [(p[0] - o[0]) / u[0], (p[1] - o[1]) / u[1]] };
  }
  return { fitAxis, frameOf };
}
function drawInk_(g) { const { H, R, near, dSeg, dPoly, len, rdp, bearing } = g;
  /* THE INK: each stroke as a polyline in the picture's units, its corners snapped to grid points (357's snap, read back). */
  function inkOf(strokes, F) {
    const vb = F.vb, G = F.grid, snap = F.sq * PEN_TOOLS.snapSq;
    const gp = (v, list) => list.reduce((m, l) => Math.abs(l - v) < Math.abs(m - v) ? l : m, list[0]);
    return (strokes || []).filter(s => Array.isArray(s) && s.length >= 2).map(s => {
      const pl = [];
      for (let i = 0; i + 1 < s.length; i += 2) pl.push([vb[0] + s[i] / MARK_DRAW_.vb * vb[2], vb[1] + s[i + 1] / MARK_DRAW_.vb * vb[3]]);
      /* a hand's wobble leaves a corner that is no corner: one turning under 12 degrees and close to the line is dropped, so a straight side stays one piece */
      const kept = rdp(pl, F.sq * MARK_DRAW_.simplify);
      for (let i = kept.length - 2; i > 0; i--) {
        const a = kept[i - 1], b = kept[i], c = kept[i + 1];
        const t = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])) / R;
        if (Math.min(t, FULL_TURN - t) < 12 && dSeg(b, a, c) <= F.sq * MARK_DRAW_.dupTol) kept.splice(i, 1);
      }
      const segs = kept.map(p => {
        if (!G) return p;
        const q = [gp(p[0], G.xs), gp(p[1], G.ys)];
        return near(p, q) <= snap ? q : p;
      });
      return { pl: pl, segs: segs, len: len(pl), c: pl.reduce((a, p) => [a[0] + p[0] / pl.length, a[1] + p[1] / pl.length], [0, 0]),
        size: H(Math.max.apply(null, pl.map(p => p[0])) - Math.min.apply(null, pl.map(p => p[0])),
                Math.max.apply(null, pl.map(p => p[1])) - Math.min.apply(null, pl.map(p => p[1]))) };
    });
  }
  const samples = (a, b, step) => { const n = Math.max(2, Math.ceil(near(a, b) / step)); const out = []; for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
  const dInk = (p, ink) => ink.reduce((m, s) => Math.min(m, dPoly(p, s.pl)), Infinity);
  /* a line, a side or a curve is drawn when nearly all of it has ink within the tolerance */
  const covered = (a, b, ink, tol, from, to, frac) => {
    const pts = samples(a, b, tol / 2).filter((p, i, all) => i / (all.length - 1) >= (from || 0) - 1e-9 && i / (all.length - 1) <= (to == null ? 1 : to) + 1e-9);
    return pts.filter(p => dInk(p, ink) <= tol).length >= pts.length * (frac || MARK_DRAW_.cover);
  };
  /* straight pieces of ink, for the kinds that ask about directions and corners */
  const straights = (ink, min) => {
    const out = [];
    ink.forEach(s => s.segs.slice(1).forEach((q, i) => { if (near(q, s.segs[i]) >= min) out.push([s.segs[i], q]); }));
    return out;
  };
  /* hands, pointers and radii: each stroke cut where it passes nearest the centre, in either direction; an arm's way is the mean way of its outer half, so a wobble or a start off the centre cancels */
  const rays = (ink, c, r, inR, min) => {
    const out = [];
    ink.forEach(s => {
      let k = 0;
      s.pl.forEach((p, i) => { if (near(p, c) < near(s.pl[k], c)) k = i; });
      if (near(s.pl[k], c) > r * inR) return;
      [s.pl.slice(0, k + 1).reverse(), s.pl.slice(k)].forEach(arm => {
        const L = Math.max.apply(null, arm.map(p => near(p, c)));
        if (L < r * min) return;
        let x = 0, y = 0;
        arm.filter(p => near(p, c) >= L * 0.5).forEach(p => { const d = near(p, c) || 1; x += (p[0] - c[0]) / d; y += (p[1] - c[1]) / d; });
        out.push({ g: bearing(c, [c[0] + x, c[1] + y]), L: L });
      });
    });
    return out;
  };
  return { inkOf, samples, dInk, covered, straights, rays };
}
function drawShapes_(g) { const { H, R, near, dirOf, dDir, straights } = g;
  /* closed shapes in the ink: corners joined across strokes, straight-on corners dropped */
  function polygons(ink, F, join) {
    const S = straights(ink, F.sq * MARK_DRAW_.graphRun), nodes = [], edges = [];
    const node = p => { let i = nodes.findIndex(n => near(n, p) <= join); if (i < 0) { nodes.push(p.slice()); i = nodes.length - 1; } return i; };
    S.forEach(s => { const a = node(s[0]), b = node(s[1]); if (a !== b && !edges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) edges.push([a, b]); });
    const nb = nodes.map((n, i) => edges.filter(e => e[0] === i || e[1] === i).map(e => e[0] === i ? e[1] : e[0]));
    const seen = new Set(), out = [];
    nodes.forEach((n, i) => {
      if (seen.has(i)) return;
      const comp = [], st = [i];
      while (st.length) { const k = st.pop(); if (seen.has(k)) continue; seen.add(k); comp.push(k); nb[k].forEach(j => st.push(j)); }
      if (comp.length < 3 || comp.some(k => nb[k].length !== 2)) return;
      const ring = [comp[0]];
      let prev = -1, cur = comp[0];
      for (;;) { const nx = nb[cur][0] !== prev ? nb[cur][0] : nb[cur][1]; if (nx === comp[0]) break; ring.push(nx); prev = cur; cur = nx; if (ring.length > comp.length) return; }
      let cyc = ring.map(k => nodes[k]);
      for (let again = true; again && cyc.length > 3;) {
        again = false;
        for (let k = 0; k < cyc.length; k++) {
          const a = cyc[(k + cyc.length - 1) % cyc.length], b = cyc[k], c = cyc[(k + 1) % cyc.length];
          if (dDir(dirOf(a, b), dirOf(b, c)) < 8) { cyc.splice(k, 1); again = true; break; }
        }
      }
      out.push(cyc);
    });
    return out;
  }
  const sides = poly => poly.map((p, i) => near(p, poly[(i + 1) % poly.length]));
  const corners = poly => poly.map((b, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], c = poly[(i + 1) % poly.length];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (H(u[0], u[1]) * H(v[0], v[1]) || 1)))) / R;
  });
  const same = (a, b, rel) => Math.abs(a - b) <= rel * Math.max(a, b);
  const SHAPE = {
    kite: (p, s) => p.length === 4 && ((same(s[0], s[1], MARK_DRAW_.kite) && same(s[2], s[3], MARK_DRAW_.kite)) || (same(s[1], s[2], MARK_DRAW_.kite) && same(s[3], s[0], MARK_DRAW_.kite))),
    scalene: (p, s) => p.length === 3 && !same(s[0], s[1], MARK_DRAW_.same) && !same(s[1], s[2], MARK_DRAW_.same) && !same(s[0], s[2], MARK_DRAW_.same),
    right: (p, s, a) => p.length === 3 && a.some(x => Math.abs(x - QUARTER_TURN) <= 4),
    acute: (p, s, a) => p.length === 3 && a.every(x => x < MARK_DRAW_.acuteBelow),
    notacute: (p, s, a) => p.length === 3 && a.some(x => x >= MARK_DRAW_.notAcuteFrom),
    equilateral: (p, s) => p.length === 3 && same(Math.min.apply(null, s), Math.max.apply(null, s), MARK_DRAW_.sides),
    square: (p, s, a) => p.length === 4 && same(Math.min.apply(null, s), Math.max.apply(null, s), MARK_DRAW_.sides) && a.every(x => Math.abs(x - QUARTER_TURN) <= 4),
    /* two lines of symmetry and no more: a rectangle or a rhombus that is not a square */
    twosym: (p, s, a) => p.length === 4 && !SHAPE.square(p, s, a) && (a.every(x => Math.abs(x - QUARTER_TURN) <= 4) || same(Math.min.apply(null, s), Math.max.apply(null, s), MARK_DRAW_.sides)),
    /* four right angles: a rectangle (a square is one too), never a parallelogram that leans */
    rectangle: (p, s, a) => p.length === 4 && a.every(x => Math.abs(x - QUARTER_TURN) <= 4),
    perpdiag: (p, s, a) => p.length === 4 && !SHAPE.square(p, s, a) && dDir(dirOf(p[0], p[2]), dirOf(p[1], p[3])) >= MARK_DRAW_.perpFrom,
    notperpdiag: (p) => p.length === 4 && dDir(dirOf(p[0], p[2]), dirOf(p[1], p[3])) < MARK_DRAW_.notPerpBelow,
    isosceles: (p, s) => p.length === 3 && (same(s[0], s[1], MARK_DRAW_.same) || same(s[1], s[2], MARK_DRAW_.same) || same(s[0], s[2], MARK_DRAW_.same)),
    /* both pairs of opposite sides parallel: a rectangle, rhombus or square is one too (439) */
    parallelogram: (p) => p.length === 4 && dDir(dirOf(p[0], p[1]), dirOf(p[3], p[2])) <= 4 && dDir(dirOf(p[1], p[2]), dirOf(p[0], p[3])) <= 4,
    /* rotational symmetry of order 2 and no line of symmetry: a parallelogram that is not a rectangle, rhombus or square */
    slant: (p, s, a) => SHAPE.parallelogram(p) && !SHAPE.twosym(p, s, a) && !SHAPE.square(p, s, a),
  };
  return { polygons, sides, corners, same, SHAPE };
}
function drawKinds1_(g) { const { near, dSeg, dLine, dInk, covered } = g;
  return {
    pts(it, ink, F, tol) {
      const P = it.at.map(F.v), small = F.sq * (it.dot || 1);
      const marks = [];
      ink.forEach(s => { if (s.size <= small) marks.push(s.c); s.segs.forEach(p => marks.push(p)); });
      ink.forEach((s, i) => ink.forEach((t, j) => { if (j > i && s.size <= small && t.size <= small && near(s.c, t.c) <= small) marks.push([(s.c[0] + t.c[0]) / 2, (s.c[1] + t.c[1]) / 2]); }));
      const got = P.filter(p => marks.some(m => near(m, p) <= tol) || (it.onink && dInk(p, ink) <= tol)).length;
      return { ok: got >= (it.need || P.length), ex: q => P.some(p => near(p, q) <= Math.max(tol * MARK_DRAW_.exBand, F.sq * MARK_DRAW_.pointEx)) };
    },
    segs(it, ink, F, tol) {
      const base = (it.at || []).map(s => [[s[0], s[1]], [s[2], s[3]]]);
      if (it.poly || it.path) {
        const P = it.poly || it.path;
        P.forEach((p, i) => { if (i + 1 < P.length) base.push([p, P[i + 1]]); });
        if (it.poly) base.push([P[P.length - 1], P[0]]);
      }
      const also = (it.also || []).map(s => [F.v([s[0], s[1]]), F.v([s[2], s[3]])]);
      const tries = [];
      /* `fity`: a sketch on an axis with no numbers up it -- the curve's height is the drawer's, so it is fitted */
      if (it.fity) {
        const ys = [].concat.apply([], ink.map(s => s.pl.map(p => F.f(p)[1]))), top = Math.max.apply(null, base.map(s => Math.max(Math.abs(s[0][1]), Math.abs(s[1][1]))));
        const k0 = ys.length && top ? Math.max.apply(null, ys.map(Math.abs)) / top : 1;
        MARK_DRAW_.fitStretch.forEach(f => tries.push(base.map(s => s.map(p => F.v([p[0], p[1] * k0 * f])))));
      }
      const flips = it.fity ? [] : it.turn ? [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0], [-1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, -1, -1, 0]] : [[1, 0, 0, 1]];
      flips.forEach(m => {
        const S = base.map(s => s.map(p => F.v([m[0] * p[0] + m[1] * p[1], m[2] * p[0] + m[3] * p[1]])));
        if (!it.move) { tries.push(S); return; }
        /* placed anywhere (a plan, a vector, a box plot's height): laid where the ink is, by its box and by its middle */
        const bx = list => { const xs = list.map(p => p[0]), ys = list.map(p => p[1]); return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; };
        const ip = [].concat.apply([], ink.map(s => s.pl)), sp = [].concat.apply([], S);
        if (!ip.length) return;
        const a = bx(ip), b = bx(sp);
        /* and by each corner of the ink, so two shapes drawn side by side are each found where they are */
        const anchors = [].concat.apply([], ink.map(s => s.segs)).slice(0, 60).map(p => [p[0] - sp[0][0], p[1] - sp[0][1]]);
        [[a[0] - b[0], a[1] - b[1]], [a[2] - b[2], a[3] - b[3]], [(a[0] + a[2] - b[0] - b[2]) / 2, (a[1] + a[3] - b[1] - b[3]) / 2]].concat(anchors).forEach(d => {
          let dx = it.move === 'y' ? 0 : d[0], dy = it.move === 'x' ? 0 : d[1];
          if (F.grid && it.snap !== false) { dx = Math.round(dx / F.sq) * F.sq; dy = Math.round(dy / F.sq) * F.sq; }
          tries.push(S.map(s => s.map(p => [p[0] + dx, p[1] + dy])));
        });
      });
      let best = null;
      tries.forEach(S => {
        const n = S.filter(s => covered(s[0], s[1], ink, tol, 0, 1, it.cover)).length;
        if (!best || n > best.n) best = { n: n, S: S };
      });
      const S = best ? best.S : [];
      /* `head`: a vector's arrowhead, ink at the far end that is not the shaft */
      const headOk = !it.head || (S.length === 1 && ink.some(s => s.pl.some(p => near(p, S[0][1]) <= F.sq * MARK_DRAW_.headNear && near(p, S[0][1]) > tol * 0.5 && dLine(p, S[0][0], S[0][1]) > tol * MARK_DRAW_.headOff)));
      return { ok: !!best && best.n >= (it.need || S.length) && headOk, ex: q => S.concat(also).some(s => dSeg(q, s[0], s[1]) <= tol * MARK_DRAW_.exBand) || (it.head && S.length === 1 && near(q, S[0][1]) <= F.sq * MARK_DRAW_.headEx) };
    },
    line(it, ink, F, tol) {
      const a = F.v(it.thru[0]), b = F.v(it.thru[1]);
      /* `cover`: how much of it must be inked -- a dashed line (a strict inequality) is about half */
      return { ok: covered(a, b, ink, tol, it.from == null ? MARK_DRAW_.coverFrom : it.from, it.to == null ? MARK_DRAW_.coverTo : it.to, it.cover),
        ex: q => dLine(q, a, b) <= tol * MARK_DRAW_.exBand };
    },
  };
}
function drawKinds2_(g) { const { atol, near, dSeg, dLine, inside, area, dirOf, dDir, cross, straights, sides, corners } = g;
  return {
    cells(it, ink, F) {
      const C = (it.cells || []).map(c => c.map(F.v)).concat((it.rects || []).map(r => [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]].map(F.v)));
      const given = it.given || [];
      const on = C.map((c, i) => {
        if (given.indexOf(i) !== -1) return false;
        const m = c.reduce((s, p) => [s[0] + p[0] / c.length, s[1] + p[1] / c.length], [0, 0]);
        const sh = c.map(p => [m[0] + (p[0] - m[0]) * MARK_DRAW_.shadeInset, m[1] + (p[1] - m[1]) * MARK_DRAW_.shadeInset]);
        let L = 0;
        ink.forEach(s => s.pl.forEach((p, k) => { if (k && inside(p, sh) && inside(s.pl[k - 1], sh)) L += near(p, s.pl[k - 1]); }));
        return L >= (it.shade || MARK_DRAW_.shadeLen) * Math.sqrt(area(c));
      });
      const chosen = on.map((v, i) => v ? i : -1).filter(i => i >= 0);
      /* `touch`: how many sides the chosen cells share, which is what a perimeter asks of them */
      const shared = (a, b) => a.filter(p => b.some(q => near(p, q) <= F.sq * MARK_DRAW_.sharedTol)).length >= 2;
      let touch = 0;
      chosen.forEach((i, x) => chosen.forEach((j, y) => { if (y > x && shared(C[i], C[j])) touch++; }));
      const ok = (it.set ? it.set.some(w => w.length === chosen.length && w.every(i => chosen.indexOf(i) !== -1))
        : chosen.length === it.need) && (it.touch == null || touch === it.touch);
      return { ok: ok, ex: q => C.some(c => inside(q, c)) };
    },
    radius(it, ink, F, tol) {
      const c = F.v(it.c), r = Math.abs(it.r * F.u[0]);
      const S = straights(ink, r * MARK_DRAW_.inkRun);
      const rim = p => Math.abs(near(p, c) - r) <= tol;
      const hit = S.find(s => it.dia ? rim(s[0]) && rim(s[1]) && dSeg(c, s[0], s[1]) <= tol
        : (near(s[0], c) <= tol && rim(s[1])) || (near(s[1], c) <= tol && rim(s[0])));
      return { ok: !!hit, ex: q => S.some(s => dSeg(q, s[0], s[1]) <= tol * MARK_DRAW_.exBand) };
    },
    dir(it, ink, F, tol) {
      const to = it.to ? [F.v([it.to[0], it.to[1]]), F.v([it.to[2], it.to[3]])] : null;
      const want = to ? (dirOf(to[0], to[1]) + (it.rel === 'perp' ? QUARTER_TURN : 0)) % HALF_TURN : it.ang;
      const S = straights(ink, F.sq * (it.min || MARK_DRAW_.minRun));
      const ok = S.filter(s => (want == null || dDir(dirOf(s[0], s[1]), want) <= atol(near(s[0], s[1]), F))
        && (!it.len || Math.abs(near(F.f(s[0]), F.f(s[1])) - it.len) <= tol / Math.abs(F.u[0]))
        && (!it.meet || !to || dSeg(s[0], to[0], to[1]) <= tol || dSeg(s[1], to[0], to[1]) <= tol || cross(s, to))
        && (!it.apart || !to || dLine(s[0], to[0], to[1]) > tol * 2)
        /* `thru`: the line passes through this point (a perpendicular or a parallel from a given point) */
        && (!it.thru || dSeg(F.v(it.thru), s[0], s[1]) <= tol)).length >= (it.need || 1);
      return { ok: ok, ex: q => S.some(s => dSeg(q, s[0], s[1]) <= tol * MARK_DRAW_.exBand) };
    },
    pair(it, ink, F, tol) {
      const S = straights(ink, F.sq * (it.min || 2));
      let ok = false;
      S.forEach((s, i) => S.forEach((t, j) => {
        if (j <= i) return;
        const d = dDir(dirOf(s[0], s[1]), dirOf(t[0], t[1])), at = atol(Math.min(near(s[0], s[1]), near(t[0], t[1])), F);
        if (it.rel === 'perp' ? Math.abs(d - QUARTER_TURN) <= at : d <= at && dLine(t[0], s[0], s[1]) > tol * 2) ok = true;
      }));
      return { ok: ok, ex: q => S.some(s => dSeg(q, s[0], s[1]) <= tol * MARK_DRAW_.exBand) };
    },
    angle(it, ink, F) {
      const S = straights(ink, F.sq * (it.min || MARK_DRAW_.minRun)), j = F.sq * 0.5;
      let ok = false;
      S.forEach((s, i) => S.forEach((t, k) => {
        if (k <= i) return;
        [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(e => {
          if (near(s[e[0]], t[e[1]]) > j) return;
          const v = s[e[0]], a = s[1 - e[0]], b = t[1 - e[1]];
          const g = corners([a, v, b])[1];
          if (Math.abs(g - it.deg) <= atol(Math.min(near(v, a), near(v, b)), F)) ok = true;
        });
      }));
      return { ok: ok, ex: q => S.some(s => dSeg(q, s[0], s[1]) <= F.sq * MARK_DRAW_.lineEx) };
    },
  };
}
function drawKinds3_(g) { const { atol, near, dSeg, dPoly, area, bearing, onDots, straights, rays, polygons, sides, corners, SHAPE } = g;
  return {
    polygon(it, ink, F, tol) {
      const join = F.sq * (it.join || 0.5);
      const all = polygons(ink, F, join).map(p => ({ v: p, f: p.map(F.f) }));
      const good = all.filter(P => {
        const p = P.f, s = sides(p), a = corners(p);
        if (it.n && p.length !== it.n) return false;
        if (it.is && !(SHAPE[it.is] && SHAPE[it.is](p, s, a))) return false;
        if (it.side && !s.every(x => Math.abs(x - it.side) <= tol / Math.abs(F.u[0]))) return false;
        if (it.area && Math.abs(area(p) - it.area) > (it.atol || 0.5)) return false;
        if (it.on && !P.v.every(q => onDots(q, it.on, F, tol))) return false;
        if (it.sas) {
          const [l1, l2, g] = it.sas, lt = tol / Math.abs(F.u[0]);
          /* `sim`: the right shape at any size, where the screen cannot be a ruler -- the two sides' ratio and the angle between them */
          const fits = (x, y) => it.sim ? Math.abs(x / y - l1 / l2) <= MARK_DRAW_.same * l1 / l2 : Math.abs(x - l1) <= lt && Math.abs(y - l2) <= lt;
          if (p.length !== 3 || !p.some((v, i) => {
            const x = s[(i + 2) % 3], y = s[i];
            return Math.abs(a[i] - g) <= 4 && (fits(x, y) || fits(y, x));
          })) return false;
        }
        return true;
      });
      return { ok: good.length >= (it.count || 1), ex: q => all.some(P => dPoly(q, P.v.concat([P.v[0]])) <= tol * MARK_DRAW_.exBand) };
    },
    clock(it, ink, F) {
      const c = F.v(it.c), r = Math.abs(it.r * F.u[0]);
      const hands = [];
      rays(ink, c, r, MARK_DRAW_.handRay[0], MARK_DRAW_.handRay[1]).sort((a, b) => b.L - a.L).forEach(h => { if (!hands.some(o => Math.abs(((o.g - h.g + FULL_TURN + HALF_TURN) % FULL_TURN) - HALF_TURN) < 5)) hands.push(h); });
      const off = (a, b) => Math.abs(((a - b + FULL_TURN + HALF_TURN) % FULL_TURN) - HALF_TURN);
      const mi = (it.min % 60) * (FULL_TURN / 60), hr = ((it.h % 12) * (FULL_TURN / 12) + it.min * (FULL_TURN / 12 / 60)) % FULL_TURN;
      const ok = hands.length === 2 && off(hands[0].g, mi) <= (it.mtol || 6) && off(hands[1].g, hr) <= (it.htol || 9) && hands[0].L > hands[1].L * MARK_DRAW_.minuteOver;
      return { ok: ok, ex: q => near(q, c) <= r * MARK_DRAW_.dialEx };
    },
    dial(it, ink, F) {
      const c = F.v(it.c), r = Math.abs(it.r * F.u[0]);
      /* a pointer from the centre, or an arrow outside pointing in: the way of the ink's outer half, read from the centre */
      let P = rays(ink, c, r, MARK_DRAW_.pointerRay[0], MARK_DRAW_.pointerRay[1]).sort((a, b) => b.L - a.L)[0];
      if (!P) {
        const pts = [].concat.apply([], ink.map(s => s.pl)).filter(p => near(p, c) >= r * 0.5 && near(p, c) <= r * MARK_DRAW_.dialReach);
        if (!pts.length) return { ok: false, ex: () => false };
        let x = 0, y = 0;
        pts.forEach(p => { const d = near(p, c); x += (p[0] - c[0]) / d; y += (p[1] - c[1]) / d; });
        P = { g: bearing(c, [c[0] + x, c[1] + y]) };
      }
      const g = (P.g - it.a[0] + FULL_TURN) % FULL_TURN, span = (it.a[1] - it.a[0] + FULL_TURN) % FULL_TURN || FULL_TURN;
      const v = it.v[0] + g / span * (it.v[1] - it.v[0]);
      return { ok: Math.abs(v - it.want) <= it.vtol, ex: q => near(q, c) <= r * MARK_DRAW_.dialReach };
    },
    scale(it, ink, F, tol) {
      const a = F.v(it.a), b = F.v(it.b);
      const S = straights(ink, F.sq * MARK_DRAW_.inkRun).sort((p, q) => near(q[0], q[1]) - near(p[0], p[1]));
      const dots = ink.filter(s => s.size <= F.sq * MARK_DRAW_.dotMax).map(s => [s.c, s.c]);
      const s = S[0] || dots[0];
      if (!s) return { ok: false, ex: () => false };
      const tip = dSeg(s[0], a, b) <= dSeg(s[1], a, b) ? s[0] : s[1];
      const t = ((tip[0] - a[0]) * (b[0] - a[0]) + (tip[1] - a[1]) * (b[1] - a[1])) / (near(a, b) * near(a, b));
      const v = it.v[0] + t * (it.v[1] - it.v[0]);
      return { ok: dSeg(tip, a, b) <= F.sq * 2 && Math.abs(v - it.want) <= it.vtol, ex: () => true };
    },
    pie(it, ink, F) {
      const c = F.v(it.c), r = Math.abs(it.r * F.u[0]);
      const g = (it.given || []).slice();
      rays(ink, c, r, MARK_DRAW_.sectorRay, 0.5).forEach(h => { const b = h.g; if (!g.some(x => Math.abs(((x - b + FULL_TURN + HALF_TURN) % FULL_TURN) - HALF_TURN) < 3)) g.push(b); });
      g.sort((a, b) => a - b);
      const gaps = g.map((x, i) => ((g[(i + 1) % g.length] - x + FULL_TURN) % FULL_TURN) || FULL_TURN);
      const want = it.sect.slice(), at = atol(r, F);
      let hit = 0;
      gaps.forEach(d => { const k = want.findIndex(w => Math.abs(w - d) <= at); if (k >= 0) { want.splice(k, 1); hit++; } });
      const ok = it.need ? hit >= it.need : (hit === it.sect.length && gaps.length === it.sect.length);
      return { ok: ok, ex: q => near(q, c) <= r * MARK_DRAW_.sectorEx };
    },
  };
}
function drawKinds4_(g) { const { near, dPoly, inside, dirOf, dDir, latSnap, convex, covered, straights, sides } = g;
  return {
    /* a cuboid on dotted paper: its outline is a hexagon whose sides, in dots, go a b c a b c, and a times b times c is its volume */
    cuboid(it, ink, F, tol) {
      const pts = [];
      straights(ink, F.sq * 0.5).forEach(s => s.forEach(p => pts.push(p)));
      const L = it.on && it.on.lat, hull = convex(pts.map(p => L ? latSnap(p, L) : p));
      const ok = (() => {
        if (hull.length !== 6) return false;
        const e = hull.map((p, i) => near(p, hull[(i + 1) % 6]) / F.sq);
        if (!e.every(v => Math.abs(v - Math.round(v)) < MARK_DRAW_.wholeTol && Math.round(v) > 0)) return false;
        const n = e.map(Math.round);
        return n[0] === n[3] && n[1] === n[4] && n[2] === n[5] && n[0] * n[1] * n[2] === it.vol
          && hull.every((p, i) => covered(p, hull[(i + 1) % 6], ink, tol));
      })();
      return { ok: ok, ex: q => hull.length > 2 && (inside(q, hull) || dPoly(q, hull.concat([hull[0]])) <= tol * MARK_DRAW_.exBand) };
    },
    /* HISTOGRAM OR BAR CHART: each bar's top, read off the ink; an axis with no numbers (`fx`, `fy`) is scaled from the bars themselves */
    hist(it, ink, F, tol) {
      const base = F.v([0, 0])[1];
      const tops = straights(ink, F.sq * 0.5).filter(s => dDir(dirOf(s[0], s[1]), 0) <= 6 && Math.abs((s[0][1] + s[1][1]) / 2 - base) > F.sq * MARK_DRAW_.topGap)
        .map(s => { const a = Math.min(s[0][0], s[1][0]), b = Math.max(s[0][0], s[1][0]); return { a: a, b: b, y: (s[0][1] + s[1][1]) / 2 }; })
        .sort((p, q) => p.a - q.a);
      /* `seq`: bars whose order and heights are known but not where they stand (a dual bar chart): the heights read left to right */
      if (it.seq) {
        let best = 0;
        it.seq.forEach(h => {
          if (tops.length !== h.length) return;
          const r = h.map((v, i) => (tops[i].y - base) / v).sort((p, q) => p - q), sy = it.fy ? r[r.length >> 1] : F.u[1];
          best = Math.max(best, h.filter((v, i) => Math.abs(base + sy * v - tops[i].y) <= tol).length);
        });
        return { ok: best >= (it.need || it.seq[0].length), ex: q => q[1] <= base + tol };
      }
      const X = it.x, n = X.length - 1;
      let sx = F.u[0], ox = F.o[0];
      if (it.fx && tops.length) { sx = (tops[tops.length - 1].b - tops[0].a) / (X[n] - X[0]); ox = tops[0].a - sx * X[0]; }
      const px = v => ox + sx * v;
      const mine = tops.map(t => X.findIndex((v, i) => i < n && Math.abs(px(v) - t.a) <= tol && Math.abs(px(X[i + 1]) - t.b) <= tol));
      let sy = F.u[1];
      if (it.fy) {
        const r = mine.map((i, k) => i >= 0 && it.h[i] ? (tops[k].y - base) / it.h[i] : null).filter(v => v != null).sort((p, q) => p - q);
        sy = r.length ? r[r.length >> 1] : sy;
      }
      let good = 0;
      mine.forEach((i, k) => { if (i >= 0 && Math.abs(base + sy * it.h[i] - tops[k].y) <= tol) good++; });
      const want = it.only != null ? it.only : n;
      const ok = good >= (it.need || want) && (it.need || tops.length <= want);
      return { ok: ok, ex: q => q[1] <= base + tol && X.some((v, i) => i < n && q[0] >= px(v) - tol && q[0] <= px(X[i + 1]) + tol) };
    },
    /* A BOX PLOT: the box's three upright lines at the quartiles and the median, the whiskers out to the least and greatest -- at whatever height it is drawn */
    box(it, ink, F, tol) {
      const S = straights(ink, F.sq * MARK_DRAW_.inkRun), up = S.filter(s => dDir(dirOf(s[0], s[1]), QUARTER_TURN) <= 8), across = S.filter(s => dDir(dirOf(s[0], s[1]), 0) <= 8);
      const X = v => F.v([v, 0])[0], v = it.v;
      const atUp = x => up.some(s => Math.abs((s[0][0] + s[1][0]) / 2 - x) <= tol);
      const ends = across.map(s => [Math.min(s[0][0], s[1][0]), Math.max(s[0][0], s[1][0])]);
      const end = x => atUp(x) || ends.some(e => Math.abs(e[0] - x) <= tol || Math.abs(e[1] - x) <= tol);
      const good = [end(X(v[0])), atUp(X(v[1])), atUp(X(v[2])), atUp(X(v[3])), end(X(v[4]))].filter(Boolean).length;
      return { ok: good >= (it.need || 5), ex: q => q[0] >= X(v[0]) - tol * MARK_DRAW_.exBand && q[0] <= X(v[4]) + tol * MARK_DRAW_.exBand };
    },
    /* AN INEQUALITY ON A NUMBER LINE: a line from a to b, and at each end a circle, filled where the end is included.
       One-sided (x > a): no `b`, and `to` 1 or -1 -- the line runs from a's circle that way, two squares or more, with its arrow beyond. */
    interval(it, ink, F, tol) {
      const S = straights(ink, F.sq * 1).filter(s => dDir(dirOf(s[0], s[1]), 0) <= 6).sort((p, q) => near(q[0], q[1]) - near(p[0], p[1]));
      if (!S.length) return { ok: false, ex: () => false };
      const L = S[0], xs = [L[0][0], L[1][0]].sort((p, q) => p - q), ya = (L[0][1] + L[1][1]) / 2;
      const A = F.v([it.a, 0])[0], r = F.sq * MARK_DRAW_.nlRing, one = it.b == null, way = one ? Math.sign(it.to || 1) * Math.sign(F.u[0]) : 1;
      const B = one ? (way > 0 ? xs[1] : xs[0]) : F.v([it.b, 0])[0];
      const end = x => {
        const near_ = ink.filter(s => s !== L && Math.abs(s.c[0] - x) <= r && Math.abs(s.c[1] - ya) <= r * MARK_DRAW_.nlNear && s.size <= r * MARK_DRAW_.nlSize);
        if (!near_.length) return null;
        const size = Math.max.apply(null, near_.map(s => s.size)), Lsum = near_.reduce((t, s) => t + s.len, 0);
        return Lsum >= MARK_DRAW_.nlFilled * Math.PI * Math.max(size, 1) ? 'filled' : 'open';
      };
      const ea = end(A), eb = one ? null : end(B);
      const at = one ? Math.abs((way > 0 ? xs[0] : xs[1]) - A) <= tol * MARK_DRAW_.ends && (B - A) * way >= F.sq * 2
        : Math.abs(xs[0] - A) <= tol * MARK_DRAW_.ends && Math.abs(xs[1] - B) <= tol * MARK_DRAW_.ends;
      const circles = it.loose ? !!ea && (one || !!eb) : ea === (it.ca ? 'filled' : 'open') && (one || eb === (it.cb ? 'filled' : 'open'));
      const lo = Math.min(A, B), hi = Math.max(A, B);
      return { ok: at && circles, ex: q => q[0] >= lo - r * MARK_DRAW_.nlNear && q[0] <= hi + r * MARK_DRAW_.nlNear && Math.abs(q[1] - ya) <= r * 2 };
    },
  };
}
function drawKinds5_(g) { const { near, dSeg, dPoly, inside, area, polygons, samples, lsq } = g;
  /* EVERY POINT OF THE INK, a little apart (a polyline's corners and what lies between them) */
  const dense = (ink, step) => [].concat(...ink.map(s => s.pl.length < 2 ? s.pl : [].concat(...s.pl.slice(1).map((q, i) => samples(s.pl[i], q, step)))));
  const K = {
    /* AREA: the closed shapes drawn inside a box, their areas added (a pictogram's symbols) */
    area(it, ink, F) {
      const box = it.in.map(F.v), inBox = p => p[0] >= Math.min(box[0][0], box[1][0]) && p[0] <= Math.max(box[0][0], box[1][0]) && p[1] >= Math.min(box[0][1], box[1][1]) && p[1] <= Math.max(box[0][1], box[1][1]);
      const P = polygons(ink, F, F.sq * MARK_DRAW_.inkRun).filter(p => p.every(inBox));
      const A = P.reduce((t, p) => t + area(p.map(F.f)), 0);
      return { ok: Math.abs(A - it.want) <= (it.rtol || MARK_DRAW_.areaTol) * it.want, ex: inBox };
    },
    /* CONSTRUCTION ARCS: compass curves, near where the construction puts them */
    curves(it, ink, F) {
      const c = it.near ? F.v(it.near) : null, R_ = it.r ? it.r * Math.abs(F.u[0]) : Infinity;
      const C = ink.filter(s => s.segs.length >= 4 && s.len >= F.sq * MARK_DRAW_.curveMin && (!c || s.pl.some(p => near(p, c) <= R_)));
      return { ok: C.length >= (it.n || 2), ex: q => C.some(s => dPoly(q, s.pl) <= F.sq * MARK_DRAW_.curveEx) };
    },
    /* ARCS CENTRED ON GIVEN POINTS (a compass's marks): for each centre in `c` a stroke whose every point is one radius from it, within the one
       tolerance; `same`, one radius for them all (a perpendicular bisector's arcs); `r`, that radius in the frame's units. */
    centred(it, ink, F, tol) {
      const C = it.c.map(F.v), want = it.r ? it.r * Math.abs(F.u[0]) : null, arcs = [];
      ink.forEach(s => {
        if (s.pl.length < 4 || s.len < F.sq) return;
        C.forEach((c, i) => { const d = s.pl.map(p => near(p, c)), r = d.reduce((a, b) => a + b, 0) / d.length;
          if (r >= F.sq && d.every(x => Math.abs(x - r) <= tol)) arcs.push({ i: i, r: r, s: s }); });
      });
      const fits = r => C.every((c, i) => arcs.some(a => a.i === i && Math.abs(a.r - r) <= tol));
      const ok = want != null ? fits(want) : it.same ? arcs.some(a => fits(a.r)) : C.every((c, i) => arcs.some(a => a.i === i));
      return { ok: ok, ex: q => arcs.some(a => dPoly(q, a.s.pl) <= tol) };
    },
    /* A SKETCH: the curve's shape, read in the figure's own axes -- rising or falling, above the axis, where it crosses */
    sketch(it, ink, F, tol) {
      const pts = [].concat.apply([], ink.map(s => s.pl.map(p => F.f(p)))).sort((p, q) => p[0] - q[0]);
      if (pts.length < 4) return { ok: false, ex: () => false };
      const yt = tol / Math.abs(F.u[1]);
      const k = Math.max(1, Math.floor(pts.length / 8)), steps = [];
      for (let i = k; i < pts.length; i += k) steps.push(pts[i][1] - pts[i - k][1]);
      const T = it.test || [];
      const ok = T.every(t => {
        if (t === 'inc') return steps.filter(d => d < -yt).length === 0;
        if (t === 'dec') return steps.filter(d => d > yt).length === 0;
        if (t === 'above') return pts.every(p => p[1] > -yt);
        /* `crossy`: where the ink meets the y-axis (read between the two points either side of x = 0), above the origin by more than a fingertip */
        if (t === 'crossy') { const i = pts.findIndex(p => p[0] >= 0); if (i < 1) return false; const a = pts[i - 1], b = pts[i];
          return a[1] + (b[1] - a[1]) * (0 - a[0]) / ((b[0] - a[0]) || 1) > yt; }
        if (t === 'flatleft') { const L = pts.slice(0, Math.max(2, pts.length >> 3)); return L.every(p => Math.abs(p[1]) <= 3 * yt); }
        /* `asym`: a vertical asymptote at each value -- no stroke crosses it (ink may come as near as the child likes), and the curve running
           away up on its left and down on its right (tan) */
        if (t === 'asym') return (it.asym || []).every(a => { const w = 2 * tol / Math.abs(F.u[0]);
          return !ink.some(st => st.pl.map(p => F.f(p)).some((p, i, L) => i && (L[i - 1][0] - a) * (p[0] - a) < 0))
          && pts.some(p => p[0] < a && p[0] > a - 8 * w && p[1] > 3 * yt) && pts.some(p => p[0] > a && p[0] < a + 8 * w && p[1] < -3 * yt); });
        if (t === 'steepright') { const L = pts.slice(-Math.max(2, pts.length >> 3)); return L[L.length - 1][1] - L[0][1] > 4 * yt; }
        if (t === 'below') return pts.every(p => p[1] < yt);
        return false;
      });
      return { ok: ok && drawSketchShape_(it, pts, tol / Math.abs(F.u[0]), yt), ex: () => true };
    },
    inside(it, ink, F) {
      const P = it.poly.map(F.v);
      let L = 0;
      ink.forEach(s => s.pl.forEach((p, k) => { if (k && inside(p, P) && inside(s.pl[k - 1], P)) L += near(p, s.pl[k - 1]); }));
      return { ok: L >= F.sq * (it.min || 0.5), ex: q => inside(q, P) };
    },
    /* A LINE OR CURVE OF BEST FIT (`fit`): the least-squares polynomial (`deg`, 1 a line) through the points `at`, or the scheme's own `region` (a polygon) where it gives one.
       The long ink, across the points' x-range, keeps within `ftol` squares of it -- or of the points' own scatter about it, if that is wider -- and spans `span` of the range. */
    fit(it, ink, F, tol) {
      const X = it.at.map(p => p[0]), x0 = Math.min.apply(null, X), x1 = Math.max.apply(null, X), w = x1 - x0 || 1;
      const y = lsq(it.at, it.deg || 1);
      const uy = Math.abs(F.u[1]), rms = Math.sqrt(it.at.reduce((s, p) => s + Math.pow((p[1] - y(p[0])) * uy, 2), 0) / it.at.length);
      const band = Math.max(F.sq * (it.ftol || 1), rms * MARK_DRAW_.fitBand), R = it.region ? it.region.map(F.v) : null;
      const off = q => { if (R) return inside(q, R) ? 0 : Infinity; const f = F.f(q); return Math.abs(f[1] - y(f[0])) * uy; };
      const long = ink.filter(s => s.size >= Math.abs(w * F.u[0]) * MARK_DRAW_.longShare);
      const pts = [].concat.apply([], long.map(s => s.pl.length < 2 ? s.pl : [].concat.apply([], s.pl.slice(1).map((q, i) => samples(s.pl[i], q, F.sq * MARK_DRAW_.cross5))))).filter(q => { const f = F.f(q)[0]; return f >= x0 && f <= x1; });
      const fx = pts.map(q => F.f(q)[0]), cov = fx.length ? (Math.max.apply(null, fx) - Math.min.apply(null, fx)) / w : 0;
      const ok = pts.length > 0 && cov >= (it.span || MARK_DRAW_.spanMin) && pts.every(q => off(q) <= band);
      return { ok: ok, ex: q => off(q) <= band * MARK_DRAW_.fitBand };
    },
    /* `join` (402): a matching line — one stroke from inside box `a` to inside box `b`, either way. Boxes [x, y, w, h] in figure units, padded by `pad`. */
    join(it, ink, F) {
      const pad = it.pad == null ? 10 : it.pad;
      const box = r => { const p = F.v([r[0], r[1]]), q = F.v([r[0] + r[2], r[1] + r[3]]);
        return [Math.min(p[0], q[0]) - pad, Math.min(p[1], q[1]) - pad, Math.max(p[0], q[0]) + pad, Math.max(p[1], q[1]) + pad]; };
      const A = box(it.a), B = box(it.b), inB = (q, X) => q[0] >= X[0] && q[0] <= X[2] && q[1] >= X[1] && q[1] <= X[3];
      const ca = [(A[0] + A[2]) / 2, (A[1] + A[3]) / 2], cb = [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2];
      const ok = ink.some(s => { const e0 = s.pl[0], e1 = s.pl[s.pl.length - 1]; return (inB(e0, A) && inB(e1, B)) || (inB(e0, B) && inB(e1, A)); });
      const band = Math.max(A[3] - A[1], B[3] - B[1]) / 2;
      return { ok: ok, ex: q => inB(q, A) || inB(q, B) || dSeg(q, ca, cb) <= band };
    },
    /* A CURVE THROUGH GIVEN POINTS (`thru`; owner, 24 Dec, owner.json "One shape for every question": a curve drawn with a finger, marked by what
       can be checked exactly): ink within the one tolerance of every point in `at` (figure units), running across `span` of their x-range;
       `test`, the sketch's own shape tests besides (rising, above the axis...). Ink between the points' x-range, within a square of their
       heights, is the curve; the rest is stray. */
    thru(it, ink, F, tol) {
      const P = it.at.map(F.v), pts = dense(ink, tol / 2), X = it.at.map(p => p[0]), Y = it.at.map(p => p[1]);
      const x0 = Math.min(...X), x1 = Math.max(...X), w = x1 - x0 || 1, tx = tol / Math.abs(F.u[0]), ty = F.sq / Math.abs(F.u[1]);
      const lo = Math.min(...Y) - ty, hi = Math.max(...Y) + ty, fx = pts.map(q => F.f(q)[0]).filter(x => x >= x0 - tx && x <= x1 + tx);
      const cov = fx.length ? (Math.max(...fx) - Math.min(...fx)) / w : 0;
      const ok = P.every(c => pts.some(q => near(q, c) <= tol)) && cov >= (it.span || MARK_DRAW_.spanMin) && (!it.test || K.sketch(it, ink, F, tol).ok);
      return { ok: ok, ex: q => { const f = F.f(q); return f[0] >= x0 - tx && f[0] <= x1 + tx && f[1] >= lo && f[1] <= hi; } };
    },
    /* A REGION SHADED, BOUNDED BY LINES (`shade`): the part of the box `box` ([x0, y0, x1, y1], figure units) where every `by` [a, b, c] holds
       a x + b y <= c. Shaded is: ink reaches within a square of every point along each bounding line's edge, ink lies within `shadeReach` of a square of
       most of the region's inside (`shadeFill` of the points half a square apart), and nearly all of it (`shadeIn`) is inside, within the tolerance. */
    shade(it, ink, F, tol) {
      const P = drawRegion_(it).map(F.v), ring = P.concat(P.slice(0, 1)), pts = dense(ink, tol / 2);
      if (P.length < 3 || !pts.length) return { ok: false, ex: q => P.length > 2 && inside(q, P) };
      const inR = q => inside(q, P) || dPoly(q, ring) <= tol, reach = q => pts.some(p => near(p, q) <= F.sq);
      const edges = drawRegion_(it, true).map(e => e.map(F.v)), xs = P.map(p => p[0]), ys = P.map(p => p[1]), mid = [];
      for (let x = Math.min(...xs) + F.sq / 4; x < Math.max(...xs); x += F.sq / 2) for (let y = Math.min(...ys) + F.sq / 4; y < Math.max(...ys); y += F.sq / 2) if (inside([x, y], P)) mid.push([x, y]);
      const edged = edges.every(e => samples(e[0], e[1], F.sq).slice(1, -1).every(reach));
      const filled = !mid.length || mid.filter(q => pts.some(p => near(p, q) <= F.sq * MARK_DRAW_.shadeReach)).length >= mid.length * MARK_DRAW_.shadeFill;
      const ok = edged && filled && pts.filter(inR).length >= pts.length * MARK_DRAW_.shadeIn;
      return { ok: ok, ex: inR };
    },
  };
  return K;
}
/* A SHADED REGION'S OUTLINE (`shade`: its box cut by each half-plane a x + b y <= c, figure units), or with `edges` only the sides that lie on a
   `by` line (the box's own sides bound nothing the child drew to). */
function drawRegion_(it, edges) {
  const b = it.box || [0, 0, 10, 10];
  let P = [[b[0], b[1], -1], [b[2], b[1], -1], [b[2], b[3], -1], [b[0], b[3], -1]]; /* a corner's third number: the `by` line of the side it begins, -1 the box's */
  (it.by || []).forEach((h, k) => {
    const f = p => h[0] * p[0] + h[1] * p[1] - h[2], out = [];
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], fp = f(p), fq = f(q);
      if (fp <= 1e-9) out.push(p);
      if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, fp < 0 ? k : p[2]]); } });
    P = out;
  });
  if (!edges) return P.map(p => [p[0], p[1]]);
  return P.map((p, i) => [p, P[(i + 1) % P.length]]).filter(e => e[0][2] >= 0).map(e => [[e[0][0], e[0][1]], [e[1][0], e[1][1]]]);
}
function drawExample_(g) { const { H, R, near, inside, frameOf, lsq } = g;
  /* A RIGHT DRAWING OF THE ANSWER, as strokes the pen would store: the row's own `eg` (figure units) or one made from its tasks. The checks mark it full and a near miss less. */
  function example(spec0, fig) {
    const o1 = drawOne_(spec0);
    if (!o1) return [];
    const spec = Object.assign(drawFrameSpec_(o1), { eg: o1.eg, items: o1.pieces.map(drawTaskOf_).filter(Boolean) });
    const F = frameOf(spec, fig), vb = F.vb, out = [];
    /* A NUMBER LINE WITH NO y OF ITS OWN: drawn on the line, just above its numbers (so a finger can draw it on the canvas) */
    const ly = (fig.labels || []).map(l => l[2]).sort((p, q) => p - q), lineY = !F.grid && F.u[1] === 1 && ly.length ? ly[ly.length >> 1] - F.sq * MARK_DRAW_.labelGap : null;
    const put = pl => out.push([].concat.apply([], pl.map(p => [Math.round((p[0] - vb[0]) / vb[2] * MARK_DRAW_.vb * 10) / 10, Math.round((p[1] - vb[1]) / vb[3] * MARK_DRAW_.vb * 10) / 10])));
    const at = (c, g, r) => [c[0] + r * Math.sin(g * R), c[1] - r * Math.cos(g * R)];
    const zig = poly => { const m = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
      const k = poly.map(p => [m[0] + (p[0] - m[0]) * MARK_DRAW_.shadeDrawn, m[1] + (p[1] - m[1]) * MARK_DRAW_.shadeDrawn]); put(k.concat([k[0], k[2 % k.length], m, k[1 % k.length]])); };
    if (spec.eg) { spec.eg.forEach(pl => put(pl.map(F.v))); return out; }
    const one = it => {
      const q = F.sq;
      if (it.k === 'any') return one(it.of[0]);
      if (it.k === 'pts') it.at.map(F.v).forEach(p => { put([[p[0] - q * MARK_DRAW_.cross, p[1] - q * MARK_DRAW_.cross], [p[0] + q * MARK_DRAW_.cross, p[1] + q * MARK_DRAW_.cross]]); put([[p[0] + q * MARK_DRAW_.cross, p[1] - q * MARK_DRAW_.cross], [p[0] - q * MARK_DRAW_.cross, p[1] + q * MARK_DRAW_.cross]]); });
      if (it.k === 'segs') {
        (it.at || []).forEach(t => put([[t[0], t[1]], [t[2], t[3]]].map(F.v)));
        if (it.poly) put(it.poly.concat([it.poly[0]]).map(F.v));
        if (it.path) put(it.path.map(F.v));
      }
      if (it.k === 'segs' && it.head && it.at && it.at[0]) {
        const t = it.at[0], a = F.v([t[0], t[1]]), b = F.v([t[2], t[3]]), L = H(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        put([[b[0] - u[0] * q * MARK_DRAW_.headBack - u[1] * q * 0.5, b[1] - u[1] * q * MARK_DRAW_.headBack + u[0] * q * 0.5], b, [b[0] - u[0] * q * MARK_DRAW_.headBack + u[1] * q * 0.5, b[1] - u[1] * q * MARK_DRAW_.headBack - u[0] * q * 0.5]]);
      }
      if (it.k === 'hist') {
        /* an axis with no numbers: drawn to a scale that fills most of the grid */
        const G = F.grid, W = G ? G.xs[G.xs.length - 1] - G.xs[0] : vb[2], Hh = G ? G.ys[G.ys.length - 1] - G.ys[0] : vb[3];
        const hs = it.seq ? it.seq[0] : it.h, top = Math.max.apply(null, hs.filter(Boolean));
        const ky = it.fy ? Math.round(Hh * MARK_DRAW_.fillY / top / Math.abs(F.u[1]) * 4) / 4 || 1 : 1;
        const X = it.seq ? hs.map((h, i) => [i * 2 + 1, i * 2 + 2]) : it.x.slice(0, -1).map((x, i) => [x, it.x[i + 1]]);
        const x0 = it.seq ? 0 : it.x[0], span = it.seq ? hs.length * 2 + 1 : it.x[it.x.length - 1] - x0;
        const kx = it.fx || it.seq ? Math.max(1, Math.floor(W * MARK_DRAW_.fillX / span / Math.abs(F.u[0]))) : 1, ox = it.fx || it.seq ? 1 - x0 * kx : 0;
        hs.forEach((h, i) => { if (h) put([[X[i][0] * kx + ox, 0], [X[i][0] * kx + ox, h * ky], [X[i][1] * kx + ox, h * ky], [X[i][1] * kx + ox, 0]].map(F.v)); });
      }
      if (it.k === 'box') {
        const v = it.v, y = F.f([0, F.vb[1] + F.vb[3] * MARK_DRAW_.barY])[1], h = F.sq * MARK_DRAW_.barH / Math.abs(F.u[1]);
        put([[v[0], y], [v[1], y]].map(F.v)); put([[v[3], y], [v[4], y]].map(F.v));
        put([[v[1], y - h], [v[1], y + h], [v[3], y + h], [v[3], y - h], [v[1], y - h]].map(F.v)); put([[v[2], y - h], [v[2], y + h]].map(F.v));
      }
      if (it.k === 'interval') {
        const one = it.b == null, way = one ? Math.sign(it.to || 1) : 1, a = F.v([it.a, 0]);
        const room = way * Math.sign(F.u[0]) > 0 ? vb[0] + vb[2] - a[0] : a[0] - vb[0], run = Math.max(q * MARK_DRAW_.nlRun, Math.min(q * 5, room - q * MARK_DRAW_.lineLift));
        const b = one ? [a[0] + way * Math.sign(F.u[0]) * run, a[1]] : F.v([it.b, 0]), y = it.y != null ? F.v([0, it.y])[1] : lineY != null ? lineY : a[1] - q * MARK_DRAW_.lineLift, r = q * MARK_DRAW_.ringR;
        const d = Math.sign(b[0] - a[0]);
        put([[a[0] + d * r, y], [b[0] - (one ? 0 : d * r), y]]);
        if (one) put([[b[0] - d * q * MARK_DRAW_.arrowBack, y - q * MARK_DRAW_.arrowWide], [b[0], y], [b[0] - d * q * MARK_DRAW_.arrowBack, y + q * MARK_DRAW_.arrowWide]]);
        (one ? [[a, it.ca]] : [[a, it.ca], [b, it.cb]]).forEach(e => { const c = [e[0][0], y], ring = []; for (let g = 0; g <= FULL_TURN; g += FULL_TURN / 12) ring.push(at(c, g, r)); put(ring); if (e[1]) { put(ring.map(p => [c[0] + (p[0] - c[0]) * 0.5, c[1] + (p[1] - c[1]) * 0.5])); put([at(c, 0, r * MARK_DRAW_.fillCross), at(c, HALF_TURN, r * MARK_DRAW_.fillCross)]); put([at(c, QUARTER_TURN, r * MARK_DRAW_.fillCross), at(c, HALF_TURN + QUARTER_TURN, r * MARK_DRAW_.fillCross)]); put(ring.map(p => [c[0] + (p[0] - c[0]) * MARK_DRAW_.fillRing, c[1] + (p[1] - c[1]) * MARK_DRAW_.fillRing])); } });
      }
      if (it.k === 'fit') {
        const y = lsq(it.at, it.deg || 1), X = it.at.map(p => p[0]), x0 = Math.min.apply(null, X), x1 = Math.max.apply(null, X), pl = [];
        for (let i = 0; i <= MARK_DRAW_.curveSteps; i++) { const x = x0 + (x1 - x0) * i / MARK_DRAW_.curveSteps; pl.push([x, y(x)]); }
        put(pl.map(F.v));
      }
      if (it.k === 'line') put(it.thru.map(F.v));
      if (it.k === 'join') put([it.a, it.b].map(r => F.v([r[0] + r[2] / 2, r[1] + r[3] / 2])));
      if (it.k === 'cells') {
        const C = (it.cells || []).concat((it.rects || []).map(r => [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]));
        const pick = it.set ? it.set[0] : C.map((c, i) => i).filter(i => (it.given || []).indexOf(i) === -1).slice(0, it.need);
        pick.forEach(i => { const c = C[i].map(F.v); zig(c); zig(c); });
      }
      if (it.k === 'radius') { const c = F.v(it.c), r = Math.abs(it.r * F.u[0]); put(it.dia ? [at(c, MARK_DRAW_.radiusAt, r), at(c, MARK_DRAW_.radiusAt + HALF_TURN, r)] : [c, at(c, MARK_DRAW_.radiusAt, r)]); }
      if (it.k === 'dir' && it.to) {
        const a = F.v([it.to[0], it.to[1]]), b = F.v([it.to[2], it.to[3]]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const d = [b[0] - a[0], b[1] - a[1]], L = H(d[0], d[1]), u = it.rel === 'perp' ? [-d[1] / L, d[0] / L] : [d[0] / L, d[1] / L];
        const o = it.rel === 'perp' ? [0, 0] : [-d[1] / L * q * 3, d[0] / L * q * 3], h = q * MARK_DRAW_.nlRun;
        put([[m[0] + o[0] - u[0] * h, m[1] + o[1] - u[1] * h], [m[0] + o[0] + u[0] * h, m[1] + o[1] + u[1] * h]]);
      }
      if (it.k === 'clock') { const c = F.v(it.c), r = Math.abs(it.r * F.u[0]); put([c, at(c, (it.min % 60) * (FULL_TURN / 60), r * MARK_DRAW_.minuteHand)]); put([c, at(c, ((it.h % 12) * (FULL_TURN / 12) + it.min * (FULL_TURN / 12 / 60)) % FULL_TURN, r * MARK_DRAW_.hourHand)]); }
      if (it.k === 'dial') {
        const c = F.v(it.c), r = Math.abs(it.r * F.u[0]), span = (it.a[1] - it.a[0] + FULL_TURN) % FULL_TURN || FULL_TURN;
        const g = it.a[0] + (it.want - it.v[0]) / (it.v[1] - it.v[0]) * span;
        put(it.out ? [at(c, g, r * MARK_DRAW_.tickOut), at(c, g, r)] : [c, at(c, g, r * MARK_DRAW_.tickIn)]);
      }
      if (it.k === 'scale') {
        const a = F.v(it.a), b = F.v(it.b), t = (it.want - it.v[0]) / (it.v[1] - it.v[0]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        put([[p[0], p[1] - q * MARK_DRAW_.lineLift], p]);
      }
      if (it.k === 'pie') {
        const c = F.v(it.c), r = Math.abs(it.r * F.u[0]);
        let g = (it.given || [0])[0];
        it.sect.slice(0, -1).forEach(d => { g += d; put([c, at(c, g, r)]); });
      }
      if (it.k === 'inside') zig(it.poly.map(F.v));
      /* a curve through its points: the points joined in order of x, finely */
      if (it.k === 'thru') put(it.at.slice().sort((a, b) => a[0] - b[0]).map(F.v));
      /* a region shaded: one stroke to and fro across it, half a square apart, each pass from edge to edge */
      if (it.k === 'shade') {
        const P = drawRegion_(it).map(F.v); if (P.length < 3) return;
        const ys = P.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), pl = [];
        for (let y = y0 + q / 4, n = 0; y < y1; y += q / 2, n++) {
          const xs = []; P.forEach((p, i) => { const r = P[(i + 1) % P.length]; if ((p[1] - y) * (r[1] - y) < 0) xs.push(p[0] + (r[0] - p[0]) * (y - p[1]) / (r[1] - p[1])); });
          if (xs.length < 2) continue; const a = Math.min(...xs) + q / 10, b = Math.max(...xs) - q / 10; pl.push(...(n % 2 ? [[b, y], [a, y]] : [[a, y], [b, y]]));
        }
        if (pl.length) put(pl);
      }
    };
    spec.items.forEach(one);
    return out;
  }
  return example;
}
/* THE MARKER, pure: strokes in the pen's 340 by 340 space, the row's `draw_answer`, the figure. Distances are in the picture's own units, tolerances in grid squares. */
/* ---------- ONE DRAWING CANVAS (owner, 23 Nov, queue "ONE DRAWING CANVAS"): every drawn answer is one stored form --
   `{ one: 1, frame: { is, at?, sq?, step? }, pieces: [{ is, as?, at?, m?, or?, any? ... }], marks?, loose?, eg? }` --
   the FRAME the figure is read in (`grid` x,y / number `line` / `angle` round a centre: a clock, a dial, a pie), and its PIECES,
   each a point, a line, a curve or a region in that frame (`as` names how a line or region is read where it is not plain:
   a clock's hands, a pie's sectors, a histogram's bars). ONE TOLERANCE RULE: half a step of the frame (a step is a grid square,
   unless the frame says `step`, in squares). The importer writes this form (tools/content.js drawkeys); an older key is read through it. */
const DRAW_ONE = {
  /* each old kind -> the piece it is, and how it is read (blank: plain) */
  pts: ['point', ''], segs: ['line', ''], line: ['line', 'through'], radius: ['line', 'radius'], dir: ['line', 'direction'],
  pair: ['line', 'pair'], angle: ['line', 'angle'], join: ['line', 'join'], interval: ['line', 'interval'], box: ['line', 'box'],
  clock: ['line', 'hands'], dial: ['line', 'pointer'], scale: ['line', 'scale'], pie: ['line', 'sectors'],
  thru: ['curve', 'through'], fit: ['curve', ''], curves: ['curve', 'arcs'], centred: ['curve', 'centred'], sketch: ['curve', 'sketch'],
  inside: ['region', ''], shade: ['region', 'bounded'], cells: ['region', 'cells'], polygon: ['region', 'shape'], area: ['region', 'area'], hist: ['region', 'bars'], cuboid: ['region', 'cuboid'],
};
const DRAW_ANGLE = { hands: 1, pointer: 1, sectors: 1 }, DRAW_LINE = { interval: 1, box: 1, scale: 1 };
/* AN OLD KEY (`{ frame?, tol?, sq?, items: [{ k, ... }] }`) IN THE ONE FORM; the one form unchanged. Pure: the importer runs it too. */
function drawOne_(spec) {
  if (typeof spec === 'string') { try { spec = JSON.parse(spec); } catch (e) { return null; } }
  if (!spec || typeof spec !== 'object') return null;
  if (spec.one === 1 && Array.isArray(spec.pieces)) return spec;
  if (!Array.isArray(spec.items)) return null;
  const tols = [];
  const piece = it => {
    if (!it || typeof it !== 'object') return null;
    if (it.k === 'any') {
      const of = (it.of || []).map(piece).filter(Boolean);
      if (!of.length) return null;
      const p = { is: of[0].is, any: of };
      Object.keys(it).forEach(f => { if (f !== 'k' && f !== 'of' && f !== 'or') p[f] = it[f]; });
      if (it.or) { const o = piece(it.or); if (o) p.or = o; }
      return p;
    }
    const w = DRAW_ONE[it.k];
    if (!w) return null;
    const p = { is: w[0] };
    if (w[1]) p.as = w[1];
    Object.keys(it).forEach(f => {
      if (f === 'k' || f === 'or' || f === 'tol') return;
      /* the piece's own points: segments as point pairs, a line through two points, a region's outline */
      if (it.k === 'segs' && f === 'at') p.at = it.at.map(s => [[s[0], s[1]], [s[2], s[3]]]);
      else if (it.k === 'segs' && f === 'poly') p.ring = it.poly;
      else if (it.k === 'line' && f === 'thru') p.at = it.thru;
      else if (it.k === 'inside' && f === 'poly') p.at = it.poly;
      else if (f === 'is') p.shape = it.is;
      else p[f] = it[f];
    });
    tols.push(it.tol != null ? +it.tol : spec.tol != null ? +spec.tol : null);
    if (it.or) { const o = piece(it.or); if (o) p.or = o; }
    return p;
  };
  const pieces = spec.items.map(piece).filter(Boolean);
  const flat = [];
  const walk = p => { flat.push(p); (p.any || []).forEach(walk); if (p.or) walk(p.or); };
  pieces.forEach(walk);
  const is = flat.some(p => DRAW_ANGLE[p.as]) ? 'angle' : flat.some(p => DRAW_LINE[p.as]) ? 'line' : 'grid';
  const frame = { is };
  if (spec.frame != null) frame.at = spec.frame;
  if (spec.sq != null) frame.sq = spec.sq;
  /* a key that held tolerances of its own holds the narrowest as its frame's step (a piece that said none had 0.3 of a square):
     the one rule (half a step) then accepts nothing the key refused before */
  if (tols.some(t => t != null)) frame.step = Math.round(2 * Math.min.apply(null, tols.map(t => (t == null ? MARK_DRAW_.stepTol : t))) * 1000) / 1000;
  const out = { one: 1, frame, pieces };
  MARK_DRAW_.own.forEach(f => { if (spec[f] != null) out[f] = spec[f]; });
  return out;
}
/* A PIECE AS THE GEOMETRY ITS READER TAKES (`drawKinds1_` to 5_): the form's one way back */
function drawTaskOf_(p) {
  if (!p) return null;
  if (p.any) {
    const it = { k: 'any', of: p.any.map(drawTaskOf_).filter(Boolean) };
    Object.keys(p).forEach(f => { if (f !== 'is' && f !== 'any' && f !== 'or') it[f] = p[f]; });
    return it;
  }
  const k = Object.keys(DRAW_ONE).find(n => DRAW_ONE[n][0] === p.is && DRAW_ONE[n][1] === (p.as || '')
    && (n !== 'segs' || !p.whole) && (n !== 'line' || p.as === 'through'));
  if (!k) return null;
  const it = { k };
  Object.keys(p).forEach(f => {
    if (f === 'is' || f === 'as' || f === 'or' || f === 'ai') return;
    if (k === 'segs' && f === 'at') it.at = p.at.map(s => [s[0][0], s[0][1], s[1][0], s[1][1]]);
    else if (k === 'segs' && f === 'ring') it.poly = p.ring;
    else if (k === 'line' && f === 'at') it.thru = p.at;
    else if (k === 'inside' && f === 'at') it.poly = p.at;
    else if (f === 'shape') it.is = p.shape;
    else it[f] = p[f];
  });
  return it;
}
/* THE FRAME AS THE FIGURE'S READER (`frameOf`) TAKES IT, and the one position tolerance: half a fingertip, in the picture's units */
const drawFrameSpec_ = one => ({ frame: one.frame.at, sq: one.frame.sq });
const drawTol_ = (one, F) => PEN_TOOLS.fingerCm / 2 * PEN_TOOLS.cssPxPerCm / PEN_TOOLS.picCssPx * F.vb[2];
function drawMarker_() {
  const g = drawGeom_(); [drawFrame_, drawInk_, drawShapes_].forEach(f => Object.assign(g, f(g)));
  const { frameOf, inkOf, samples, polygons } = g;
  /* EACH KIND: is it there, and which ink does it account for (the rest is stray). */
  const KIND = Object.assign({}, drawKinds1_(g), drawKinds2_(g), drawKinds3_(g), drawKinds4_(g), drawKinds5_(g));
  /* ONE PIECE, read by its kind's reader at the one tolerance */
  function one(p, ink, F, tol) {
    const it = drawTaskOf_(p);
    if (it && it.k === 'any') {
      const rs = p.any.map(o => one(o, ink, F, tol)), hit = rs.find(r => r.ok);
      return hit || { ok: false, ex: q => rs.some(r => r.ex(q)) };
    }
    const f = it && KIND[it.k];
    return f ? f(it, ink, F, tol) : { ok: false, ex: () => false };
  }
  /* `draw_answer` in the one form (`drawOne_`): each piece its marks (`m`, else 1), its `or` what the scheme gives fewer for -- part marks a piece. Ink that no piece accounts for costs a mark. */
  function mark(strokes, spec, fig, marks) {
    const one_ = drawOne_(spec);
    if (!one_ || !one_.pieces.length) return null;
    const F = frameOf(drawFrameSpec_(one_), fig), ink = inkOf(strokes, F), tol = drawTol_(one_, F);
    const total = one_.pieces.reduce((s, p) => s + (p.m == null ? 1 : p.m), 0);
    const of = Math.max(1, Number(marks) || one_.marks || total);
    if (!ink.length) return { got: 0, of: of, each: [], stray: 0, empty: true };
    let got = 0;
    const exs = [], each = [];
    one_.pieces.forEach(p => {
      let cur = p, r = one(cur, ink, F, tol);
      exs.push(r.ex);
      while (!r.ok && cur.or) { cur = cur.or; r = one(cur, ink, F, tol); exs.push(r.ex); }
      each.push(r.ok ? (cur.m == null ? 1 : cur.m) : 0);
      if (r.ok) got += cur.m == null ? 1 : cur.m;
    });
    let all = 0, lost = 0;
    ink.forEach(s => {
      const pts = s.pl.length === 1 ? s.pl : [].concat.apply([], s.pl.slice(1).map((q, i) => samples(s.pl[i], q, F.sq * MARK_DRAW_.cross5).slice(1)));
      pts.forEach(p => { all++; if (!exs.some(e => e(p))) lost++; });
    });
    const stray = all ? lost / all : 0;
    if (!one_.loose && stray > MARK_DRAW_.strayMax && lost * F.sq * MARK_DRAW_.cross5 > F.sq) got = Math.max(0, got - 1);
    return { got: Math.min(of, Math.floor(got * of / Math.max(1, total) + 1e-9)), of: of, each: each, stray: Math.round(stray * 100) / 100 };
  }
  const example = drawExample_(g);
  return { mark: mark, frameOf: frameOf, inkOf: inkOf, polygons: polygons, example: example };
}
const DRAW_MARK = drawMarker_();
const PAD_GRIDS = new Map();
function padGrid_(svg) {
  const s = String(svg || '');
  if (!s) return null;
  if (PAD_GRIDS.has(s)) return PAD_GRIDS.get(s);
  const m = SVG_VIEWBOX_RE.exec(s);
  let out = null;
  if (m) {
    const vb = [+m[1], +m[2], +m[3], +m[4]];
    const V = [], H = [];
    const seg = (x1, y1, x2, y2) => {
      if (Math.abs(x1 - x2) < MARK_DRAW_.axisSlant && Math.abs(y2 - y1) >= vb[3] * MARK_DRAW_.axisSpan) V.push(x1);
      else if (Math.abs(y1 - y2) < MARK_DRAW_.axisSlant && Math.abs(x2 - x1) >= vb[2] * MARK_DRAW_.axisSpan) H.push(y1);
    };
    const num = (t, k) => { const r = new RegExp('\\b' + k + '\\s*=\\s*["\']\\s*([-\\d.eE+]+)').exec(t); return r ? +r[1] : 0; };
    /* NOTHING INSIDE A TRANSFORM OR A DEFINITION: its numbers are not where it is drawn. */
    const plain = s.replace(/<(defs|clipPath|pattern|mask|symbol)\b[\s\S]*?<\/\1>/g, '').replace(/<g\b[^>]*\btransform\s*=[\s\S]*?<\/g>/g, '');
    (plain.match(/<line\b[^>]*>/g) || []).forEach(t => { if (!SVG_TRANSFORM_RE.test(t)) seg(num(t, 'x1'), num(t, 'y1'), num(t, 'x2'), num(t, 'y2')); });
    (plain.match(/<path\b[^>]*>/g) || []).forEach(t => {
      if (SVG_TRANSFORM_RE.test(t)) return;
      const d = /\bd\s*=\s*["']([^"']*)["']/.exec(t);
      /* ONLY ABSOLUTE MOVES AND LINES: anything curved or relative is a drawing, not a ruled grid. */
      if (!d || /[^MLHVZmz\d\s,.eE+-]/.test(d[1]) || /[a-y]/.test(d[1].replace(/[eE]/g, ''))) return;
      const tok = d[1].match(/[MLHVZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
      let cx = 0, cy = 0, c = '';
      for (let i = 0; i < tok.length;) {
        if (/[MLHVZz]/.test(tok[i])) { c = tok[i++]; if (c === 'Z' || c === 'z') continue; }
        if (c === 'M') { cx = +tok[i++]; cy = +tok[i++]; c = 'L'; }
        else if (c === 'L') { const x = +tok[i++], y = +tok[i++]; seg(cx, cy, x, y); cx = x; cy = y; }
        else if (c === 'H') { const x = +tok[i++]; seg(cx, cy, x, cy); cx = x; }
        else if (c === 'V') { const y = +tok[i++]; seg(cx, cy, cx, y); cy = y; }
        else i++;
      }
    });
    const run = list => {
      const p = [...new Set(list.filter(isFinite).map(v => Math.round(v * 10) / 10))].sort((a, b) => a - b);
      if (p.length < 5) return null;
      const d = p.slice(1).map((v, i) => v - p[i]);
      const med = d.slice().sort((a, b) => a - b)[d.length >> 1];
      if (!(med > 0)) return null;
      /* THE LONGEST RUN OF EVEN STEPS -- an axis drawn a little off the grid, or a frame round it, ends a run § */
      let best = [0, 0];
      for (let i = 0, j = 0; i < d.length; i = j) {
        j = i;
        while (j < d.length && Math.abs(d[j] - med) <= med * MARK_DRAW_.evenGap) j++;
        if (j - i > best[1] - best[0]) best = [i, j];
        if (j === i) j++;
      }
      const r = p.slice(best[0], best[1] + 1);
      if (r.length < 5) return null;
      const st = r.slice(1).map((v, i) => v - r[i]);
      const mean = st.reduce((a, b) => a + b, 0) / st.length;
      const cv = Math.sqrt(st.reduce((a, b) => a + (b - mean) * (b - mean), 0) / st.length) / mean;
      return cv < MARK_DRAW_.evenGap ? r : null;
    };
    const xs = run(V), ys = run(H);
    if (xs && ys) out = { vb, xs, ys };
  }
  PAD_GRIDS.set(s, out); /* one per figure on the page: the set is the figures */
  return out;
}
/* THE PAD'S STROKES (`x,y x,y;…` in thousandths of the pad, js/learn.js learnInk_) marked against a drawn key: { marks, of, each } or null
   where the key gives nothing the marker reads (a sketch, an unknown piece): "Can not be marked yet". because: owner */
function markDrawn_(ink, key, svg, marks) {
  svg = svg || padFigOf_(key);
  const one = drawOne_(key); if (!one || !one.pieces.length) return null;
  const known = p => { const it = drawTaskOf_(p); return !!it && (it.k !== 'sketch' && !!it.k || drawSketchReads_(it)) && (it.k !== 'any' || (p.any || []).every(known)) && (!p.or || known(p.or)); };
  if (!one.pieces.every(known)) return null;
  const strokes = String(ink || '').split(';').filter(Boolean).map(s => [].concat(...s.trim().split(/\s+/).map(p => p.split(',').map(n => +n * MARK_DRAW_.inkScale))));
  const r = DRAW_MARK.mark(strokes, one, drawFig_(svg), marks); return r && { marks: r.got, of: r.of, each: r.each, met: [], missed: [] };
}
/* A SKETCH MARKED BY ITS MEASURABLE SHAPE (owner, 24 Dec, owner.json: rough sketches too, from their measurable shape): a sketch piece is read
   where its key names something to measure -- its `test`s (inc, dec, above, below, crossy, flatleft, steepright, asym), its turning points
   `turns` ([[x, y]…]: as many, each within the tolerance across and a square up), its x-axis crossings `cross` ([x…]: as many, each within the
   tolerance), its `region` ([x0, y0, x1, y1]: all the ink inside, a square's leeway). A sketch naming none says "Can not be marked yet". */
/* the sketch tests read; the most height bins; a drawn example's steps */
const SKETCH_ = { tests: ['inc', 'dec', 'above', 'below', 'crossy', 'flatleft', 'steepright', 'asym'], bins: 40, eighth: 0.125, eg: [0, 0.25, 0.5, 0.75, 1] };
const drawSketchReads_ = it => !!it && it.k === 'sketch' && ((it.test || []).length > 0 && it.test.every(t => SKETCH_.tests.includes(t)) || (it.turns || []).length > 0 || (it.cross || []).length > 0 || (Array.isArray(it.region) && it.region.length === 4));
/* THE INK'S SHAPE: pts in figure units sorted by x; xt, yt the tolerance across and up. Turning points: the heights in bins across the ink,
   an extreme wherever the height turns by more than two tolerances; crossings: where consecutive heights change sign. */
function drawSketchShape_(it, pts, xt, yt) {
  if ((it.region || []).length === 4) { const [a, b, c, d] = it.region, lx = Math.min(a, c), hx = Math.max(a, c), ly = Math.min(b, d), hy = Math.max(b, d);
    if (!pts.every(p => p[0] >= lx - xt && p[0] <= hx + xt && p[1] >= ly - yt * 2 && p[1] <= hy + yt * 2)) return false; }
  const n = Math.max(4, Math.min(SKETCH_.bins, pts.length >> 1)), x0 = pts[0][0], w = (pts[pts.length - 1][0] - x0) || 1, bins = [];
  pts.forEach(p => { const k = Math.min(n - 1, Math.floor((p[0] - x0) / w * n)); (bins[k] = bins[k] || []).push(p); });
  const H = bins.filter(Boolean).map(b => [b.reduce((s, p) => s + p[0], 0) / b.length, b.map(p => p[1]).sort((u, v) => u - v)[b.length >> 1]]);
  if (it.turns) { const T = [], band = 2 * yt; let dir = 0, ext = H[0];
    H.forEach(h => { if (dir >= 0 && h[1] > ext[1]) { ext = h; if (!dir && h[1] - H[0][1] > band) dir = 1; } else if (dir <= 0 && h[1] < ext[1]) { ext = h; if (!dir && H[0][1] - h[1] > band) dir = -1; }
      if (dir === 1 && ext[1] - h[1] > band) { T.push(ext); dir = -1; ext = h; } else if (dir === -1 && h[1] - ext[1] > band) { T.push(ext); dir = 1; ext = h; }
      else if (!dir) { if (h[1] - H[0][1] > band) { dir = 1; ext = h; } else if (H[0][1] - h[1] > band) { dir = -1; ext = h; } } });
    if (T.length !== it.turns.length || !it.turns.every(t => T.some(q => Math.abs(q[0] - t[0]) <= xt * 2 && Math.abs(q[1] - t[1]) <= Math.max(yt * 2, 1)))) return false; }
  if (it.cross) { const C = [];
    H.forEach((h, i) => { if (!i) return; const a = H[i - 1]; if ((a[1] > yt / 2 && h[1] < -yt / 2) || (a[1] < -yt / 2 && h[1] > yt / 2) || (Math.abs(h[1]) <= yt / 2 && Math.abs(a[1]) > yt / 2)) C.push(a[0] + (h[0] - a[0]) * (a[1] / ((a[1] - h[1]) || 1))); });
    const X = C.filter((c, i) => !i || c - C[i - 1] > xt * 2);
    if (X.length !== it.cross.length || !it.cross.every(c => X.some(q => Math.abs(q - c) <= xt * 2))) return false; }
  return true;
}
/* A SKETCH'S OWN RIGHT DRAWING, in figure units: through its turning points and crossings (each end carried a step on, away from its
   neighbour), else a line or curve meeting its tests: the drawings to try, the first scoring full its example. */
function drawSketchEg_(it) {
  const P = (it.turns || []).map(t => [t[0], t[1]]).concat((it.cross || []).map(c => [c, 0])).sort((a, b) => a[0] - b[0]), T = it.test || [];
  const R = it.region, lift = T.includes('above') ? 1 : T.includes('below') ? -1 : 0;
  if (P.length >= 1) { const step = P.length > 1 ? (P[P.length - 1][0] - P[0][0]) / (P.length - 1) / 2 : 2;
    /* each end a step on, the height turning away from its neighbour (or, alone, both ways tried: a peak or a trough) */
    return [1, -1].map(s => { const end = (a, b, k) => [a[0] + k * step, b ? a[1] + (a[1] - b[1]) : a[1] - s * step];
      return [end(P[0], P[1], -1)].concat(P, [end(P[P.length - 1], P[P.length - 2], 1)]); }); }
  const x0 = R ? Math.min(R[0], R[2]) + 0.5 : 0.5, x1 = R ? Math.max(R[0], R[2]) - 0.5 : 8, mid = R ? (R[1] + R[3]) / 2 : lift * 4, h = R ? Math.abs(R[3] - R[1]) / 3 : 2;
  const y = T.includes('inc') ? u => mid - h + 2 * h * u : T.includes('dec') ? u => mid + h - 2 * h * u : () => mid;
  return [SKETCH_.eg.map(u => [x0 + (x1 - x0) * u, y(u)])];
}
/* A DRAWN KEY TESTS ITSELF BEFORE IT MARKS (owner, 7 Dec): a right drawing made from the key's own geometry (its worked example `eg`, else
   one drawn from its pieces, DRAW_MARK.example) must score full marks, and a near miss must score less: the same drawing moved beyond the
   tolerance (a square and a half, or three tolerances, across, up and both diagonals) or stretched by 1.4 about its middle (a shape that may
   stand anywhere). A key failing either says "Can not be marked yet". because: owner */
function markDrawnSound_(key, svg, marks) {
  svg = svg || padFigOf_(key);
  if (!markDrawn_('', key, svg, marks)) return false;
  const K = drawOne_(key), fig = drawFig_(svg);
  /* A SKETCH-ONLY KEY: its own drawing full, the same drawing turned upside down (its shape reversed) less */
  if (!K.eg && K.pieces.every(p => (drawTaskOf_(p) || {}).k === 'sketch')) { const F = DRAW_MARK.frameOf(drawFrameSpec_(K), fig), vb = F.vb;
    const pen = pl => [].concat(...pl.map(F.v).map(p => [(p[0] - vb[0]) / vb[2] * MARK_DRAW_.vb, (p[1] - vb[1]) / vb[3] * MARK_DRAW_.vb]));
    const thick0 = pl => { const o = []; pl.forEach((p, i) => { if (i) for (let u = SKETCH_.eighth; u <= 1; u += SKETCH_.eighth) o.push([pl[i - 1][0] + (p[0] - pl[i - 1][0]) * u, pl[i - 1][1] + (p[1] - pl[i - 1][1]) * u]); else o.push(p); }); return o; };
    const eg = drawSketchEg_(drawTaskOf_(K.pieces[0])).find(e => { const r = DRAW_MARK.mark([pen(thick0(e))], K, fig, marks); return r && r.got >= r.of; }); if (!eg) return false;
    const good = DRAW_MARK.mark([pen(thick0(eg))], K, fig, marks), flip = DRAW_MARK.mark([pen(thick0(eg.map(p => [p[0], -p[1]])))], K, fig, marks);
    return !!good && good.got >= good.of && !!flip && flip.got < flip.of; }
  const S = DRAW_MARK.example(K, fig); if (!S.length) return false;
  const full = DRAW_MARK.mark(S, K, fig, marks); if (!full || full.got < full.of) return false;
  const F = DRAW_MARK.frameOf(drawFrameSpec_(K), fig), d = Math.max(MARK_DRAW_.sameSq * F.sq, 3 * drawTol_(K, F)) / fig.vb[2] * MARK_DRAW_.vb, all = [].concat(...S);
  const mid = k => all.filter((v, i) => i % 2 === k).reduce((a, b) => a + b, 0) / (all.length / 2), cx = mid(0), cy = mid(1);
  const misses = [[1, 0], [0, 1], [1, 1], [1, -1]].map(([u, w]) => S.map(s => s.map((v, i) => i % 2 ? v + w * d : v + u * d)))
    .concat([S.map(s => s.map((v, i) => i % 2 ? cy + (v - cy) * MARK_DRAW_.stretch : cx + (v - cx) * MARK_DRAW_.stretch))]);
  return misses.some(M => { const r = DRAW_MARK.mark(M, K, fig, marks); return !!r && r.got < r.of; });
}
/* WHAT YOU DRAW SNAPS TO THE GRID WHEN YOU LIFT (owner, 24 Dec, owner.json "One shape for every question"): where the answer is on the grid's
   points, the grid is the answering space and a stroke lifted is made exact. Derived from the answer, nothing per question: the figure has a
   ruled grid (padGrid_), the key is read in grid squares, and every piece of it is a point or a line between points (`at`) wholly on grid
   points; a curve, a line at a measured angle or one only through two points is left as drawn. padSnapGrid_ gives the grid in the pad's
   thousandths, or null. */
const PAD_SNAP_ = { simplify: MARK_DRAW_.stepTol, tap: 0.5, cross: MARK_DRAW_.cross }; /* in squares: a hand's wobble within the marker's own tolerance is smoothed away; a stroke smaller than half a square is a tap (a point, drawn as the marker's cross) */
const padOnPoints_ = K => { const flat = v => (Array.isArray(v) ? [].concat(...v.map(flat)) : [v]), fit = p => (p.is === 'point' || (p.is === 'line' && !p.as)) && Array.isArray(p.at) && p.at.length && !p.or && !p.any;
  return !!K && ((K.frame || {}).is || 'grid') === 'grid' && Array.isArray(K.pieces) && K.pieces.length > 0 && K.pieces.every(p => fit(p) && flat(p.at).every(v => typeof v === 'number' && Math.abs(v - Math.round(v)) < 1e-6)); };
function padSnapGrid_(svg, key) {
  svg = svg || padFigOf_(key);
  const G = padGrid_(svg); const K = drawOne_(key);
  if (!G || !padOnPoints_(K)) return null;
  const vb = G.vb, X = G.xs.map(v => (v - vb[0]) / vb[2] * 1000), Y = G.ys.map(v => (v - vb[1]) / vb[3] * 1000);
  return { x0: X[0], y0: Y[0], sx: (X[X.length - 1] - X[0]) / (X.length - 1), sy: (Y[Y.length - 1] - Y[0]) / (Y.length - 1), nx: X.length - 1, ny: Y.length - 1 };
}
/* ONE STROKE LIFTED, SNAPPED: its corners (the hand's wobble smoothed away) moved to the nearest grid points; a tap, or a stroke that shrinks to
   one point, is that point's cross. Returns the strokes it becomes ([[x, y], …] in thousandths): none for a cross already there (`have`). */
function padSnap_(s, S, have) {
  if (!S || !s || !s.length) return s ? [s] : [];
  const rd = (a, n) => Math.min(n, Math.max(0, Math.round(a))), at = p => [(p[0] - S.x0) / S.sx, (p[1] - S.y0) / S.sy], U = s.map(at);
  const node = p => [rd(p[0], S.nx), rd(p[1], S.ny)], back = p => [Math.round(S.x0 + p[0] * S.sx), Math.round(S.y0 + p[1] * S.sy)];
  const xs = U.map(p => p[0]), ys = U.map(p => p[1]);
  const cross = c => { const a = PAD_SNAP_.cross, same = t => { const m = node(at([(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2])); return m[0] === c[0] && m[1] === c[1]; };
    if ((have || []).some(t => t.length === 2 && same(t))) return [];
    return [[back([c[0] - a, c[1] - a]), back([c[0] + a, c[1] + a])], [back([c[0] + a, c[1] - a]), back([c[0] - a, c[1] + a])]]; };
  if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < PAD_SNAP_.tap) return cross(node([xs.reduce((a, b) => a + b, 0) / xs.length, ys.reduce((a, b) => a + b, 0) / ys.length]));
  /* the corners kept: the hand's wobble smoothed (rdp, by index), each moved to its grid point; then a snapped corner the stroke does not
     really turn at (every point between its neighbours within half a square of the line joining them) is no corner and goes */
  const dl = (p, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L))) : 0;
    return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); };
  const rdp = (i, j, e) => { let m = -1, k = i; for (let n = i + 1; n < j; n++) { const d = U[i][0] === U[j][0] && U[i][1] === U[j][1] ? Math.hypot(U[n][0] - U[i][0], U[n][1] - U[i][1]) : dl(U[n], U[i], U[j]); if (d > m) { m = d; k = n; } }
    return m <= e ? [i, j] : rdp(i, k, e).slice(0, -1).concat(rdp(k, j, e)); };
  let C = rdp(0, U.length - 1, PAD_SNAP_.simplify).map(n => ({ n, p: node(U[n]) }));
  /* each corner the grid point (of those around it) its two sides fit the stroke best by: a wobble near a gentle corner can round to the next point */
  const fit = (a, p, b) => U.slice(a.n, b.n + 1).reduce((t, q) => { const d = Math.min(dl(q, a.p, p), dl(q, p, b.p)); return t + d * d; }, 0);
  for (let i = 1; i < C.length - 1; i++) { let best = C[i].p, bf = fit(C[i - 1], best, C[i + 1]);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const p = node([C[i].p[0] + dx, C[i].p[1] + dy]), f = fit(C[i - 1], p, C[i + 1]); if (f < bf) { bf = f; best = p; } }
    C[i].p = best; }
  for (let i = C.length - 2; i > 0; i--) { const a = C[i - 1], b = C[i + 1];
    if (U.slice(a.n, b.n + 1).every(q => dl(q, a.p, b.p) < PAD_SNAP_.tap)) C.splice(i, 1); }
  const V = C.map(c => c.p).filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1]);
  return V.length < 2 ? cross(V[0]) : [V.map(back)];
}
/* A STROKE TIDIED BY WHAT IT MEANS (owner, 25 Dec, owner.json "Diagrams and drawing": the draw tool recognises a stroke's intent and helps it):
   nearly straight, a straight line; a curve that closes, a circle, and one that bends evenly without closing, its arc (a compass's
   construction, for now); a wave, a sine curve fitted to it and finished to its next crossing; anything else stays as drawn. The tidied
   shape is what is kept, sent and marked. Pure: [[x, y], …] in the pad's thousandths and the pad's width over its height (`ar`), so a circle
   is round on the screen; returns { is, pts }. tools/checks/draw-tidy.js */
const PAD_TIDY_ = { least: 30, line: 0.035, lineLen: 0.85, ring: 0.06, close: 0.3, full: 0.85, sweep: 1.2, flat: 3, back: 0.9, sineFit: 0.3, sineTurns: 3, sineMost: 16, sineStep: 0.05, perHalf: 12, perCircle: 64, step: 0.12 };
function padTidy_(s, ar) {
  ar = ar > 0 ? ar : 1; const T = PAD_TIDY_, keep = { is: 'free', pts: s }, n = (s || []).length;
  if (n < 3) return keep;
  const P = s.map(p => [p[0] * ar, p[1]]), out = pts => pts.map(p => [Math.round(Math.min(1000, Math.max(0, p[0] / ar))), Math.round(Math.min(1000, Math.max(0, p[1])))]);
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), A = P[0], B = P[n - 1];
  let len = 0; for (let i = 1; i < n; i++) len += d(P[i - 1], P[i]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (size < T.least) return keep;
  /* NEARLY STRAIGHT: every point close to the line from its first point to its last, and the way along it no longer than the line */
  const ch = d(A, B), u = ch ? [(B[0] - A[0]) / ch, (B[1] - A[1]) / ch] : [1, 0], perp = p => (p[0] - A[0]) * -u[1] + (p[1] - A[1]) * u[0];
  if (ch && ch >= len * T.lineLen && P.every(p => Math.abs(perp(p)) <= T.line * ch)) return { is: 'line', pts: out([A, B]) };
  /* A CIRCLE OR ITS ARC: the circle fitted (least squares, x² + y² + Dx + Ey + F = 0), every point near it, its angle swept one way */
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r0 = [0, 0, 0];
  P.forEach(p => { const v = [p[0], p[1], 1], z = -(p[0] * p[0] + p[1] * p[1]); for (let i = 0; i < 3; i++) { r0[i] += v[i] * z; for (let j = 0; j < 3; j++) S[i][j] += v[i] * v[j]; } });
  const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D0 = det(S), sol = D0 ? [0, 1, 2].map(k => det(S.map((row, i) => row.map((v, j) => (j === k ? r0[i] : v)))) / D0) : null;
  if (sol) { const c = [-sol[0] / 2, -sol[1] / 2], r = Math.sqrt(Math.max(0, c[0] * c[0] + c[1] * c[1] - sol[2]));
    const rms = Math.sqrt(P.reduce((t, p) => t + (d(p, c) - r) ** 2, 0) / n);
    let sw = 0, back = 0; for (let i = 1; i < n; i++) { let a = Math.atan2(P[i][1] - c[1], P[i][0] - c[0]) - Math.atan2(P[i - 1][1] - c[1], P[i - 1][0] - c[0]); a = Math.atan2(Math.sin(a), Math.cos(a)); sw += a; back += Math.abs(a); }
    if (r && rms <= T.ring * r && Math.abs(sw) >= T.back * back) {
      const a0 = Math.atan2(A[1] - c[1], A[0] - c[0]), ring = (from, by, k) => Array.from({ length: k + 1 }, (_, i) => [c[0] + r * Math.cos(from + by * i / k), c[1] + r * Math.sin(from + by * i / k)]);
      if (Math.abs(sw) >= 2 * Math.PI * T.full && ch <= T.close * r * 2 * Math.PI / 2) return { is: 'circle', pts: out(ring(a0, 2 * Math.PI * Math.sign(sw), T.perCircle)) };
      if (Math.abs(sw) >= T.sweep && r <= T.flat * size) return { is: 'arc', pts: out(ring(a0, sw, Math.max(8, Math.round(T.perCircle * Math.abs(sw) / (2 * Math.PI))))) };
    } }
  /* A WAVE: always going on along its own axis, at least three half waves of a sine fitted to it, every point near that sine */
  const m0 = [xs.reduce((a, b) => a + b, 0) / n, ys.reduce((a, b) => a + b, 0) / n]; let sxx = 0, syy = 0, sxy = 0; /* its line: the stroke's own axis (least squares), pointing the way it was drawn */
  P.forEach(p => { const x = p[0] - m0[0], y0 = p[1] - m0[1]; sxx += x * x; syy += y0 * y0; sxy += x * y0; });
  const th = Math.atan2(2 * sxy, sxx - syy) / 2, e = [Math.cos(th), Math.sin(th)], o = (B[0] - A[0]) * e[0] + (B[1] - A[1]) * e[1] < 0 ? -1 : 1, w = [e[0] * o, e[1] * o];
  const t = P.map(p => (p[0] - A[0]) * w[0] + (p[1] - A[1]) * w[1]), v = P.map(p => (p[0] - A[0]) * -w[1] + (p[1] - A[1]) * w[0]);
  if (t.some((x, i) => i && x < t[i - 1] - T.step * size)) return keep;
  /* the wave fitted by least squares, v = c0 + c1 t + p sin(k t) + q cos(k t), its wavelength the best of a range: its own sloped middle,
     so a wave ended mid-swing is not read as tilted */
  const span = t[n - 1] - t[0]; if (!(span > 0)) return keep;
  const solve = (M, y) => { const m = M.map((row, i) => row.concat(y[i])), N = m.length;
    for (let c = 0; c < N; c++) { let b = c; for (let r = c + 1; r < N; r++) if (Math.abs(m[r][c]) > Math.abs(m[b][c])) b = r; [m[c], m[b]] = [m[b], m[c]]; if (!m[c][c]) return null;
      for (let r = 0; r < N; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k <= N; k++) m[r][k] -= f * m[c][k]; } }
    return m.map((row, i) => row[N] / row[i]); };
  let best = null;
  for (let h = T.sineTurns; h <= T.sineMost; h += T.sineStep) { const k = Math.PI * h / span, M = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), y = [0, 0, 0, 0];
    t.forEach((x, i) => { const f = [1, x, Math.sin(k * x), Math.cos(k * x)]; for (let a = 0; a < 4; a++) { y[a] += f[a] * v[i]; for (let b = 0; b < 4; b++) M[a][b] += f[a] * f[b]; } });
    const c = solve(M, y); if (!c) continue; const res = Math.sqrt(t.reduce((s2, x, i) => s2 + (v[i] - c[0] - c[1] * x - c[2] * Math.sin(k * x) - c[3] * Math.cos(k * x)) ** 2, 0) / n);
    if (!best || res < best.res) best = { k, c, res }; }
  if (!best) return keep;
  const { k, c } = best, amp = Math.hypot(c[2], c[3]), ph = Math.atan2(c[3], c[2]);
  if (!(amp > T.least / 2) || best.res > T.sineFit * amp) return keep;
  /* finished to the next whole half wave at each end (where it crosses its middle) */
  const half = Math.PI / k, z0 = -ph / k, from = z0 + Math.floor((t[0] - z0) / half + T.step) * half, to = z0 + Math.ceil((t[n - 1] - z0) / half - T.step) * half, m = Math.max(2, Math.round((to - from) / half)) * T.perHalf;
  return { is: 'sine', pts: out(Array.from({ length: m + 1 }, (_, i) => { const x = from + (to - from) * i / m, hh = c[0] + c[1] * x + amp * Math.sin(k * x + ph); return [A[0] + w[0] * x - w[1] * hh, A[1] + w[1] * x + w[0] * hh]; })) };
}
/* THE RULER-PROTRACTOR'S READING (owner, 25 Dec: one tool, a ruler with a protractor on it, measuring in centimetres and degrees on the
   diagram): its zero `a`, its edge's end `b` and the protractor's arm `c`, in the figure's own units; the length a to b in centimetres at the
   paper's true scale (the redrawn figure keeps PDF points: 1 cm is 72 / 2.54 of them) and the angle at a between b and c, in degrees. */
const RULER_ = { ptPerCm: 72 / 2.54, half: 180 };
/* ONLY A FIGURE DRAWN TO SCALE IS MEASURED (owner, 25 Dec): a figure its question or its own words mark "not drawn accurately" (or "not to
   scale") has no ruler, since no reading could match its stated lengths (js/learn.js learnPad_). tools/checks/ruler-to-scale.js. */
const RULER_NOT_TO_SCALE_ = /\bnot\s+(?:drawn\s+)?(?:accurately|to\s+scale)\b|\bnot\s+accurately\s+drawn\b/i;
const rulerToScale_ = (...texts) => !RULER_NOT_TO_SCALE_.test(texts.map(t => String(t == null ? '' : t).replace(/<[^>]*>/g, ' ')).join(' '));
const rulerRead_ = (a, b, c, ptPerCm) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.atan2(b[1] - a[1], b[0] - a[0]), w = Math.atan2(c[1] - a[1], c[0] - a[0]);
  let g = Math.abs(w - u) * RULER_.half / Math.PI; if (g > RULER_.half) g = 2 * RULER_.half - g; return { cm: L / (ptPerCm || RULER_.ptPerCm), deg: g }; };
/* A FIGURE'S OWN PAPER SCALE: a figure made by code says how many of its units are a centimetre (`data-cm` on its svg: a grid's square is
   1 cm, as the paper's); a redrawn exam figure says nothing and keeps PDF points. So every figure's centimetres are the paper's. */
const rulerScale_ = svg => { const m = /^\s*<svg\b[^>]*\bdata-cm="([\d.]+)"/i.exec(String(svg || '')), v = m ? Number(m[1]) : 0; return v > 0 ? v : RULER_.ptPerCm; };
/* A GRID WORKED OUT FROM THE ANSWER (owner, 24 Dec: an exam question keeps its own figure; an @family question with none is answered on a grid
   made from its answer's coordinates): every number pair the key holds (points, lines, a curve's points, a region's box) and the origin, a
   square (`figPad`) round them, at least `figMin` squares a side; ruled, its axes drawn, every line numbered so the marker reads its scale from
   the labels as from any figure (drawFig_). A key in squares from the bottom-left (`frame` "grid") with a negative number gets none, as does a
   key in a frame of its own (a number line, a dial). Pure: the same key, the same grid. */
function padFigOf_(key) {
  const K = drawOne_(key); if (!K || !K.pieces.length || ((K.frame || {}).is || 'grid') !== 'grid') return '';
  const P = [[0, 0]], walk = v => { if (!Array.isArray(v)) return; if (v.length === 2 && v.every(n => typeof n === 'number' && isFinite(n))) P.push(v); else if (v.length === 4 && v.every(n => typeof n === 'number')) P.push(v.slice(0, 2), v.slice(2)); else v.forEach(walk); };
  const each = p => { Object.keys(p).forEach(f => (f === 'any' ? p.any.forEach(each) : f === 'or' ? each(p.or) : walk(p[f]))); };
  K.pieces.forEach(each);
  const X = P.map(p => p[0]), Y = P.map(p => p[1]), m = MARK_DRAW_.figPad, own = (K.frame || {}).at === 'grid';
  if (own && (Math.min(...X) < 0 || Math.min(...Y) < 0)) return '';
  const fl = (v, d) => Math.floor(Math.min(...v)) - (own ? 0 : d), ce = (v, d) => Math.ceil(Math.max(...v)) + d;
  let x0 = fl(X, m), x1 = ce(X, m), y0 = fl(Y, m), y1 = ce(Y, m);
  while (x1 - x0 < MARK_DRAW_.figMin) { x1++; if (x1 - x0 < MARK_DRAW_.figMin && !own) x0--; }
  while (y1 - y0 < MARK_DRAW_.figMin) { y1++; if (y1 - y0 < MARK_DRAW_.figMin && !own) y0--; }
  const sq = Math.round(MARK_DRAW_.figPx / Math.max(x1 - x0, y1 - y0) * 10) / 10, mg = sq * MARK_DRAW_.figMargin, W = (x1 - x0) * sq + 2 * mg, H = (y1 - y0) * sq + 2 * mg;
  const px = x => Math.round((mg + (x - x0) * sq) * 10) / 10, py = y => Math.round((mg + (y1 - y) * sq) * 10) / 10, o = [];
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1), fs = Math.round(sq * MARK_DRAW_.figFont * 10) / 10, rule = k => '" stroke="currentColor" stroke-opacity="' + MARK_DRAW_.figFade + '" stroke-width="' + (k ? MARK_DRAW_.figAxis : MARK_DRAW_.figRule) + '"';
  for (let x = x0; x <= x1; x++) o.push('<line x1="' + px(x) + '" y1="' + py(y0) + '" x2="' + px(x) + '" y2="' + py(y1) + rule(x === ax) + (x === ax ? ' class="ax"' : '') + '/>');
  for (let y = y0; y <= y1; y++) o.push('<line x1="' + px(x0) + '" y1="' + py(y) + '" x2="' + px(x1) + '" y2="' + py(y) + rule(y === ay) + (y === ay ? ' class="ax"' : '') + '/>');
  for (let x = x0; x <= x1; x++) if (x !== ax) o.push('<text x="' + px(x) + '" y="' + Math.round((py(ay) + fs * MARK_DRAW_.figGap) * 10) / 10 + '" font-size="' + fs + '" text-anchor="middle">' + x + '</text>');
  for (let y = y0; y <= y1; y++) if (y !== ay) o.push('<text x="' + Math.round((px(ax) - fs * MARK_DRAW_.figBack) * 10) / 10 + '" y="' + Math.round((py(y) + MARK_DRAW_.labelLift) * 10) / 10 + '" font-size="' + fs + '" text-anchor="end">' + y + '</text>');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + Math.round(W * 10) / 10 + ' ' + Math.round(H * 10) / 10 + '" data-cm="' + sq + '">' + o.join('') + '</svg>';
}
/* THE DRAWINGS IN AN ANSWER (owner, 26 Dec, owner.json "Drawing answers": a card whose figure is the drawing space keeps the figure AND the
   Draw tool's pad, a copy of it; a drawing on either is marked, right on either is right): what was given is what was typed, then one line of
   strokes per surface drawn on. The last line is strokes when it starts as a point does (`strict`: only when it is surely two points or more);
   a line before it only when it is surely strokes, so a typed 60,000 stays words. { typed, inks }. */
function givenInks_(given, strict) {
  const L = String(given == null ? '' : given).split('\n'), sure = l => /^\d+,\d+[ ;]\d/.test(l), inks = [];
  if (L.length > 0 && (strict ? sure(L[L.length - 1]) : /^\d+,\d+/.test(L[L.length - 1]))) inks.unshift(L.pop());
  while (inks.length && L.length && sure(L[L.length - 1])) inks.unshift(L.pop());
  return { typed: L.join('\n'), inks };
}
/* A DOUBLE TAP TAKES BACK THE LAST LINE (owner, 26 Dec: on the figure and on the pad alike; it draws nothing): `s` the stroke just lifted (in
   thousandths), `prev` the surface's last tap ({ at, p, made: the strokes that tap became }), `now` the time. A tap is a stroke that never
   leaves `far` of where it began; a second within `ms` and `far` of the first (a finger's width is more: points plotted side by side stay points) is a double tap: the strokes are `all` without this tap,
   without what the first became, and without the last line before them. { all, tap, undone }: `tap` this one, to remember, when it is not. */
const PAD_TAP_ = { ms: 400, far: 20 };
function padTapUndo_(all, s, prev, now) {
  const p = s && s[0], tap = p && s.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) <= PAD_TAP_.far) ? { at: now, p, made: [] } : null;
  if (!tap || !prev || now - prev.at > PAD_TAP_.ms || Math.hypot(p[0] - prev.p[0], p[1] - prev.p[1]) > PAD_TAP_.far) return { all, tap, undone: false };
  const rest = all.filter(x => x !== s && (prev.made || []).indexOf(x) === -1); rest.pop();
  return { all: rest, tap: null, undone: true };
}
if (typeof module !== 'undefined') module.exports = { givenInks_, padTapUndo_, PAD_TAP_, padFigOf_, drawRegion_, markDrawn_, markDrawnSound_, drawOne_, drawFig_, DRAW_MARK, padSnap_, padSnapGrid_, padTidy_, rulerRead_, rulerScale_, RULER_ };
