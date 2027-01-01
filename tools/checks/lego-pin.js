/* @family. — tools/checks/lego-pin.js WHAT THE LEGO CHECK READS FROM A PHOTO CHANGES ONLY ON PURPOSE (1 Jan: a change gated by patching the
   live page reached the page but not its Web Worker, and shipped a reading that raised the non-LEGO photos 15.5 -> 18.1% unseen).
   Two made-up photos, read in node by the same four files the page and its worker load (js/lego-data.js, lego-match.js, lego-recog.js,
   lego-check.js): a pile on speckled cardboard (black and dark grey beams with holes side by side, a black tyre against a beam, a red and a
   yellow brick touching) and a non-LEGO photo (a screen's dark panel with light lines and a printed map's colour blocks). The beams' hole scale
   and every region measured (length, width, colour), and the scale from the pieces against references made from the pile's own pieces, are pinned by their digest, PIN. A change meant to alter what is read updates PIN, after
   its owner-photo gate on a whole local build (page and worker the same code), and says the new pile and non-LEGO figures in its commit.
   Planted breaks: the least piece twenty times larger; the scale's softer dark step undone. */
'use strict';
const crypto = require('crypto');
const PIN = '74d16260300d453a'; // digest on main with the scale from the pieces pinned too (1 Jan): owner photos on a whole local build, pile 54.3%, non-LEGO 15.5%
const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'];
function load(read, plant) { const mods = {}, req = n => mods[n.replace('./', 'js/')];
  SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); mods[f] = m.exports; });
  return { R: mods['js/lego-recog.js'], LC: mods['js/lego-check.js'] }; }
function scenes(mm) { const px = v => Math.round(v / mm), W = px(200), H = px(140);
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const img = bg => { const d = new Uint8ClampedArray(W * H * 3); for (let i = 0; i < W * H; i++) { const c = bg(i % W, (i / W) | 0), n = (rnd() - 0.5) * 12; d[i * 3] = c[0] + n; d[i * 3 + 1] = c[1] + n; d[i * 3 + 2] = c[2] + n; } return { w: W, h: H, ch: 3, data: d }; };
  const rect = (p, x0, y0, w, h, c) => { for (let y = px(y0); y < px(y0 + h); y++) for (let x = px(x0); x < px(x0 + w); x++) p.data.set(c, (y * W + x) * 3); };
  const disc = (p, cx, cy, r, c, r0, c0) => { for (let y = px(cy - r); y < px(cy + r); y++) for (let x = px(cx - r); x < px(cx + r); x++) { const d = Math.hypot(x * mm - cx, y * mm - cy); if (d < r) p.data.set(d < (r0 || 0) ? c0 : c, (y * W + x) * 3); } };
  const beam = (p, x0, y0, n, c, hc) => { rect(p, x0, y0, 8 * n, 7.4, c); for (let k = 0; k < n; k++) disc(p, x0 + 4 + 8 * k, y0 + 3.7, 2.4, hc); };
  const pile = img(() => [188, 158, 118]);
  beam(pile, 20, 20, 9, [30, 31, 34], [12, 12, 14]); beam(pile, 20, 27.4, 7, [58, 60, 66], [20, 20, 22]); disc(pile, 110, 35, 15, [22, 22, 22], 8, [150, 150, 150]);
  rect(pile, 40, 70, 31.8, 15.8, [180, 20, 24]); rect(pile, 71.8, 70, 15.8, 15.8, [240, 200, 20]); beam(pile, 120, 90, 5, [150, 154, 160], [60, 60, 64]);
  const junk = img((x, y) => x < W / 2 ? ((y % px(9)) < px(1) ? [200, 205, 210] : [24, 26, 30]) : ([[90, 150, 80], [220, 210, 170], [120, 160, 210]][((x / px(23) | 0) + (y / px(17) | 0)) % 3]));
  return { pile, junk }; }
function read(read_, plant) { const { R, LC } = load(read_, plant), mm = R.K.mmPerPx, sc = scenes(mm), out = {};
  Object.keys(sc).forEach(k => { const h = R.scaleFromHoles(sc[k]), g = h ? h.mmPerPx : mm;
    out[k] = { holes: h ? +h.mmPerPx.toFixed(4) : null, m: LC.measures(sc[k], g).map(m => [+(m.len || 0).toFixed(1), +(m.wid || 0).toFixed(1), (m.colour || m.col || m.c || []).map ? [].map.call(m.colour || m.col || m.c || [], v => +v.toFixed(1)) : '']) }; });
  // (the scale from the pieces, js/lego-recog.js scaleFromPieces, on references made from the made-up pile's own pieces at the true scale)
  const seg = R.segment(sc.pile, { mmPerPx: mm, split: true }), refs = seg.regions.filter(r => r.pix.length * mm * mm >= R.K.scalePieceMm2).map((r, i) => R.unpack(R.pack('p' + i, R.measure(seg, r, mm))));
  ['pile', 'junk'].forEach(k => { const p = R.scaleFromPieces(sc[k], refs); out[k].pieces = p ? [+p.mmPerPx.toFixed(4), p.matched] : null; });
  return out; }
const digest = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
function run(read_, tracked, plant) { let o; try { o = read(read_, plant); } catch (e) { return ['the LEGO files do not read the made-up photos: ' + e.message]; }
  const d = digest(o); return d === PIN ? [] : ['what the LEGO check reads from the made-up photos changed (' + d + ', pinned ' + PIN + '): ' + JSON.stringify(o).slice(0, 300) + ' — if meant, gate it on the owner photos with a whole local build and update PIN'];
}
module.exports = { run, read, digest, fail: 'what the LEGO check reads from a photo changes only on purpose', pass: 'the made-up pile and non-LEGO photos read as pinned',
  breaks: [{ what: 'the least piece twenty times larger', file: 'js/lego-check.js', edit: t => t.replace('pieceMm2: 25', 'pieceMm2: 500') },
    { what: "the scale's softer dark step undone", file: 'js/lego-recog.js', edit: t => t.replace('Math.max(K.splitDarkFloor, Math.min(1, L[p] / K.splitDarkL))', '1') }] };
