/* @family. — tools/checks/lego-floor.js ONLY WHAT LIES ON THE FLOOR IS A PIECE (owner photo, 30 Dec: pieces in an open cardboard box on a blanket;
   the box walls, the blanket and every dark piece joined into one region, so the set guess had nothing piece-shaped to go on).
   js/lego-recog.js segment, once it has found the floor the pieces lie on, looks only inside the floor's outline (hullMask, K.floorHull).
   Made-up photo: a checked blanket round a brown box floor with four pieces, and a dark wall strip beside the floor that a black piece touches.
   Planted breaks: the outline not used; the outline not filled (only its corners). */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const bad = [], W = 400, H = 300, p = new Uint8ClampedArray(W * H * 3), box = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(c, (y * W + x) * 3); };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = 60 + 150 * rnd(); p.set([v, v * 0.97, v * 1.05], (y * W + x) * 3); }   // the blanket, a speckle of greys
  box(60, 50, 340, 250, [176, 140, 100]);                       // the box floor
  box(40, 50, 60, 250, [40, 36, 34]);                           // a wall in shade beside it
  box(60, 120, 90, 135, [25, 25, 28]);                          // a black piece against the wall
  box(150, 80, 190, 100, [200, 30, 30]); box(220, 160, 236, 200, [30, 60, 200]); box(270, 90, 300, 105, [240, 200, 20]); box(120, 200, 160, 212, [40, 150, 60]);
  let seg; try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: 0.5, split: true }); } catch (e) { return ['js/lego-recog.js segment threw: ' + e.message]; }
  if (!seg.floorBox) bad.push('js/lego-recog.js segment: the box floor on the blanket was not found');
  const out = seg.regions.filter(r => r.x0 < 55 || r.x1 > 345 || r.y0 < 45 || r.y1 > 255);
  if (out.length) bad.push('js/lego-recog.js segment: ' + out.length + ' region(s) reach off the box floor (the wall or blanket taken as pieces): ' + JSON.stringify(out.slice(0, 3).map(r => [r.x0, r.y0, r.x1, r.y1])));
  const n = seg.regions.filter(r => r.pix.length >= 100).length;
  if (n !== 5) bad.push('js/lego-recog.js segment: ' + n + ' piece-sized regions on the floor, not the 5 pieces');
  try { const m = R.hullMask([0, 9, 90, 99], 10, 10); if (m.reduce((a, b) => a + b, 0) !== 100) bad.push('js/lego-recog.js hullMask: a 10 x 10 square from its corners fills ' + m.reduce((a, b) => a + b, 0) + ' px, not 100'); } catch (e) { bad.push('js/lego-recog.js hullMask threw: ' + e.message); }
  return bad;
}
module.exports = { run, fail: 'only what lies inside the floor the pieces lie on may be a piece', pass: 'the box walls and the blanket are not pieces',
  breaks: [
    { what: 'the floor outline not used', file: 'js/lego-recog.js', edit: t => t.replace("floorHull: true,", "floorHull: false,") },
    { what: 'the outline not filled', file: 'js/lego-recog.js', edit: t => t.replace('m[y * w + x2] = 1; }', 'm[y * w + x2] = x2 === Math.ceil(a) || x2 === Math.floor(b) ? 1 : 0; }') },
  ] };
