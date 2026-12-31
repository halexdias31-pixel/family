/* @family. — tools/checks/lego-hole-count.js A BEAM'S HOLES COUNTED, IN ITS REFERENCE AND IN A PHOTO (31 Dec: every beam's reference counted no
   holes, its holes drawn soft and grey; and in the owner photos a beam's holes show dark shadow, rarely the floor). js/lego-recog.js measure
   counts a blurred hole (nearer the surface's colour than the piece's darker quarter) as a hole; js/lego-check.js measures also counts the
   dips along a beam's middle line (js/lego-recog.js beamHoles). Made-up pictures: a grey beam on white with five soft light holes counts
   five; a grey beam on cardboard with five dark holes counts five. Planted breaks: blurred holes read as the piece; the middle line not read. */
'use strict';
const load = (read, f, plant, req) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req || (() => ({})), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R, LC; try { R = load(read, 'js/lego-recog.js', plant); LC = load(read, 'js/lego-check.js', plant, () => R); } catch (e) { return ['js/lego-recog.js or js/lego-check.js does not load: ' + e.message]; }
  if (typeof globalThis !== 'undefined') globalThis.LegoRecog = R;
  const bad = [], W = 400, H = 200, mm = 0.32, X0 = 60, Y0 = 80, BW = 37, HOLES = 5, PITCH = 25, RAD = 8, BL = HOLES * PITCH + 10;
  const beam = (bg, body, hole, soft) => { const p = new Uint8ClampedArray(W * H * 3); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W * H; i++) { const n = soft ? 0 : (rnd() - 0.5) * 10; p.set(bg.map(v => v + n), 3 * i); }
    for (let y = Y0; y < Y0 + BW; y++) for (let x = X0; x < X0 + BL; x++) p.set(body, (y * W + x) * 3);
    for (let k = 0; k < HOLES; k++) { const cx = X0 + 18 + PITCH * k, cy = Y0 + (BW >> 1); for (let y = cy - RAD; y <= cy + RAD; y++) for (let x = cx - RAD; x <= cx + RAD; x++) if (Math.hypot(x - cx, y - cy) <= RAD) p.set(hole, (y * W + x) * 3); }
    return { w: W, h: H, ch: 3, data: p }; };
  // (a reference: white sheet, the holes drawn soft, a light grey a little under the sheet's)
  const ref = beam([255, 255, 255], [150, 152, 150], [228, 228, 228], true), seg = R.segment(ref), big = seg.regions.sort((a, b) => b.pix.length - a.pix.length)[0];
  const hr = big ? R.measure(seg, big, mm).holes : -1;
  if (hr !== HOLES) bad.push('js/lego-recog.js measure: a beam drawn with ' + HOLES + ' soft light holes counted ' + hr);
  // (a photo: cardboard, the holes dark shadow)
  const ph = beam([190, 148, 102], [150, 152, 150], [25, 25, 27], false), ms = LC.measures(ph, mm), m = ms.sort((a, b) => b.area - a.area)[0];
  if (!m || m.holes !== HOLES) bad.push('js/lego-check.js measures: a beam on cardboard with ' + HOLES + ' dark holes counted ' + (m ? m.holes : 'no piece'));
  return bad;
}
module.exports = { run, fail: 'a beam\'s holes must be counted in its reference and in a photo alike', pass: 'five soft light holes on white and five dark holes on cardboard each count five',
  breaks: [
    { what: 'blurred holes read as the piece', file: 'js/lego-recog.js', edit: t => t.replace('var pm = K.holeLight ?', 'var pm = false ?') },
    { what: 'the middle line not read', file: 'js/lego-check.js', edit: t => t.replace('m.holes = Math.max(m.holes, Rr().beamHoles(seg, r, mmPerPx));', '') },
  ] };
