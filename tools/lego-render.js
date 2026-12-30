#!/usr/bin/env node
// THE RENDERED TEST SET (LEGO check, owner 25 Dec: recognition is measured against rendered images of known parts and sets, never a
// person's photos). Each piece is drawn straight from above, orthographic, on a white sheet, in its exact Rebrickable colour: pieces lie
// at random in one layer in the box, at rest on a face; "shaking" re-draws the same batch with new rests, turns and places.
// Light: one soft key light plus ambient, a screen-space occlusion term (recesses and the sheet beside a piece go darker, as in a photo,
// so studs and hollow undersides show), 2x supersampling and a little sensor noise. Exports render functions; as a tool it writes PNGs.
// Usage: node tools/lego-render.js --ldraw <ldraw dir> --set 6011-1 [--out dir] [--shakes 3] [--batch 100]
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const LDU_MM = 0.4, AMBIENT = 0.62; // ambient: the sky's share of the light, the key light the rest // 1 LDraw unit = 0.4 mm (the LDraw file format)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hexRgb = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];

// THE SIX AXIS RESTS (rows of a rotation matrix). A piece lies on one; the flattest ones are the likely ones.
const RESTS = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 0, 0, -1, 0, 0, 0, -1], [1, 0, 0, 0, 0, 1, 0, -1, 0],
  [1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 1, 0, -1, 0, 0, 0, 0, 1], [0, -1, 0, 1, 0, 0, 0, 0, 1]];
function apply(tris, m) {
  return tris.map(t => { const o = new Array(10); for (let k = 0; k < 9; k += 3) { const x = t[k], y = t[k + 1], z = t[k + 2];
    o[k] = m[0] * x + m[1] * y + m[2] * z; o[k + 1] = m[3] * x + m[4] * y + m[5] * z; o[k + 2] = m[6] * x + m[7] * y + m[8] * z; } o[9] = t[9]; return o; });
}
function bounds(tris) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (let k = 0; k < 9; k++) { const a = k % 3; if (t[k] < mn[a]) mn[a] = t[k]; if (t[k] > mx[a]) mx[a] = t[k]; }
  return { mn, mx };
}
// the rests a piece can lie in: those whose height is within 1.35x of its flattest
function rests(tris) {
  const h = RESTS.map(m => { const b = bounds(apply(tris, m)); return b.mx[1] - b.mn[1]; }), lo = Math.min(...h);
  return RESTS.filter((m, i) => h[i] <= lo * 1.35 + 1e-6);
}
function turnY(tris, a) { const c = Math.cos(a), s = Math.sin(a); return apply(tris, [c, 0, s, 0, 1, 0, -s, 0, c]); }

// PLACE A BATCH: each piece a rest, a turn and a place in the box, footprints not overlapping (one layer, as the owner lays them).
function layout(pieces, getTris, opt, seed) {
  const R = rng(seed), W = opt.boxW, H = opt.boxH, placed = [];
  const order = pieces.map((p, i) => i).sort(() => R() - 0.5);
  for (const i of order) {
    const p = pieces[i], base = getTris(p.part); if (!base) continue;
    const rs = rests(base);
    let ok = null;
    for (let tries = 0; tries < 400 && !ok; tries++) {
      const rm = rs[Math.floor(R() * rs.length)], ang = R() * Math.PI * 2, t0 = turnY(apply(base, rm), ang), b = bounds(t0);
      const fw = b.mx[0] - b.mn[0], fd = b.mx[2] - b.mn[2], g = 4;
      if (fw + 2 * g > W || fd + 2 * g > H) continue;
      const x = g - b.mn[0] + R() * (W - fw - 2 * g), z = g - b.mn[2] + R() * (H - fd - 2 * g);
      const box = [x + b.mn[0] - g, z + b.mn[2] - g, x + b.mx[0] + g, z + b.mx[2] + g];
      // (opt.pile: a pile, pieces touching and overlapping: only their middles, opt.pile of each box's size, are kept apart)
      const k = opt.pile || 0, sh = (q, f) => [q[0] + (q[2] - q[0]) * f / 2, q[1] + (q[3] - q[1]) * f / 2, q[2] - (q[2] - q[0]) * f / 2, q[3] - (q[3] - q[1]) * f / 2], a = sh(box, k);
      if (placed.some(q => { const c = sh(q.box, k); return a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]; })) continue;
      ok = { piece: p, tris: t0, dx: x, dy: -b.mx[1], dz: z, box };
      // (opt.holes: the part's holes, [centre, axis] in its own frame, as they lie: for measuring a hole finder against)
      const hs = opt.holes && opt.holes(p.part); if (hs) ok.holes = hs.map(hq => { const t = turnY(apply([[...hq[0], ...hq[0].map((v, k) => v + hq[1][k]), ...hq[0], 0]], rm), ang)[0];
        return { c: [t[0], t[1], t[2]], up: Math.abs(t[4] - t[1]) }; });
    }
    if (ok) placed.push(ok);
  }
  return placed;
}

