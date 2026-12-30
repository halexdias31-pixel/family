/* @family. — tools/checks/lego-cast.js A CAST SHADOW IS NOT A PIECE, A TAN PIECE IS (owner photo, 30 Dec; tools/lego-pile.js --side: in a low side
   light the shadows are as dark as the black pieces, and joined them into clumps). js/lego-recog.js segment takes as shadow only the dark
   pixels with the surface's tint that lie on a piece's side away from the light (castShadows), and does not grow a piece's ring back over them.
   Made-up photo: speckled cardboard, two black beams whose long shadows fall to the right, the first shadow reaching the second beam, and a
   darker-tan piece alone (the surface's tint, but nothing casts it). Planted breaks: cast shadows not looked for; every tinted dark pixel taken. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const bad = [], W = 360, H = 240, p = new Uint8ClampedArray(W * H * 3), lin = c => (c / 255) ** 2.2, srgb = v => 255 * v ** (1 / 2.2);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, floorAt = () => { const k = 0.9 + 0.2 * rnd(); return [196 * k, 152 * k, 104 * k]; };
  for (let i = 0; i < W * H; i++) p.set(floorAt(), i * 3);
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(f(p.subarray((y * W + x) * 3, (y * W + x) * 3 + 3)), (y * W + x) * 3); };
  const shade = c => [...c].map(v => srgb(lin(v) * 0.12)), black = () => [28, 28, 30];
  box(100, 70, 160, 90, shade); box(80, 70, 100, 170, black);   // a beam and its shadow, which reaches the next beam
  box(160, 60, 180, 180, black); box(180, 60, 230, 80, shade);   // the next beam and its own shadow
  box(260, 170, 300, 195, c => [...c].map(v => srgb(lin(v) * 0.35)));   // a darker-tan piece, lying alone
  let seg; try { seg = R.segment({ w: W, h: H, ch: 3, data: p }, { mmPerPx: 0.4, split: true }); } catch (e) { return ['js/lego-recog.js segment threw: ' + e.message]; }
  const at = (x, y) => seg.label[y * W + x];
  if (at(90, 120) < 0 || at(170, 120) < 0) bad.push('js/lego-recog.js segment: a black beam was not found');
  else if (at(90, 120) === at(170, 120)) bad.push('js/lego-recog.js segment: the two black beams are one region (joined by the shadow between them)');
  if (at(130, 80) >= 0) bad.push('js/lego-recog.js segment: the cast shadow is counted as a piece');
  if (at(280, 182) < 0) bad.push('js/lego-recog.js segment: the tan piece lying alone was taken for a shadow');
  return bad;
}
module.exports = { run, fail: 'cast shadows must not join pieces, and a piece the surface\'s tint must stay a piece', pass: 'cast shadows are not pieces; a tan piece is',
  breaks: [
    { what: 'cast shadows not looked for', file: 'js/lego-recog.js', edit: t => t.replace('tintShadow: true,', 'tintShadow: false,') },
    { what: 'every tinted dark pixel taken as shadow', file: 'js/lego-recog.js', edit: t => t.replace('if (reached(i, d)) out[i] = 1;', 'out[i] = 1;') },
  ] };
