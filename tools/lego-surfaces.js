/* @family. — tools/lego-surfaces.js WHAT THE PIECES LIE ON, FOR MEASURING (LEGO check, owner 26 Dec: "it needs to be versatile", not only the
   white sheet). Each surface is f(xMm, yMm) -> [r, g, b], made up and seeded (no photo of anyone's room); light is the whole photo's brightness.
   tools/lego-accuracy.js --surface <name> draws every test photo on it. */
'use strict';
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// smooth value noise at a cell size in mm
const noise = (x, y, cell, s) => { const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const tone = (rgb, k) => rgb.map(c => clamp(c * k));
const SURFACES = {
  sheet: { light: 1, at: null },                                                        // the ideal: plain white sheet / box
  dim: { light: 0.45, at: null },                                                       // the same in a dim room
  cardboard: { light: 0.9, at: (x, y) => tone([176, 138, 92], 0.92 + 0.1 * noise(x, y, 6, 1) + 0.04 * hash(Math.round(x * 4), Math.round(y * 4), 2)) },
  wood: { light: 0.85, at: (x, y) => { const g = Math.sin((y + 6 * noise(x, y, 40, 3)) * 0.9) * 0.5 + 0.5; return tone([164, 112, 64], 0.8 + 0.25 * g + 0.05 * noise(x, y, 3, 4)); } },
  carpet: { light: 0.8, at: (x, y) => tone([120, 116, 110], 0.75 + 0.5 * hash(Math.round(x * 3), Math.round(y * 3), 5)) },
  bedsheet: { light: 0.9, at: (x, y) => { const st = ((Math.floor(x / 7) + Math.floor(y / 7)) % 2 === 0) && noise(x, y, 5, 6) > 0.55; return st ? [92, 128, 196] : tone([238, 236, 230], 0.95 + 0.05 * noise(x, y, 2, 7)); } },
  counter: { light: 0.9, at: (x, y) => { const r = hash(Math.round(x * 2), Math.round(y * 2), 8); return r > 0.93 ? [215, 212, 205] : r < 0.07 ? [30, 30, 32] : tone([96, 94, 92], 0.9 + 0.2 * noise(x, y, 4, 9)); } },
};
module.exports = { SURFACES };
