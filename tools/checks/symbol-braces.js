/* @family. — tools/checks/symbol-braces.js A SYMBOL BRACE IS A BRACE (30 Dec: Edexcel 9MA0 June 2024's mark schemes print their implied
   working in Symbol's braces, "{k = }12", "{X = 0} ∪ {X ≥ 9}", at its private codes U+F07B/F07D: no font map named them, so every such
   key was withheld for a lost glyph). The font map reads them, and a maths text kept before the map learned them is read so too; planted.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const PLANTS = ['map', 'kept', 'named', 'title'];
function faults(plant) {
  const out = []; let maths = R('tools/lib/paper-maths.js'), src = R('tools/gen/paper-pdfs.js');
  if (plant === 'map') maths = maths.replace(" 0x7b: '{', 0x7d: '}',", '');
  if (plant === 'kept') src = src.replace(".replace(/\\uf07b/g, '{').replace(/\\uf07d/g, '}')", '');
  if (plant === 'named') src = src.replace("chain.papers.forEach(x => { if (/^P-/.test(x.paper_id) && /\\bmath/i.test(String(x.name || ''))) mathsPapers.add(x.paper_id); });", '');
  if (src.indexOf("chain.papers.forEach(x => { if (/^P-/.test(x.paper_id) && /\\bmath/i.test(String(x.name || ''))) mathsPapers.add(x.paper_id); });") < 0) out.push('a past paper the chain names as maths, no row of it held yet, is read as words: its brackets kept as lost glyphs (9MA0 June 2023 P2)');
  if (plant === 'title') src = src.replace('MATHS_TITLE = /', 'MATHS_TITLE_OFF = /');
  { const m = /const MATHS_TITLE = (\/.*\/m), TITLE_SPAN/.exec(src), re = m && eval(m[1]);
    if (!re || !re.test('\n\nAS\nFURTHER MATHEMATICS\n'.replace('AS\n', 'AS ')) || re.test('Use of mathematics in physics')) out.push('a paper whose cover is titled MATHEMATICS, its chain unnamed, is read as words (AQA 7366 June 2022 2S)'); }
  if (!/ 0x7b: '\{', 0x7d: '\}',/.test(maths)) out.push("the font map has no Symbol brace: a scheme's \"{k = }12\" reads with a lost glyph");
  const m = /const lim = t => \{ if \(t\.startsWith\(MATHS_MARK\) \|\| isMaths\(file\)\) (t = t[^;]*;)/.exec(src);
  let t = '\uf07bk = \uf07d12';
  if (m) { try { eval(m[1]); } catch (e) { /* read as no rule */ } }
  if (/[\uf07b\uf07d]/.test(t)) out.push('a maths text kept before the font map learned the braces keeps their lost glyphs');
  return out;
}
module.exports = { fail: "a maths scheme's Symbol braces read as lost glyphs, its keys withheld", pass: "a maths scheme's Symbol braces read as braces",
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: p + ' taken out', p })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('symbol-braces: ' + x)); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  if (f.length) { console.error(f.join('\n')); process.exit(1); } console.log('symbol-braces: ok'); }
