/* @family. — tools/checks/lego-scale.js THE LEGO CHECK NEEDS NO BOX OR SHEET IN THE PHOTO (owner, 26 Dec: "any surface", e.g. the cardboard
   box the set came in). With no ruler, js/lego-recog.js scaleFromPieces works the millimetres a pixel out from the pieces themselves: LEGO
   parts come in known sizes, and their studs tell a 1 x 2 from a 2 x 4 twice the size. Made-up photos, drawn here: references of four parts
   (1 x 1, 1 x 2, 2 x 2, 2 x 4, studs and all) measured at 0.32 mm a pixel on white; then a pile of only the small ones on cardboard, at 0.2 mm a
   pixel, must come out within 5% (not twice as far, as the big parts would have it); and a result with no ruler is never sure until gates
   measured with none say so (js/lego-check.js sure, T.pieces). Planted breaks: the scale left out of the sizes; the studs (shape) left out;
   sure with no ruler; no scale tried with no box (the page); specks scored as pieces. */
'use strict';
const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'];
function mods(read, plant) {
  const m_ = {}, req = n => m_[n.replace('./', 'js/')];
  SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); m_[f] = m.exports; });
  return m_;
}
const PARTS = { '3005': [1, 1], '3004': [2, 1], '3003': [2, 2], '3001': [4, 2] }, PITCH = 8, GAP = 0.2, STUD = 2.4;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h >>> 8) / 16777216; };
// a photo: pieces [part, x mm, y mm] drawn at mm a pixel, red with lighter studs, on white or on cardboard (a brown with a little fibre)
// (card 'print': a white bedsheet with blue blobs in a check, as tools/lego-surfaces.json bedsheet)
function photo(pieces, mm, card) {
  const W = Math.round(160 / mm), H = Math.round(110 / mm), d = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x * mm, Y = y * mm, k = card ? 0.95 + 0.1 * hash(x >> 1, y >> 1) : 1;
    let c = card === 'print' ? ((Math.floor(X / 7) + Math.floor(Y / 7)) % 2 === 0 && hash(Math.floor(X / 3), Math.floor(Y / 3)) > 0.5 ? [92, 128, 196] : [238, 236, 230]) : card ? [176 * k, 138 * k, 92 * k] : [250, 250, 250];
    pieces.forEach(([p, px, py]) => { const [a, b] = PARTS[p], u = X - px, v = Y - py; if (u < 0 || v < 0 || u > a * PITCH - GAP || v > b * PITCH - GAP) return;
      const su = u % PITCH - PITCH / 2, sv = v % PITCH - PITCH / 2; c = su * su + sv * sv < STUD * STUD ? [235, 90, 80] : [190, 30, 30]; });
    d.set(c.map(q => Math.max(0, Math.min(255, Math.round(q)))), (y * W + x) * 3); }
  return { w: W, h: H, data: d, ch: 3 };
}
// the recogniser's runs are the same whenever js/lego-recog.js is not the planted file: worked out once (the check stays quick)
const MEMO = {};
function run(read, tracked, plant) {
  const bad = []; let M; try { M = mods(read, plant && plant.file ? plant : null); } catch (e) { return ['js/lego-*.js: do not load: ' + e.message]; }
  const R = M['js/lego-recog.js'], LC = M['js/lego-check.js'];
  if (!R.scaleFromPieces) return ['js/lego-recog.js: no scaleFromPieces (no scale without a box or sheet)'];
  const same = !plant || plant.file !== 'js/lego-recog.js', once = (k, f) => same ? (k in MEMO ? MEMO[k] : (MEMO[k] = f())) : f();
  // the references, as tools/lego-refs.js makes them: each part alone on white at 0.32 mm a pixel, measured
  const refs = once('refs', () => { const L = []; Object.keys(PARTS).forEach(p => [0, 1].forEach(t => { const img = photo([[p, 50 + t * 3, 40 + t * 2]], 0.32, false), seg = R.segment(img, { mmPerPx: 0.32 });
    seg.regions.forEach(r => L.push(Object.assign({ part: p }, R.measure(seg, r, 0.32)))); })); return L; });
  // a pile of only 1 x 1s and 1 x 2s on cardboard at 0.2 mm a pixel: a 2 x 2 and 2 x 4 at twice the scale would fit their outlines, not their studs
  const pile = [['3004', 10, 10], ['3004', 60, 15], ['3005', 110, 12], ['3005', 20, 70], ['3004', 90, 75]];
  let sc = null; try { sc = once('sc', () => R.scaleFromPieces(photo(pile, 0.2, true), refs)); } catch (e) { bad.push('js/lego-recog.js scaleFromPieces: throws: ' + e.message); }
  if (!sc || Math.abs(sc.mmPerPx / 0.2 - 1) > 0.05) bad.push('js/lego-recog.js scaleFromPieces: a pile at 0.2 mm a pixel on cardboard read as ' + (sc ? sc.mmPerPx.toFixed(3) : 'no scale'));
  // and a big one: the same at 0.45 mm a pixel
  let sc2 = null; try { sc2 = once('sc2', () => R.scaleFromPieces(photo(pile.concat([['3001', 60, 50]]), 0.45, true), refs)); } catch (e) { /* reported below */ }
  if (!sc2 || Math.abs(sc2.mmPerPx / 0.45 - 1) > 0.05) bad.push('js/lego-recog.js scaleFromPieces: a pile at 0.45 mm a pixel read as ' + (sc2 ? sc2.mmPerPx.toFixed(3) : 'no scale'));
  // SPECKS (owner photos of 42218, 30 Dec: thousands of specks made piece-sized at a far coarser scale outvoted the pieces): the 0.2 mm pile
  // with dark specks a pixel or two across strewn over the cardboard still reads within 5%
  let sc3 = null; try { sc3 = once('sc3', () => { const im = photo(pile, 0.2, true); for (let k = 0; k < 400; k++) { const x = Math.floor(hash(k, 1) * (im.w - 8)), y = Math.floor(hash(k, 2) * (im.h - 8)); for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) im.data.set([40, 30, 25], ((y + dy) * im.w + x + dx) * 3); } return R.scaleFromPieces(im, refs); }); } catch (e) { bad.push("js/lego-recog.js scaleFromPieces: throws on specks: " + e.message); }
  if (!sc3 || Math.abs(sc3.mmPerPx / 0.2 - 1) > 0.05) bad.push('js/lego-recog.js scaleFromPieces: the 0.2 mm pile strewn with specks read as ' + (sc3 ? sc3.mmPerPx.toFixed(3) : 'no scale'));
  // a lone piece never sets the scale
  if (once('lone', () => R.scaleFromPieces(photo([['3004', 50, 50]], 0.2, true), refs))) bad.push('js/lego-recog.js scaleFromPieces: one lone piece set the scale (measured: 17-48% out)');
  const T = { agree: 0.9, margin: 0.1 }, st = { agree: [1], margin: 1, typed: true, weights: [] };
  if (!LC.sure(st, T)) bad.push('js/lego-check.js sure: not sure with a ruler (the case is wrong)');
  if (LC.sure(Object.assign({ noRuler: true }, st), T)) bad.push('js/lego-check.js sure: sure with no box or sheet whose scale did not pass its measured gate');
  if (!LC.sure(Object.assign({ noRuler: true, scaleSure: true }, st), T)) bad.push('js/lego-check.js sure: never sure with no ruler even where every scale passed its gate');
  // A BUSY PATTERN (a bedsheet's print): the scale from its pieces is used only if right, else refused with a reason; never a wrong scale
  [0.45].forEach(mm => { let sp = null; try { sp = once('print' + mm, () => R.scaleFromPieces(photo(pile.concat([['3001', 60, 50]]), mm, 'print'), refs)); } catch (e) { /* below */ }
    const u = sp ? LC.scaleUse(sp, {}, null, null, true) : { said: 'lego-no-box' };
    if (u.sc && Math.abs(u.sc.mmPerPx / mm - 1) > LC.K.scaleRight) bad.push('js/lego-check.js scaleUse: a pile on a printed bedsheet at ' + mm + ' mm a pixel used a wrong scale (' + u.sc.mmPerPx.toFixed(3) + ')'); });
  // WHICH SCALE (scaleUse): a flat scale from the pieces is refused with a reason, never guessed; a leftover photo borrows only on the same surface
  const G = { pieces: { set: 2, library: 1.5 } }, pc = (sharp, textured) => ({ mmPerPx: 0.3, from: 'pieces', sharp, textured });
  const use = (...a) => { try { return LC.scaleUse(...a) || {}; } catch (e) { return { said: 'throws ' + e.message }; } };
  if (!use({ mmPerPx: 0.3 }, null, null, G, false).sc) bad.push('js/lego-check.js scaleUse: a ruler\'s scale was not used');
  if (!(use(pc(2.5, false), {}, null, G, true).sc || {}).sure) bad.push('js/lego-check.js scaleUse: a scale as sharp as its gate was not used (or not marked sure)');
  if (use(pc(1.8, true), {}, null, G, true).why !== 'busy') bad.push('js/lego-check.js scaleUse: a flat scale on a textured surface, set typed, did not ask for a plainer surface');
  if (use(pc(1.4, false), {}, null, G, false).why !== 'type-set') bad.push('js/lego-check.js scaleUse: a flat scale with no set typed did not ask for the set number');
  if (use(pc(9, true), {}, null, { pieces: { set: 2, library: null } }, false).why !== 'type-set') bad.push('js/lego-check.js scaleUse: a case with no measured gate was used');
  const seen = { w: 800, h: 600, surface: [60, 5, 20], of: 1 }, prev = { sc: { mmPerPx: 0.27, sure: true }, seen: { w: 800, h: 600, surface: [61, 5, 21], of: 9 } };
  const b = use(null, seen, prev, G, true);
  if (!b.sc || b.sc.mmPerPx !== 0.27 || b.sc.from !== 'borrowed' || !b.sc.sure) bad.push('js/lego-check.js scaleUse: a leftover photo on the same surface did not borrow the batch\'s scale');
  if (use(null, Object.assign({}, seen, { surface: [90, 0, 0] }), prev, G, true).sc) bad.push('js/lego-check.js scaleUse: a leftover photo on another surface borrowed a scale');
  if (use(null, Object.assign({}, seen, { w: 1200 }), prev, G, true).sc) bad.push('js/lego-check.js scaleUse: a leftover photo of another size borrowed a scale');
  if (use(null, seen, null, G, true).why !== 'few') bad.push('js/lego-check.js scaleUse: too few pieces and nothing to borrow did not say so');
  // the gates as committed: measured (a number) for both modes
  if (typeof LC.K.piecesSet !== 'number' || typeof LC.K.piecesLibrary !== 'number') bad.push('js/lego-check.js K.pieces: the measured gates are missing (tools/lego-scale-gate.js)');
  // the page: a photo with no box or sheet is tried for its scale from the pieces before "no box" is said
  // the card's photo by photo (photoScale): a leftover photo after a photo of its own borrows; a borrowed scale is never lent on
  const cs = { prev: null }, P1 = pc(4, false), see = { w: 800, h: 600, surface: [60, 5, 20], of: 9 };
  let a1 = {}, a2 = {}; try { a1 = LC.photoScale(cs, { sc: P1, seen: see, typed: true }, G) || {}; a2 = LC.photoScale(cs, { sc: null, seen: Object.assign({}, see, { of: 2 }), typed: true }, G) || {}; } catch (e) { bad.push('js/lego-check.js photoScale: throws: ' + e.message); }
  if (!a1.sc || !a2.sc || a2.sc.mmPerPx !== 0.3) bad.push('js/lego-check.js photoScale: a leftover photo after a scaled one on the same surface did not borrow its scale');
  if (cs.prev && cs.prev.sc && cs.prev.sc.from === 'borrowed') bad.push('js/lego-check.js photoScale: a borrowed scale became the batch\'s own');
  return bad;
}
module.exports = { run,
  breaks: [
    { what: 'specks scored as pieces', file: 'js/lego-recog.js', edit: t => t.replace('scaleFrag: true,', 'scaleFrag: false,') },
    { what: 'the scale left out of the sizes', file: 'js/lego-recog.js', edit: t => t.replace('ml = Math.log(m.len) + ls, mw = Math.log(m.wid) + ls', 'ml = Math.log(m.len), mw = Math.log(m.wid)') },
    { what: 'the studs (shape) left out', file: 'js/lego-recog.js', edit: t => t.replace('d += W.pic * P[j]; if (d < best)', 'if (d < best)') },
    { what: 'a lone piece sets the scale', file: 'js/lego-recog.js', edit: t => t.replace('return best.n >= K.scaleMin ?', 'return best.n >= 1 ?').replace('if (ms.length < K.scaleMin) return null;', '').replace('cnt >= K.scaleMin ?', 'cnt >= 1 ?') },
            { what: 'sure with a scale that did not pass its gate', file: 'js/lego-check.js', edit: t => t.replace('(st.noRuler && !st.scaleSure)', '(st.noRuler && false)') },
    { what: 'a flat scale used (the gate ignored)', file: 'js/lego-check.js', edit: t => t.replace('if (g != null && sc.sharp >= g)', 'if (true)') },
    { what: 'the set number never asked for', file: 'js/lego-check.js', edit: t => t.replace("why: sc ? (typed ? 'busy' : 'type-set') : 'few'", "why: sc ? 'busy' : 'few'") },
    { what: 'a scale borrowed from another surface', file: 'js/lego-check.js', edit: t => t.replace('if (dE < K.sameSurface)', 'if (dE === dE)') },
        { what: 'the card keeps no scale to borrow', file: 'js/lego-check.js', edit: t => t.replace("if (u.sc && u.sc.from !== 'borrowed') st.prev =", 'if (false) st.prev =') },
    { what: 'a borrowed scale lent on', file: 'js/lego-check.js', edit: t => t.replace("if (u.sc && u.sc.from !== 'borrowed') st.prev =", 'if (u.sc) st.prev =') },
  ],
  fail: 'js/lego-recog.js scaleFromPieces must work the scale out from the pieces when no box or sheet is in the photo, and a result with no ruler is never sure unmeasured',
  pass: 'LEGO scale from the pieces: on cardboard, no ruler, 0.2 and 0.45 mm a pixel within 5%; a flat scale refused with its reason (set number, plainer surface); a leftover photo borrows only on the same surface; sure only where every scale passed its measured gate' };
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = run(read, []); f.forEach(x => console.error('lego-scale: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, run(read, [], b).length > 0]); caught.forEach(c => console.log((c[1] ? 'caught: ' : 'NOT caught: ') + c[0]));
  console.log('lego-scale: ' + (!f.length && caught.every(c => c[1]) ? 'PASS' : 'FAIL'));
}
