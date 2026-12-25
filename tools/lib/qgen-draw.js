/* @family. — tools/lib/qgen-draw.js A GENERATED QUESTION'S DIAGRAM, DRAWN FROM ITS OWN NUMBERS (owner 26 Nov: no animation, no hand-drawn art,
   nothing arbitrary; one mechanism). A template in data/settings/qgen.json may declare `diagram`: { kind, size, label } — `size` values are
   expressions (or lists of them) worked out with the question's numbers, `label` values are patterns ({expression}) filled the same way, '' or
   a size of 0 drawing nothing. draw() is a pure function of the kind and those values, so the same id is the same SVG. The SVG goes where every
   question figure goes: the words' `diagram`, placed by `<!--fig-->` (js/find-figures.js figBlocks_), its lines `currentColor` and its labels
   the figure classes `.num` / `.ax` in style.css. Kinds: rectangle, triangle, right-triangle, angles-at-point, polygon, cuboid, circle, sector,
   beam. Written by tools/lib/qgen.js emit(); checked by tools/one-diagram.js. */
'use strict';

const W = 300, H = 210, M = 40;
const r1 = n => String(Math.round(n * 10) / 10);
const esc = require('./gen.js').escAttr;
const rad = d => d * Math.PI / 180;
/* A LABEL: an unknown (a letter or ?) in the italic figure face, a number in the plain one. */
const text = (x, y, s, anchor) => '<text x="' + r1(x) + '" y="' + r1(y) + '" class="' + (/^[a-z?]$/i.test(s) ? 'ax' : 'num') + '" text-anchor="'
  + (anchor || 'middle') + '" dominant-baseline="middle">' + esc(s) + '</text>';
const line = (a, b, dash) => '<line x1="' + r1(a[0]) + '" y1="' + r1(a[1]) + '" x2="' + r1(b[0]) + '" y2="' + r1(b[1]) + '" stroke="currentColor"'
  + (dash ? ' stroke-dasharray="5 4"' : '') + '/>';
