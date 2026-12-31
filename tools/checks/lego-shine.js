/* @family. — tools/checks/lego-shine.js A PIECE'S OWN SHINE IS NO EDGE (owner photos of 42218, 31 Dec: beams came out of the colour cut as
   5-25 mm2 bits between their highlights; hand-marked pieces whole went 34 -> 40 of 54 once rejoined). js/lego-recog.js segment joins
   touching parts of a cut whose mean colours are within K.joinDE, up to a long beam's size. A yellow beam with blotchy shine, a blue piece
   touching it: the beam is one region and the blue piece another. Planted breaks: the join taken away; any two colours joined. */
'use strict';
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, () => ({ K: {} }), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports, mm = R.K.mmPerPx, px = v => Math.round(v / mm), w = px(160), h = px(96), d = new Uint8ClampedArray(w * h * 4), full = 255;
  const beam = [px(16), px(32), px(88), px(8)], blue = [px(16), px(40), px(40), px(16)]; /* an 11-long beam, 88 x 8 mm; a 2 x 4 brick */
  const inside = (b, x, y) => x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = [188, 158, 118];
    if (inside(beam, x, y)) { const v = ((((x >> 2) * 7919 + (y >> 2) * 104729) % 13) - 6) * 7; c = [200 + v, 195 + v, 35 + v / 2]; } /* shine in blotches */
    else if (inside(blue, x, y)) c = [30, 60, 190];
    d.set([c[0], c[1], c[2], full], (y * w + x) * 4); }
  const seg = R.segment({ w, h, ch: 4, data: d }, { mmPerPx: mm, split: true, pieces: true }), big = seg.regions.filter(r => r.pix.length > beam[3] * beam[3]);
  const isIn = b => r => r.pix.filter(p => inside(b, p % w, (p - p % w) / w)).length > r.pix.length / 2;
  const bad = [], beams = big.filter(isIn(beam)), blues = big.filter(isIn(blue));
  if (beams.length !== 1) bad.push('js/lego-recog.js segment: a shiny beam came out as ' + beams.length + ' pieces, not one (' + big.map(r => r.pix.length).join(' ') + ' px)');
  if (blues.length !== 1 || big.length !== 2) bad.push('js/lego-recog.js segment: the blue piece touching the beam is not a piece of its own (' + big.length + ' pieces)');
  return bad;
}
module.exports = { run, fail: 'a piece\'s shine must not cut it, and a piece of another colour must stay apart', pass: 'a shiny beam is one piece, the blue piece touching it another',
  breaks: [
    { what: 'the join taken away', file: 'js/lego-recog.js', edit: t => t.replace('if (K.joinDE && opt.pieces) {', 'if (false) {') },
    { what: 'any two colours joined', file: 'js/lego-recog.js', edit: t => t.replace(' < K.joinDE && sz[a2]', ' < Infinity && sz[a2]') },
  ] };
