#!/usr/bin/env node
// THE SHEET IN A BOX, RENDERED (LEGO check, owner photo 28 Dec): a set's pieces drawn on the A4 sheet (tools/lego-render.js, cast shadows,
// perspective), the sheet put into a larger photo by a random camera (turned, its corners moved: taken at an angle), on a cardboard floor with
// a pale wall beside one or two of its sides, light falling off across the photo, noise; --hard: the wall nearly the paper's colour and
// touching it, pieces over the sheet's edges; --cross: a pile right across the sheet. Ranges: data/lego-scene.json. Returns the true corners.
// The sheet finders (js/lego-recog.js scaleFromSheetEdges, scaleFromBox) are measured on these by tools/lego-edges.js.
'use strict';
const fs = require('fs'), path = require('path');
const R_ = require('./lego-render.js'), Rec = require('../js/lego-recog.js'), D = require('../js/lego-data.js');
const P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lego-scene.json'), 'utf8')), SHEET = Rec.RULERS.a4, MM = R_.LDU_MM;
const inv3 = h => { const [a, b, c, d, e, f, g, k, i] = h, A = e * i - f * k, B = f * g - d * i, C = d * k - e * g, det = a * A + b * B + c * C;
  return [A / det, (c * k - b * i) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, (c * d - a * f) / det, C / det, (b * g - a * k) / det, (a * e - b * d) / det]; };
