/* @family. — tools/checks/symbol-signs.js A MATHS SIGN SET IN A CUSTOM-ENCODED SymbolMT SUBSET IS READ (29 Dec: Pearson's 9MA0 June 2024
   Paper 1 printed "y = 3|x − 2| + 5" in a SymbolMT subset with no ToUnicode, its codes control codes numbered afresh on each page; the text
   read "y 3x2 5", and every equation of the paper lost its =, −, +; Paper 32's MathType Euclid Math Two "t ⩾ 1" read as a private glyph,
   withheld). tools/lib/pdf-encodings.js repairToUnicode gives such a font a ToUnicode from its /Differences glyph names (SYMBOLMT_GLYPHS)
   and maps Euclid Math Two's private codes to ≤ ≥; tools/gen/paper-pdfs.js inPic lets a redrawn equation, read from the PDF as printed, hold
   its line though the line now has the signs the picture lacks. A made-up PDF (two pages, the same code naming two glyphs) read by pdftotext
   from the mended copy, and made-up lines beside a made-up picture. Planted: a glyph name unread, the font left unmended, the codes read
   once for the whole file, the Euclid map gone, the picture's lost signs counted. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), Module = require('module'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const load = (rel, src) => { const file = path.join(ROOT, rel), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
/* a made-up PDF: page 1 prints "y \x1d 3 \x1e 2" in a subset where 29 is g32 (=), 30 is g16 (−); page 2 "a \x1d b" where 29 is g14 (+);
   and a Type0 font whose ToUnicode maps its glyph 1 to U+F085 named Euclid Math Two */
