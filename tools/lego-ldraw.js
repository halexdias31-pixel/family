// LDRAW PARTS AS TRIANGLES (LEGO check test images, owner 25 Dec: recognition is measured against rendered images of known parts).
// Reads the public LDraw library (library.ldraw.org complete.zip, unzipped; CC BY 4.0) and flattens a part into world triangles
// [x1,y1,z1, x2,y2,z2, x3,y3,z3, colour] with colour 16 kept as "the piece's own colour". Lines (types 2, 5) are not surfaces and are skipped.
'use strict';
const fs = require('fs'), path = require('path');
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
    const out = [];
    for (const raw of fs.readFileSync(f, 'latin1').split(/\r?\n/)) {
      const t = raw.trim().split(/\s+/), type = t[0];
      if (type === '3' || type === '4') {
        const c = +t[1], v = t.slice(2, type === '3' ? 11 : 14).map(Number);
        out.push([...v.slice(0, 9), c]);
        if (type === '4') out.push([v[0], v[1], v[2], v[6], v[7], v[8], v[9], v[10], v[11], c]);
      } else if (type === '1') {
        const c = +t[1], [x, y, z, a, b, cc, d, e, ff, g, h, i] = t.slice(2, 14).map(Number), sub = tris(t.slice(14).join(' '));
        if (!sub) continue;
        for (const s of sub) {
          const o = new Array(10);
          for (let k = 0; k < 9; k += 3) {
            const px = s[k], py = s[k + 1], pz = s[k + 2];
            o[k] = a * px + b * py + cc * pz + x; o[k + 1] = d * px + e * py + ff * pz + y; o[k + 2] = g * px + h * py + i * pz + z;
          }
          o[9] = s[9] === 16 ? c : s[9];
          out.push(o);
        }
      }
    }
    flat.set(key, out); return out;
  }
  return { find, part: num => find(num + '.dat') ? tris(num + '.dat') : null };
}
module.exports = { library };
