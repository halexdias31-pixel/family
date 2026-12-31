/* @family. — tools/checks/ms-first-letter.js A QUESTION READ WHOLE BEFORE ITS (b) IS ITS (a) (paper walk, 31 Dec: STA KS2 2008 Paper 2's
   "3  Here are two clock faces…", its 3a box under the first clock, read as 3 and 3b, so the scheme's 3a was never placed and 3 had none):
   tools/gen/paper-pdfs.js firstOf names it (a), as it names "(a)" before "(a)(ii)" (a)(i). A question with no (b), or with its (a), stays.
   Planted: the whole question left as it was read. because: should.true */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const of = plant ? (at => p => (at.has(p + 'ii') && !at.has(p + 'i') ? p + 'i' : p)) : P.firstOf, out = [];
  const f = of(new Set(['2', '3', '3b', '4', '4a', '4b', '5a', '5aii']));
  const want = { 2: '2', 3: '3a', '3b': '3b', 4: '4', '4a': '4a', '5a': '5ai' };
  Object.keys(want).forEach(k => { if (f(k) !== want[k]) out.push(k + ' read as ' + f(k) + ', not ' + want[k]); });
  return out;
}
module.exports = { run, breaks: [{ what: 'the whole question left as read', p: 'none' }], fail: 'a question read whole before its (b) is not its (a)', pass: 'a question read whole before its (b) is its (a)' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('ms-first-letter: ' + x)); console.log('ms-first-letter: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
