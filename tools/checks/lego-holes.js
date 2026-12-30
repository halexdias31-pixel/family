/* @family. — tools/checks/lego-holes.js A BEAM'S HOLES AS ITS OWN RULER (owner, 29 Dec: the scale from the pieces themselves, no sheet or box).
   js/lego-recog.js scaleFromHoles takes 8 mm over the spacing of round holes in a straight, even row inside a piece, and js/lego-check.js uses
   it when there is no ruler. Made-up photos: four dark beams with holes one stud apart give their scale; the same dots printed on the plain
   surface (a patterned sheet, a grid's crossings) give none. Beams whose holes show the surface (30 Dec) give it too.
   Planted breaks: dots on the surface taken as holes; a single beam enough; see-through holes not looked for; one hole counted twice. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const bad = [], W = 600, H = 450, G = 40, rad = G * R.K.holeWide / 2, STUD = R.K.stud;
  const pic = (kind, beams) => { const p = new Uint8ClampedArray(W * H * 3).fill(240), put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) p.set(c, (y * W + x) * 3); };
    beams.forEach(([x0, y0, n]) => { if (kind === 'beam' || kind === 'see') for (let y = y0; y < y0 + G; y++) for (let x = x0; x < x0 + n * G; x++) put(x, y, [30, 30, 35]);
      for (let k = 0; k < n; k++) { const cx = x0 + G * (k + 0.5), cy = y0 + G / 2; for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rad) put(x, y, kind === 'beam' ? [150, 120, 90] : kind === 'see' ? [240, 240, 240] : [150, 150, 155]); } });
    return { w: W, h: H, ch: 3, data: p }; };
  const four = [[40, 40, 7], [40, 140, 8], [40, 240, 9], [40, 340, 7]], want = STUD / G;
  const b = R.scaleFromHoles(pic('beam', four));
  if (!b || Math.abs(Math.log(b.mmPerPx / want)) > R.K.holeAgree) bad.push('js/lego-recog.js scaleFromHoles: four beams with holes one stud (' + G + ' px) apart did not give ' + want + ' mm/px (got ' + (b ? b.mmPerPx.toFixed(3) : 'none') + ')');
  if (R.scaleFromHoles(pic('dots', four))) bad.push('js/lego-recog.js scaleFromHoles: dots printed on the plain surface were taken as a beam\'s holes');
  // (holes seen through: the surface shows in them, as a black beam on cardboard in the owner photos, 30 Dec)
  const s = R.scaleFromHoles(pic('see', four));
  if (!s || Math.abs(Math.log(s.mmPerPx / want)) > R.K.holeAgree) bad.push('js/lego-recog.js scaleFromHoles: four beams whose holes show the surface did not give ' + want + ' mm/px (got ' + (s ? s.mmPerPx.toFixed(3) : 'none') + ')');
  if (R.scaleFromHoles(pic('see', four.slice(0, 2)))) bad.push('js/lego-recog.js scaleFromHoles: two beams whose holes show the surface gave the scale (a hole counted twice)');
  if (R.scaleFromHoles(pic('beam', four.slice(0, 1)))) bad.push('js/lego-recog.js scaleFromHoles: one beam alone gave the scale (K.holeVotes beams must agree)');
  return bad;
}
module.exports = { run, fail: 'a scale from holes must come only from holes inside pieces, several beams agreeing', pass: 'beams\' holes give their scale; dots on the surface do not',
  breaks: [
    { what: 'dots on the surface taken as holes', file: 'js/lego-recog.js', edit: t => t.replace('if (!ring || on > K.holeIn * ring) return;', '') },
    { what: 'a single beam enough', file: 'js/lego-recog.js', edit: t => t.replace('if (votes.length < K.holeVotes) return null;', '').replace('if (near.length < K.holeVotes ||', 'if (') },
    { what: 'holes that show the surface not looked for', file: 'js/lego-recog.js', edit: t => t.replace('seg.onSurface ? seeThrough(seg) : [], enclosed(seg)', '') },
    { what: 'a hole found both ways counted twice', file: 'js/lego-recog.js', edit: t => t.replace('if (c.some(function (o) {', 'if (false && c.some(function (o) {') },
  ] };