function pdf() {
  const objs = [], add = s => { objs.push(s); return objs.length; };
  const catalog = add(''), pages = add('');
  const enc1 = add('<< /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [ 29 /g32 /g16 ] >>');
  const enc2 = add('<< /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [ 29 /g14 ] >>');
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /ABCDEF+SymbolMT /FirstChar 29 /LastChar 30 /Widths [ 549 549 ] /Encoding ' + enc1 + ' 0 R >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /GHIJKL+SymbolMT /FirstChar 29 /LastChar 29 /Widths [ 549 ] /Encoding ' + enc2 + ' 0 R >>');
  const tm = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const cm = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName /X def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfchar\n<0001> <F085>\nendbfchar\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
  const tu = add('<< /Length ' + cm.length + ' >>\nstream\n' + cm + '\nendstream');
  const desc = add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /MNOPQR+EuclidMathTwo /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 600 >>');
  const f3 = add('<< /Type /Font /Subtype /Type0 /BaseFont /MNOPQR+EuclidMathTwo /Encoding /Identity-H /DescendantFonts [ ' + desc + ' 0 R ] /ToUnicode ' + tu + ' 0 R >>');
  const c1 = 'BT /T 12 Tf 72 700 Td (y ) Tj /S 12 Tf <1d> Tj /T 12 Tf ( 3 ) Tj /S 12 Tf <1e> Tj /T 12 Tf ( 2 t ) Tj /E 12 Tf <0001> Tj /T 12 Tf ( 1) Tj ET';
  const c2 = 'BT /T 12 Tf 72 700 Td (a ) Tj /S 12 Tf <1d> Tj /T 12 Tf ( b) Tj ET';
  const s1 = add('<< /Length ' + c1.length + ' >>\nstream\n' + c1 + '\nendstream'), s2 = add('<< /Length ' + c2.length + ' >>\nstream\n' + c2 + '\nendstream');
  const p1 = add('<< /Type /Page /Parent ' + pages + ' 0 R /MediaBox [0 0 612 792] /Contents ' + s1 + ' 0 R /Resources << /Font << /T ' + tm + ' 0 R /S ' + f1 + ' 0 R /E ' + f3 + ' 0 R >> >> >>');
  const p2 = add('<< /Type /Page /Parent ' + pages + ' 0 R /MediaBox [0 0 612 792] /Contents ' + s2 + ' 0 R /Resources << /Font << /T ' + tm + ' 0 R /S ' + f2 + ' 0 R >> >> >>');
  objs[catalog - 1] = '<< /Type /Catalog /Pages ' + pages + ' 0 R >>'; objs[pages - 1] = '<< /Type /Pages /Kids [ ' + p1 + ' 0 R ' + p2 + ' 0 R ] /Count 2 >>';
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(Buffer.byteLength(out, 'latin1')); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalog + ' 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  return Buffer.from(out, 'latin1');
}
function faults(read, plant) {
  const out = []; let enc = read('tools/lib/pdf-encodings.js'), pp = read('tools/gen/paper-pdfs.js');
  if (plant === 'name') enc = enc.replace("g14: '+', g16: '\\u2212', g32: '='", "g14: '+', g16: '\\u2212', g99: '='");
  if (plant === 'mend') enc = enc.replace('if (cm) news.push([num0, body, cm]);', 'if (cm) void 0;');
  if (plant === 'once') enc = enc.replace("const e = differencesOf(body, obj), cm = e && namedCmap(e.map, SYMBOLMT_GLYPHS);", "const e = [...obj.values()].map(b => differencesOf(b, obj)).filter(Boolean).reduce((a, b) => ({ map: Object.assign({}, b.map, a.map) })), cm = e && namedCmap(e.map, SYMBOLMT_GLYPHS);");
  if (plant === 'euclid') enc = enc.replace("const EUCLID_TWO_DST = { F084: '\\u2264', F085: '\\u2265' };", "const EUCLID_TWO_DST = { F084: '\\uf084', F085: '\\uf085' };");
  if (plant === 'pic') pp = pp.replace("map(x => (lost ? x.replace(PIC_SIGNS, '') : x))", "map(x => x)");
  /* the mended copy, read by pdftotext */
  let text = '';
  try { const E = load('tools/lib/pdf-encodings.js', enc), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'symsigns-')), f = path.join(dir, 'p.pdf'), b = pdf(), m = E.repairToUnicode(b);
    fs.writeFileSync(f, m || b); text = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' }); fs.rmSync(dir, { recursive: true, force: true }); }
  catch (e) { return ['the made-up paper could not be mended and read: ' + e.message]; }
  const pages = text.split('\f').map(p => p.replace(/\s+/g, '')); /* (the made-up fonts carry no widths: the words run together) */
  if (!/y=3−2/.test(pages[0] || '')) out.push('a SymbolMT subset\'s signs not read from its glyph names: ' + JSON.stringify(pages[0]));
  if (!/a\+b/.test(pages[1] || '')) out.push('a code read by another page\'s subset: ' + JSON.stringify(pages[1]));
  if (!/t≥1/.test(pages[0] || '')) out.push('Euclid Math Two\'s greater-or-equal left a private glyph: ' + JSON.stringify(pages[0]));
  /* a redrawn equation holds its line, signs and all; a picture that prints its own signs holds no line that differs by them */
  const P = load('tools/gen/paper-pdfs.js', pp);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>y</text><text>8</text><text>x</text><text>5</text></svg>';
  const fig = { q: 7, page: 1, clip: [0, 0, 10, 10], svg, words: ['y', '8', 'x', '5'], name: null }, w = { id: 'Q-X-1-7', html: '<p>The curve has equation</p><p>y = 8x − 5</p><p>Find A.</p>' };
  let got = '';
  try { P.withFigs(w, { place: '7', words: '' }, [fig], new Set()); got = String(w.html); } catch (e) { got = 'threw: ' + e.message; }
  if (/y = 8x − 5/.test(got) || !/Find A/.test(got)) out.push('a redrawn equation did not hold its line read with the signs the picture lacks: ' + JSON.stringify(got.replace(/<svg[\s\S]*?<\/svg>/g, '[svg]')));
  const fig2 = Object.assign({}, fig, { words: ['y', '=', '8', 'x', '5'] }), w2 = { id: 'Q-X-1-7', html: '<p>The curve has equation</p><p>y + 8x = 5</p><p>Find A.</p>' };
  let got2 = ''; try { P.withFigs(w2, { place: '7', words: '' }, [fig2], new Set()); got2 = String(w2.html); } catch (e) { got2 = 'threw: ' + e.message; }
  if (!/y \+ 8x = 5/.test(got2)) out.push('a line differing by signs dropped beside a picture that prints its own signs');
  return out;
}
module.exports = { fail: 'a maths sign set in a custom-encoded font is lost', pass: 'a SymbolMT subset\'s signs and Euclid Math Two\'s ≤ ≥ are read; a redrawn equation holds its line',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a glyph name unread', p: 'name' }, { what: 'the font left unmended', p: 'mend' }, { what: 'the codes read once for the whole file', p: 'once' }, { what: 'Euclid Math Two\'s map gone', p: 'euclid' }, { what: 'the picture\'s lost signs counted', p: 'pic' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read);
  f.forEach(x => console.error('symbol-signs: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  missed.forEach(w => console.error('symbol-signs: a planted break was not caught: ' + w));
  console.log('symbol-signs: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass + '; ' + module.exports.breaks.length + ' planted breaks caught')); process.exit(f.length || missed.length ? 1 : 0); }
