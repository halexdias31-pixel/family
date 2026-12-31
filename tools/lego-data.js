#!/usr/bin/env node
// REBRICKABLE'S PUBLIC DATA, DERIVED SMALL (LEGO check, owner 25 Dec). Downloads the public CSVs (cdn.rebrickable.com/media/downloads)
// and writes data/rebrickable/ in the shape the site reads (js/lego-data.js): never the raw files, never committed.
//   colors.json  {id: [name, rgb hex, trans 0/1, parts made in it]}  (the count: how likely a colour is, js/lego-recog.js colourOf)
//   sets.json    [[setNum, name, year, real pieces]]          every set, for naming a match
//   set/xx.json  {setNum: {p: [[part, colour, qty, spare]]}, _n: {part: name}}   one inventory per set, minifigs' parts folded in
//   part/xx.json {part: {s: [[setNum, qty]], c: [colour], k: {colour: [[setNum, qty]]}}}   part -> sets (working out a set from its pieces) and its known colours, commonest first
// Real pieces only (owner: stickers, instruction books and boxes ignored): stickers (category 58) and paper/cardboard parts are dropped.
// WEIGHTS: no public source gives part weights, so with --ldraw <unzipped LDraw library> each part with an LDraw model gets `w`, its
// grams worked out: the model's volume (tools/lego-ldraw.js) x ABS's density. An estimate, said as one in the site.
// Usage: node tools/lego-data.js [--src dir-with-csv.gz] [--out data/rebrickable] [--ldraw dir]
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https'), readline = require('readline');
const { shardOf, DOWNLOADS: BASE } = require('../js/lego-data.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'data', 'rebrickable')));
const SRC = arg('--src', null), LDRAW = arg('--ldraw', null);
const LEGO_DATA_TOOL_ = { absDensity: require('../js/lego-data.js').K.absDensity, grams: 100 }; // grams kept to 1/100
const FILES = ['colors', 'parts', 'sets', 'inventories', 'inventory_parts', 'inventory_minifigs'];

function fetchBuf(url) {
  return new Promise((res, rej) => https.get(url, r => {
    const cls = Math.floor(r.statusCode / 100);
    if (cls === 3 && r.headers.location) return fetchBuf(r.headers.location).then(res, rej);
    if (cls !== 2) return rej(new Error(url + ' ' + r.statusCode));
    const b = []; r.on('data', c => b.push(c)); r.on('end', () => res(Buffer.concat(b)));
  }).on('error', rej));
}
function splitCsv(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}
async function rows(name, each) {
  const buf = SRC ? fs.readFileSync(path.join(SRC, name + '.csv.gz')) : await fetchBuf(BASE + name + '.csv.gz');
  const text = zlib.gunzipSync(buf).toString('utf8').split(/\r?\n/);
  const head = splitCsv(text[0]);
  for (let i = 1; i < text.length; i++) {
    if (!text[i]) continue;
    const v = splitCsv(text[i]), o = {};
    head.forEach((h, j) => o[h] = v[j]);
    each(o);
  }
}

(async () => {
  const colors = {};
  await rows('colors', r => { colors[r.id] = [r.name, r.rgb, r.is_trans === 'True' ? 1 : 0]; });
  const names = {}, notPiece = new Set();
  await rows('parts', r => { names[r.part_num] = r.name; if (r.part_cat_id === '58' || r.part_material === 'Cardboard/Paper') notPiece.add(r.part_num); });
  const sets = {};
  await rows('sets', r => { sets[r.set_num] = [r.set_num, r.name, +r.year]; });
  // THE FIRST INVENTORY VERSION of each set or minifig (later versions are corrections of rare variants).
  const invOf = {}, invVer = {};
  await rows('inventories', r => { const v = +r.version; if (!(r.set_num in invVer) || v < invVer[r.set_num]) { invVer[r.set_num] = v; invOf[r.set_num] = r.id; } });
  const wanted = new Set(Object.values(invOf));
  const invParts = {};
  await rows('inventory_parts', r => {
    if (!wanted.has(r.inventory_id) || notPiece.has(r.part_num)) return;
    (invParts[r.inventory_id] = invParts[r.inventory_id] || []).push([r.part_num, +r.color_id, +r.quantity, r.is_spare === 'True' ? 1 : 0]);
  });
  const invFigs = {};
  await rows('inventory_minifigs', r => { (invFigs[r.inventory_id] = invFigs[r.inventory_id] || []).push([r.fig_num, +r.quantity]); });

  const setShards = {}, partShards = {}, list = [];
  for (const sn of Object.keys(sets)) {
    const inv = invOf[sn]; if (!inv) continue;
    const m = new Map();
    const add = (p, c, q, s) => { const k = p + '|' + c + '|' + s; const e = m.get(k); if (e) e[2] += q; else m.set(k, [p, c, q, s]); };
    (invParts[inv] || []).forEach(r => add(...r));
    (invFigs[inv] || []).forEach(([fig, fq]) => { const fi = invOf[fig]; (fi && invParts[fi] || []).forEach(([p, c, q, s]) => add(p, c, q * fq, s)); });
    const p = [...m.values()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
    if (!p.length) continue;
    const real = p.reduce((t, r) => t + (r[3] ? 0 : r[2]), 0);
    list.push([...sets[sn], real]);
    const sh = setShards[shardOf(sn)] = setShards[shardOf(sn)] || { _n: {} };
    // its minifigures as figures (owner: an assembled figure counts as its pieces at once): [fig, qty, its real parts]
    const f = (invFigs[inv] || []).map(([fig, fq]) => [fig, fq, ((invOf[fig] && invParts[invOf[fig]]) || []).filter(r => !r[3]).map(r => [r[0], r[1], r[2]])]).filter(F => F[2].length);
    sh[sn] = f.length ? { p, f } : { p };
    const per = {};
    p.forEach(r => { sh._n[r[0]] = names[r[0]] || r[0]; if (!r[3]) per[r[0]] = (per[r[0]] || 0) + r[2];
      const ps = partShards[shardOf(r[0])] = partShards[shardOf(r[0])] || {}, e = ps[r[0]] = ps[r[0]] || { s: [], c: {} }; e.c[r[1]] = (e.c[r[1]] || 0) + 1; });
    for (const part in per) partShards[shardOf(part)][part].s.push([sn, per[part]]);
    // (and by colour, k: {colour: [[setNum, qty]]}, so a set is first guessed from the pieces in the colours it has them in)
    const perC = {}; p.forEach(r => { if (!r[3]) { const k = r[0] + '|' + r[1]; perC[k] = (perC[k] || 0) + r[2]; } });
    for (const k in perC) { const i = k.indexOf('|'), e = partShards[shardOf(k.slice(0, i))][k.slice(0, i)]; e.k = e.k || {}; (e.k[k.slice(i + 1)] = e.k[k.slice(i + 1)] || []).push([sn, perC[k]]); }
  }
  // ONLY ITS OWN FOLDER IS REPLACED: one holding anything but this tool's marked .gitignore is refused, never emptied.
  const mark = path.join(OUT, '.gitignore');
  if (fs.existsSync(OUT) && fs.readdirSync(OUT).length && !(fs.existsSync(mark) && /lego-data\.js/.test(fs.readFileSync(mark, 'utf8')))) throw new Error(OUT + ' is not lego-data.js\'s own folder; refusing to replace it');
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'set'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'part'), { recursive: true });
  fs.writeFileSync(path.join(OUT, '.gitignore'), '# BUILT ON DEPLOY (tools/lego-data.js): never committed.\n*\n!.gitignore\n');
  // (how many parts are made in each colour, from the inventories: Modulex or Clikits colours are rare readings, Red and Black common)
  const made = {}; for (const k in partShards) for (const part in partShards[k]) for (const c in partShards[k][part].c) made[c] = (made[c] || 0) + 1;
  for (const id in colors) colors[id][3] = made[id] || 0;
  fs.writeFileSync(path.join(OUT, 'colors.json'), JSON.stringify(colors));
  fs.writeFileSync(path.join(OUT, 'sets.json'), JSON.stringify(list.sort((a, b) => a[0] < b[0] ? -1 : 1)));
  for (const k in setShards) fs.writeFileSync(path.join(OUT, 'set', k + '.json'), JSON.stringify(setShards[k]));
  // a part's colours, the commonest first (by how many sets hold it in that colour)
  for (const k in partShards) for (const part in partShards[k]) { const c = partShards[k][part].c; partShards[k][part].c = Object.keys(c).sort((a, b) => c[b] - c[a] || a - b).map(Number); }
  if (LDRAW) { const lib = require('./lego-ldraw.js').library(LDRAW); let n = 0;
    for (const k in partShards) for (const part in partShards[k]) { let v = null; try { v = lib.volume(part) || lib.volume(require('../js/lego-data.js').plainOf(part)); } catch (e) { v = null; } // a print weighs as its plain part
      if (v) { partShards[k][part].w = Math.round(v * LEGO_DATA_TOOL_.absDensity * LEGO_DATA_TOOL_.grams) / LEGO_DATA_TOOL_.grams; n++; } }
    console.log('lego-data: weights for ' + n + ' parts');
    // A FIGURE'S SIZE lying on its back, from its parts' models: the parts at least half as wide as its widest are stacked head to foot (their
    // heights add to its length); its width is its widest part's. Arms and hands, narrower, add neither.
    const R_ = require('./lego-render.js'), sized = {}, sizeOf = parts => { const b = parts.map(r => { let t = null; try { t = lib.part(r[0]) || lib.part(require('../js/lego-data.js').plainOf(r[0])); } catch (e) { t = null; }
      if (!t || !t.length) return null; const q = R_.bounds(t); return [q.mx[0] - q.mn[0], q.mx[1] - q.mn[1]]; });
      if (b.some(x => !x)) return null; const W = Math.max(...b.map(x => x[0]));
      return [b.filter(x => x[0] * 2 >= W).reduce((t, x) => t + x[1], 0) * R_.LDU_MM, W * R_.LDU_MM].map(v => Math.round(v * LEGO_DATA_TOOL_.grams) / LEGO_DATA_TOOL_.grams); };
    for (const k in setShards) for (const sn in setShards[k]) (setShards[k][sn].f || []).forEach(F => { const z = sized[F[0]] !== undefined ? sized[F[0]] : (sized[F[0]] = sizeOf(F[2])); if (z) F.push(z[0], z[1]); });
    for (const k in setShards) fs.writeFileSync(path.join(OUT, 'set', k + '.json'), JSON.stringify(setShards[k]));
    console.log('lego-data: sizes for ' + Object.values(sized).filter(Boolean).length + ' figures'); }
  for (const k in partShards) fs.writeFileSync(path.join(OUT, 'part', k + '.json'), JSON.stringify(partShards[k]));
  console.log(`lego-data: ${list.length} sets, ${Object.keys(colors).length} colours, ${Object.keys(partShards).reduce((t, k) => t + Object.keys(partShards[k]).length, 0)} parts -> ${OUT}`);
})().catch(e => { console.error(e); process.exit(1); });
