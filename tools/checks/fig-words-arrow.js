/* @family. — tools/checks/fig-words-arrow.js A PROGRAM PRINTED AS WORDS IS ITS FIGURE, WHATEVER ARROW IT ASSIGNS WITH (1 Jan: AQA 8525 June
   2025 1A/1B/1C's Figure 7, a subroutine in pseudo-code, "x 🡨 number MOD 2", AQA's own arrow U+1F868 read as printed, so js/shared-lost.js
   FIG_WORDS_ saw two program lines, not three, and Q7 with all its parts was withheld for a figure it shows): the caption and three lines of a
   program are a figure whether it assigns with "🡨", "←", "⟵" or "="; lines of words under a caption that are no program still need their
   figure. Planted: the arrow taken out of the rule.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '..', '..', 'js', 'shared-lost.js');
function load(plant) { let src = fs.readFileSync(F, 'utf8'); if (plant) { const t = src.replace('|\\ud83e\\udc68|', '|'); if (t === src) throw new Error('plant found nothing to change'); src = t; }
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, require); return m.exports; }
const PROG = a => '<p>Figure 7 shows a subroutine written in pseudo-code.</p><p>Figure 7</p><p>SUBROUTINE testSub(number)</p><p>OUTPUT number</p><p>x ' + a + ' number MOD 2</p><p>OUTPUT x</p><p>IF x = 0 THEN</p>';
function run(read, tracked, plant) {
  const L = load(plant && plant.p), out = [];
  ['\ud83e\udc68', '\u2190', '\u27f5'].forEach(a => { const t = L.lostTokens_({ html: PROG(a) }); if (t.indexOf('~words') === -1 || t.indexOf('~fig') !== -1) out.push('a program assigning with "' + a + '" is not read as its figure: ' + t.join(' ')); });
  const t = L.lostTokens_({ html: '<p>Use the information in Figure 3.</p><p>Figure 3</p><p>x</p><p>y</p>' });
  if (t.indexOf('~fig') === -1) out.push('a caption with no program or words under it is taken as its figure');
  return out;
}
module.exports = { run, fail: 'a program printed as words is withheld for a figure it shows', pass: 'a program printed as words is its figure, whatever arrow it assigns with',
  breaks: [{ what: 'the arrow taken out of the rule', p: 'arrow' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('fig-words-arrow: ' + x));
  miss.forEach(b => console.error('fig-words-arrow: break not caught: ' + b.what));
  const bad = o.length || miss.length; console.log('fig-words-arrow: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
