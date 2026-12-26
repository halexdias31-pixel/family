/* @family. — tools/checks/eink-look.js THE E-INK LOOK IS DERIVED, ONE WAY, FOR THE PANEL THERE IS (owner, 26 Dec: "make a mechanism ... so that
   it automatically knows how to reformat for the e-ink"; never hand-made). Run, not read, on made-up PNGs built here: (1) settings.json eink
   `panel` is the screen the firmware drives (tools/eink/fit.h PIC_W x PIC_H, the GxEPD2_154_D67 200x200 of eink.cpp), 1 bit a pixel.
   (2) js/shared-eink.js einkPicOf_ turns any PNG (RGBA, palette, grey; any size) into exactly that many bytes. (3) It dithers: a flat mid
   grey is about half black, spread (not a threshold's all-or-nothing), and a darker grey is darker. (4) Words stay black on white: a card
   in dark mode comes out mostly white. (5) Nowhere else derives or holds panel pictures: no hand-made bitmap (a .h/.xbm/.pbm or a bitmap
   array) under tools/eink, and backend/eink.gs keeps only what einkPicOf_ made (tools/checks/eink.js runs that). Planted breaks must be caught. because: owner+should.once */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
/* A PNG OF ANY PIXELS (type 6 RGBA or 3 palette or 0 grey), made here so nothing is a fixture */
function png(w, h, type, px, pal) {
  const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ch = { 0: 1, 3: 1, 6: 4 }[type], rows = [];
  for (let y = 0; y < h; y++) { const r = Buffer.alloc(1 + w * ch); r[0] = y % 5; /* every filter type, encoded as None (the decoder must still undo them) */
    for (let x = 0; x < w; x++) px(x, y).forEach((v, k) => { r[1 + x * ch + k] = v; }); rows.push(r); }
  /* each row's filter byte asks the decoder to undo a filter: encode the row by that filter so the round trip is exact */
  const enc = [], prev = Buffer.alloc(w * ch), bpp = ch;
  rows.forEach(r => { const f = r[0], o = Buffer.alloc(r.length); o[0] = f; let up = prev;
    for (let i = 1; i < r.length; i++) { const x = i - 1, a = x >= bpp ? r[i - bpp] : 0, b = up[x], c = x >= bpp ? up[x - bpp] : 0;
      const p = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (q => { const pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })(a + b - c) : 0;
      o[i] = (r[i] - p) & 255; }
    r.copy(prev, 0, 1); enc.push(o); });
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = type;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih)].concat(pal ? [chunk('PLTE', Buffer.from(pal))] : [], [chunk('IDAT', zlib.deflateSync(Buffer.concat(enc))), chunk('IEND', Buffer.alloc(0))])).toString('base64');
}
const black = b => { let n = 0; for (const v of b) for (let k = 0; k < 8; k++) n += (v >> k) & 1; return n; };
function faults(read, plant) {
  const out = [];
  let S = read('data/settings/settings.json'), E = read('js/shared-eink.js'), F = read('tools/eink/fit.h');
  if (plant === 'size') S = S.replace('"panel":{"w":200,"h":200,"bits":1,', '"panel":{"w":296,"h":128,"bits":1,');
  if (plant === 'depth') S = S.replace('"panel":{"w":200,"h":200,"bits":1,', '"panel":{"w":200,"h":200,"bits":2,');
  if (plant === 'threshold') E = E.replace('if (x + 1 < W) s2[i + 1] += e * fr / fn;', 'if (false) s2[i + 1] += e * fr / fn;').replace('if (y + 1 < H) { if (x)', 'if (false) { if (x)');
  if (plant === 'dark') E = E.replace('if (+L.light > 0)', 'if (false)');
  if (plant === 'hand') F += '\nstatic const unsigned char HAND_BITMAP[] = { 0x00, 0xff };\n';
  let set; try { set = JSON.parse(S).eink.value; } catch (e) { return ['settings.json eink does not parse']; }
  const P = set.panel || {}, fw = +((/PIC_W = (\d+)/.exec(F) || [])[1]), fh = +((/PIC_H = (\d+)/.exec(F) || [])[1]);
  if (P.w !== fw || P.h !== fh) out.push('settings.json eink.panel (' + P.w + 'x' + P.h + ') is not the screen the firmware draws (fit.h ' + fw + 'x' + fh + ')');
  if (P.bits !== 1) out.push('settings.json eink.panel.bits is not 1: the panel (GxEPD2_BW) is black or white');
  if (!/GxEPD2_154_D67/.test(read('tools/eink/eink.cpp')) || fw !== 200 || fh !== 200) out.push('the firmware no longer drives the Waveshare 1.54 (GxEPD2_154_D67, 200x200) that eink.panel names');
  const C = vm.createContext({ SHARED_SETTINGS: { eink: set }, module: { exports: {} } });
  try { vm.runInContext(E, C); } catch (e) { return out.concat('js/shared-eink.js does not run: ' + e.message); }
  const M = C.module.exports, want = P.w * P.h / 8, run = b64 => { try { return M.einkUnB64_(M.einkPicOf_(b64)); } catch (e) { return 'threw: ' + e.message; } };
  /* (2) any PNG to exactly the panel's bytes */
  const card = png(390, 520, 6, (x, y) => (y > 40 && y < 60 && x > 30 && x < 360) || (y > 100 && y < 104) ? [0, 0, 0, 255] : [255, 255, 255, x < 4 ? 0 : 255]);
  const pal = png(64, 33, 3, (x, y) => [(x + y) % 3], [0, 0, 0, 128, 128, 128, 255, 255, 255]), grey = png(17, 300, 0, (x, y) => [y % 256]);
  [['an RGBA card', card], ['a palette picture', pal], ['a grey strip', grey]].forEach(([w, b]) => { const r = run(b); if (!Array.isArray(r) || r.length !== want) out.push(w + ' is not derived to the panel\'s ' + want + ' bytes: ' + (Array.isArray(r) ? r.length : r)); });
  /* (3) dithered, and darker for darker; a margin-free flat grey (no trim: every pixel the same) */
  const flat = g => run(png(200, 200, 0, () => [g])), mid = flat(160), dk = flat(118); /* both above `light`, so neither is turned */
  if (Array.isArray(mid) && Array.isArray(dk)) { const m = black(mid) / (P.w * P.h), d = black(dk) / (P.w * P.h), rowsOn = new Set(); for (let i = 0; i < mid.length; i++) if (mid[i]) rowsOn.add(Math.floor(i / (P.w / 8)));
    if (!(m > 0.3 && m < 0.7) || rowsOn.size < P.h * 0.9) out.push('a flat mid grey is not dithered (about half black, spread over the panel): ' + m.toFixed(2) + ' black over ' + rowsOn.size + ' rows');
    if (!(d > m)) out.push('a darker grey does not come out darker: ' + d.toFixed(2) + ' vs ' + m.toFixed(2)); }
  /* (4) a dark-mode card: white words on near black */
  const night = run(png(300, 300, 6, (x, y) => (y % 40 < 8 && x > 20 && x < 280) ? [240, 240, 240, 255] : [20, 20, 24, 255]));
  if (Array.isArray(night) && black(night) / (P.w * P.h) > 0.5) out.push('a dark-mode card comes out mostly black: paper is light, words should be black on white');
  /* (5) no hand-made picture beside the one mechanism */
  const fwFiles = fs.readdirSync(path.join(ROOT, 'tools', 'eink')).filter(f => /\.(h|cpp|xbm|pbm|bmp)$/i.test(f));
  if (fwFiles.some(f => /\.(xbm|pbm|bmp)$/i.test(f)) || fwFiles.map(f => f === 'fit.h' ? F : read('tools/eink/' + f)).some(t => /(PROGMEM|static const unsigned char|const uint8_t)\s+\w*\s*\w+\[\]\s*=\s*\{/.test(t)))
    out.push('a hand-made bitmap in tools/eink: the screen draws only what js/shared-eink.js derived');
  return out;
}
module.exports = {
  png,
  fail: 'the e-ink picture is not derived by the one mechanism for the 200x200 1-bit panel',
  pass: 'any PNG becomes the 200x200 1-bit panel picture by one mechanism (dithered, darker for darker, dark mode made light); no hand-made bitmap',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'the panel size changed in settings only', p: 'size' }, { what: 'two bits a pixel', p: 'depth' }, { what: 'a threshold instead of dithering', p: 'threshold' },
    { what: 'a dark-mode card left dark', p: 'dark' }, { what: 'a hand-made bitmap in the firmware', p: 'hand' }],
};
if (require.main === module) { const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('eink-look: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(R, b.p).length) { console.error('eink-look: plant not caught: ' + b.what); process.exitCode = 1; } });
  console.log('eink-look: ' + (f.length ? 'FAIL' : module.exports.pass)); if (f.length) process.exitCode = 1; }