// DRAW: from above (LDraw -Y is up), orthographic unless opt.camH (perspective) and with a cast shadow when opt.shadow, z-buffer, Lambert + ambient, occlusion, 2x supersampled.
function render(placed, colours, opt, seed) {
  const SS = 2, s = opt.scale * SS, W = SS * Math.ceil(opt.boxW * opt.scale), H = SS * Math.ceil(opt.boxH * opt.scale);
  const depth = new Float32Array(W * H).fill(-Infinity), col = new Float32Array(W * H * 3).fill(255), id = new Int32Array(W * H).fill(-1);
  // the key light (opt.lightAz: its direction round the sheet, radians; the elevation stays the default's), else the default's
  const L = (() => { const v = [0.35, opt.lightEl || 1, 0.45], g = Math.hypot(v[0], v[2]), u = opt.lightAz == null ? v : [g * Math.cos(opt.lightAz), v[1], g * Math.sin(opt.lightAz)], n = Math.hypot(...u); return u.map(x => x / n); })();
  placed.forEach((pl, pi) => {
    const own = pl.piece.color;
    for (const t of pl.tris) {
      const c = t[9] === 16 || t[9] === 24 ? own : t[9], cc = colours[c] || colours[own] || ['?', '808080', 0];
      // PERSPECTIVE (opt.camH, the phone's height over the sheet in LDU): a point h above the sheet is drawn camH / (camH - h) farther from the
      // photo's centre, so a brick's top is larger than a plate's and its sides show toward the edges, as in a phone photo; the sheet keeps its scale
      const P = [0, 3, 6].map(k => { const h = -(t[k + 1] + pl.dy), f = opt.camH ? opt.camH / (opt.camH - h) : 1;
        return [W / 2 + ((t[k] + pl.dx) * s - W / 2) * f, H / 2 + ((t[k + 2] + pl.dz) * s - H / 2) * f, h]; });
      const ux = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], vx = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
      const n = [ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]], nl = Math.hypot(...n) || 1;
      // n in (x right, y down-the-image, h up) space; the image plane normal is h. Two-sided.
      const nn = [n[0] / nl, n[1] / nl, n[2] / nl], up = Math.abs(nn[2] * s / s);
      const lam = Math.abs(nn[0] * L[0] + nn[1] * L[2] + nn[2] * L[1]);
      const AMB = opt.ambient || AMBIENT, shade = AMB + (1 - AMB) * lam, rgb = hexRgb(cc[1]), trans = cc[2];
      const minX = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const minY = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      const d = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
      if (Math.abs(d) < 1e-9 || up < 1e-6 && false) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w1 = ((P[1][0] - px) * (P[2][1] - py) - (P[2][0] - px) * (P[1][1] - py)) / d;
        const w2 = ((P[2][0] - px) * (P[0][1] - py) - (P[0][0] - px) * (P[2][1] - py)) / d, w3 = 1 - w1 - w2;
        if (w1 < 0 || w2 < 0 || w3 < 0) continue;
        const z = w1 * P[0][2] + w2 * P[1][2] + w3 * P[2][2], i = y * W + x;
        if (z <= depth[i]) continue;
        depth[i] = z; id[i] = pi;
        for (let k = 0; k < 3; k++) col[i * 3 + k] = trans ? 255 * 0.45 + rgb[k] * 0.55 * shade : rgb[k] * shade;
      }
    }
  });
  // OCCLUSION: a point is darkened by the share of nearby samples standing well above it (the sheet counts as height 0).
  const R = Math.round(6 * s), dirs = 12, ao = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, h0 = depth[i] === -Infinity ? 0 : depth[i]; let occ = 0;
    for (let k = 0; k < dirs; k++) { const a = k / dirs * Math.PI * 2;
      for (const r of [R * 0.4, R]) { const sx = Math.round(x + Math.cos(a) * r), sy = Math.round(y + Math.sin(a) * r);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const h = depth[sy * W + sx] === -Infinity ? 0 : depth[sy * W + sx];
        if (h - h0 > 2) occ += Math.min(1, (h - h0) / 8); } }
    ao[i] = occ / (dirs * 2);
  }
  // A CAST SHADOW (opt.shadow): the sheet (and lower parts) darkened where the key light L is blocked by a piece; walked from each point toward
  // the light one pixel at a time, the ray rising L's elevation per pixel, until it is above every piece. A brick's shadow is three plates long.
  const shadow = new Float32Array(W * H);
  if (opt.shadow) { const g = Math.hypot(L[0], L[2]), sx = L[0] / g, sy = L[2] / g, rise = L[1] / g / s; let top = 0; for (let i = 0; i < W * H; i++) if (depth[i] > top) top = depth[i];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, h0 = depth[i] === -Infinity ? 0 : depth[i];
      for (let k = 1, rh = h0 + rise; rh < top; k++, rh += rise) { const qx = Math.round(x + sx * k), qy = Math.round(y + sy * k); if (qx < 0 || qy < 0 || qx >= W || qy >= H) break;
        if (depth[qy * W + qx] > rh) { shadow[i] = 1; break; } } } }
  // THE SURFACE (opt.surface, tools/lego-surfaces.js): what the pieces lie on, if not the white sheet; opt.light dims the whole photo.
  if (opt.surface) { const mm = LDU_MM / s; for (let i = 0; i < W * H; i++) if (id[i] < 0) { const c = opt.surface((i % W) * mm, Math.floor(i / W) * mm); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; } }
  const LIGHT = opt.light || 1, NOISE = 3 / Math.sqrt(LIGHT), SHADOW = 1 - (opt.ambient || AMBIENT); // in a shadow only the ambient light is left: the key light's share is gone
  const out = new Uint8Array((W / SS) * (H / SS) * 3), w = W / SS, h = H / SS, R2 = rng(seed ^ 0x9e3779b9);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
    let v = 0; for (let j = 0; j < SS; j++) for (let ii = 0; ii < SS; ii++) { const i = (y * SS + j) * W + x * SS + ii; v += col[i * 3 + k] * (1 - (id[i] < 0 ? 0.35 : 0.55) * ao[i]) * (1 - SHADOW * shadow[i]); }
    const noise = (R2() + R2() + R2() - 1.5) * NOISE;
    // LIGHT FALLING OFF ACROSS THE PHOTO (opt.ramp {az, low}, 28 Dec: the owner's sheet darker at one end): the light from low to full along az
    const rp = opt.ramp ? opt.ramp.low + (1 - opt.ramp.low) * (0.5 + 0.5 * (Math.cos(opt.ramp.az) * (2 * x / w - 1) + Math.sin(opt.ramp.az) * (2 * y / h - 1)) / Math.SQRT2) : 1;
    out[(y * w + x) * 3 + k] = Math.max(0, Math.min(255, Math.round(rp * LIGHT * v / (SS * SS) + noise)));
  }
  // TRUTH: each piece's pixels' centre in the output image.
  const truth = placed.map((pl, pi) => { let sx = 0, sy = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (id[y * W + x] === pi) { sx += x; sy += y; n++; }
    return { part: pl.piece.part, color: pl.piece.color, x: n ? sx / n / SS : -1, y: n ? sy / n / SS : -1, px: n / (SS * SS) }; });
  // (which piece each photo pixel shows, -1 for the surface: the top-left subsample of each 2x2, for measuring the segmenter against)
  // (each hole seen from above, its axis near upright (opt.holeUp, the least cosine), where it is drawn: its centre, at the piece's middle height)
  const holes = []; placed.forEach((pl, pi) => (pl.holes || []).forEach(hq => { if (hq.up < opt.holeUp) return; const hh = -(hq.c[1] + pl.dy), f = opt.camH ? opt.camH / (opt.camH - hh) : 1;
    holes.push({ piece: pi, x: (W / 2 + ((hq.c[0] + pl.dx) * s - W / 2) * f) / SS, y: (H / 2 + ((hq.c[2] + pl.dz) * s - H / 2) * f) / SS }); }));
  const ids = new Int32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ids[y * w + x] = id[y * SS * W + x * SS];
  return { w, h, rgb: out, truth, ids, holes, mmPerPx: LDU_MM / opt.scale };
}

