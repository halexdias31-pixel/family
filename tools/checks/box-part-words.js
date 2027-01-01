/* @family. — tools/checks/box-part-words.js A BOX THAT ASKS NOTHING OF ITS OWN IS NO PART (STA KS2 2018 Paper 2 Q21: "Calculate the value of
   each shape." over two "=  1 mark" lines, each beside a shape in the one figure; read as 21a with everything and 21b "=" alone):
   tools/gen/paper-pdfs.js boxParts sets the words above the first box under the question's start (S-) where a part has, beside its mark, no
   letter or digit, each part its own box line (each marked by its own key), and splits one whose parts each ask something as before. Planted: the rule taken out. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const out = []; let src = fs.readFileSync(path.join(__dirname, '../gen/paper-pdfs.js'), 'utf8');
  if (plant) src = src.replace('if (!parts.some(bare)) return parts;', 'return parts;');
  const fn = (src.match(/const BOX_MARK = [^\n]*\nfunction boxParts\(q\) \{[\s\S]*?\n\}/) || [])[0];
  if (!fn) return ['boxParts is not found in tools/gen/paper-pdfs.js'];
  const boxParts = new Function(fn + '\nreturn boxParts;')(), M = '                  1 mark';
  const q21 = boxParts([{ q: '21', part: '', id: 'Q-X-21', text: 'Calculate the value of each shape.\n        =\n' + M + '\n        =\n' + M }]).map(x => x.id).join();
  const q3 = boxParts([{ q: '3', part: '', id: 'Q-X-3', text: 'Write 5 + 2\n' + M + '\nWrite 4 tens\n' + M }]).map(x => x.id).join();
  if (q21 !== 'S-Q-X-21,Q-X-21a,Q-X-21b') out.push('a box that asks nothing was not set under its question\'s start: ' + q21);
  const st = boxParts([{ q: '21', part: '', id: 'Q-X-21', text: 'Calculate the value of each shape.\n        =\n' + M + '\n        =\n' + M }]);
  if (!/Calculate/.test((st[0] || {}).text || '') || /Calculate/.test((st[1] || {}).text || '')) out.push('the question\'s words are not its start\'s alone');
  if (q3 !== 'Q-X-3a,Q-X-3b') out.push('a question whose boxes each ask something was not split: ' + q3);
  return out;
}
module.exports = { run, fail: 'a part of only an answer line\'s symbols is made', pass: 'a box that asks nothing is no part; boxes that each ask are', breaks: [{ what: 'the rule taken out', p: 'off' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('box-part-words: ' + x));
  console.log('box-part-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
