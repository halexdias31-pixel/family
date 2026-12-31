/* @family. — tools/checks/lego-no-crash.js NO PHOTO STOPS THE LEGO CHECK (31 Dec: a region with no box crashed a test run's measure). Odd
   pictures (one pixel, a line, all black, all white, noise, stripes, one blob) at a fine, usual and coarse scale go through js/lego-check.js
   measures and js/lego-recog.js scaleFromHoles and scaleFromPieces without throwing, and in the page each photo's reading ends in a catch
   that says it could not be read and goes on to the next. Planted breaks: a throw on a tiny picture; the catch taken away. */
'use strict';
const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'];
function load(read, plant) {
  const mods = {}, req = n => mods[n.replace('./', 'js/')];
  SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); mods[f] = m.exports; });
  return mods;
}
const CATCH = ".catch(() => { st.said.push({ w: 'lego-no-box', vars: { n } }); return work(f); }); };";
function run(read, tracked, plant) {
  let M; try { M = load(read, plant); } catch (e) { return ['the LEGO modules do not load: ' + e.message]; }
  const LC = M['js/lego-check.js'], R = M['js/lego-recog.js'], bad = [];
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, full = 255, half = 128;
  const mk = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const c = f(i % w, (i / w) | 0); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = full; } return { w, h, ch: 4, data: d }; };
  const imgs = { 'one pixel': mk(1, 1, () => [0, 0, 0]), 'a line': mk(full, 1, x => [x, 0, 0]), black: mk(half, half, () => [0, 0, 0]), white: mk(half, half, () => [full, full, full]),
    noise: mk(half, half, () => [rnd() * full, rnd() * full, rnd() * full]), stripes: mk(half, half, x => (x >> 2) & 1 ? [full, full, 0] : [0, 0, 0]),
    'one blob': mk(half, half, (x, y) => Math.hypot(x - half / 2, y - half / 2) < half / 4 ? [0, 0, full] : [half, half, half]) };
  const ref = R.K.mmPerPx, scales = [ref / 10, ref, ref * 10];
  for (const k in imgs) for (const m of scales) { try { LC.measures(imgs[k], m); R.scaleFromHoles(imgs[k]); R.scaleFromPieces(imgs[k], [], { seen: {} }); } catch (e) { bad.push('a photo of ' + k + ' at ' + m + ' mm a pixel stopped the check: ' + e.message); } }
  const page = plant && plant.file === 'js/lego-check.js' ? plant.edit(read('js/lego-check.js')) : read('js/lego-check.js');
  if (page.indexOf(CATCH) < 0) bad.push('js/lego-check.js: a photo\'s reading no longer ends in a catch that goes on to the next photo');
  return bad;
}
module.exports = { run, fail: 'no photo may stop the LEGO check', pass: 'odd pictures at any scale are read without a throw, and each photo ends in a catch',
  breaks: [
    { what: 'a throw on a tiny picture', file: 'js/lego-check.js', edit: t => t.replace('  function measures(img, mmPerPx, rect, within) {', '  function measures(img, mmPerPx, rect, within) { if (img.w < 2) throw new Error("tiny");') },
    { what: 'the catch taken away', file: 'js/lego-check.js', edit: t => t.replace(CATCH, '; };') },
  ] };
