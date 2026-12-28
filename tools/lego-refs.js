#!/usr/bin/env node
// THE RECOGNISER'S REFERENCES FOR EVERY PART (LEGO check, owner 25 Dec: any set can be recognised, the whole public parts database).
// Every part held in any set (data/rebrickable/part/) that the LDraw library can draw is rendered alone, in each rest, in one grey,
// exactly as tools/lego-render.js draws a photo, measured by js/lego-recog.js, packed, and filed by size bin: data/rebrickable/ref/<bin>.json.
// Built with the data (by hand, .github/workflows/lego-data.yml); never committed. The page fetches only the bins near a piece's size.
// Usage: node tools/lego-refs.js --ldraw <dir> [--data data/rebrickable] [--parts a,b,c] [--out dir]
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LIGHTS = +((process.argv.indexOf('--lights') > 0 && process.argv[process.argv.indexOf('--lights') + 1]) || process.env.LEGO_REF_LIGHTS || 0), R_ = require('./lego-render.js'), Rec = require('../js/lego-recog.js');
const LEGO_REFS_ = { grey: 'Light Bluish Gray', margin: 12, seed: 7 };
// THE DOWNLOAD PER CHECK, CAPPED (28 Dec: never let it grow silently): data/lego-refs-budget.json; over either cap the build fails and publishes nothing
const CAPS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lego-refs-budget.json'), 'utf8')); // mid-lightness, so studs shade both ways
function refsOf(part, getTris, colours, which) { // which: 'flat' or 'lit' alone, else both
  const t = getTris(part); if (!t || !t.length) return [];
  const opt = R_.DEFAULTS, out = [];
  // views (LEGO_REFS_.lights, 28 Dec): the flat view, and with LIGHTS > 0 that many cast-shadow views with the key light round the sheet, so a
  // phone photo's light (any direction) has a reference lit like it
  const views = [{}].concat(Array.from({ length: LIGHTS }, (_, k) => ({ shadow: true, lightAz: (k + 0.5) / LIGHTS * 2 * Math.PI })));
  for (const m of R_.rests(t)) for (const v of views.filter(v => !which || (which === 'lit') === !!v.shadow)) {
    const tt = R_.apply(t, m), b = R_.bounds(tt), g = LEGO_REFS_.margin * (v.shadow ? 2 : 1);
    const o = Object.assign({}, opt, v, { boxW: b.mx[0] - b.mn[0] + 2 * g, boxH: b.mx[2] - b.mn[2] + 2 * g });
    const r = R_.render([{ piece: { part, color: +Object.keys(colours).find(k => colours[k][0] === LEGO_REFS_.grey) }, tris: tt, dx: g - b.mn[0], dy: -b.mx[1], dz: g - b.mn[2] }], colours, o, LEGO_REFS_.seed);
    const seg = Rec.segment({ w: r.w, h: r.h, data: r.rgb, ch: 3 }), big = seg.regions.sort((x, y) => y.pix.length - x.pix.length)[0];
    if (big) out.push(Object.assign({ part }, Rec.measure(seg, big, r.mmPerPx), v.shadow ? { lit: true } : {}));
  }
  return out;
}
const litFile = p => encodeURIComponent(p) + '.json';
// the caps (data/lego-refs-budget.json) read from built files: every flat bin together, and each set's parts' shadowed views
function budget(OUT, DATA, cap) {
  cap = cap || CAPS;
  const z = require('zlib'), gz = f => z.gzipSync(fs.readFileSync(f)).length, out = [];
  const flat = fs.readdirSync(OUT).filter(f => f.endsWith('.json') && f !== 'index.json' && f !== 'lit.json').reduce((t, f) => t + gz(path.join(OUT, f)), 0);
  if (flat > cap.flatMaxBytes) out.push(`the flat references are ${flat} bytes (gzip), over the ${cap.flatMaxBytes} cap`);
  const L = {}; fs.readdirSync(path.join(OUT, 'lit')).forEach(f => { L[decodeURIComponent(f.replace(/\.json$/, ''))] = gz(path.join(OUT, 'lit', f)); });
  let worst = 0, at = ''; const sd = path.join(DATA, 'set');
  (fs.existsSync(sd) ? fs.readdirSync(sd) : []).forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(sd, f)));
    for (const s in j) { if (s === '_n') continue; let t = 0; new Set(j[s].p.map(r => r[0])).forEach(p => { t += L[p] || 0; }); if (t > worst) { worst = t; at = s; } } });
  if (worst > cap.litSetMaxBytes) out.push(`set ${at}'s shadowed views are ${worst} bytes (gzip), over the ${cap.litSetMaxBytes} cap`);
  if (cap === CAPS) console.log(`lego-refs: flat ${flat} bytes of ${cap.flatMaxBytes}; largest set's shadowed views ${worst} bytes (${at}) of ${cap.litSetMaxBytes}`);
  return out;
}
module.exports = { refsOf, budget, litFile, CAPS };
if (require.main === module) {
  const lib = process.argv.includes('--join') ? null : require('./lego-ldraw.js').library(arg('--ldraw')), DATA = arg('--data', path.join(__dirname, '..', 'data', 'rebrickable'));
  const OUT = arg('--out', path.join(DATA, 'ref')), colours = JSON.parse(fs.readFileSync(path.join(DATA, 'colors.json')));
  // SIDE BY SIDE (28 Dec: the shadowed views take several times the flat ones' time): --lit-only --shard k/N renders the shadowed views of every
  // Nth part into --out/lit; --join <dirs> puts the shards' lit/ beside the flat bins, writes lit.json and holds the download to its caps
  if (process.argv.includes('--join')) { const from = process.argv.slice(process.argv.indexOf('--join') + 1).filter(a => !a.startsWith('--') && fs.existsSync(path.join(a, 'lit')));
    fs.rmSync(path.join(OUT, 'lit'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'lit'), { recursive: true }); const names = [];
    from.forEach(a => fs.readdirSync(path.join(a, 'lit')).forEach(f => { fs.copyFileSync(path.join(a, 'lit', f), path.join(OUT, 'lit', f)); names.push(decodeURIComponent(f.replace(/\.json$/, ''))); }));
    fs.writeFileSync(path.join(OUT, 'lit.json'), JSON.stringify(names));
    const over = budget(OUT, DATA); console.log(`lego-refs: ${names.length} parts' shadowed views from ${from.length} shards`); if (over.length) { console.error('lego-refs: ' + over.join('; ')); process.exit(1); } process.exit(0); }
  const litOnly = process.argv.includes('--lit-only'), shard = (arg('--shard', '0/1')).split('/').map(Number);
  let parts = arg('--parts', null);
  parts = parts ? parts.split(',') : fs.readdirSync(path.join(DATA, 'part')).flatMap(f => Object.keys(JSON.parse(fs.readFileSync(path.join(DATA, 'part', f)))));
  const bins = {}, lit = {}; let n = 0, k = 0;
  if (litOnly) parts = parts.filter((p, i) => i % shard[1] === shard[0]);
  for (const p of parts) { let rs = []; try { rs = refsOf(p, q => lib.part(q), colours, litOnly ? 'lit' : (LIGHTS ? null : 'flat')); } catch (e) { rs = []; }
    rs.forEach(m => { if (m.lit) { delete m.lit; (lit[p] = lit[p] || []).push(Rec.pack(p, m)); n++; return; } (bins[Rec.binOf(m.len, m.wid)] = bins[Rec.binOf(m.len, m.wid)] || []).push(Rec.pack(p, m)); n++; }); if (rs.length) k++; }
  if (litOnly) { fs.mkdirSync(path.join(OUT, 'lit'), { recursive: true }); for (const p in lit) fs.writeFileSync(path.join(OUT, 'lit', litFile(p)), JSON.stringify(lit[p]));
    console.log(`lego-refs: shadowed views of ${Object.keys(lit).length} of ${parts.length} parts (shard ${shard.join('/')}) -> ${OUT}/lit`); process.exit(0); }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'lit'), { recursive: true });
  for (const b in bins) fs.writeFileSync(path.join(OUT, b + '.json'), JSON.stringify(bins[b]));
  // SHADOWED VIEWS, ONE FILE PER PART (28 Dec): fetched only for the chosen set's parts, once the set is known (js/lego-check.js litFor)
  for (const p in lit) fs.writeFileSync(path.join(OUT, 'lit', litFile(p)), JSON.stringify(lit[p]));
  fs.writeFileSync(path.join(OUT, 'lit.json'), JSON.stringify(Object.keys(lit)));
  const over = budget(OUT, DATA); if (over.length) { console.error('lego-refs: ' + over.join('; ')); process.exit(1); }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(Object.keys(bins))); // the bins there are, so the page asks for no other
  console.log(`lego-refs: ${n} references for ${k} of ${parts.length} parts in ${Object.keys(bins).length} size bins -> ${OUT}`);
}
