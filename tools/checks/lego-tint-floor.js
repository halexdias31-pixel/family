/* @family. — tools/checks/lego-tint-floor.js THE FLOOR BY ITS TINT (owner photos of 42218 in a cardboard box, 31 Dec: the box's shade toward
   its walls is no plane, and the shaded floor came out as one piece with the black parts on it). js/lego-recog.js tintFloor reads the floor's
   tint and light cell by cell, and segment takes what is floor out of the regions once they are cut. A made-up photo: grained cardboard whose
   far side falls into a wall's shade (no plane), three pieces on it, one in the shade: three regions, each about its piece's size; two beams
   of one colour touching at a narrow neck: two pieces; a grey beam whose holes show dark: one piece. Planted breaks: holes taken as edges (with js/lego-recog.js's join of one colour's bits off: tools/checks/lego-shine.js); the tint floor not used; the neck never cut; the floor's light read for the whole photo, not cell by cell. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const W = 600, H = 450, mm = 0.2, p = new Uint8ClampedArray(W * H * 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // (cardboard, its light falling from full to under half across a wall's shade at x 330-400, and grained)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = x < 330 ? 1 : x > 400 ? 0.42 : 1 - 0.58 * (x - 330) / 70, n = (rnd() - 0.5) * 10, i = (y * W + x) * 3;
    p[i] = 190 * f + n; p[i + 1] = 148 * f + n; p[i + 2] = 102 * f + n; }
  const pieces = [[80, 100, 120, 37, [40, 40, 44]], [200, 300, 40, 80, [235, 200, 20]], [450, 180, 120, 37, [35, 35, 38]]];
  pieces.forEach(([x0, y0, w, h, c]) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(c, (y * W + x) * 3); });
  const seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: mm, split: true, pieces: true }), least = 25 / (mm * mm), rs = seg.regions.filter(r => r.pix.length >= least);
  const bad = [];
  pieces.forEach(([x0, y0, w, h]) => { const cx = x0 + (w >> 1), cy = y0 + (h >> 1), k = seg.label[cy * W + cx], r = k >= 0 ? seg.regions[k] : null;
    if (!r) bad.push('the piece at ' + cx + ',' + cy + ' is no region'); else if (r.pix.length > 2 * w * h) bad.push('the piece at ' + cx + ',' + cy + ' came out ' + (r.pix.length / (w * h)).toFixed(1) + ' times its size (the shaded floor joined to it)'); });
  if (rs.length !== 3) bad.push('three pieces on shaded cardboard came out as ' + rs.length + ' regions');
  // (two black beams touching end to side by a 3 px neck, one colour: two pieces)
  const q = new Uint8ClampedArray(W * H * 3); seed = 11;
  for (let i = 0; i < W * H; i++) { const n = (rnd() - 0.5) * 10; q[3 * i] = 190 + n; q[3 * i + 1] = 148 + n; q[3 * i + 2] = 102 + n; }
  const box = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) q.set([38, 38, 42], (y * W + x) * 3); };
  box(150, 150, 120, 37); box(273, 120, 37, 120); box(270, 165, 3, 3);
  const s2 = R.segment({ w: W, h: H, ch: 3, data: q }, { mmPerPx: mm, split: true, pieces: true }), a1 = s2.label[168 * W + 200], a2 = s2.label[200 * W + 291];
  if (a1 < 0 || a2 < 0 || a1 === a2) bad.push('two beams touching at a narrow neck came out as one piece');
  // (a grey beam on cardboard whose five holes show dark shadow: one piece, never cut along its holes)
  const g = new Uint8ClampedArray(W * H * 3); seed = 13;
  for (let i = 0; i < W * H; i++) { const n = (rnd() - 0.5) * 10; g[3 * i] = 190 + n; g[3 * i + 1] = 148 + n; g[3 * i + 2] = 102 + n; }
  const BY = 200, BW = 37; for (let y = BY; y < BY + BW; y++) for (let x = 100; x < 300; x++) g.set([150, 152, 150], (y * W + x) * 3);
  for (let k = 0; k < 5; k++) { const cx = 120 + 40 * k, cy = 218; for (let y = cy - 14; y <= cy + 14; y++) for (let x = cx - 14; x <= cx + 14; x++) if (Math.hypot(x - cx, y - cy) <= 14) g.set([25, 25, 27], (y * W + x) * 3); }
  const s3 = R.segment({ w: W, h: H, ch: 3, data: g }, { mmPerPx: mm, split: true, pieces: true }), ends = [s3.label[205 * W + 140], s3.label[232 * W + 260], s3.label[205 * W + 260]];
  if (ends.some(v => v < 0) || new Set(ends).size !== 1) bad.push('a grey beam was cut into bits along its dark holes');
  return bad.map(b => 'js/lego-recog.js segment: ' + b);
}
module.exports = { run, fail: 'pieces on a floor in uneven shade must come out as themselves, the shaded floor never part of them', pass: 'three pieces on cardboard falling into a wall\'s shade: three regions, each about its size; two beams touching at a neck, two pieces',
  breaks: [
    { what: 'the tint floor not used', file: 'js/lego-recog.js', edit: t => t.replace('var tfPost = K.cfOn &&', 'var tfPost = false &&') },
    { what: 'pieces touching never cut at their neck', file: 'js/lego-recog.js', edit: t => t.replace('if (tfPost && K.wsOn && opt.split)', 'if (false)') },
    { what: 'holes taken as edges (and nothing joining the bits)', file: 'js/lego-recog.js', edit: t => t.replace('var hm = K.hmOn && opt.pieces ?', 'var hm = false ?').replace('if (K.joinDE && opt.pieces) {', 'if (false) {') },
    { what: 'the floor\'s light read for the whole photo', file: 'js/lego-recog.js', edit: t => t.replace('var cell = Math.max(8, Math.round(K.cfCellMm / mmPerPx));', 'var cell = Math.max(w, h);') },
  ] };
