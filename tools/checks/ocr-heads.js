/* @family. — tools/checks/ocr-heads.js AN OCR BOOK'S RUNNING HEADS LEAVE IT (text scan, 30 Dec: Hapgood's Service Book read "196 THE EPIPHANY",
   "THE FIRST HOUR 41" between its prayers). tools/lib/texts.js `heads`: a made-up book loses its page heads (a title that heads two pages, with its
   page number, as read or misread), its lone page numbers, and a head glued to a line's start; it keeps a section title with no page number, a
   one-off capitals line with a number, and every other line. The marked book (`ocr`) loses 300+ heads.
   Planted: the marked book read as it is; one page's title taken for a running head. because: word:shows */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '../..');
const PLANTS = [['const chapters = b => { const C = chaptersRead_(b); return b.ocr ? heads(C) : C; };', 'const chapters = b => chaptersRead_(b);'],
  ['(m[1] || m[3]) && n[key(m[2])] > 1', '(m[1] || m[3]) && n[key(m[2])] > 0']];
function load(plant) { const f = path.join(ROOT, 'tools/lib/texts.js'); let src = fs.readFileSync(f, 'utf8');
  if (plant != null) { const [a, b] = PLANTS[plant]; if (src.indexOf(a) === -1) throw new Error('the planted break did not apply: ' + a); src = src.split(a).join(b); }
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); return m.exports; }
function faults(plant) {
  let T; try { T = load(plant); } catch (e) { return [e.message]; }
  const out = [];
  const book = [['THE FIRST HOUR', 'O come, let us worship.', '42 THE FIRST HOUR', 'Glory to thee.', 'ii6'], ['THE FIRST HOUR 43', 'THE FIRST HOUR 45 And the Priest saith:', 'PSALM 90', 'ORDER OF THE BLESSING 77', 'Amen.']];
  const want = [['THE FIRST HOUR', 'O come, let us worship.', 'Glory to thee.'], ['And the Priest saith:', 'PSALM 90', 'ORDER OF THE BLESSING 77', 'Amen.']];
  const got = T.heads(book); if (JSON.stringify(got) !== JSON.stringify(want)) out.push('a made-up OCR book read as ' + JSON.stringify(got) + ', want ' + JSON.stringify(want));
  const W = T.work('orthodox'), bs = T.books('orthodox'), hb = bs.find(b => b.ocr);
  if (!hb) out.push('no book of the Orthodox texts is marked `ocr` (Hapgood\'s Service Book should be)');
  else { hb.t = W; hb.text = 'orthodox'; const n0 = T.chapters(Object.assign({}, hb, { ocr: false })).reduce((a, L) => a + L.length, 0), n1 = T.chapters(hb).reduce((a, L) => a + L.length, 0);
    if (n0 - n1 < 300) out.push('Hapgood\'s Service Book lost ' + (n0 - n1) + ' page heads (300 or more expected)'); }
  return out;
}
module.exports = { fail: 'an OCR book still reads its printed page heads, or loses a line that is not one', pass: 'an OCR book\'s running heads and page numbers leave it; every other line stays',
  run: (r, t, plant) => faults(plant ? plant.i : null), breaks: [{ what: 'the marked book read as it is', i: 0 }, { what: 'a one-off title taken for a running head', i: 1 }] };
if (require.main === module) { const o = faults(null); o.forEach(x => console.error('ocr-heads: ' + x)); const miss = module.exports.breaks.filter(b => !faults(b.i).length).map(b => b.what);
  console.log('ocr-heads: ' + (o.length || miss.length ? 'FAIL' : 'ok') + (miss.length ? ' (not caught: ' + miss.join(', ') + ')' : '')); process.exit(o.length || miss.length ? 1 : 0); }
