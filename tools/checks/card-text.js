/* @family. — tools/checks/card-text.js A TEXT ENDS AT A SENTENCE END (owner, 13 Dec: long notes cut mid-word): js/view.js sentenceEnd_, run on
   made-up texts: one cut mid-sentence after an ended sentence ends at that sentence; one that ends cleanly, or has no sentence end, is whole;
   textBody_ and a card's body both read it. Planted: the rule off. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let v = read('js/view.js'), sh = read('js/shell.js'); if (plant && plant.p === 'off') v = v.replace('return m && /', 'return false && /');
  const src = (/^const sentenceEnd_ = [^\n]*/m.exec(v) || [''])[0], C = {}, out = [];
  try { vm.runInNewContext(src + '; this.r = [sentenceEnd_("Sweep the hall. Then the stairs need a clean before the guests slee"), sentenceEnd_("All done."), sentenceEnd_("no stop here at all"), sentenceEnd_("She said \\"go.\\" Then left the ro")].join("|");', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'Sweep the hall.|All done.|no stop here at all|She said "go."') out.push('js/view.js sentenceEnd_ does not end a cut text at its last sentence: ' + C.r);
  if (!/i === blocks\.length - 1 \? sentenceEnd_\(b\.p\)/.test(v) || !/sayLines_\(sentenceEnd_\(x\[f\]\)\)/.test(sh)) out.push('a text tag (textBody_, a card\'s body) does not end at a sentence end');
  return out;
}
module.exports = { run, fail: 'a text tag is cut mid-word', pass: 'every text tag ends at a sentence end, or is whole', breaks: [{ what: 'the rule off', p: 'off' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-text: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-text: planted break not caught: ' + missed.join(', '));
  console.log('card-text: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
