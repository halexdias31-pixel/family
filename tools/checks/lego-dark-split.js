/* @family. — tools/checks/lego-dark-split.js A DARK PIECE'S EDGES ARE SOFTER (owner photos of 42218, 1 Jan: black tyres among black and
   dark grey pieces read as one region; asked a smaller colour step where the light is low, the pile read 44.8 -> 52.6%, non-LEGO photos
   15.5 -> 14.7%, live page). js/lego-recog.js segment asks a step shrinking with the lightness under K.splitDarkL. A black brick and a dark
   grey one side by side along a long edge: two pieces. Planted break: one step for all. */
'use strict';
const path = require('path');
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, p => require(path.join(__dirname, '..', '..', 'js', p)), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports, mm = R.K.mmPerPx, px = v => Math.round(v / mm), w = px(100), h = px(70), full = 255;
  const paint = (c1, c2) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, inY = y >= px(20) && y < px(52);
      const c = inY && x >= px(20) && x < px(36) ? c1 : inY && x >= px(36) && x < px(52) ? c2 : [188, 158, 118]; d.set([c[0], c[1], c[2], full], i); } return { w, h, ch: 4, data: d }; };
  const least = px(8) * px(8), count = img => R.segment(img, { mmPerPx: mm, split: true, pieces: true }).regions.filter(r => r.pix.length >= least).length;
  const dark = count(paint([24, 24, 24], [52, 53, 58]));
  return dark === 2 ? [] : ['a black brick beside a dark grey one along a long edge read as ' + dark + ' pieces, not 2'];
}
module.exports = { run, fail: 'two dark pieces side by side must be parted at their soft edge', pass: 'a black and a dark grey brick side by side read as two',
  breaks: [{ what: 'one step for all', file: 'js/lego-recog.js', edit: t => t.replace('(!(opt.pieces || opt.dark) ? 1 : Math.max(K.splitDarkFloor, Math.min(1, L[p] / K.splitDarkL)))', '1') }] };
