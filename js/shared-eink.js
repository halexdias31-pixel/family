/* @family. — js/shared-eink.js THE E-INK LOOK, DERIVED, NEVER HAND-MADE (owner, 26 Dec: "make a mechanism like everything else so that it
   automatically knows how to reformat for the e-ink"). Any card, as the phone's Send made its picture (js/learn.js sendTap_), becomes what the
   Waveshare ESP32-S3-ePaper-1.54 on the owner's desk can show: its 200x200 black-and-white panel (GxEPD2_154_D67, tools/eink/eink.cpp). One
   way, the way the old icon sync made the icons look right on e-paper (commit 7d2f28feb, 479): grey, auto-contrast with a 1% cut, a mild gamma
   lift (0.8) so faces and fine lines do not drown, its empty margin let go, fitted whole (area averaged, never nearest-neighbour), a light unsharp, Floyd-Steinberg to
   1 bit. Its numbers are settings.json eink (`panel`, `look`), read here and nowhere else. On the site the card stays as it is.
   The backend runs this (backend/files.json takes js/shared*.js): the iPhone Shortcut "Send to e-ink" posts the shared PNG, backend/eink.gs
   derives the panel's bits once and the screen reads them. Pure: no screen, no sheet, no network. tools/checks/eink-look.js. because: owner+should.once */

/* THE PANEL AND THE LOOK (settings.json eink), the one place. */
const einkSet_ = s => { const E = s || (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.eink) || {}; return { panel: E.panel || {}, look: E.look || {} }; };

/* THE STANDARDS' OWN NUMBERS, named once (each from its source, the Src beside it): deflate's length and distance codes (RFC 1951 3.2.5),
   its fixed code lengths and code-length order (3.2.6, 3.2.7), the PNG signature and colour types (ISO/IEC 15948), luma weights (ITU-R
   BT.601), Floyd-Steinberg's error weights (1976), a byte's range. */
const EINK_STD_ = { lenBase: [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], lenExtra: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], distBase: [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], distExtra: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], deflateSrc: 'RFC 1951 3.2.5', clOrder: [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], fixedLit: [144, 256, 280, 288], fixedDist: [30], maxBits: [16], end: [256], lenFirst: [257], hdist: [30], hclen: [19], fixedSrc: 'RFC 1951 3.2.6-3.2.7', sig: [137, 80, 78, 71, 13, 10, 26, 10], chans: [1, 0, 3, 1, 2, 0, 4], deep: [16], pngSrc: 'ISO/IEC 15948 (PNG) 11.2', luma: [0.299, 0.587, 0.114], lumaSrc: 'ITU-R BT.601', fs: [7, 3, 5, 1, 16], fsSrc: 'Floyd and Steinberg 1976', byte: [255, 256], half: [128], byteSrc: 'one byte: 0-255', b64: [63, 6], b64Src: 'RFC 4648 4' };
const [EINK_FF_, EINK_BYTE_] = EINK_STD_.byte, EINK_HALF_ = EINK_STD_.half[0], EINK_MAXB_ = EINK_STD_.maxBits[0];

