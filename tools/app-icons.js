#!/usr/bin/env node
/* @step fast — the tab and home-screen icons from icon.png on the --bg token: favicon, Apple's 180, the manifest's 192/512 any and maskable (owner, 1 Dec: no white corners) */
/* @family. — tools/app-icons.js THE HOME-SCREEN ICONS, MADE FROM THE ONE LOGO (owner, 1 Dec: a black circle with white corners on the iPhone).
   iOS and Android round an icon themselves, so each is a full-bleed square with no transparency: the logo (icon.png, the owner's file) laid
   on the site's own background token (css/010-tokens.css `--bg`), then scaled (because: world:standards — the sizes Apple and the web manifest ask for):
     favicon.png             the tab's icon, 128 x 128
     icon-180.png            Apple's touch icon, 180 x 180, the logo edge to edge
     icon-192.png, icon-512.png            the manifest's `any` icons
     icon-192-maskable.png, icon-512-maskable.png  the manifest's `maskable` icons: the logo inside the spec's safe zone, a circle of 40% of
                             the size about the centre (W3C manifest, "icon masks"), so it is scaled to 80% and centred
   and manifest.webmanifest's `icons` and `background_color` written from them. Plain node (zlib): no image library. Built on deploy. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'icon.png');

function crcTable() { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; }
const CRC = crcTable();
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

/* READ an 8-bit, non-interlaced PNG (grey, RGB, RGBA, grey+alpha) to RGBA. */
function readPng(buf) {
  let p = 8, w = 0, h = 0, type = 0, depth = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), name = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (name === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; if (data[12]) throw new Error('app-icons: an interlaced logo'); }
    if (name === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  if (depth !== 8 || [0, 2, 4, 6].indexOf(type) < 0) throw new Error('app-icons: the logo must be an 8-bit PNG (type ' + type + ', depth ' + depth + ')');
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? line[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      line[x] = (line[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
    for (let x = 0; x < w; x++) {
      const s = line.subarray(x * ch, x * ch + ch), o = (y * w + x) * 4;
      if (ch === 1) out.set([s[0], s[0], s[0], 255], o); else if (ch === 2) out.set([s[0], s[0], s[0], s[1]], o);
      else if (ch === 3) out.set([s[0], s[1], s[2], 255], o); else out.set(s, o);
    }
    prev = line;
  }
  return { w, h, px: out };
}
/* WRITE an RGB PNG (no alpha: an icon has none). */
function writePng(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const chunk = (name, data) => { const n = Buffer.from(name, 'ascii'), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([n, data]))); return Buffer.concat([l, n, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
/* THE BACKGROUND TOKEN, read from the tokens file (a hex colour). */
function bgToken() {
  const m = /--bg:\s*(#[0-9a-f]{6})\b/i.exec(fs.readFileSync(path.join(ROOT, 'css/010-tokens.css'), 'utf8'));
  if (!m) throw new Error('app-icons: no hex --bg in css/010-tokens.css');
  return { hex: m[1].toLowerCase(), rgb: [1, 3, 5].map(i => parseInt(m[1].slice(i, i + 2), 16)) };
}
/* A SQUARE OF `size`, the logo at `scale` of it, centred, laid on the background: area-averaged (box filter) from the logo, alpha over bg. */
function icon(L, bg, size, scale) {
  const out = Buffer.alloc(size * size * 3), inner = size * scale, off = (size - inner) / 2, k = L.w / inner;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    const sx0 = (x - off) * k, sy0 = (y - off) * k, sx1 = sx0 + k, sy1 = sy0 + k;
    for (let sy = Math.floor(sy0); sy < Math.ceil(sy1); sy++) for (let sx = Math.floor(sx0); sx < Math.ceil(sx1); sx++) {
      n++; if (sx < 0 || sy < 0 || sx >= L.w || sy >= L.h) continue;
      const o = (sy * L.w + sx) * 4, al = L.px[o + 3] / 255; r += L.px[o] * al; g += L.px[o + 1] * al; b += L.px[o + 2] * al; a += al;
    }
    const A = n ? a / n : 0, o = (y * size + x) * 3;
    out[o] = Math.round((n ? r / n : 0) + bg[0] * (1 - A)); out[o + 1] = Math.round((n ? g / n : 0) + bg[1] * (1 - A)); out[o + 2] = Math.round((n ? b / n : 0) + bg[2] * (1 - A));
  }
  return writePng(size, size, out);
}
const MADE = [['favicon.png', 128, 1, ''], ['icon-180.png', 180, 1, ''], ['icon-192.png', 192, 1, 'any'], ['icon-512.png', 512, 1, 'any'],
  ['icon-192-maskable.png', 192, 0.8, 'maskable'], ['icon-512-maskable.png', 512, 0.8, 'maskable']];
function run() {
  const L = readPng(fs.readFileSync(SRC)), bg = bgToken();
  MADE.forEach(([f, s, k]) => fs.writeFileSync(path.join(ROOT, f), icon(L, bg.rgb, s, k)));
  const mf = path.join(ROOT, 'manifest.webmanifest'), m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  m.background_color = bg.hex;
  m.icons = MADE.filter(x => x[3]).map(([f, s, , p]) => ({ src: f, sizes: s + 'x' + s, type: 'image/png', purpose: p }));
  fs.writeFileSync(mf, JSON.stringify(m, null, 2) + '\n');
  /* EACH LINK CARRIES ITS FILE'S OWN HASH (owner, 1 Dec: no picked version), so a phone or tab fetches a new icon exactly when it changed. */
  const hash = f => require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 10);
  const ix = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(ix, 'utf8');
  [['favicon', 'favicon.png'], ['favicon-ios', 'icon-180.png']].forEach(([id, f]) => {
    html = html.replace(new RegExp('(<link[^>]*id="' + id + '"[^>]*href=")[^"]*(")'), '$1' + f + '?v=' + hash(f) + '$2'); });
  fs.writeFileSync(ix, html);
  console.log('app-icons: ' + MADE.map(x => x[0]).join(', ') + ' from icon.png on ' + bg.hex);
}
if (require.main === module) run();
module.exports = { run, io: { reads: ['icon.png', 'css/010-tokens.css', 'manifest.webmanifest'], writes: ['favicon.png', 'index.html', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-192-maskable.png', 'icon-512-maskable.png', 'manifest.webmanifest'] } };
