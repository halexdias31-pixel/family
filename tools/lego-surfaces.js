/* @family. — tools/lego-surfaces.js WHAT THE PIECES LIE ON, FOR MEASURING (LEGO check, owner 26 Dec: "it needs to be versatile", not only the
   white sheet). Each surface in tools/lego-surfaces.json becomes f(xMm, yMm) -> [r, g, b], made up and seeded (no photo of anyone's room), and
   a light (the whole photo's brightness). tools/lego-accuracy.js --surface <name> draws every test photo on it. */
'use strict';
const S = require('./lego-surfaces.json'), [P1, P2, P3, MIX, SH1, SH2, SPAN] = S.hash;
const clamp = v => Math.max(0, Math.min(S.byte, Math.round(v)));
const hash = (x, y, s) => { let h = (x * P1 + y * P2 + s * P3) >>> 0; h = Math.imul(h ^ (h >>> SH1), MIX) >>> 0; return ((h ^ (h >>> SH2)) >>> 0) / SPAN; };
// smooth value noise at a cell size in mm
const noise = (x, y, cell, s) => { const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const tone = (rgb, k) => rgb.map(c => clamp(c * k));
const KINDS = {
  fibre: (o, x, y) => tone(o.rgb, o.base + o.vary * noise(x, y, o.cell, 1) + o.fine * hash(Math.round(x / o.fineCell), Math.round(y / o.fineCell), 2)),
  grain: (o, x, y) => tone(o.rgb, o.base + o.vary * (Math.sin((y + o.wobble * noise(x, y, o.cell, 3)) * o.band) * 0.5 + 0.5) + o.fine * noise(x, y, o.fineCell, 4)),
  pile: (o, x, y) => tone(o.rgb, o.base + o.vary * hash(Math.round(x / o.cell), Math.round(y / o.cell), 5)),
  print: (o, x, y) => ((Math.floor(x / o.check) + Math.floor(y / o.check)) % 2 === 0 && noise(x, y, o.cell, 6) > 1 - o.inkShare) ? o.ink.slice() : tone(o.rgb, o.base + o.vary * noise(x, y, o.fineCell, 7)),
  speckle: (o, x, y) => { const r = hash(Math.round(x / o.speck), Math.round(y / o.speck), 8); return r > 1 - o.share ? o.light2.slice() : r < o.share ? o.dark.slice() : tone(o.rgb, o.base + o.vary * noise(x, y, o.cell, 9)); },
};
const SURFACES = {};
Object.keys(S).filter(k => S[k] && S[k].light != null).forEach(k => { const o = S[k]; SURFACES[k] = { light: o.light, at: o.kind ? (x, y) => KINDS[o.kind](o, x, y) : null }; });
module.exports = { SURFACES };
