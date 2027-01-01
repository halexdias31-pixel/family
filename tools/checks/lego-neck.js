/* @family. — tools/checks/lego-neck.js TOUCHING PIECES PARTED AT THEIR NECK (owner photos of 42218, 1 Jan: touching same-colour pieces
   came out as one region; parted at the narrowest joint, the pile read 43.1 -> 44.8%, six non-LEGO photos 15.5% unchanged, live page).
   js/lego-check.js measures wears a region's outline (its holes filled) from its edge until it falls apart, and grows each core back.
   Two red 2 x 4 bricks touching at a corner-wide joint: two pieces; one brick with its holes: one. Planted break: the neck split off. */
'use strict';
const path = require('path');
function run(read, tracked, plant) {
  let t = read('js/lego-check.js'); if (plant && plant.file === 'js/lego-check.js') t = plant.edit(t);
  const m = { exports: {} }, req = p => require(path.join(__dirname, '..', '..', 'js', p)); try { new Function('module', 'require', 'exports', t)(m, req, m.exports); } catch (e) { return ['js/lego-check.js does not load: ' + e.message]; }
  const LC = m.exports, mm = LC.K.guessMm, px = v => Math.round(v / mm), w = px(120), h = px(80), full = 255;
  const paint = boxes => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = boxes.some(b => x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3]) ? [200, 30, 30] : [188, 158, 118]; d.set([c[0], c[1], c[2], full], i); } return { w, h, ch: 4, data: d }; };
  /* two 16 x 32 mm bricks side by side, joined by a 4 mm neck */
  const two = LC.measures(paint([[px(20), px(20), px(16), px(32)], [px(44), px(20), px(16), px(32)], [px(36), px(34), px(8), px(4)]]), mm).length;
  const one = LC.measures(paint([[px(20), px(20), px(16), px(32)]]), mm).length;
  const out = []; if (two !== 2) out.push('two bricks joined by a narrow neck read as ' + two + ' pieces, not 2'); if (one !== 1) out.push('one brick read as ' + one + ' pieces, not 1');
  return out;
}
module.exports = { run, fail: 'touching pieces must be parted at their neck, a lone piece kept whole', pass: 'two bricks joined by a neck read as two, one brick as one',
  breaks: [{ what: 'the neck split off', file: 'js/lego-check.js', edit: t => t.replace('neckOn: 1,', 'neckOn: 0,') }] };
