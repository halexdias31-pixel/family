/* @family. — tools/lib/pdf-glyphs.js A SYMBOL FONT'S CHARACTER KEPT (1 Jan: 383 questions withheld as "server can not mark it: key lost", their
   keys holding a PDF font's private-use character, U+F0B7 for Symbol's bullet, U+F0B1 its ±, U+F0AE its arrow): pdftotext gives a symbol
   font's code as U+F000 + the code, with no font. Each private-use character of the PDF is looked up with the font PyMuPDF reads it set in
   (tools/pdf-glyph-fonts.py); where that is one font, and the font one the Unicode Consortium maps (data/glyph-maps.json, gen card
   world:unicode-mappings; a subset's "ABCDEF+" and its style dropped, SymbolMT read as Symbol), the character becomes the mapped one. A character
   set in two fonts, or in a font with no mapping, stays as it was: lost still (Wingdings 1-3 and Webdings mapped since, by Unicode's own encoding of them, WG2 N4384). tools/checks/pdf-glyphs.js */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PY = path.join(ROOT, 'tools', 'pdf-glyph-fonts.py');
/* a symbol font's code as pdftotext gives it: U+F000 + the code (a byte), the second byte the font's own code */
const SYM_PUA = /[\uF000-\uF0FF]/;
let MAPS = null; const maps = () => MAPS || (MAPS = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'glyph-maps.json'), 'utf8')).fonts || {}; } catch (e) { return {}; } })());
/* a font's family as the mappings name it: "MTCPGA+SymbolMT" -> "Symbol", "ZapfDingbats-Regular" -> "ZapfDingbats", "Wingdings 2" -> "Wingdings2" */
const family = (f, known) => { const n = String(f || '').replace(/^[A-Z]{6}\+/, '').replace(/[-,].*$/, '').replace(/\s+/g, ''); /* ("Wingdings 2" as OCR's schemes name it, 1 Jan) */ return known.find(k => n === k || n === k + 'MT' || n === k + 'PS') || null; };
/* what each private-use character of these fonts is: { char -> its Unicode } (pure: the fonts by character, the mappings) */
function swaps(fontsBy, M) { const known = Object.keys(M || {}), out = {};
  Object.entries(fontsBy || {}).forEach(([hex, fonts]) => { const fams = [...new Set((fonts || []).map(f => family(f, known)))]; if (fams.length !== 1 || !fams[0]) return;
    const ch = String.fromCodePoint(Number('0x' + hex)); if (!SYM_PUA.test(ch)) return; const u = (M[fams[0]] || {})[hex.slice(-2)]; if (u) out[ch] = u; });
  return out; }
/* (Symbol's arrow extender, BE, set before its arrowhead, AE, is that arrow's shaft: the arrow alone, 1 Jan: OCR H432's "→" kept as \uF0BE\uF0AE) */
const SHAFT = /\uF0BE+(?=\uF0AE)/g;
const apply = (text, S) => Object.keys(S).length ? String(text).replace(S['\uF0AE'] ? SHAFT : /(?!)/g, '').replace(new RegExp(SYM_PUA.source, 'g'), c => S[c] || c) : text;
/* a PDF's text with its symbol fonts' characters kept; the text as it was where PyMuPDF can not read the PDF */
function unPrivate(text, pdf) {
  if (!SYM_PUA.test(String(text))) return text;
  const r = require('child_process').spawnSync('python3', ['-P', '-W', 'ignore', PY, pdf], { encoding: 'utf8', maxBuffer: Infinity });
  if (r.status || r.error) return text; let by = {}; try { by = JSON.parse(r.stdout); } catch (e) { return text; }
  return apply(text, swaps(by, maps())); }
/* A KEPT TEXT READ AGAIN WHEN THE MAPPINGS GROW (1 Jan: Wingdings mapped, 159 keys holding only its tick kept as read before): a kept text
   (<file>.txt) holding a symbol font's private character, its stamp (<file>.txt.g) not today's mappings' hash, is stale once; the stamp is
   written as it is found so, so a character no mapping holds is not read again each run (tools/gen/paper-pdfs.js keptFresh) */
/* (the mappings and these rules: a rule changed reads them again too) */
let MAPS_SUM = null; const mapsSum = () => MAPS_SUM || (MAPS_SUM = require('crypto').createHash('sha1').update(JSON.stringify(maps()) + fs.readFileSync(__filename, 'utf8')).digest('hex'));
function stale(file) { let k = ''; try { k = fs.readFileSync(file + '.txt', 'utf8'); } catch (e) { return false; } if (!SYM_PUA.test(k)) return false;
  let was = ''; try { was = fs.readFileSync(file + '.txt.g', 'utf8'); } catch (e) { was = ''; } if (was === mapsSum()) return false;
  fs.writeFileSync(file + '.txt.g', mapsSum()); return true; }
module.exports = { unPrivate, swaps, apply, family, stale };
