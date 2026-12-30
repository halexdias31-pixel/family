/* @family. — tools/checks/lego-pieces.js A PIECE IS PIECE-SIZED, AND A SET IS A SET (owner photo, 30 Dec: 386 of 433 regions were crumbs, and
   the pieces were matched to Rebrickable's catch-all "DATABASE-2001 Unused Parts"). js/lego-check.js measures keeps only regions of at least
   K.pieceMm2 at the photo's scale, and evaluate never picks a K.notSets inventory. Planted breaks: crumbs kept; the catch-all picked. */
'use strict';
const load = (read, f, plant, req) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); return m.exports; };
function run(read, tracked, plant) {
  const bad = []; let R, LC;
  try { R = load(read, 'js/lego-recog.js', plant, () => ({})); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
    try { LC = load(read, 'js/lego-check.js', plant, p => /lego-recog/.test(p) ? R : {}); } catch (e) { return ['js/lego-check.js does not load: ' + e.message]; }
  // a white photo with one 20 x 40 mm block and one 2 x 2 mm crumb, at 0.5 mm a pixel
  const W = 200, H = 150, p = new Uint8ClampedArray(W * H * 3).fill(240), box = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set([200, 30, 30], (y * W + x) * 3); };
  box(40, 40, 80, 40); box(160, 110, 4, 4); box(150, 30, 9, 9);
  let ms = []; try { ms = LC.measures({ w: W, h: H, ch: 3, data: p }, 0.5); } catch (e) { bad.push('js/lego-check.js measures threw: ' + e.message); }
  if (ms.length !== 1) bad.push('js/lego-check.js measures: a block and two crumbs under K.pieceMm2 gave ' + ms.length + ' pieces, not 1');
  const kept = LC.realSets([{ set: 'DATABASE-2001' }, { set: '42212-1' }]).map(r => r.set);
  if (kept.join() !== '42212-1') bad.push('js/lego-check.js realSets: kept ' + JSON.stringify(kept) + ', not only the real set 42212-1');
  return bad;
}
module.exports = { run, fail: 'crumbs must not count as pieces, and a catch-all inventory must not be the set', pass: 'pieces are piece-sized; the set guess is a real set',
  breaks: [
    { what: 'crumbs kept as pieces', file: 'js/lego-check.js', edit: t => t.replace('&& r.pix.length >= least', '') },
    { what: 'the catch-all inventory picked', file: 'js/lego-check.js', edit: t => t.replace('return ranked.filter(function (r) { return !K.notSets.test(r.set); });', 'return ranked;') },
  ] };
