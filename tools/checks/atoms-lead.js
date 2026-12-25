/* @family. — tools/checks/atoms-lead.js A NAME IS NEVER CUT IN THE MIDDLE (live 25 Dec: "Percentage of an Amount" said "Percentage an Amount"
   because "of" was on the path): js/shell.js cardAtoms_, run, drops only whole leading words the path or an earlier tag already says.
   Planted: every said word dropped wherever it stands. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); const out = [];
  if (plant && plant.p === 'middle') sh = sh.replace('while (i < ts.length && gone(ts[i])) i++; return ts.slice(i).join', 'return ts.filter(t => !gone(t)).join');
  const g = re => (re.exec(sh) || [''])[0], src = [g(/^const CARD_WORD_GAP_ = [^\n]*/m), g(/^const cardAtoms_ = [\s\S]*?\.filter\(Boolean\); \};\n/m)];
  if (src.some(x => !x)) return ['js/shell.js: cardAtoms_ not found'];
  const C = {}; vm.runInNewContext(src.join('\n') + '\nthis.f = cardAtoms_;', C);
  const said = (pills, path) => C.f(pills.map(t => ({ say: t })), path).map(a => a.say);
  const a = said(['Percentage of an Amount'], ['Fractions of numbers']); if (a.join() !== 'Percentage of an Amount') out.push('"Percentage of an Amount" under "Fractions of numbers" is said "' + a.join() + '"');
  const b = said(['Past paper', 'Paper 1'], []); if (b.join('|') !== 'Past paper|1') out.push('"Paper 1" after "Past paper" is said "' + b.join('|') + '", not "1"');
  return out;
}
module.exports = { run, fail: 'a name is cut in the middle', pass: 'only whole leading words already said leave a tag', breaks: [{ what: 'said words dropped anywhere', p: 'middle' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('atoms-lead: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('atoms-lead: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