const span = (R, r) => r[0] + (r[1] - r[0]) * R();
const PIECE = P.overColours;
function scene(sheet, seed, opt) {
  const R = R_.rng(seed), [W, H] = P.photo, out = new Uint8ClampedArray(W * H * 3), hard = !!opt.hard;
  const long = W * span(R, P.sheetLong), short = long * SHEET[1] / SHEET[0], rot = (R() - 0.5) * 2 * P.turn + (R() < 0.5 ? Math.PI / 2 : 0), cx = W / 2 + (R() - 0.5) * W * P.tilt, cy = H / 2 + (R() - 0.5) * H * P.tilt;
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const x = u * long / 2, y = v * short / 2; return [cx + x * Math.cos(rot) - y * Math.sin(rot) + (R() - 0.5) * 2 * P.tilt * short, cy + x * Math.sin(rot) + y * Math.cos(rot) + (R() - 0.5) * 2 * P.tilt * short]; });
  const Hi = inv3(Rec.homography([[0, 0], [sheet.w, 0], [sheet.w, sheet.h], [0, sheet.h]], q));
  const f0 = span(R, P.floor), floor = [f0, f0 * span(R, P.floorG), f0 * span(R, P.floorB)];
  const wl = hard ? Rec.K.byte * span(R, P.wallHard) : span(R, P.wall), wall = [wl, wl * span(R, P.wallG), wl * span(R, P.wallB)];
  const ctr = [q.reduce((a, p) => a + p[0], 0) / 4, q.reduce((a, p) => a + p[1], 0) / 4], sides = [0, 1, 2, 3].sort(() => R() - 0.5).slice(0, R() < P.twoWalls ? 2 : 1);
  const walls = sides.map(s => { const a = q[s], b = q[(s + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L;
    if (nx * (ctr[0] - a[0]) + ny * (ctr[1] - a[1]) > 0) { nx = -nx; ny = -ny; } return { nx, ny, c: nx * a[0] + ny * a[1] + span(R, hard ? P.wallGapHard : P.wallGap) }; });
  const occ = [], blk = (px, py, ux, uy, hl, hw) => occ.push({ px, py, c: ux, s: uy, hl, hw, col: PIECE[Math.floor(R() * PIECE.length)] });
  if (hard) for (let k = 0, n = Math.round(span(R, P.over)); k < n; k++) { const e = Math.floor(R() * 4), t = R(), a = q[e], b = q[(e + 1) % 4], an = R() * Math.PI;
    blk(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.cos(an), Math.sin(an), span(R, P.overLen), span(R, P.overWid)); }
  if (opt.cross) { const e = Math.floor(R() * 2), t = span(R, P.crossAt), a1 = q[e], b1 = q[e + 1], a2 = q[(e + 3) % 4], b2 = q[(e + 2) % 4];
    const p1 = [a1[0] + (b1[0] - a1[0]) * t, a1[1] + (b1[1] - a1[1]) * t], p2 = [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), ux = (p2[0] - p1[0]) / L, uy = (p2[1] - p1[1]) / L, bw = span(R, P.band);
    for (let s = -P.crossPast * L; s < (1 + P.crossPast) * L; s += bw * P.bandStep) blk(p1[0] + ux * s, p1[1] + uy * s, ux, uy, bw * P.bandHalf, bw * (1 + R())); }
  const ga = R() * Math.PI * 2, g0 = span(R, hard ? P.lightHard : P.light), bx = R() * W, by = R() * H, br = span(R, P.blob), bd = P.blobDepth * R();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c; const o = (y * W + x) * 3, den = Hi[6] * x + Hi[7] * y + Hi[8], u = (Hi[0] * x + Hi[1] * y + Hi[2]) / den, v = (Hi[3] * x + Hi[4] * y + Hi[5]) / den;
    if (u >= 0 && v >= 0 && u < sheet.w - 1 && v < sheet.h - 1) { const j = (Math.floor(v) * sheet.w + Math.floor(u)) * 3; c = [sheet.rgb[j], sheet.rgb[j + 1], sheet.rgb[j + 2]]; }
    else if (walls.some(l => l.nx * x + l.ny * y > l.c)) c = wall.slice(); else { const t = (x * P.stripe[0] + y * P.stripe[1]) % 1 * P.noise; c = floor.map(k => k - P.noise / 2 + t); }
    for (const b of occ) { const dx = x - b.px, dy = y - b.py; if (Math.abs(dx * b.c + dy * b.s) < b.hl && Math.abs(dy * b.c - dx * b.s) < b.hw) c = b.col; }
    const k = Math.max(P.lightMin, Math.min(1, g0 + (1 - g0) * (0.5 + 0.5 * Math.cos(ga) * (x / W * 2 - 1) + 0.5 * Math.sin(ga) * (y / H * 2 - 1)))) * (1 - bd * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (br * br)));
    for (let i = 0; i < 3; i++) out[o + i] = c[i] * k + (R() - 0.5) * P.noise; }
  return { w: W, h: H, ch: 3, data: out, corners: q };
}
// one photo: a set (P.setKinds kinds of piece, all drawable) chosen by the seed, up to P.copies of each, drawn on the sheet and put in a box
function make(seed, ctx, opt) {
  const R = R_.rng(seed); let inv = null, set;
  for (let k = 0; k < P.tries && !inv; k++) { set = ctx.sets[Math.floor(R() * ctx.sets.length)]; const i = ctx.inv(set); if (i && i.p.length >= P.setKinds[0] && i.p.length <= P.setKinds[1] && i.p.every(r => ctx.lib.find(r[0] + '.dat'))) inv = i; }
  const pieces = []; inv.p.forEach(r => { for (let k = 0; k < Math.min(r[2], P.copies); k++) pieces.push({ part: r[0], color: r[1] }); });
  const o = Object.assign({}, R_.DEFAULTS, { boxW: SHEET[0] / MM, boxH: SHEET[1] / MM, shadow: true, lightAz: R() * Math.PI * 2, camH: P.camH });
  const r = R_.render(R_.layout(pieces, ctx.getTris, o, seed), ctx.colours, o, seed), sc = scene({ w: r.w, h: r.h, rgb: r.rgb }, 2 * seed + 1, opt || {});
  return Object.assign(sc, { set, parts: [...new Set(inv.p.map(q => q[0]))] });
}
function context(ldraw, data) {
  const lib = require('./lego-ldraw.js').library(ldraw), read = f => JSON.parse(fs.readFileSync(path.join(data, f))), shard = {}, tris = {};
  return { lib, colours: read('colors.json'), sets: read('sets.json').map(s => s[0]), inv: s => (shard[D.shardOf(s)] || (shard[D.shardOf(s)] = read('set/' + D.shardOf(s) + '.json')))[s], getTris: p => p in tris ? tris[p] : (tris[p] = lib.part(p)) };
}
// A PILE IN A CARDBOARD BOX ON A BLANKET (owner photos, 29 Dec): a set's pieces drawn touching and overlapping (tools/lego-render.js
// opt.pile) on the cardboard floor (tools/lego-surfaces.js cardboard), the box's walls a band round it, then a blanket of two colours of
// woolly noise round the box. The scale is the render's (mmPerPx), unchanged: every scale finder is measured against it.
// A PHONE'S PHOTO, NOT A RENDER (owner photos, 29 Dec: the splitter cut real pieces into strips): soft light falling across the photo
// (P.realLight, its share darker at the far side, at a random angle), the lens's softness (P.realBlur box passes of 3 px) and the sensor's
// noise (P.realNoise, levels of 255, each channel apart), then its JPEG: what a render is too clean to show
function real(out, W, H, seed) {
  const R = R_.rng(seed + 11), a = R() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), D = Math.hypot(W, H), f = new Float32Array(out.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = 1 - P.realLight * (0.5 + ((x - W / 2) * ca + (y - H / 2) * sa) / D); for (let k = 0; k < 3; k++) f[(y * W + x) * 3 + k] = out[(y * W + x) * 3 + k] * g; }
  for (let pass = 0; pass < P.realBlur; pass++) { const g = Float32Array.from(f);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let k = 0; k < 3; k++) { let t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += g[((y + j) * W + x + i) * 3 + k]; f[(y * W + x) * 3 + k] = t / 9; } }
  for (let i = 0; i < f.length; i++) { const n = Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(2 * Math.PI * R()); out[i] = f[i] + P.realNoise * n; }
  // (and saved as the phone saves it, larger (P.realSaved times) and JPEG at P.realJpeg quality, colour at half size (4:2:0), which leaves
  // 8 px blocks; then brought down to the photo's size as the page does)
  const js = "const s=require('sharp'),c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>s(Buffer.concat(c),{raw:{width:+process.argv[1],height:+process.argv[2],channels:3}}).resize(Math.round(+process.argv[1]*+process.argv[6]),Math.round(+process.argv[2]*+process.argv[6])).jpeg({quality:+process.argv[3],chromaSubsampling:'4:2:0'}).toBuffer().then(b=>s(b).resize(+process.argv[4],+process.argv[5]).raw().toBuffer()).then(b=>process.stdout.write(b)))";
  const back = require('child_process').execFileSync(process.execPath, ['-e', js, String(W), String(H), String(P.realJpeg), String(W), String(H), String(P.realSaved)], { input: Buffer.from(out.buffer, out.byteOffset, out.length), maxBuffer: out.length * 2, cwd: require('path').join(__dirname, '..') });
  out.set(back.subarray(0, out.length));
}
function pile(seed, ctx, opt) {
  opt = opt || {}; const R = R_.rng(seed); let inv = null, set;
  // (opt.technic: a Technic set, beams, axles and pins among its parts (P.pileTechnic), like the owner's)
  const tech = i => !opt.technic || i.p.filter(r => P.pileTechnic.includes(r[0])).length >= P.pileTechnicMin;
  for (let k = 0; k < P.tries * (opt.technic ? P.tries : 1) && !inv; k++) { set = ctx.sets[Math.floor(R() * ctx.sets.length)]; const i = ctx.inv(set); if (i && i.p.length >= P.pileKinds[0] && i.p.length <= P.pileKinds[1] && tech(i) && i.p.every(r => ctx.lib.find(r[0] + '.dat'))) inv = i; }
  const pieces = []; inv.p.forEach(r => { for (let k = 0; k < r[2]; k++) pieces.push({ part: r[0], color: r[1] }); });
  // (opt.side: the owner's 30 Dec photo, a low window light: long hard shadows as dark as the pieces, and a share of them black or
  //  dark grey (P.sideDark of them, P.sideColours), which colour alone cannot part from their shadows)
  if (opt.side) pieces.forEach(q => { if (R() < P.sideDark) q.color = P.sideColours[Math.floor(R() * P.sideColours.length)]; });
  const B = P.pileBox, S = require('./lego-surfaces.js').SURFACES.cardboard;
  const o = Object.assign({}, R_.DEFAULTS, { boxW: B[0] / MM, boxH: B[1] / MM, shadow: true, lightAz: R() * Math.PI * 2, camH: P.camH, surface: S.at, light: S.light, pile: span(R, P.pileOverlap) }, opt.side ? { lightEl: P.sideEl, ambient: P.sideAmbient } : {});
  // (laid out in the middle P.pileArea of the floor, so they heap there as in a box tipped out, then moved to the floor's middle)
  // (a straight beam's holes: one stud apart along its length from end to end, through the axis P.pileBeams gives)
  const holes = part => { const ax = P.pileBeams[part], t = ax && ctx.getTris(part); if (!t) return null; const b = R_.bounds(t), n = Math.round((b.mx[2] - b.mn[2]) / R_.STUD);
    return Array.from({ length: n }, (_, k) => [[(b.mn[0] + b.mx[0]) / 2, (b.mn[1] + b.mx[1]) / 2, b.mn[2] + R_.STUD * (k + 0.5)], ax === 'x' ? [1, 0, 0] : [0, 1, 0]]); };
  o.holes = holes; o.holeUp = P.pileHoleUp;
  const A = P.pileArea, lay = R_.layout(pieces, ctx.getTris, Object.assign({}, o, { boxW: o.boxW * A, boxH: o.boxH * A }), seed);
  lay.forEach(q => { q.dx += o.boxW * (1 - A) / 2; q.dz += o.boxH * (1 - A) / 2; });
  const r = R_.render(lay, ctx.colours, o, seed), wall = Math.round(r.w * P.pileWall), blank = Math.round(r.w * P.pileBlanket), m = wall + blank;
  const W = r.w + 2 * m, H = r.h + 2 * m, out = new Uint8ClampedArray(W * H * 3), ids = new Int32Array(W * H).fill(-1), wc = P.pileWallColour, b1 = P.pileBlanketA, b2 = P.pileBlanketB, Rn = R_.rng(seed + 7);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o3 = (y * W + x) * 3, u = x - m, v = y - m; let c;
    if (u >= 0 && v >= 0 && u < r.w && v < r.h) { const j = (v * r.w + u) * 3; c = [r.rgb[j], r.rgb[j + 1], r.rgb[j + 2]]; ids[o3 / 3] = r.ids[v * r.w + u]; }
    else if (u >= -wall && v >= -wall && u < r.w + wall && v < r.h + wall) { const sh = P.pileWallShade; c = wc.map(k => k * (1 - sh[0] + sh[0] * Math.sin(x * sh[1] + y * sh[2]))); }
    else { const v = P.pileWeave, g = Math.sin(x * v[0] + 2 * Math.sin(y * v[1])) * Math.sin(y * v[2]), t = Rn(), wo = P.pileWool; c = (g > 0 ? b1 : b2).map(k => k * (wo[0] + (wo[1] - wo[0]) * t)); }
    for (let i = 0; i < 3; i++) out[o3 + i] = c[i]; }
  if (opt.real) real(out, W, H, seed);
  return { w: W, h: H, ch: 3, data: out, mmPerPx: MM / o.scale, set, parts: [...new Set(inv.p.map(q => q[0]))], floor: [m, m, m + r.w, m + r.h], ids, truth: r.truth, holes: r.holes.map(q => ({ piece: q.piece, x: q.x + m, y: q.y + m })) };
}
// THE CLEAR BOX, RENDERED (the recommended Really Useful Box 9 L, js/lego-recog.js K.rub9): a set's pieces spread on its floor, through which
// the table shows, the box's clear walls a faint band round them out to its rim (js/lego-recog.js K.rub9Out) (the table a little darker through the plastic, its edges a line), the
// table round the box; opt.sheet: the white A4 sheet lying in the box under the pieces. The scale known: the clear-box finder is measured.
function clearBox(seed, ctx, opt) {
  const R = R_.rng(seed); let inv = null, set;
  for (let k = 0; k < P.tries && !inv; k++) { set = ctx.sets[Math.floor(R() * ctx.sets.length)]; const i = ctx.inv(set); if (i && i.p.length >= P.setKinds[0] && i.p.length <= P.setKinds[1] && i.p.every(r => ctx.lib.find(r[0] + '.dat'))) inv = i; }
  const pieces = []; inv.p.forEach(r => { for (let k = 0; k < Math.min(r[2], P.copies); k++) pieces.push({ part: r[0], color: r[1] }); });
  const F = Rec.K.rub9, t0 = span(R, P.clearTable), table = [t0, t0 * span(R, P.floorG), t0 * span(R, P.floorB)], sheet = opt && opt.sheet, A = SHEET, sx = (F[0] - A[0]) / 2, sy = (F[1] - A[1]) / 2;
  const surf = (x, y) => sheet && x >= sx && x < sx + A[0] && y >= sy && y < sy + A[1] ? [P.clearSheet, P.clearSheet, P.clearSheet] : table;
  const o = Object.assign({}, R_.DEFAULTS, { boxW: F[0] / MM, boxH: F[1] / MM, shadow: true, lightAz: R() * Math.PI * 2, camH: P.camH, surface: surf, light: 1 });
  const r = R_.render(R_.layout(pieces, ctx.getTris, o, seed), ctx.colours, o, seed), wx = Math.round((Rec.K.rub9Out[0] - F[0]) / 2 / MM * o.scale), wy = Math.round((Rec.K.rub9Out[1] - F[1]) / 2 / MM * o.scale), m = Math.max(wx, wy) + Math.round(r.w * P.clearRound);
  const W = r.w + 2 * m, H = r.h + 2 * m, out = new Uint8ClampedArray(W * H * 3), Rn = R_.rng(seed + 7);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o3 = (y * W + x) * 3, u = x - m, v = y - m; let c;
    if (u >= 0 && v >= 0 && u < r.w && v < r.h) { const j = (v * r.w + u) * 3; c = [r.rgb[j], r.rgb[j + 1], r.rgb[j + 2]]; }
    else if (u >= -wx && v >= -wy && u < r.w + wx && v < r.h + wy) { const edge = Math.min(Math.abs(u + wx), Math.abs(v + wy), Math.abs(u - r.w - wx + 1), Math.abs(v - r.h - wy + 1), Math.abs(u), Math.abs(v), Math.abs(u - r.w + 1), Math.abs(v - r.h + 1)) < P.clearLine; c = table.map(k => k * (edge ? P.clearEdge : P.clearThrough)); }
    else c = table;
    for (let i = 0; i < 3; i++) out[o3 + i] = c[i] + (Rn() - 0.5) * P.noise; }
  return { w: W, h: H, ch: 3, data: out, mmPerPx: MM / o.scale, set, parts: [...new Set(inv.p.map(q => q[0]))] };
}
module.exports = { scene, make, pile, clearBox, context, P };
