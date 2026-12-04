#!/usr/bin/env node
/* @step fast — the tab and home-screen icons from mark.svg (the one mark, the "@f." lettering) on the --bg token: favicon, Apple's 180, the manifest's 192/512 any and maskable (owner, 1 Dec: no white corners) */
/* @family. — tools/app-icons.js THE HOME-SCREEN ICONS, MADE FROM THE ONE LOGO (owner, 1 Dec: a black circle with white corners on the iPhone).
   iOS and Android round an icon themselves, so each is a full-bleed square with no transparency: the mark (mark.svg, the owner's "@f." lettering, traced from his icon, now attic/icon.png) laid
   on the site's own background token (css/010-tokens.css `--bg`), then scaled (because: world:standards — the sizes Apple and the web manifest ask for):
     favicon.png             the tab's icon, 128 x 128
     icon-180.png            Apple's touch icon, 180 x 180, the logo edge to edge
     icon-192.png, icon-512.png            the manifest's `any` icons
     icon-192-maskable.png, icon-512-maskable.png  the manifest's `maskable` icons: the logo inside the spec's safe zone, a circle of 40% of
                             the size about the centre (W3C manifest, "icon masks"), so it is scaled to 80% and centred
   and manifest.webmanifest's `icons` and `background_color` written from them. Plain node (zlib): no image library; the mark rasterized here. Built on deploy. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'mark.svg');

function crcTable() { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; }
const CRC = crcTable();
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

/* READ THE MARK (mark.svg, the "@f." lettering): its viewBox and its one path, straight lines only (M, numbers, Z), filled even-odd. */
function readMark(src) {
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(src), d = /\sd="([^"]+)"/.exec(src);
  if (!vb || !d || /[^MZ\d.\s-]/.test(d[1])) throw new Error('app-icons: mark.svg must be one path of M, numbers and Z');
  const loops = d[1].split('M').filter(x => x.trim()).map(x => { const n = x.replace('Z', '').trim().split(/\s+/).map(Number), pts = [];
    for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]); return pts; });
  return { w: +vb[1], h: +vb[2], loops };
}
/* COVERAGE of the mark, laid `inner` wide and centred in a square of `size`: 4 x 4 samples a pixel, even-odd. */
function cover(M, size, inner) {
  const SS = 4, k = inner / M.w, ox = (size - M.w * k) / 2, oy = (size - M.h * k) / 2, cov = new Float32Array(size * size);
  const edges = []; M.loops.forEach(L => L.forEach((p, i) => { const q = L[(i + 1) % L.length]; if (p[1] !== q[1]) edges.push([p[0] * k + ox, p[1] * k + oy, q[0] * k + ox, q[1] * k + oy]); }));
  for (let sy = 0; sy < size * SS; sy++) {
    const y = (sy + 0.5) / SS, xs = [];
    edges.forEach(([x0, y0, x1, y1]) => { if ((y0 <= y) !== (y1 <= y)) xs.push(x0 + (y - y0) * (x1 - x0) / (y1 - y0)); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let sx = Math.ceil(xs[i] * SS - 0.5); (sx + 0.5) / SS < xs[i + 1]; sx++) {
      const px = Math.floor(sx / SS); if (px >= 0 && px < size) cov[Math.floor(sy / SS) * size + px] += 1 / (SS * SS); }
  }
  return cov;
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
/* A SQUARE OF `size`, the mark `scale` x 70% of it wide, centred, in white on the background. */
function icon(M, bg, size, scale) {
  const out = Buffer.alloc(size * size * 3), cov = cover(M, size, size * 0.7 * scale);
  for (let i = 0; i < size * size; i++) { const c = Math.min(1, cov[i]); for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.round(255 * c + bg[j] * (1 - c)); }
  return writePng(size, size, out);
}
const MADE = [['favicon.png', 128, 1, ''], ['icon-180.png', 180, 1, ''], ['icon-192.png', 192, 1, 'any'], ['icon-512.png', 512, 1, 'any'],
  ['icon-192-maskable.png', 192, 0.8, 'maskable'], ['icon-512-maskable.png', 512, 0.8, 'maskable']];
function run() {
  const svg = fs.readFileSync(SRC, 'utf8'), L = readMark(svg), bg = bgToken();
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
  /* THE PATH'S ROOT PILL holds the same mark, inline, so it takes the pill's colour (fill="currentColor"); shell.js MARK_ reads it from here; one line high, as its own size (the pill's words are a line). */
  html = html.replace(/(<span class="pill logo">)[\s\S]*?(<\/span>)/, '$1' + svg.trim().replace(/^<svg /, '<svg style="width: auto; height: var(--pill-line)" ') + '$2');
  fs.writeFileSync(ix, html);
  console.log('app-icons: ' + MADE.map(x => x[0]).join(', ') + ' from mark.svg on ' + bg.hex);
}
if (require.main === module) run();
module.exports = { run, io: { reads: ['mark.svg', 'css/010-tokens.css', 'manifest.webmanifest'], writes: ['favicon.png', 'index.html', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-192-maskable.png', 'icon-512-maskable.png', 'manifest.webmanifest'] } };
