/* @family. — tools/checks/pdf-glyphs.js A SYMBOL FONT'S CHARACTER KEPT (1 Jan: 383 keys withheld, "key lost", for a PDF font's private-use
   character). tools/lib/pdf-glyphs.js on made-up fonts: Symbol's U+F0B7 and U+F0B1 (a subset's prefix, SymbolMT) become • and ±, as
   data/glyph-maps.json (the Unicode Consortium's mapping) says; a character set in two fonts, and a bracket piece stay; Wingdings' arrow and tick and
   Wingdings 2's tick become 🡪 ✓ 🗸 (Unicode's Wingdings encoding, WG2 N4384); the paper reader calls it on every PDF's text (tools/gen/paper-pdfs.js pdfTextOf). Planted: the font not read (every font taken
   as Symbol); the reader not calling it. because: world:unicode-mappings */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [], G = require('../lib/pdf-glyphs.js');
  const M = JSON.parse(rd('data/glyph-maps.json')).fonts || {};
  if (!M.Symbol || M.Symbol.b7 !== '\u2022') return ['data/glyph-maps.json does not map Symbol\'s bullet (B7) to U+2022'];
  if (!M.Wingdings || M.Wingdings.fc !== '\u2713' || !M.Wingdings2 || M.Wingdings2['50'] !== '\u{1F5F8}') return ['data/glyph-maps.json does not map Wingdings\' tick (FC) to U+2713 and Wingdings 2\'s (50) to U+1F5F8 (WG2 N4384)'];
  const fam = p === 'font' ? () => 'Symbol' : null;
  const by = { f0b7: ['ABCDEF+SymbolMT'], f0b1: ['Symbol'], f0e0: ['MTCPGA+Wingdings-Regular'], f0b4: ['Symbol', 'Wingdings-Regular'], f0e7: ['Symbol'], f0fc: ['Wingdings-Regular'], f050: ['XYZABC+Wingdings2'] };
  const S = p === 'font' ? Object.fromEntries(Object.keys(by).map(h => [String.fromCodePoint(parseInt(h, 16)), M.Symbol[h.slice(2)]]).filter(x => x[1])) : G.swaps(by, M);
  const got = G.apply('a\uF0B7b \uF0B1 c\uF0E0d \uF0B4 \uF0E7 \uF0FC \uF050', S);
  if (got !== 'a\u2022b \u00B1 c\u{1F86A}d \uF0B4 \uF0E7 \u2713 \u{1F5F8}') out.push('tools/lib/pdf-glyphs.js reads "a\\uF0B7b \\uF0B1 c\\uF0E0d \\uF0B4 \\uF0E7" as ' + JSON.stringify(got) + ', not the bullet, ±, Wingdings\' arrow and the two fonts\' ticks kept, the two-font and bracket characters as they were');
  /* (a family named with a space, "Wingdings 2", OCR's schemes; Symbol's arrow shaft before its head, the arrow alone) */
  const mod0 = (a, z) => { const src = rd('tools/lib/pdf-glyphs.js').replace(a, z), mod = { exports: {} }; new Function('module', 'exports', 'require', '__filename', '__dirname', src)(mod, mod.exports, require, path.join(ROOT, 'tools', 'lib', 'pdf-glyphs.js'), path.join(ROOT, 'tools', 'lib')); return mod.exports; };
  const G2 = p === 'space' ? mod0(".replace(/\\s+/g, '')", '') : p === 'shaft' ? mod0(".replace(S['\\uF0AE'] ? SHAFT : /(?!)/g, '')", '') : G;
  const S2 = G2.swaps({ f096: ['XYZABC+Wingdings 2'], f0be: ['Symbol'], f0ae: ['Symbol'] }, M), sp = G2.apply('NO\uF096 A \uF0BE\uF0BE\uF0AE B', S2);
  if (sp !== 'NO' + M.Wingdings2['96'] + ' A ' + M.Symbol.ae + ' B') out.push('"Wingdings 2" and Symbol\'s arrow shaft read as ' + JSON.stringify(sp));
  const self = rd('tools/lib/pdf-glyphs.js'); if ((p === 'rules' ? self.replace(" + fs.readFileSync(__filename, 'utf8')", '') : self).indexOf("JSON.stringify(maps()) + fs.readFileSync(__filename, 'utf8')") < 0) out.push('tools/lib/pdf-glyphs.js: a kept text is not read again when its rules change');
  /* a kept text holding one is read again once, when the mappings change, never each run */
  const os = require('os'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'glyphs-')), f = path.join(d, 'x.ms.pdf'); fs.writeFileSync(f + '.txt', 'tick \uF0FC'); fs.writeFileSync(path.join(d, 'y.ms.pdf.txt'), 'plain');
  const once = [G.stale(f), G.stale(f), G.stale(path.join(d, 'y.ms.pdf'))].join(' '); if (once !== 'true false false') out.push('a kept text holding a symbol font\'s character read as stale ' + once + ', not once');
  let R = rd('tools/gen/paper-pdfs.js'); if (p === 'stale') R = R.replace("if (require('../lib/pdf-glyphs.js').stale(file)) return false;", '');
  if (R.indexOf("if (require('../lib/pdf-glyphs.js').stale(file)) return false;") === -1) out.push('tools/gen/paper-pdfs.js keeps a text read before the mappings grew (pdf-glyphs stale)'); if (p === 'call') R = R.replace("require('../lib/pdf-glyphs.js').unPrivate(t, src)", 't');
  if (!/t = require\('\.\.\/lib\/pdf-glyphs\.js'\)\.unPrivate\(t, src\)/.test(R)) out.push('tools/gen/paper-pdfs.js does not keep a PDF\'s symbol fonts\' characters (pdf-glyphs unPrivate)');
  return out;
}
module.exports = { run, fail: 'a PDF symbol font\'s characters are lost', pass: 'a PDF symbol font\'s characters are kept where its font is mapped',
  breaks: [{ what: 'the font not read', p: 'font' }, { what: 'the reader not calling it', p: 'call' }, { what: 'a kept text never read again', p: 'stale' }, { what: 'a family named with a space', p: 'space' }, { what: 'the arrow shaft kept', p: 'shaft' }, { what: 'a rule change not reading texts again', p: 'rules' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('pdf-glyphs: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('pdf-glyphs: break not caught: ' + b.what)); console.log('pdf-glyphs: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
