/* @family. — tools/checks/fig-words.js A FIGURE NEVER CARRIES ITS QUESTION'S SENTENCE (tools/lib/fig-words.js; 1MA1 June 2024 2H 1): the
   sentence drawn on one line, word by word or whole, leaves the figure; its labels stay; every figure the importer draws passes it
   (tools/content.js figures). Planted: the rule taken out of the importer; the rule reading one word at a time. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const out = [], C = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8'), F = require('../lib/fig-words.js');
  if (plant === 'wire' || !/require\('\.\/lib\/fig-words\.js'\)\.drop\(/.test(C)) out.push('tools/content.js does not take the question\'s sentence out of the figures it draws');
  const drop = plant === 'one' ? (s => s) : F.drop, html = '<p>ABC is a right-angled triangle.</p><p>Work out the length of CB.</p>';
  const svg = '<svg><text x="1" y="10">ABC</text><text x="9" y="10">is</text><text x="12" y="10">a</text><text x="14" y="10.2">right-angled</text><text x="40" y="10">triangle.</text><text x="5" y="50">A</text><text x="20" y="60">19 cm</text><text x="5" y="80">Not drawn accurately</text></svg>';
  const got = drop(svg, html);
  if (/right-angled|>ABC</.test(got)) out.push('a figure still carries its question\'s sentence ("ABC is a right-angled triangle.")');
  if (!/>A</.test(got) || !/19 cm/.test(got) || !/Not drawn accurately/.test(got)) out.push('a figure\'s labels were taken out with the sentence');
  return out;
}
module.exports = { fail: 'a figure carries its question\'s own sentence', pass: 'a figure holds its drawing and labels, never its question\'s sentence',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the importer not wired', p: 'wire' }, { what: 'the rule gone', p: 'one' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('fig-words: ' + x)); console.log('fig-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