/* RAW DEFLATE (RFC 1951), the zlib stream inside a PNG: bytes in, bytes out. Small and plain, as Apps Script has no inflate of its own. */
function einkInflate_(src) {
  const out = []; let pos = 0, bit = 0, cur = 0;
  const bits = n => { let v = 0; for (let i = 0; i < n; i++) { if (!bit) { if (pos >= src.length) throw new Error('eink: deflate ran out'); cur = src[pos++]; bit = 8; } v |= (cur & 1) << i; cur >>= 1; bit--; } return v; };
  const table = lens => { const count = new Array(EINK_MAXB_).fill(0), offs = new Array(EINK_MAXB_).fill(0), sym = []; lens.forEach(l => { count[l]++; }); count[0] = 0;
    for (let i = 1; i < EINK_MAXB_; i++) offs[i] = offs[i - 1] + count[i - 1]; lens.forEach((l, s) => { if (l) sym[offs[l]++] = s; }); return { count, sym }; };
  const decode = t => { let code = 0, first = 0, index = 0; for (let len = 1; len < EINK_MAXB_; len++) { code |= bits(1); const c = t.count[len]; if (code - c < first) return t.sym[index + (code - first)]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('eink: bad code'); };
  const LB = EINK_STD_.lenBase, LX = EINK_STD_.lenExtra, DB = EINK_STD_.distBase, DX = EINK_STD_.distExtra, [f8, f9, f7, fAll] = EINK_STD_.fixedLit, END = EINK_STD_.end[0], L0 = EINK_STD_.lenFirst[0];
  const fixedL = table(Array.from({ length: fAll }, (_, i) => (i < f8 ? 8 : i < f9 ? 9 : i < f7 ? 7 : 8))), fixedD = table(new Array(EINK_STD_.fixedDist[0]).fill(5));
  let last = 0;
  while (!last) {
    last = bits(1); const type = bits(2);
    if (type === 0) { bit = 0; const n = src[pos] | (src[pos + 1] << 8); pos += 4; for (let i = 0; i < n; i++) out.push(src[pos++]); continue; }
    let L = fixedL, D = fixedD;
    if (type === 2) { const hl = bits(5) + L0, hd = bits(5) + 1, hc = bits(4) + 4, ORD = EINK_STD_.clOrder, cl = new Array(ORD.length).fill(0);
      for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3);
      const ct = table(cl), lens = [];
      while (lens.length < hl + hd) { const s = decode(ct), [rp, rz, rl] = ORD; if (s < rp) lens.push(s); else if (s === rp) { const p = lens[lens.length - 1], r = 3 + bits(2); for (let i = 0; i < r; i++) lens.push(p); } else { const r = s === rz ? 3 + bits(3) : 11 + bits(7); void rl; for (let i = 0; i < r; i++) lens.push(0); } }
      L = table(lens.slice(0, hl)); D = table(lens.slice(hl)); }
    else if (type !== 1) throw new Error('eink: bad block');
    for (;;) { const s = decode(L); if (s < END) { out.push(s); continue; } if (s === END) break;
      const len = LB[s - L0] + bits(LX[s - L0]), d = decode(D), dist = DB[d] + bits(DX[d]); let from = out.length - dist; if (from < 0) throw new Error('eink: bad distance');
      for (let i = 0; i < len; i++) out.push(out[from++]); }
  }
  return out;
}

/* A PNG'S PIXELS: { w, h, grey } (0 black .. 255 white, any transparency laid on white). Greyscale, RGB, palette, with alpha; 1-8 bits a
   sample (16 read by its high byte); not interlaced (the phone's own PNGs never are). Anything else throws, and is refused, not guessed. */
