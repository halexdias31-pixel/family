/* @family. — tools/checks/glyph-maps.js A KEY'S GLYPHS READ BY THEIR FONT, NEVER LEFT PRIVATE (30 Dec: ~7,345 live questions "Can not be marked
   yet", their scheme key holding a private-use glyph, js/shared-mark-one.js markKeyLost_). Each class of font found holding them in the boards'
   schemes is read by its own table in tools/lib/paper-maths.js (read off the glyphs, never per paper): Wingdings 2's crosses and asterisk,
   MT Extra's recurring dot under either spelling of its name. Made-up pieces, one per class, must come out with no private-use glyph and the
   character the glyph draws. Planted: a mapping removed, and MT Extra's spaced name no longer known. because: should.true */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const SRC = 'tools/lib/paper-maths.js';
const PLANTS = { dc: ["0xdc: '\\u21d0', ", ''], d3: ["0xd3: '\\u2716', ", ''], spaced: ['/MT[-\\s]?Extra/i', '/MT-?Extra/i'] };
/* the module, from its source as it stands (a plant edits that text first) */
function load(read, plant) {
  let s = read(SRC); const p = plant && PLANTS[plant];
  if (p) { if (s.indexOf(p[0]) === -1) return null; s = s.split(p[0]).join(p[1]); }
  const file = path.join(__dirname, '..', 'lib', 'paper-maths.js'), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(s, file); return m.exports;
}
const CASES = [
  /* Wingdings 2's heavy cross (OCR J560: "5% = 4 ✖") */
  { what: "Wingdings 2's heavy cross", text: '5% = 4 \uf0d3 M0', pieces: [['AB+Arial', '5% = 4'], ['CD+Wingdings2', '\uf0d3'], ['AB+Arial', 'M0']], via: 'glyphs', want: '5% = 4 \u2716 M0' },
  { what: "Wingdings 2's other heavy cross", text: 'for yes or \uf0d2 for no', pieces: [['AB+Arial', 'for yes or'], ['CD+Wingdings2', '\uf0d2'], ['AB+Arial', 'for no']], via: 'glyphs', want: 'for yes or \u2716 for no' },
  { what: "Wingdings 2's thin cross", text: '40 \uf0ce 60 oe', pieces: [['AB+Arial', '40'], ['CD+Wingdings2', '\uf0ce'], ['AB+Arial', '60 oe']], via: 'glyphs', want: '40 \u00d7 60 oe' },
  { what: "Wingdings 2's heavy asterisk", text: '\u2022 \uf0dd The answer', pieces: [['AB+Arial', '\u2022'], ['CD+Wingdings2', '\uf0dd'], ['AB+Arial', 'The answer']], via: 'glyphs', want: '\u2022 \u2731 The answer' },
  /* Symbol's own encoding beyond the maths table (live: "x = 3x ⇐ x = 3") */
  { what: "Symbol's double left arrow", text: 'x = 3x \uf0dc x = 3', pieces: [['AB+Arial', 'x = 3x'], ['SymbolMT', '\uf0dc'], ['AB+Arial', 'x = 3']], via: 'words', want: 'x = 3x \u21d0 x = 3' },
  /* MT Extra's recurring dot, its family named with a space (OCR) and with a hyphen (AQA) */
  { what: "MT Extra's recurring dot (\"MT Extra\")", text: 'accept 0.7\uf026 oe', pieces: [['AB+Arial', 'accept 0.7'], ['ABCDEE+MT Extra', '\uf026'], ['AB+Arial', 'oe']], via: 'fix', want: 'accept 0.7\u0307 oe' },
  { what: "MT Extra's recurring dot (\"MT-Extra\")", text: 'accept 164.9\uf026 for 165', pieces: [['AB+Arial', 'accept 164.9'], ['CD+MT-Extra', '\uf026'], ['AB+Arial', 'for 165']], via: 'fix', want: 'accept 164.9\u0307 for 165' }];
function faults(read, plant) {
  const M = load(read, plant); if (!M) return [SRC + ': the text a planted break edits is gone (update tools/checks/glyph-maps.js)'];
  const PUA = require('../lib/site-re.js')('js/shared-lost.js', 'LOST_GLYPH_'), out = [];
  CASES.forEach(c => { const pieces = c.pieces.map(([family, t], i) => ({ pg: 0, top: 10, left: 10 + 40 * i, family, t }));
    const got = c.via === 'glyphs' ? M.fontGlyphs(c.text, pieces, /Wingdings/i) : c.via === 'words' ? M.fontGlyphs(c.text, pieces) : M.fontFix(c.text, pieces);
    if (PUA.test(got) || got !== c.want) out.push(c.what + ' is not read: ' + JSON.stringify(got) + ', want ' + JSON.stringify(c.want)); });
  return out;
}
module.exports = {
  fail: 'a font glyph a scheme key holds is left private (tools/lib/paper-maths.js DINGS, FONT_MAPS)', pass: "scheme keys' Wingdings 2 and MT Extra glyphs read by their fonts",
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: "Symbol's double left arrow unmapped", p: 'dc' }, { what: "Wingdings 2's heavy cross unmapped", p: 'd3' }, { what: "MT Extra's spaced name unknown", p: 'spaced' }],
};
if (require.main === module) {
  const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('glyph-maps: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  console.log('glyph-maps: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
