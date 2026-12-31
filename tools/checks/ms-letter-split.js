/* @family. — tools/checks/ms-letter-split.js A PART'S SCHEME NEVER HOLDS ITS NEXT PART'S (STA KS2 2008 Reading: 27a's guidance ran on into
   "b)   Copy the information…", 27b had none): tools/gen/paper-pdfs.js nextLetterSplit gives the later part the lines from its letter on.
   Planted: no split. because: should.true */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const f = plant ? g => g : P.nextLetterSplit, out = [];
  const got = f([{ place: '27a', answer: 'a) Copy the one word.\nAward 1 mark for: estimated.\n      b)       Copy the information.\nAward 1 mark for: 193mm.' }, { place: '27b', answer: '' }, { place: '28', answer: 'Award 1 mark.' }]);
  if (!/193mm/.test(got[1].answer) || /193mm/.test(got[0].answer) || !/estimated/.test(got[0].answer) || got[2].answer !== 'Award 1 mark.') out.push('a part\'s scheme still holds its next part\'s: ' + JSON.stringify(got));
  return out;
}
module.exports = { run, breaks: [{ what: 'no split', p: 'none' }], fail: 'a part\'s scheme holds its next part\'s', pass: 'a part\'s scheme ends where its next part\'s begins' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('ms-letter-split: ' + x)); console.log('ms-letter-split: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