function einkPng_(bytes) {
  const b = Array.prototype.map.call(bytes, v => v & EINK_FF_), u32 = i => b.slice(i, i + 4).reduce((n, v) => n * EINK_BYTE_ + v, 0);
  if (EINK_STD_.sig.some((v, i) => b[i] !== v)) throw new Error('eink: not a PNG');
  let i = 8, w = 0, h = 0, depth = 8, type = 0, lace = 0, pal = [], trns = [], idat = [];
  while (i < b.length) { const n = u32(i), t = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]), d = i + 8;
    if (t === 'IHDR') { w = u32(d); h = u32(d + 4); depth = b[d + 8]; type = b[d + 9]; lace = b[d + 8 + 4]; }
    else if (t === 'PLTE') pal = b.slice(d, d + n);
    else if (t === 'tRNS') trns = b.slice(d, d + n);
    else if (t === 'IDAT') for (let k = d; k < d + n; k++) idat.push(b[k]);
    else if (t === 'IEND') break;
    i = d + n + 4; }
  if (!w || !h || lace) throw new Error('eink: PNG not readable (interlaced or empty)');
  const ch = EINK_STD_.chans[type]; if (!ch) throw new Error('eink: PNG colour type');
  const raw = einkInflate_(idat.slice(2)), bpp = Math.max(1, (ch * depth) >> 3), stride = Math.ceil(w * ch * depth / 8), px = [], grey = new Uint8Array(w * h);
  let prev = new Array(stride).fill(0), at = 0;
  for (let y = 0; y < h; y++) { const f = raw[at++], line = raw.slice(at, at + stride); at += stride;
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? line[x - bpp] : 0, up = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      const p = f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? (q => { const pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; })(a + up - c) : 0;
      line[x] = (line[x] + p) & EINK_FF_; }
    prev = line;
    const sample = (x, k) => { if (depth === 8) return line[x * ch + k]; if (depth === EINK_STD_.deep[0]) return line[(x * ch + k) * 2];
      const bitAt = (x * ch + k) * depth, v = (line[bitAt >> 3] >> (8 - depth - (bitAt & 7))) & ((1 << depth) - 1); return type === 3 ? v : Math.round(v * EINK_FF_ / ((1 << depth) - 1)); };
    for (let x = 0; x < w; x++) { let r, g, bl, al = EINK_FF_;
      if (type === 3) { const k = sample(x, 0); r = pal[k * 3]; g = pal[k * 3 + 1]; bl = pal[k * 3 + 2]; if (k < trns.length) al = trns[k]; }
      else if (type === 0 || type === 4) { r = g = bl = sample(x, 0); if (type === 4) al = sample(x, 1); }
      else { r = sample(x, 0); g = sample(x, 1); bl = sample(x, 2); if (type === 6) al = sample(x, 3); }
      const [kr, kg, kb] = EINK_STD_.luma, lum = kr * r + kg * g + kb * bl; grey[y * w + x] = Math.round((lum * al + EINK_FF_ * (EINK_FF_ - al)) / EINK_FF_); } }
  return { w, h, grey };
}

/* THE PANEL'S PICTURE FROM ANY PICTURE (grey, w x h): its packed bits, panel.w x panel.h, one bit a pixel, rows top to bottom, each byte's
   high bit leftmost, 1 = black (Adafruit GFX drawBitmap's order, so the firmware draws it as it comes). The steps above, in order. */
