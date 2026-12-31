/* @family. — tools/checks/whole-takes-parts.js A QUESTION PRINTED WHOLE TAKES ITS SCHEME'S PARTS (paper walk, 31 Dec: AQA 7672 Nov 2020 Paper 2's
   "01 Amos Oz: Don't Call it Night", 01.1 or 01.2 printed as one card, showed as its Mark scheme only its heading, the question's own words;
   AQA 7637's Bengali set texts the same): tools/gen/paper-pdfs.js wholeTakesParts gives a whole question with no scheme of its own, or one that is
   only words of the paper's questions, every part its scheme reads under it ("1a", "1.1"). Planted: a heading kept; decimal parts not read. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const out = [];
  let f = P.wholeTakesParts;
  if (plant) { const src = f.toString().replace(plant.p === 'kept' ? "if (x.answer && !echoOnly(x.answer, paperQ)) return;" : '/^(?:[a-z]|\\.\\d)/', plant.p === 'kept' ? 'if (x.answer) return;' : '/^[a-z]/');
    f = new Function('echoOnly', 'return ' + src)(P.echoOnly); }
  const qText = new Map([['Q-X-1', "Amos Oz: Don't Call it Night\nDescribe two relationships.\nor\nWrite about the town.\nSavyon Liebrecht: Horses on the Highway"], ['Q-X-2', 'Explain the tension between reality and imagination.']]);
  const ans = new Map([['1', "Amos Oz: Don't Call it Night"], ['1.1', 'Possible content: the father figures.'], ['1.2', 'Possible content: the southern town.'], ['2', 'Savyon Liebrecht: Horses on the Highway'], ['2.1', 'Possible content: madness.'], ['3a', 'Possible content: the army.']]);
  const got = [{ id: 'Q-X-1', place: '1', answer: ans.get('1') }, { id: 'Q-X-2', place: '2', answer: ans.get('2') }, { id: 'Q-X-3', place: '3', answer: '' }, { id: 'Q-X-4', place: '4', answer: 'Award one mark for a date.' }];
  f(got, ans, qText);
  if (!/father figures/.test(got[0].answer) || !/southern town/.test(got[0].answer)) out.push('a whole question whose scheme is its heading kept "' + got[0].answer + '"');
  if (!/madness/.test(got[1].answer)) out.push('a whole question whose heading was read onto the question before it kept "' + got[1].answer + '"');
  if (!/the army/.test(got[2].answer)) out.push('a whole question with no scheme of its own took none of its parts');
  if (got[3].answer !== 'Award one mark for a date.') out.push('a question with guidance of its own lost it: "' + got[3].answer + '"');
  return out;
}
module.exports = { run, breaks: [{ what: 'a heading kept as the scheme', p: 'kept' }, { what: 'decimal parts not read', p: 'decimal' }], fail: 'a question printed whole shows its heading as its Mark scheme', pass: 'a question printed whole takes its scheme\'s parts' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('whole-takes-parts: ' + x)); console.log('whole-takes-parts: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
