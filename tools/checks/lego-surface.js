/* @family. — tools/checks/lego-surface.js THE LEGO CHECK READS WHAT THE PIECES LIE ON FROM THE PHOTO (owner, 26 Dec: "it needs to be versatile",
   not only the white box: the cardboard box, a wooden table, a carpet, a patterned sheet, a counter, a dim room). js/lego-recog.js segment
   takes the surface's colours, spread and light from the photo itself (never a fixed white), and a shadow (the surface a little darker) is not a
   piece. Made-up photos, drawn here: four 30 px pieces on each surface must come out as exactly four regions, each the size it measures on the white sheet; a white
   piece on a white sheet still counts. Pieces in a cardboard box on a blanket: the box floor is the surface. Planted breaks: the box floor never the surface; the surface back to one fixed white; shadows counted as pieces; no exposure from the photo. */
'use strict';
const load = (read, plant) => { let t = read('js/lego-recog.js'); if (plant) t = plant(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
const W = 200, H = 160, SQ = [[30, 30], [120, 30], [30, 100], [120, 100]], hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h >>> 8) / 16777216; };
const SURF = {
  white: () => [250, 250, 250],
  dim: () => [250, 250, 250],
  wood: (x, y) => { const g = Math.sin(y * 0.5 + 3 * Math.sin(x * 0.05)) * 0.5 + 0.5; return [140 + 40 * g, 95 + 28 * g, 55 + 16 * g]; },
  carpet: (x, y) => { const k = 0.75 + 0.5 * hash(x, y); return [120 * k, 116 * k, 110 * k]; },
  stripes: (x, y) => ((x >> 3) + (y >> 3)) % 2 ? [92, 128, 196] : [236, 234, 228],
};
const PIECE = [[200, 30, 30], [30, 30, 30], [250, 205, 40], [40, 90, 200]];
function photo(name, white) {
  // dim: the white sheet's photo at 0.45 of the light
  const d = new Uint8Array(W * H * 3), f = SURF[name === 'dim' ? 'white' : name], k = name === 'dim' ? 0.45 : 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = f(x, y);
    SQ.forEach(([sx, sy], i) => { const inside = x >= sx && x < sx + 30 && y >= sy && y < sy + 30, ring = !inside && x >= sx - 4 && x < sx + 34 && y >= sy - 4 && y < sy + 34;
      if (inside) c = white && i === 0 ? (x - sx < 3 || y - sy < 3 ? [205, 205, 205] : [214, 214, 214]) : PIECE[i];
      else if (ring) c = c.map(v => v * 0.9); });   // the shadow round each piece
    d.set(c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))), (y * W + x) * 3); }
  return { w: W, h: H, data: d, ch: 3 };
}
// SURE ONLY WHERE MEASURED (js/lego-check.js sure): a pile sure on the plain sheet is not sure on a textured surface without its own gates
const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'];
function checker(read, plant) {
  const mods = {}, req = n => mods[n.replace('./', 'js/')];
  SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); mods[f] = m.exports; });
  return mods['js/lego-check.js'];
}
function run(text, tracked, plant) {
  const bad = plant && plant.file ? [] : runSeg(text, plant), LC = checker(text, plant && plant.file ? plant : null), T = { agree: 0.9, margin: 0.1 }, st = { agree: [1], margin: 1, typed: true, weights: [] };
  if (!LC.sure(st, T)) bad.push('js/lego-check.js sure: not sure on the plain sheet (the case is wrong)');
  if (LC.sure(Object.assign({ textured: true }, st), T)) bad.push('js/lego-check.js sure: sure on a textured surface, where no gate was measured');
  // a whole photo runs through recognise (as tools/lego-accuracy.js and the page do), and says which surface it was on
  if (!(plant && plant.file)) { let got = null; try { const R = load(text, plant && plant.edit); got = R.recognise(photo('wood', false), 0.32, [], R.palette({ 4: ['Red', 'C91A09', false], 0: ['Black', '05131D', false] }), {}); } catch (e) { bad.push('js/lego-recog.js recognise: throws on a photo: ' + e.message); }
    if (got && (got.length !== 4 || got.textured !== true)) bad.push('js/lego-recog.js recognise: on wood ' + (got ? got.length : 0) + ' pieces, textured ' + (got && got.textured) + ' (not 4, true)'); }
  return bad;
}
function runSeg(text, plant) {
  const bad = []; let Rec; try { Rec = load(text, plant && plant.edit); } catch (e) { return ['js/lego-recog.js: does not load: ' + e.message]; }
  const tries = Object.keys(SURF).map(n => [n, false]).concat([['white', true]]); let ref = null;
  tries.forEach(([n, white]) => { const seg = Rec.segment(photo(n, white), {}), big = seg.regions.filter(r => r.pix.length > 300), sizes = big.map(r => r.pix.length).sort((a, b) => a - b);
    const label = n + (white ? ' (a white piece on it)' : '');
    if (ref == null) ref = sizes[sizes.length >> 1] || 900;   // the plain white sheet first: what the references measure, shadow ring and all
    if (big.length !== 4) bad.push('js/lego-recog.js segment: on ' + label + ' ' + big.length + ' pieces found, not 4');
    // each piece measures as it does on the white sheet (a white piece on white is seen by its shading, so only its finding is held)
    else if (!white && sizes.some(s => s < ref * 0.85 || s > ref * 1.15)) bad.push('js/lego-recog.js segment: on ' + label + ' pieces measured ' + sizes.join(', ') + ' px, not about ' + ref + ' as on the white sheet (a shadow counted, or edges lost)');
    if (n === 'dim' && seg.sheet[0] < 90) bad.push('js/lego-recog.js segment: the dim photo is not brought up to a white sheet (L ' + seg.sheet[0].toFixed(0) + ')'); });
  // PIECES IN A CARDBOARD BOX ON A BLANKET (owner photos, 29 Dec): the border is the blanket (dark and light, mixed), the pieces lie on the
  // box floor; the floor, not the border, is the surface, so exactly the four pieces are found (not the floor as one huge piece)
  const BW = 400, BH = 320, bd = new Uint8Array(BW * BH * 3);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { let c = x < 50 || x >= 350 || y < 40 || y >= 280 ? (((x >> 4) + (y >> 4)) % 2 ? [70, 72, 78] : [215, 200, 195]).map(v => v * (0.6 + 0.8 * hash(x, y))) : [170, 130, 90];
    SQ.forEach(([sx, sy], i) => { if (x >= sx + 80 && x < sx + 110 && y >= sy + 70 && y < sy + 100) c = PIECE[i]; }); bd.set(c.map(v => Math.round(v)), (y * BW + x) * 3); }
  const bs = Rec.segment({ w: BW, h: BH, data: bd, ch: 3 }, {}), inner = bs.regions.filter(r => r.x0 > 0 && r.y0 > 0 && r.x1 < BW - 1 && r.y1 < BH - 1 && r.pix.length > 300);
  if (inner.length !== 4 || inner.some(r => r.pix.length > 3000)) bad.push('js/lego-recog.js segment: in a cardboard box on a blanket ' + inner.length + ' pieces found (' + inner.map(r => r.pix.length).join(', ') + ' px), not 4 of about 900: the border taken as the surface');
  // A PILE (tools/lego-pile.js, 29 Dec): four pieces touching in one blob on a plain table, together over js/lego-recog.js K.splitShare of the
  // photo; with opt.split (photos only) they come out as four pieces, cut along their colour edges
  const PW = 200, PH = 160, pd = new Uint8Array(PW * PH * 3);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let c = [250, 250, 250]; const i = x >= 60 && x < 100 ? (y >= 40 && y < 80 ? 0 : y >= 80 && y < 120 ? 1 : -1) : x >= 100 && x < 140 ? (y >= 40 && y < 80 ? 2 : y >= 80 && y < 120 ? 3 : -1) : -1;
    if (i >= 0) c = PIECE[i]; pd.set(c, (y * PW + x) * 3); }
  const ps = Rec.segment({ w: PW, h: PH, data: pd, ch: 3 }, { split: true }).regions.filter(r => r.pix.length > 300);
  if (ps.length !== 4) bad.push('js/lego-recog.js segment: four pieces touching in a pile came out as ' + ps.length + ' (not cut along their colour edges)');
  return bad;
}
module.exports = { run,
  breaks: [
    { what: 'the surface one fixed white', edit: t => t.replace('var cs = surface(', 'var cs = { c: [[100, 0, 0]], spread: 0 } || surface(') },
    { what: 'the box floor never taken as the surface', edit: t => t.replace('if (on < K.floorBorder) { edge = fl.idx;', 'if (false) { edge = fl.idx;') },
    { what: 'a pile never cut apart', edit: t => t.replace('if (regions.length && opt.split) {', 'if (false) {') },
    { what: 'shadows counted as pieces', edit: t => t.replace('function shade(cs, l, a, b, T) {', 'function shade(cs, l, a, b, T) { return false;') },
    { what: 'sure on a textured surface', file: 'js/lego-check.js', edit: t => t.replace('(st.textured && !T.textured)', 'false') },
    { what: 'recognise broken', edit: t => t.replace('found.textured = seg.textured; return found;', 'return found;') },
    { what: 'no exposure from the photo', edit: t => t.replace('gain = g.map(', 'gain = [1, 1, 1] || g.map(') },
  ],
  fail: 'js/lego-recog.js segment must read the surface (colours, spread, light) from the photo and not count shadows', pass: 'pieces found on white, dim, wood, carpet and a patterned sheet' };
