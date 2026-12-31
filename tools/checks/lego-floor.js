/* @family. — tools/checks/lego-floor.js ONLY WHAT LIES ON THE FLOOR IS A PIECE (owner photo, 30 Dec: pieces in an open cardboard box on a blanket;
   the box walls, the blanket and every dark piece joined into one region, so the set guess had nothing piece-shaped to go on).
   js/lego-recog.js segment, once it has found the floor the pieces lie on, looks only inside the floor's outline (hullMask, K.floorHull).
   Made-up photo: a checked blanket round a brown box floor with four pieces, and a dark wall strip beside the floor that a black piece touches.
   Planted breaks: the outline not used; the outline not filled (only its corners).
   ALSO: A CAST SHADOW IS NOT A PIECE, A TAN PIECE IS (owner photo, 30 Dec; tools/lego-pile.js --side: in a low side
   light the shadows are as dark as the black pieces, and joined them into clumps). js/lego-recog.js segment takes as shadow only the dark
   pixels with the surface's tint that lie on a piece's side away from the light (castShadows), and does not grow a piece's ring back over them.
   Made-up photo: speckled cardboard, two black beams whose long shadows fall to the right, the first shadow reaching the second beam, and a
   darker-tan piece alone (the surface's tint, but nothing casts it). Planted breaks: cast shadows not looked for; every tinted dark pixel taken. Two beams touching side by side are carved apart along their hole rows (carveBeams); planted break: no carving. The same where the holes show shadow (holeBlobs: dark spots on a beam's axis); planted break: no spots. A red and a blue piece touching are cut apart once the scale is known (K.splitPieces); planted break: cut only in a big pile. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const bad = [], W = 400, H = 300, p = new Uint8ClampedArray(W * H * 3), box = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(c, (y * W + x) * 3); };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = 60 + 150 * rnd(); p.set([v, v * 0.97, v * 1.05], (y * W + x) * 3); }   // the blanket, a speckle of greys
  box(60, 50, 340, 250, [176, 140, 100]);                       // the box floor
  box(40, 50, 60, 250, [40, 36, 34]);                           // a wall in shade beside it
  box(60, 120, 90, 136, [25, 25, 28]);                          // a black piece against the wall
  box(150, 80, 190, 100, [200, 30, 30]); box(220, 160, 236, 200, [30, 60, 200]); box(270, 90, 300, 105, [240, 200, 20]); box(120, 200, 160, 212, [40, 150, 60]);
  let seg; try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: 0.5, split: true }); } catch (e) { return ['js/lego-recog.js segment threw: ' + e.message]; }
  if (!seg.floorBox) bad.push('js/lego-recog.js segment: the box floor on the blanket was not found');
  const out = seg.regions.filter(r => r.x0 < 55 || r.x1 > 345 || r.y0 < 45 || r.y1 > 255);
  if (out.length) bad.push('js/lego-recog.js segment: ' + out.length + ' region(s) reach off the box floor (the wall or blanket taken as pieces): ' + JSON.stringify(out.slice(0, 3).map(r => [r.x0, r.y0, r.x1, r.y1])));
  const n = seg.regions.filter(r => r.pix.length >= 100).length;
  if (n !== 5) bad.push('js/lego-recog.js segment: ' + n + ' piece-sized regions on the floor, not the 5 pieces');
  try { const m = R.hullMask([0, 9, 90, 99], 10, 10); if (m.reduce((a, b) => a + b, 0) !== 100) bad.push('js/lego-recog.js hullMask: a 10 x 10 square from its corners fills ' + m.reduce((a, b) => a + b, 0) + ' px, not 100'); } catch (e) { bad.push('js/lego-recog.js hullMask threw: ' + e.message); }
  // CAST SHADOWS (30 Dec): speckled cardboard, two black beams joined by a long shadow falling right, a darker-tan piece alone
  { const W = 360, H = 240, p = new Uint8ClampedArray(W * H * 3), lin = c => (c / 255) ** 2.2, srgb = v => 255 * v ** (1 / 2.2);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, floorAt = () => { const k = 0.9 + 0.2 * rnd(); return [196 * k, 152 * k, 104 * k]; };
  for (let i = 0; i < W * H; i++) p.set(floorAt(), i * 3);
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(f(p.subarray((y * W + x) * 3, (y * W + x) * 3 + 3)), (y * W + x) * 3); };
  const shade = c => [...c].map(v => srgb(lin(v) * 0.12)), black = () => [28, 28, 30];
  box(100, 70, 160, 90, shade); box(80, 70, 100, 170, black);   // a beam and its shadow, which reaches the next beam
  box(160, 60, 180, 180, black); box(180, 60, 230, 80, shade);   // the next beam and its own shadow
  box(260, 170, 300, 195, c => [...c].map(v => srgb(lin(v) * 0.35)));   // a darker-tan piece, lying alone
  let seg; try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: 0.4, split: true }); } catch (e) { bad.push('js/lego-recog.js segment threw: ' + e.message); return bad; }
  const at = (x, y) => seg.label[y * W + x];
  if (at(90, 120) < 0 || at(170, 120) < 0) bad.push('js/lego-recog.js segment: a black beam was not found');
  else if (at(90, 120) === at(170, 120)) bad.push('js/lego-recog.js segment: the two black beams are one region (joined by the shadow between them)');
  if (at(130, 80) >= 0) bad.push('js/lego-recog.js segment: the cast shadow is counted as a piece');
  if (at(280, 182) < 0) bad.push('js/lego-recog.js segment: the tan piece lying alone was taken for a shadow');
  }
  // BEAMS OUT OF A CLUMP (31 Dec): two grey beams, five holes each at 8 mm, lying side by side and touching on a white sheet at 0.5 mm a pixel,
  // are one region; carved along their hole rows they are two, each a beam's 7.4 mm wide
  { const W = 200, H = 120, p = new Uint8ClampedArray(W * H * 3).fill(245), mm = 0.5, px = v => Math.round(v / mm);
  const beam = (x0, y0, dark) => { for (let y = y0; y < y0 + px(7.4); y++) for (let x = x0; x < x0 + px(40); x++) { let hole = false;
      for (let k = 0; k < 5; k++) { const cx = x0 + px(4 + 8 * k), cy = y0 + px(3.7); if ((x - cx) ** 2 + (y - cy) ** 2 < px(2.4) ** 2) hole = true; }
      p.set(hole ? (dark ? [34, 35, 38] : [245, 245, 245]) : [70, 72, 78], (y * W + x) * 3); } };
  beam(60, 40); beam(60, 40 + px(7.4));
  let seg, rs = []; try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: mm, split: true }); rs = R.carveBeams(seg, mm).filter(r => r.pix.length > 100); } catch (e) { bad.push('js/lego-recog.js carveBeams threw: ' + e.message); }
  const wide = rs.map(r => Math.min(r.x1 - r.x0 + 1, r.y1 - r.y0 + 1) * mm);
  if (rs.length !== 2 || wide.some(v => v > 9)) bad.push('js/lego-recog.js carveBeams: two touching beams came out as ' + rs.length + ' region(s), ' + wide.map(v => v.toFixed(1)).join(', ') + ' mm wide (each should be one beam, about 7.4 mm)');
  // (and where the holes show deep shadow, not the sheet: dark spots on the beams' axes, holeBlobs)
  p.fill(245); beam(60, 40, true); beam(60, 40 + px(7.4), true);
  try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: mm, split: true }); rs = R.carveBeams(seg, mm).filter(r => r.pix.length > 100); } catch (e) { bad.push('js/lego-recog.js carveBeams threw on dark holes: ' + e.message); rs = []; }
  const wd = rs.map(r => Math.min(r.x1 - r.x0 + 1, r.y1 - r.y0 + 1) * mm);
  if (rs.length !== 2 || wd.some(v => v > 9)) bad.push('js/lego-recog.js carveBeams: two touching beams whose holes show shadow came out as ' + rs.length + ' region(s), ' + wd.map(v => v.toFixed(1)).join(', ') + ' mm wide');
  }
  // TOUCHING PIECES SMALLER THAN A PILE (31 Dec): a red and a blue piece side by side on white, together a hundredth of the photo, are cut
  // at their colour edge once the scale is known (opt.pieces, K.splitPieces), not left as one region
  { const W = 300, H = 200, p = new Uint8ClampedArray(W * H * 3).fill(245);
  for (let y = 90; y < 110; y++) for (let x = 120; x < 180; x++) p.set(x < 150 ? [200, 30, 30] : [30, 60, 200], (y * W + x) * 3);
  let rs = []; try { rs = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: 0.5, split: true, pieces: true }).regions.filter(r => r.pix.length > 100); } catch (e) { bad.push('js/lego-recog.js segment threw on two touching pieces: ' + e.message); }
  if (rs.length !== 2) bad.push('js/lego-recog.js segment: a red and a blue piece touching came out as ' + rs.length + ' region(s), not 2');
  }
  return bad;
}
module.exports = { run, fail: 'only what lies inside the floor the pieces lie on may be a piece', pass: 'the box walls and the blanket are not pieces; cast shadows are not pieces, a tan piece is',
  breaks: [
    { what: 'the floor outline not used', file: 'js/lego-recog.js', edit: t => t.replace("floorHull: true,", "floorHull: false,") },
    { what: 'the outline not filled', file: 'js/lego-recog.js', edit: t => t.replace('m[y * w + x2] = 1; }', 'm[y * w + x2] = x2 === Math.ceil(a) || x2 === Math.floor(b) ? 1 : 0; }') },
    { what: 'beams not carved out of a clump', file: 'js/lego-recog.js', edit: t => t.replace('carve: true,', 'carve: false,') },
    { what: 'holes seen as dark spots not looked for', file: 'js/lego-recog.js', edit: t => t.replace('blobHoles: true,', 'blobHoles: false,') },
    { what: 'touching pieces cut only in a big pile', file: 'js/lego-recog.js', edit: t => t.replace('(opt.pieces ? K.splitPieces : K.splitShare)', 'K.splitShare') },
    { what: 'cast shadows not looked for', file: 'js/lego-recog.js', edit: t => t.replace('tintShadow: true,', 'tintShadow: false,') },
    { what: 'every tinted dark pixel taken as shadow', file: 'js/lego-recog.js', edit: t => t.replace('if (reached(i, d)) out[i] = 1;', 'out[i] = 1;') },
  ] };