function png(w, h, rgb) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const DEFAULTS = { boxW: 750, boxH: 550, scale: 1.25 }; // a 300 x 220 mm box; 1 LDU = 0.4 mm, so 0.32 mm a pixel
const STUD = 8 / LDU_MM; // (LDU: one stud, 8 mm)
module.exports = { STUD, LDU_MM, layout, render, png, rests, apply, bounds, turnY, rng, DEFAULTS };

if (require.main === module) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const lib = require('./lego-ldraw.js').library(arg('--ldraw')), D = require('../js/lego-data.js');
  const dataDir = arg('--data', path.join(__dirname, '..', 'data', 'rebrickable')), set = arg('--set'), out = arg('--out', 'out/lego-render');
  const colours = JSON.parse(fs.readFileSync(path.join(dataDir, 'colors.json'))), sh = JSON.parse(fs.readFileSync(path.join(dataDir, 'set', D.shardOf(set) + '.json')));
  const pieces = []; sh[set].p.forEach(([part, color, q, sp]) => { if (!sp) for (let k = 0; k < q; k++) pieces.push({ part, color }); });
  const batch = +arg('--batch', 100), shakes = +arg('--shakes', 3); fs.mkdirSync(out, { recursive: true });
  for (let b = 0; b * batch < pieces.length; b++) for (let k = 0; k < shakes; k++) {
    const pl = layout(pieces.slice(b * batch, (b + 1) * batch), p => lib.part(p), DEFAULTS, 1000 * b + k + 1), r = render(pl, colours, DEFAULTS, 1000 * b + k + 1);
    const f = path.join(out, `${set}-b${b + 1}-s${k + 1}`); fs.writeFileSync(f + '.png', png(r.w, r.h, r.rgb)); fs.writeFileSync(f + '.json', JSON.stringify(r.truth));
    console.log(f, r.truth.length, 'pieces drawn');
  }
}
