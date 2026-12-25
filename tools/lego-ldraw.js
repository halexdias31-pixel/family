// LDRAW PARTS AS TRIANGLES (LEGO check test images, owner 25 Dec: recognition is measured against rendered images of known parts).
// Reads the public LDraw library (library.ldraw.org complete.zip, unzipped; CC BY 4.0) and flattens a part into world triangles
// [x1,y1,z1, x2,y2,z2, x3,y3,z3, colour] with colour 16 kept as "the piece's own colour". Lines (types 2, 5) are not surfaces and are skipped.
'use strict';
const fs = require('fs'), path = require('path'), { K } = require('../js/lego-data.js'), FIELDS = 2 + 12; // type, colour, then x y z and a 3x3 matrix
function library(root) {
  const dirs = ['parts', 'p', 'models'].map(d => path.join(root, d));
  const files = new Map(), flat = new Map();
  function find(name) {
    const n = name.toLowerCase().replace(/\\/g, '/');
    if (files.has(n)) return files.get(n);
    let found = null;
    for (const d of dirs) { const f = path.join(d, n); if (fs.existsSync(f)) { found = f; break; } }
    files.set(n, found); return found;
  }
  // a file's triangles in its own frame, colour 16/24 left for the parent to fill
  function tris(name) {
    const key = name.toLowerCase().replace(/\\/g, '/');
    if (flat.has(key)) return flat.get(key);
    const f = find(key); if (!f) { flat.set(key, null); return null; }
    flat.set(key, []); // a loop guard
    // WINDING (BFC): triangles are kept counter-clockwise seen from outside, so a closed part's signed volume is its volume (weights).
    const out = []; let cw = false, invertNext = false;
    const flip = v => [v[0], v[1], v[2], v[6], v[7], v[8], v[3], v[4], v[5]];
    for (const raw of fs.readFileSync(f, 'latin1').split(/\r?\n/)) {
      const t = raw.trim().split(/\s+/), type = t[0];
      if (type === '0' && t[1] === 'BFC') { const w = t.slice(2).join(' '); if (/\bCW\b/.test(w)) cw = true; if (/\bCCW\b/.test(w)) cw = false; if (/INVERTNEXT/.test(w)) invertNext = true; continue; }
      if (type === '3' || type === '4') {
        const c = +t[1], v = t.slice(2, type === '3' ? 11 : FIELDS).map(Number);
        const a = v.slice(0, 9), b = type === '4' ? [v[0], v[1], v[2], v[6], v[7], v[8], v[9], v[10], v[11]] : null;
        out.push([...(cw ? flip(a) : a), c]); if (b) out.push([...(cw ? flip(b) : b), c]);
      } else if (type === '1') {
        const c = +t[1], [x, y, z, a, b, cc, d, e, ff, g, h, i] = t.slice(2, FIELDS).map(Number), sub = tris(t.slice(FIELDS).join(' '));
        const inv = invertNext !== (a * (e * i - ff * h) - b * (d * i - ff * g) + cc * (d * h - e * g) < 0); invertNext = false;
        if (!sub) continue;
        for (const s0 of sub) { const s = inv ? [...flip(s0), s0[9]] : s0;
          const o = new Array(10);
          for (let k = 0; k < 9; k += 3) {
            const px = s[k], py = s[k + 1], pz = s[k + 2];
            o[k] = a * px + b * py + cc * pz + x; o[k + 1] = d * px + e * py + ff * pz + y; o[k + 2] = g * px + h * py + i * pz + z;
          }
          o[9] = s[9] === K.ownColour ? c : s[9];
          out.push(o);
        }
      }
    }
    flat.set(key, out); return out;
  }
  // volume in cm³ (1 LDU = 0.4 mm), by the divergence theorem over the part's oriented triangles
  function volume(num) { const t = num && find(num + '.dat') ? tris(num + '.dat') : null; if (!t) return null; let v = 0;
    for (const [a, b, c, d, e, f, g, h, i] of t) v += (a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)) / 6;
    return Math.abs(v) * Math.pow(K.ldu, 3) / 1000; }
  return { volume, find, part: num => find(num + '.dat') ? tris(num + '.dat') : null };
}
module.exports = { library };
