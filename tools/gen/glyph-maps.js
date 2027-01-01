/* @family. — tools/gen/glyph-maps.js A SHAPE OF tools/gen.js: each font the card names (`fonts`: name -> a Unicode Consortium vendor mapping,
   "UNICODE<tab>CODE<tab># …" a line) as { code (two hex digits) -> the Unicode character }, the first Unicode a code has kept; a code the
   mapping sends to a private-use character (a bracket piece, "(CUS)") is left out, as lost still. Nothing typed. because: world:unicode-mappings */
'use strict';
module.exports = async c => {
  const fonts = {};
  for (const [name, url] of Object.entries(c.fonts)) { const r = await fetch(url, { headers: { 'User-Agent': 'family-site-build/1.0 (static site build)' } }); if (!r.ok) throw new Error('glyph-maps: ' + name + ' ' + r.status);
    const m = {}; (await r.text()).split('\n').forEach(l => { const x = /^([0-9A-F]{4,5})\t([0-9A-F]{2})\t/i.exec(l); if (!x) return; const u = parseInt(x[1], 16), k = x[2].toLowerCase();
      if (u >= 0xE000 && u <= 0xF8FF) return; if (!(k in m)) m[k] = String.fromCodePoint(u); }); fonts[name] = m; }
  /* and the fonts Unicode's own Wingdings and Webdings encoding work maps (WG2 N4384, UTC L2/12-368: "UCS;index[;index]", an index the set's
     digit then the font's code in decimal, w-1252 Wingdings 252; `indexed`: { url, sets: { font: its digit } }), read from its PDF by pdftotext */
  if (c.indexed) { const r = await fetch(c.indexed.url, { headers: { 'User-Agent': 'family-site-build/1.0 (static site build)' } }); if (!r.ok) throw new Error('glyph-maps: ' + c.indexed.url + ' ' + r.status);
    const os = require('os'), fs = require('fs'), path = require('path'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'glyph-')), f = path.join(d, 'm.pdf'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    const t = require('child_process').execFileSync('pdftotext', ['-layout', f, '-'], { maxBuffer: Infinity }).toString(), at = t.indexOf('# Format:'); if (at < 0) throw new Error('glyph-maps: no mapping file in ' + c.indexed.url);
    const by = {}; Object.entries(c.indexed.sets).forEach(([font, dig]) => { by[dig] = font; fonts[font] = fonts[font] || {}; });
    for (const x of t.slice(at).matchAll(/\b([0-9A-F]{5})((?:;\d{4})+)/g)) { const u = String.fromCodePoint(parseInt(x[1], 16));
      x[2].split(';').filter(Boolean).forEach(i => { const font = by[i[0]]; if (!font) return; const k = Number(i.slice(1)).toString(16).padStart(2, '0'); if (!(k in fonts[font])) fonts[font][k] = u; }); } }
  return { _about: 'BUILT by tools/gen.js (card world:unicode-mappings data/glyph-maps.json): each symbol font\'s codes in Unicode; never edit.', source: Object.assign({}, c.fonts, c.indexed ? Object.fromEntries(Object.keys(c.indexed.sets).map(f => [f, c.indexed.url])) : {}), licence: 'Unicode License v3', fonts };
};
