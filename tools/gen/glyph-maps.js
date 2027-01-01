/* @family. — tools/gen/glyph-maps.js A SHAPE OF tools/gen.js: each font the card names (`fonts`: name -> a Unicode Consortium vendor mapping,
   "UNICODE<tab>CODE<tab># …" a line) as { code (two hex digits) -> the Unicode character }, the first Unicode a code has kept; a code the
   mapping sends to a private-use character (a bracket piece, "(CUS)") is left out, as lost still. Nothing typed. because: world:unicode-mappings */
'use strict';
module.exports = async c => {
  const fonts = {};
  for (const [name, url] of Object.entries(c.fonts)) { const r = await fetch(url, { headers: { 'User-Agent': 'family-site-build/1.0 (static site build)' } }); if (!r.ok) throw new Error('glyph-maps: ' + name + ' ' + r.status);
    const m = {}; (await r.text()).split('\n').forEach(l => { const x = /^([0-9A-F]{4,5})\t([0-9A-F]{2})\t/i.exec(l); if (!x) return; const u = parseInt(x[1], 16), k = x[2].toLowerCase();
      if (u >= 0xE000 && u <= 0xF8FF) return; if (!(k in m)) m[k] = String.fromCodePoint(u); }); fonts[name] = m; }
  return { _about: 'BUILT by tools/gen.js (card world:unicode-mappings data/glyph-maps.json): each symbol font\'s codes in Unicode; never edit.', source: c.fonts, licence: 'Unicode License v3', fonts };
};
