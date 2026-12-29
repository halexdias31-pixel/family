/* @family. — tools/checks/lego-box-safe.js A CARDBOARD BOX IS NOT THE CLEAR BOX (29 Dec, tools/lego-pile.js: a cardboard box on a blanket was
   read as the Really Useful Box, its scale 39% out, and the page uses a box's scale as sure). js/lego-recog.js scaleFromBox refuses walls that
   are not clear (the table inside them is not the table round the photo), and js/lego-check.js uses a box's scale only when the pieces' own
   scale bears it out (boxAgrees). Made-up photos: a clear box on one table is read; the same walls round a cardboard floor on a blanket are not.
   A dim sheet needs the pieces. Planted breaks: the clear-walls test dropped; a dim sheet trusted; a box used with no pieces bearing it out; a box used however far the pieces disagree. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  const bad = []; let R, C;
  try { R = load(read, 'js/lego-recog.js', plant); C = load(read, 'js/lego-check.js', plant); } catch (e) { return ['js/lego-recog.js or js/lego-check.js does not load: ' + e.message]; }
  const K = R.K, W = 300, H = 250, b = [20, 20, 280, 20 + 260 * K.rub9[1] / K.rub9[0]];
  const pic = (inside, outside) => { const p = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const wall = (Math.abs(x - b[0]) < 2 || Math.abs(x - b[2]) < 2) && y >= b[1] && y <= b[3] || (Math.abs(y - b[1]) < 2 || Math.abs(y - b[3]) < 2) && x >= b[0] && x <= b[2];
      const inn = x > b[0] && x < b[2] && y > b[1] && y < b[3]; p.set((wall ? [90, 90, 95] : inn ? inside : outside).concat(255), (y * W + x) * 4); }
    return { w: W, h: H, ch: 4, data: p }; };
  if (!R.scaleFromBox(pic([236, 236, 240], [236, 236, 240]), R.RULERS.rub9)) bad.push('js/lego-recog.js scaleFromBox: a clear box on one table was not read (the test has nothing to hold)');
  if (R.scaleFromBox(pic([170, 130, 90], [70, 72, 78]), R.RULERS.rub9)) bad.push('js/lego-recog.js scaleFromBox: walls round a cardboard floor on a dark blanket were read as the clear box');
  if (C.boxAgrees({ mmPerPx: 0.216 }, { mmPerPx: 0.278 })) bad.push('js/lego-check.js boxAgrees: a box 25% from the pieces\' scale was used (tools/lego-pile.js pile 2)');
  if (C.boxAgrees({ mmPerPx: 0.3 }, null)) bad.push('js/lego-check.js boxAgrees: a box was used with no pieces\' scale to bear it out');
  if (!C.boxAgrees({ mmPerPx: 0.3 }, { mmPerPx: 0.31 })) bad.push('js/lego-check.js boxAgrees: a box the pieces bear out (3%) was refused');
  if (!C.dimSheet({ edges: true, light: 100, mmPerPx: 0.3 })) bad.push('js/lego-check.js dimSheet: a grey table read as the sheet (light 100) was trusted without the pieces');
  if (C.dimSheet({ edges: true, light: 230, mmPerPx: 0.3 }) || C.dimSheet({ rect: [1, 1, 9, 9], mmPerPx: 0.3 })) bad.push('js/lego-check.js dimSheet: white paper (or a box) asked for the pieces as a dim sheet');
  return bad;
}
module.exports = { run, fail: 'a box\'s scale must be refused unless its walls are clear and the pieces bear it out', pass: 'a cardboard box is not the clear box; a box scale only with the pieces agreeing',
  breaks: [
    { what: 'the clear-walls test dropped', file: 'js/lego-recog.js', edit: t => t.replace('if (clear > K.boxClear) return null;', '') },
    { what: 'a box used with no pieces bearing it out', file: 'js/lego-check.js', edit: t => t.replace('return !!(box && pieces && pieces.mmPerPx &&', 'return !!(box && (!pieces || !pieces.mmPerPx) ||') },
    { what: 'a dim sheet trusted without the pieces', file: 'js/lego-check.js', edit: t => t.replace('return !!(r && r.edges && !(r.light >= K.edgeLight));', 'return false;') },
    { what: 'a box used however far the pieces disagree', file: 'js/lego-check.js', edit: t => t.replace('<= K.boxAgree);', '<= Infinity);') },
  ] };
