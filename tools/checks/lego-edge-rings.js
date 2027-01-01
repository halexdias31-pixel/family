/* @family. — tools/checks/lego-edge-rings.js THE CUT'S EDGES GIVEN BACK IN TIME (owner photo of a hand holding a pulley, 31 Dec: the
   scale from holes took 200 s). js/lego-recog.js segment gives a cut region's edge pixels back to the parts they touch ring by ring; each
   ring asks only the edge pixels next to the last ones given, so a long rough strip off one flat piece costs about its size, not its size
   times its length. Counted as the cut's lookups (js/lego-recog.js pixelParts.lookups, its part-by-pixel store) against the picture's pixels. Planted break: every edge pixel left
   asked again each ring. */
'use strict';
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, () => ({ K: {} }), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports, full = 255, w = 600, h = 200, d = new Uint8ClampedArray(w * h * 4); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // a flat red piece on cardboard, and off it a long strip of noise (every pixel an edge)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; let c = [190, 160, 120];
    if (x > w / 30 && x < w / 6 && y > h * 0.3 && y < h * 0.7) c = [200, 30, 30]; else if (x >= w / 6 && x < w - 20 && y > h * 0.45 && y < h * 0.55) c = [rnd() * full, rnd() * full, rnd() * full];
    d.set([c[0], c[1], c[2], full], i); }
  if (!R.pixelParts) return ['js/lego-recog.js gives no pixelParts (the cut\'s part-by-pixel store) to count'];
  R.pixelParts.lookups = 0; R.segment({ w, h, ch: 4, data: d }, { mmPerPx: R.K.mmPerPx, split: true, pieces: true }); const gets = R.pixelParts.lookups;
  return gets > 2 * w * h ? ['js/lego-recog.js segment: giving a rough strip\'s edges back took ' + gets + ' lookups for ' + (w * h) + ' pixels (each ring must ask only the edge pixels next to the last given)'] : [];
}
module.exports = { run, fail: 'a cut\'s edge pixels must be given back in time near their number', pass: 'a long rough strip\'s edges are given back in about its size',
  breaks: [{ what: 'every edge pixel asked again each ring', file: 'js/lego-recog.js', edit: t => t.replace('if (part.get(p) !== -1) return; var got', 'var got').replace('give.forEach(function (g) { nb(g[0]).forEach(function (q) { if (q >= 0 && part.get(q) === -1) nx.add(q); }); }); ring = []; nx.forEach(function (q) { ring.push(q); }); }', 'ring = ring.filter(function (p) { return part.get(p) === -1; }); }') }] };