const poly = ps => '<polygon points="' + ps.map(p => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" fill="none" stroke="currentColor"/>';
const clampRatio = (a, b, k) => (a / b > k ? [a, a / k] : b / a > k ? [b / k, b] : [a, b]);

/* FIT points given in maths units (y up) into the box, keeping their shape. */
function fit(ps, box) {
  const b = box || { x: M, y: M - 10, w: W - 2 * M, h: H - 2 * M };
  const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min(b.w / ((x1 - x0) || 1), b.h / ((y1 - y0) || 1));
  const ox = b.x + (b.w - (x1 - x0) * s) / 2, oy = b.y + (b.h - (y1 - y0) * s) / 2;
  return ps.map(p => [ox + (p[0] - x0) * s, oy + (y1 - p[1]) * s]);
}
const centroid = ps => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];
/* A SIDE'S LABEL: off the side's middle, away from the shape's centre. */
function sideLabel(a, b, c, s, gap) {
  if (!s) return '';
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  let nx = -(b[1] - a[1]), ny = b[0] - a[0];
  const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
  if ((mx - c[0]) * nx + (my - c[1]) * ny < 0) { nx = -nx; ny = -ny; }
  const g = gap || 16, x = mx + nx * g, y = my + ny * g;
  return text(x, y, s, Math.abs(nx) < 0.35 ? 'middle' : nx > 0 ? 'start' : 'end');
}
/* AN ANGLE AT vertex v between the rays to p and q: a small arc and its label along the bisector (a square for 90°). */
function angleMark(v, p, q, s, square, deg) {
  const big = deg > 180; /* a reflex angle: the arc and label go round the far side */
  const u = t => { const dx = t[0] - v[0], dy = t[1] - v[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
  const a = u(p), b = u(q);
  let out = '';
  if (square) {
    const k = 11;
    out += '<polyline points="' + [[v[0] + a[0] * k, v[1] + a[1] * k], [v[0] + (a[0] + b[0]) * k, v[1] + (a[1] + b[1]) * k], [v[0] + b[0] * k, v[1] + b[1] * k]]
      .map(t => r1(t[0]) + ',' + r1(t[1])).join(' ') + '" fill="none" stroke="currentColor"/>';
  } else if (s) {
    const R = 15, cross = a[0] * b[1] - a[1] * b[0];
    out += '<path d="M' + r1(v[0] + a[0] * R) + ' ' + r1(v[1] + a[1] * R) + ' A' + R + ' ' + R + ' 0 ' + (big ? 1 : 0) + ' ' + ((cross > 0) !== big ? 1 : 0)
      + ' ' + r1(v[0] + b[0] * R) + ' ' + r1(v[1] + b[1] * R) + '" fill="none" stroke="currentColor"/>';
  }
  if (s) {
    let bx = a[0] + b[0], by = a[1] + b[1];
    const L = Math.hypot(bx, by);
    if (L < 1e-6) { bx = -a[1]; by = a[0]; } else { bx /= L; by /= L; }
    if (big) { bx = -bx; by = -by; }
    /* far enough out that a narrow angle's label sits clear of both its rays */
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2, d = Math.min(62, big ? 28 : Math.max(28, 12 / Math.max(Math.sin(half), 0.01)));
    out += text(v[0] + bx * d, v[1] + by * d, s);
  }
  return out;
}

/* A POLYGON WITH THESE INTERIOR ANGLES (degrees, in order): every side but the last two from a fixed list of lengths, the last two whatever
   closes it; of those that close, the one whose shortest side is longest against its longest (the first such, so the same every time). */
function closeFrom(angles) {
  const n = angles.length, dirs = [];
  let h = 0;
  for (let i = 0; i < n; i++) { dirs.push(h); h += 180 - angles[(i + 1) % n]; }
  const F = [0.25, 0.5, 0.75, 1, 1.5, 2, 3], tries = [];
  (function grow(L) { if (L.length === n - 2) { tries.push(L); return; } F.forEach(f => grow(L.concat([f]))); })([]);
  let best = null, bestScore = 0;
  for (const L of tries) {
    let x = 0, y = 0;
    L.forEach((l, i) => { x += l * Math.cos(rad(dirs[i])); y += l * Math.sin(rad(dirs[i])); });
    const a = [Math.cos(rad(dirs[n - 2])), Math.sin(rad(dirs[n - 2]))], b = [Math.cos(rad(dirs[n - 1])), Math.sin(rad(dirs[n - 1]))];
    const det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 1e-9) continue;
    const p = (-x * b[1] + y * b[0]) / det, q = (a[0] * -y - a[1] * -x) / det;
    if (!(p > 0 && q > 0)) continue;
    const all = L.concat([p, q]), score = Math.min(...all) / Math.max(...all);
    if (score > bestScore + 1e-9) { bestScore = score; best = all; }
  }
  if (best) {
    const pts = [[0, 0]];
    best.slice(0, -1).forEach((l, i) => { const t = pts[pts.length - 1]; pts.push([t[0] + l * Math.cos(rad(dirs[i])), t[1] + l * Math.sin(rad(dirs[i]))]); });
    return { pts, score: bestScore }; /* vertex i has angle angles[i] */
  }
  return null;
}
/* ANY TWO NEIGHBOURING SIDES MAY BE THE ONES THAT CLOSE IT (a reflex or nearly straight angle needs the right pair): the best of every turn. */
function closing(angles) {
  const n = angles.length;
  let best = null;
  for (let r = 0; r < n; r++) {
    const got = closeFrom(angles.slice(r).concat(angles.slice(0, r)));
    if (got && (!best || got.score > best.score + 1e-9)) best = { score: got.score, pts: got.pts.slice(n - r).concat(got.pts.slice(0, n - r)) };
  }
  if (!best) throw new Error('no polygon closes with angles ' + angles.join(', '));
  return best.pts;
}

const KINDS = {
  /* POINTS ON A SQUARED GRID (tools/lib/maths-derive.js): a `w` by `h` grid, each point (x, y) of `pts` (flat: x1, y1, x2, y2, ...) marked
     and lettered from `names`; with `rect` the rectangle with two of them as opposite corners drawn too; with `poly` the shape through them in order; with `seg` the first two joined (dashed). No numbers: squares are counted. */
  'grid-points'(s, l) {
    const w = +s.w, h = +s.h, P = [].concat(s.pts).map(Number), pad = +s.axes ? 12 : 0, sq = Math.min((W - 40 - pad) / w, (H - 30 - pad) / h), X = x => 20 + pad + x * sq, Y = y => H - 15 - pad - y * sq;
    let body = '';
    for (let i = 0; i <= w; i++) body += '<line x1="' + r1(X(i)) + '" y1="' + r1(Y(0)) + '" x2="' + r1(X(i)) + '" y2="' + r1(Y(h)) + '" stroke="currentColor" stroke-opacity="0.3"/>';
    for (let j = 0; j <= h; j++) body += '<line x1="' + r1(X(0)) + '" y1="' + r1(Y(j)) + '" x2="' + r1(X(w)) + '" y2="' + r1(Y(j)) + '" stroke="currentColor" stroke-opacity="0.3"/>';
    if (+s.rect && P.length >= 4) { const [a, b, c, d] = P; body += '<rect x="' + r1(X(Math.min(a, c))) + '" y="' + r1(Y(Math.max(b, d))) + '" width="' + r1(Math.abs(c - a) * sq) + '" height="' + r1(Math.abs(d - b) * sq) + '" fill="none" stroke="currentColor" stroke-width="2"/>'; }
    /* `poly`: 1 the shape through every point; a count (3) through the first so many; counts (3,3) one shape after another */
    if (s.poly && s.poly !== '0') { const C = String(s.poly) === '1' ? [P.length / 2] : String(s.poly).split(',').map(Number); let at = 0;
      C.forEach((c, n) => { body += '<polygon points="' + Array.from({ length: c }, (_, i) => r1(X(P[2 * (at + i)])) + ',' + r1(Y(P[2 * (at + i) + 1]))).join(' ') + '" fill="' + (n ? 'currentColor' : 'none') + '" fill-opacity="' + (n ? '0.15' : '0') + '" stroke="currentColor" stroke-width="2"' + (n ? ' stroke-dasharray="5 3"' : '') + '/>'; at += c; }); }
    if (+s.seg && P.length >= 4) body += line([X(P[0]), Y(P[1])], [X(P[2]), Y(P[3])], true);
    /* with `axes` the grid's lines numbered from 0 (coordinates are read, not counted); with `mirror` (x1, y1, x2, y2) a mirror line, dashed */
    if (+s.axes) { for (let i = 0; i <= w; i++) body += text(X(i), Y(0) + 12, String(i)); for (let j = 1; j <= h; j++) body += text(X(0) - 8, Y(j) + 4, String(j)); }
    if (s.mirror) { const M = [].concat(s.mirror).map(Number); body += line([X(M[0]), Y(M[1])], [X(M[2]), Y(M[3])], true); }
    const names = String(l.names || '').split('');
    for (let i = 0; i + 1 < P.length; i += 2) body += '<circle cx="' + r1(X(P[i])) + '" cy="' + r1(Y(P[i + 1])) + '" r="3" fill="currentColor" stroke="none"/>' + text(X(P[i]) + 9, Y(P[i + 1]) - 6, names[i / 2] || '', 'start');
    return { body, say: 'Squared grid with ' + P.length / 2 + ' points' + (+s.rect ? ' and a rectangle' : '') + (String(s.poly || '').indexOf(',') !== -1 ? ', a shape and its image' : +s.poly > 1 ? ', a shape through the first ' + s.poly : '') + (s.mirror ? ' and a mirror line' : '') + (+s.axes ? ', its lines numbered' : '') };
  },
  /* SHARES OF A WHOLE (tools/lib/maths-derive.js): `bars` bars each cut into `parts` equal parts, the first `shaded` parts shaded in order */
  'fraction-bar'(s, l) {
    const parts = +s.parts, shaded = +s.shaded, bars = Math.max(1, Math.ceil(shaded / parts)), X0 = 24, X1 = W - 24, h = 34, gap = 14;
    const top = (H - bars * h - (bars - 1) * gap) / 2, w = (X1 - X0) / parts;
    let body = '';
    for (let b = 0; b < bars; b++) for (let i = 0; i < parts; i++) { const k = b * parts + i, y = top + b * (h + gap);
      body += '<rect x="' + r1(X0 + i * w) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + h + '" fill="' + (k < shaded ? 'currentColor' : 'none') + '" fill-opacity="' + (k < shaded ? '0.35' : '0') + '" stroke="currentColor"/>'; }
    return { body, say: bars + (bars > 1 ? ' bars' : ' bar') + ' cut into ' + parts + ' equal parts, ' + shaded + ' shaded' };
  },
  /* A NUMBER LINE OF JUMPS (tools/lib/maths-derive.js): the line from `from` to `to`, a tick a number, numbered every `num` (else `step`) from `from`; `hops`
     jumps of `step` from `start` drawn as arcs (none when `hops` is 0); the start and end marked with their labels (a number, or ? where unknown) */
  'number-line'(s, l) {
    const from = +s.from, to = +s.to, y = 130, X0 = 24, X1 = W - 24, x = v => X0 + (v - from) * (X1 - X0) / Math.max(1, to - from);
    let body = line([X0, y], [X1, y]);
    for (let v = from; v <= to; v++) { const k = (v - from) % (+s.num || +s.step || 1) === 0; body += line([x(v), y - (k ? 6 : 3)], [x(v), y + (k ? 6 : 3)]); if (k && v !== +s.start && v !== +s.end) body += text(x(v), y + 22, String(v)); }
    for (let i = 0; i < +s.hops; i++) { const a = x(+s.start + i * +s.step), b = x(+s.start + (i + 1) * +s.step), h = Math.min(40, (b - a) * 0.6 + 8);
      body += '<path d="M' + r1(a) + ' ' + y + ' Q' + r1((a + b) / 2) + ' ' + r1(y - 2 * h) + ' ' + r1(b) + ' ' + y + '" fill="none" stroke="currentColor"/>'; }
    body += '<circle cx="' + r1(x(+s.start)) + '" cy="' + y + '" r="3" fill="currentColor" stroke="none"/>' + text(x(+s.start), y + 22, l.start || '');
    if (+s.hops) body += '<circle cx="' + r1(x(+s.end)) + '" cy="' + y + '" r="3" fill="currentColor" stroke="none"/>' + text(x(+s.end), y + 22, l.end || '');
    return { body, say: 'Number line with ' + (+s.hops) + ' jumps' };
  },
  rectangle(s, l) {
    const [w, h] = clampRatio(s.w, s.h, 4), P = fit([[0, 0], [w, 0], [w, h], [0, h]]), c = centroid(P);
    return { body: poly(P) + sideLabel(P[0], P[1], c, l.w) + sideLabel(P[1], P[2], c, l.h), say: 'Rectangle' };
  },
  triangle(s, l) {
    const [b, h] = clampRatio(s.b, s.h, 4), P = fit([[0, 0], [b, 0], [0.3 * b, h]]), c = centroid(P), F = [P[2][0], P[0][1]];
    return { body: poly(P) + line(P[2], F, true) + angleMark(F, P[1], P[2], '', true) + sideLabel(P[0], P[1], c, l.b)
      + (l.h ? text(F[0] + 7, F[1] + (P[2][1] - F[1]) * 0.3, l.h, 'start') : ''), say: 'Triangle with its perpendicular height' };
  },
  'right-triangle'(s, l) {
    const [b, u] = clampRatio(s.base, s.up, 4), P = fit([[0, 0], [b, 0], [b, u]]), c = centroid(P);
    return { body: poly(P) + angleMark(P[1], P[0], P[2], '', true) + angleMark(P[0], P[1], P[2], l.angle)
      + sideLabel(P[0], P[1], c, l.base) + sideLabel(P[1], P[2], c, l.up) + sideLabel(P[0], P[2], c, l.hyp), say: 'Right-angled triangle' };
  },
  'angles-at-point'(s, l) {
    const A = s.angles.map(Number), O = [W / 2, H / 2 - 5], R = 80;
    let h = 90, body = '';
    const rays = A.map(a => { const t = [O[0] + R * Math.cos(rad(h)), O[1] - R * Math.sin(rad(h))]; h -= a; return t; });
    rays.forEach(t => { body += line(O, t); });
    A.forEach((a, i) => { body += angleMark(O, rays[i], rays[(i + 1) % A.length], l.angles[i], false, a); });
    return { body, say: A.length + ' angles at a point' };
  },
  polygon(s, l) {
    const A = s.angles.map(Number), P = fit(closing(A)), c = centroid(P), n = A.length;
    let body = poly(P);
    P.forEach((v, i) => { body += angleMark(v, P[(i + n - 1) % n], P[(i + 1) % n], l.angles[i], false, A[i]); });
    return { body, say: n === 3 ? 'Triangle' : n === 4 ? 'Quadrilateral' : n === 5 ? 'Pentagon' : n === 6 ? 'Hexagon' : n + '-sided polygon' };
  },
  cuboid(s, l) {
    let [L, h] = clampRatio(s.l, s.h, 3), w = Math.max(Math.min(s.w, 3 * Math.max(L, h)), Math.max(L, h) / 3);
    const dx = w * 0.5 * Math.cos(rad(35)), dy = w * 0.5 * Math.sin(rad(35));
    const raw = [[0, 0], [L, 0], [L, h], [0, h], [dx, h + dy], [L + dx, h + dy], [L + dx, dy]], P = fit(raw), c = centroid(P);
    const hid = fit(raw.concat([[dx, dy]]))[7];
    const body = poly([P[0], P[1], P[2], P[3]]) + poly([P[3], P[2], P[5], P[4]]) + poly([P[1], P[6], P[5], P[2]])
      + line(P[0], hid, true) + line(hid, P[4], true) + line(hid, P[6], true)
      + sideLabel(P[0], P[1], c, l.l) + sideLabel(P[1], P[6], c, l.w) + sideLabel(P[0], P[3], c, l.h);
    return { body, say: 'Cuboid' };
  },
  circle(s, l) {
    const O = [W / 2, H / 2 - 5], R = 72, d = !!s.diameter;
    const A = d ? [O[0] - R, O[1]] : O, B = [O[0] + R, O[1]];
    return { body: '<circle cx="' + O[0] + '" cy="' + O[1] + '" r="' + R + '" fill="none" stroke="currentColor"/><circle cx="' + O[0] + '" cy="' + O[1]
      + '" r="2.5" fill="currentColor" stroke="none"/>' + line(A, B) + (l.line ? text((A[0] + B[0]) / 2, O[1] - 11, l.line) : ''),
      say: 'Circle with its ' + (d ? 'diameter' : 'radius') + ' marked' };
  },
  /* A SECTOR from its own numbers: the angle centred on the upright, the radius label on its radius, inside the sector (towards the arc) */
  sector(s, l) {
    const t = Number(s.angle), O = [W / 2, H / 2 + (t <= 180 ? 40 : 0)], R = t <= 180 ? 110 : 80;
    const a0 = 90 - t / 2, a1 = 90 + t / 2, p = d => [O[0] + R * Math.cos(rad(d)), O[1] - R * Math.sin(rad(d))];
    const A = p(a0), B = p(a1);
    const body = '<path d="M' + r1(O[0]) + ' ' + r1(O[1]) + ' L' + r1(A[0]) + ' ' + r1(A[1]) + ' A' + R + ' ' + R + ' 0 ' + (t > 180 ? 1 : 0) + ' 0 ' + r1(B[0]) + ' '
      + r1(B[1]) + ' Z" fill="none" stroke="currentColor"/>' + angleMark(O, A, B, l.angle, false, t) + sideLabel(O, A, [O[0], O[1] + R], l.r, 10);
    return { body, say: 'Sector of a circle' };
  },
  /* A BEAM ON A PIVOT: the pivot in the middle, a load at the end of each arm that has one (its force label above, its distance under the arm),
     so the drawing tells nothing the words do not (no length to measure the answer off). */
  beam(s, l) {
    const y = 95, X0 = 40, X1 = 260, Px = W / 2;
    let body = line([X0, y], [X1, y]) + '<polygon points="' + Px + ',' + y + ' ' + (Px - 14) + ',' + (y + 24) + ' ' + (Px + 14) + ',' + (y + 24) + '" fill="none" stroke="currentColor"/>';
    [['left', 'leftd', X0 + 6], ['right', 'rightd', X1 - 6]].forEach(([f, d, x]) => {
      if (!s[f]) return;
      body += line([x, y - 52], [x, y - 2]) + '<polyline points="' + (x - 5) + ',' + (y - 11) + ' ' + x + ',' + (y - 2) + ' ' + (x + 5) + ',' + (y - 11)
        + '" fill="none" stroke="currentColor"/>' + (l[f] ? text(x, y - 62, l[f]) : '');
      const yy = y + 40;
      body += line([Math.min(x, Px), yy], [Math.max(x, Px), yy]) + line([x, yy - 5], [x, yy + 5]) + line([Px, yy - 5], [Px, yy + 5])
        + (l[d] ? text((x + Px) / 2, yy + 14, l[d]) : '');
    });
    return { body, say: 'Beam balanced on a pivot' };
  },
};

/* THE SVG for a kind and its worked-out sizes and labels; `labels()` lists the labels it shows (what the check reads back). */
function draw(kind, size, label) {
  const k = KINDS[kind];
  if (!k) throw new Error('no diagram kind "' + kind + '" (kinds: ' + Object.keys(KINDS).join(', ') + ')');
  const { body, say } = k(size, label);
  /* A FIGURE THAT CANNOT BE DRAWN IS NEVER MADE: a position or size that is not a number (NaN, undefined) stops the build here */
  const bad = /="[^"]*(?:NaN|undefined|Infinity)[^"]*"/.exec(body); if (bad) throw new Error('diagram ' + kind + ' drew ' + bad[0] + ' from ' + JSON.stringify(size));
  return require('./fig-norm.js').norm('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(say) + ' (not drawn accurately)">' + body + '</svg>');
}
const labels = svg => (String(svg).match(/<text\b[^>]*>([^<]*)<\/text>/g) || []).map(t => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));

/* A TEMPLATE'S DIAGRAM FOR ONE QUESTION'S VALUES (env), with `evaluate` and `fill` from tools/lib/qgen.js: { kind, svg } or null. A list's entries
   go together: where a size is 0 that entry and its label are left out. */
function ofTemplate(t, env, evaluate, fill) {
  const d = t.diagram;
  if (!d) return null;
  const size = {}, label = {};
  Object.keys(d.size || {}).forEach(k => { const v = d.size[k]; size[k] = Array.isArray(v) ? v.map(e => evaluate(String(e), env)) : evaluate(String(v), env); });
  Object.keys(d.label || {}).forEach(k => { const v = d.label[k]; label[k] = Array.isArray(v) ? v.map(p => fill(p, env)) : fill(v, env); });
  const size0 = JSON.parse(JSON.stringify(size));   /* the question's own numbers, as worked out, before any is left out (tools/checks/gen-all.js reads the drawing back against them) */
  /* a list of coordinates (grid-points: pts, mirror) keeps its 0s, which are places, not absent parts */
  Object.keys(size).filter(k => Array.isArray(size[k]) && d.kind !== 'grid-points').forEach(k => {
    const keep = size[k].map(v => Number(v) !== 0);
    size[k] = size[k].filter((_, i) => keep[i]);
    if (Array.isArray(label[k])) label[k] = label[k].filter((_, i) => keep[i]);
  });
  return { kind: d.kind, svg: draw(d.kind, size, label), size: size0 };
}

/* A DRAWN ANSWER (owner 29 Nov: drawn answers marked mechanically, never by a person or an AI). A template's `draw` is the question's own
   squared grid and the key it is marked by, all worked out from the question's numbers:
     { grid: [w, h], points: { A: expr, ... }, segs: [[p, q]], dash: [[p, q]], key: [piece, ...], right: [polyline], miss: [polyline] }
   `points` are named [x, y] in squares (y up; tools/lib/qgen.js gp, off, mid), each a name later expressions may use; `segs` are drawn, `dash`
   dashed across the grid (a mirror line); `key` is the pieces of the one drawing form (js/find-pen.js drawOne_: a point, a line, a curve or a
   region, read on the grid frame at the one tolerance, half a square), every string in it an expression but the words `is`, `as`, `rel`, `shape`; `right` is a
   correct drawing and `miss` a near miss, as polylines of points (or { arc: [centre, r, from, to] }, degrees): the key holds `right` as its
   example (`eg`), and tools/one-draw.js marks both with the site's one marker. */
const SQ = 20, GM = 22;
function ofDraw(d, env0, evaluate) {
  const env = Object.assign({}, env0), ev = x => (typeof x === 'string' ? evaluate(x, env) : x);
  const [w, h] = d.grid.map(ev);
  const pt = x => (Array.isArray(x) && x.length === 2 && !Array.isArray(x[0]) ? x.map(ev) : ev(x)).map(Number);
  Object.keys(d.points || {}).forEach(k => { env[k] = pt(d.points[k]); });
  const val = (x, k) => ['is', 'as', 'rel', 'shape'].includes(k) ? x : typeof x === 'string' ? ev(x) : Array.isArray(x) ? x.map(y => val(y)) : x && typeof x === 'object'
    ? Object.keys(x).reduce((o, j) => { o[j] = val(x[j], j); return o; }, {}) : x;
  const r3 = n => Math.round(n * 1000) / 1000;
  const poly = list => [].concat(...(list || []).map(L => {
    if (L && L.arc) { const [c, r, a0, a1] = [pt(L.arc[0])].concat(L.arc.slice(1).map(ev)), out = [], n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 6));
      for (let i = 0; i <= n; i++) { const g = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([r3(c[0] + r * Math.cos(g)), r3(c[1] + r * Math.sin(g))]); } return [out]; }
    return [L.map(p => pt(p).map(r3))];
  }));
  const X = p => GM + p[0] * SQ, Y = p => GM + (h - p[1]) * SQ;
  let body = '';
  for (let i = 0; i <= w; i++) body += '<line x1="' + X([i]) + '" y1="' + GM + '" x2="' + X([i]) + '" y2="' + (GM + h * SQ) + '" stroke="currentColor" stroke-opacity="0.25"/>';
  for (let j = 0; j <= h; j++) body += '<line x1="' + GM + '" y1="' + Y([0, j]) + '" x2="' + (GM + w * SQ) + '" y2="' + Y([0, j]) + '" stroke="currentColor" stroke-opacity="0.25"/>';
  /* a dashed line runs edge to edge of the grid */
  (d.dash || []).forEach(([p, q]) => { const a = pt(p), b = pt(q), dx = b[0] - a[0], dy = b[1] - a[1], k = 2 * (w + h) / (Math.hypot(dx, dy) || 1);
    const A = [a[0] - dx * k, a[1] - dy * k], B = [a[0] + dx * k, a[1] + dy * k], cut = clipBox(A, B, w, h);
    if (cut) body += line([X(cut[0]), Y(cut[0])], [X(cut[1]), Y(cut[1])], true); });
  (d.segs || []).forEach(([p, q]) => { const a = pt(p), b = pt(q); body += '<line x1="' + r1(X(a)) + '" y1="' + r1(Y(a)) + '" x2="' + r1(X(b)) + '" y2="' + r1(Y(b)) + '" stroke="currentColor" stroke-width="2"/>'; });
  Object.keys(d.points || {}).filter(k => !(d.hide || []).includes(k)).forEach(k => { const p = env[k], x = X(p), y = Y(p);
    body += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="2.5" fill="currentColor" stroke="none"/>' + text(x + 8, y - 9, k, 'start'); });
  const W2 = w * SQ + 2 * GM, H2 = h * SQ + 2 * GM;
  const svg = require('./fig-norm.js').norm('<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" data-cm="' + SQ + '" role="img" aria-label="Squared grid, one square 1 cm">' + body + '</svg>');
  const key = { one: 1, frame: { is: 'grid', at: 'grid' }, pieces: val(d.key), marks: 1, eg: poly(d.right) };
  return { svg, key, miss: poly(d.miss) };
}
/* THE PART OF THE LINE A-B INSIDE THE GRID [0, w] x [0, h] (Liang-Barsky), or null */
function clipBox(A, B, w, h) {
  let t0 = 0, t1 = 1; const dx = B[0] - A[0], dy = B[1] - A[1];
  const ok = [[-dx, A[0]], [dx, w - A[0]], [-dy, A[1]], [dy, h - A[1]]].every(([p, q]) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true;
  });
  return ok ? [[A[0] + t0 * dx, A[1] + t0 * dy], [A[0] + t1 * dx, A[1] + t1 * dy]] : null;
}

module.exports = { KINDS, draw, labels, ofTemplate, ofDraw };
