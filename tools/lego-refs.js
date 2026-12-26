#!/usr/bin/env node
// THE RECOGNISER'S REFERENCES FOR EVERY PART (LEGO check, owner 25 Dec: any set can be recognised, the whole public parts database).
// Every part held in any set (data/rebrickable/part/) that the LDraw library can draw is rendered alone, in each rest, in one grey,
// exactly as tools/lego-render.js draws a photo, measured by js/lego-recog.js, packed, and filed by size bin: data/rebrickable/ref/<bin>.json.
// Built with the data (by hand, .github/workflows/lego-data.yml); never committed. The page fetches only the bins near a piece's size.
// Usage: node tools/lego-refs.js --ldraw <dir> [--data data/rebrickable] [--parts a,b,c] [--out dir]
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const R_ = require('./lego-render.js'), Rec = require('../js/lego-recog.js');
const LEGO_REFS_ = { grey: 'Light Bluish Gray', margin: 12, seed: 7 }; // mid-lightness, so studs shade both ways
function refsOf(part, getTris, colours) {
  const t = getTris(part); if (!t || !t.length) return [];
  const opt = R_.DEFAULTS, out = [];
  for (const m of R_.rests(t)) {
    const tt = R_.apply(t, m), b = R_.bounds(tt), g = LEGO_REFS_.margin;
    const o = Object.assign({}, opt, { boxW: b.mx[0] - b.mn[0] + 2 * g, boxH: b.mx[2] - b.mn[2] + 2 * g });
    const r = R_.render([{ piece: { part, color: +Object.keys(colours).find(k => colours[k][0] === LEGO_REFS_.grey) }, tris: tt, dx: g - b.mn[0], dy: -b.mx[1], dz: g - b.mn[2] }], colours, o, LEGO_REFS_.seed);
    const seg = Rec.segment({ w: r.w, h: r.h, data: r.rgb, ch: 3 }), big = seg.regions.sort((x, y) => y.pix.length - x.pix.length)[0];
    if (big) out.push(Object.assign({ part }, Rec.measure(seg, big, r.mmPerPx)));
  }
  return out;
}
module.exports = { refsOf };
if (require.main === module) {
  const lib = require('./lego-ldraw.js').library(arg('--ldraw')), DATA = arg('--data', path.join(__dirname, '..', 'data', 'rebrickable'));
  const OUT = arg('--out', path.join(DATA, 'ref')), colours = JSON.parse(fs.readFileSync(path.join(DATA, 'colors.json')));
  let parts = arg('--parts', null);
  parts = parts ? parts.split(',') : fs.readdirSync(path.join(DATA, 'part')).flatMap(f => Object.keys(JSON.parse(fs.readFileSync(path.join(DATA, 'part', f)))));
  const bins = {}; let n = 0, k = 0;
  for (const p of parts) { let rs = []; try { rs = refsOf(p, q => lib.part(q), colours); } catch (e) { rs = []; }
    rs.forEach(m => { (bins[Rec.binOf(m.len, m.wid)] = bins[Rec.binOf(m.len, m.wid)] || []).push(Rec.pack(p, m)); n++; }); if (rs.length) k++; }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  for (const b in bins) fs.writeFileSync(path.join(OUT, b + '.json'), JSON.stringify(bins[b]));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(Object.keys(bins))); // the bins there are, so the page asks for no other
  console.log(`lego-refs: ${n} references for ${k} of ${parts.length} parts in ${Object.keys(bins).length} size bins -> ${OUT}`);
}