function einkDerive_(pic, set) {
  const S = einkSet_(set), P = S.panel, L = S.look, W = +P.w, H = +P.h;
  if (!(W > 0 && H > 0) || W % 8) throw new Error('eink: settings.json eink.panel w, h');
  /* PAPER IS LIGHT: a picture darker on average than `light` (a dark-mode card) is turned light-for-dark first, so words stay black on white */
  if (+L.light > 0) { let s = 0; for (let i = 0; i < pic.grey.length; i++) s += pic.grey[i]; if (s / pic.grey.length < +L.light) pic = { w: pic.w, h: pic.h, grey: pic.grey.map(v => EINK_FF_ - v) }; }
  /* THE EMPTY MARGIN LET GO: the picture cut to what is drawn (any pixel darker than `trim`), so a card's words use the whole small panel */
  if (+L.trim > 0) { let x0 = pic.w, y0 = pic.h, x1 = -1, y1 = -1;
    for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) if (pic.grey[y * pic.w + x] < +L.trim) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) { const cw = x1 - x0 + 1, ch = y1 - y0 + 1, g0 = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) g0[y * cw + x] = pic.grey[(y + y0) * pic.w + x + x0]; pic = { w: cw, h: ch, grey: g0 }; } }
  /* FITTED WHOLE: the largest size inside the panel, centred on white, each panel pixel the average of the picture's pixels it covers */
  const k = Math.min(W / pic.w, H / pic.h), fw = Math.max(1, Math.round(pic.w * k)), fh = Math.max(1, Math.round(pic.h * k)), ox = (W - fw) >> 1, oy = (H - fh) >> 1;
  const g = new Float64Array(W * H).fill(EINK_FF_);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const x0 = Math.floor(x * pic.w / fw), x1 = Math.max(x0 + 1, Math.floor((x + 1) * pic.w / fw)), y0 = Math.floor(y * pic.h / fh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * pic.h / fh));
    let s = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) s += pic.grey[yy * pic.w + xx];
    g[(y + oy) * W + x + ox] = s / ((x1 - x0) * (y1 - y0)); }
  /* AUTO-CONTRAST, `cut` of the darkest and lightest pixels let go; then the gamma lift */
  const sorted = Array.from(g).sort((a, b) => a - b), cut = Math.floor(sorted.length * (+L.cut || 0));
  const lo = sorted[cut], hi = sorted[sorted.length - 1 - cut], span = hi - lo > 1 ? hi - lo : EINK_FF_, gam = +L.gamma || 1;
  for (let i = 0; i < g.length; i++) g[i] = EINK_FF_ * Math.pow(Math.min(1, Math.max(0, (g[i] - (hi - lo > 1 ? lo : 0)) / span)), gam);
  /* A LIGHT UNSHARP: each pixel pushed away from its 3x3 average by `sharpen` */
  const sh = +L.sharpen || 0, s2 = Float64Array.from(g);
  if (sh) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let m = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m += g[(y + dy) * W + x + dx]; s2[y * W + x] = g[y * W + x] + sh * (g[y * W + x] - m / 9); }
  /* FLOYD-STEINBERG TO 1 BIT */
  const bitsOut = new Uint8Array(W * H / 8);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, old = s2[i], v = old < EINK_HALF_ ? 0 : EINK_FF_, e = old - v, [fr, fdl, fd, fdr, fn] = EINK_STD_.fs;
    if (!v) bitsOut[i >> 3] |= EINK_HALF_ >> (x & 7);
    if (x + 1 < W) s2[i + 1] += e * fr / fn;
    if (y + 1 < H) { if (x) s2[i + W - 1] += e * fdl / fn; s2[i + W] += e * fd / fn; if (x + 1 < W) s2[i + W + 1] += e * fdr / fn; } }
  return bitsOut;
}

/* BASE64 BOTH WAYS, the same on the phone and in Apps Script (the screen's answer carries the bits as text). */
const EINK_B64_ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const einkB64_ = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 3) { const [M6] = EINK_STD_.b64, a = bytes[i] & EINK_FF_, b = i + 1 < bytes.length ? bytes[i + 1] & EINK_FF_ : -1, c = i + 2 < bytes.length ? bytes[i + 2] & EINK_FF_ : -1;
  s += EINK_B64_[a >> 2] + EINK_B64_[((a & 3) << 4) | (b < 0 ? 0 : b >> 4)] + (b < 0 ? '=' : EINK_B64_[((b & (M6 >> 2)) << 2) | (c < 0 ? 0 : c >> 6)]) + (c < 0 ? '=' : EINK_B64_[c & M6]); } return s; };
const einkUnB64_ = s => { const t = String(s || '').replace(/^data:[^,]*,/, '').replace(/[^A-Za-z0-9+/]/g, ''), out = []; let acc = 0, n = 0;
  for (const ch of t) { acc = (acc << 6) | EINK_B64_.indexOf(ch); n += 6; if (n >= 8) { n -= 8; out.push((acc >> n) & EINK_FF_); } } return out; };

/* ANY PNG, AS BASE64 (what the Shortcut posts), TO THE PANEL'S BITS AS BASE64: the one door both sides use. */
const einkPicOf_ = (b64, set) => einkB64_(einkDerive_(einkPng_(einkUnB64_(b64)), set));

if (typeof module === 'object' && module.exports) module.exports = { einkInflate_, einkPng_, einkDerive_, einkB64_, einkUnB64_, einkPicOf_, einkSet_ };
