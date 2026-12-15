/* @family. — tools/checks/ms-qu-heads.js A SCHEME'S "Qu N" HEADS AND NOTES (15 Dec: Pearson's 9MA0 June 2024 Paper 31 scheme heads each question
   "Qu 6   Scheme   Marks   AO", and every part read under question 1, its Notes taken for the next question's answers): tools/gen/paper-pdfs.js
   quHeads turns each head into its number and drops each Notes block to the next head; a scheme with no such heads is left as it was.
   Made-up text; planted: the heads not read, and the notes kept. because: owner (never a wrong score: a note is no key) */
'use strict';
const T = ['Qu 1                Scheme                 Marks   AO', '  (a)  X~B(10, 1/6)  M1', '  (b)  0.775  A1', '                     Notes', '  (a) M1 for the model', '  (b) A1 for awrt 0.775',
  '\fQu 2                Scheme                 Marks   AO', '  (a)  0.33   B1', '                     Notes', '  (a) B1 for 0.33 only'].join('\n');
function faults(plant) {
  let q = require('../gen/paper-pdfs.js').quHeads;
  if (plant === 'heads') q = t => t; if (plant === 'notes') q = t => t.replace(/^\f?[ \t]*Qu(?:estion)?\.?[ \t]+(\d{1,2})[ \t]{2,}Scheme\b.*$/gm, '$1');
  const out = [], got = q(T), lines = got.split('\n').map(l => l.replace(/^\f/, ''));
  if (lines[0].trim() !== '1' || !lines.some(l => l.trim() === '2')) out.push('a "Qu N   Scheme" head is not its number alone: ' + JSON.stringify(lines.filter(l => /^\s*(Qu|\d)/.test(l))));
  if (/for the model|for awrt|for 0\.33 only/.test(got)) out.push('a Notes block under a question was kept as if answers');
  if (!/0\.775/.test(got) || !/0\.33   B1/.test(got)) out.push('an answer of the scheme table was dropped');
  if (q('1   (a)  5   B1\nNotes\n(a) for 5') !== '1   (a)  5   B1\nNotes\n(a) for 5') out.push('a scheme with no "Qu N" heads was changed');
  return out;
}
module.exports = { fail: 'a scheme\'s question heads or notes are misread', pass: '"Qu N   Scheme" heads read as numbers, their Notes no answers',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the heads not read', p: 'heads' }, { what: 'the notes kept', p: 'notes' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('ms-qu-heads: ' + x)); console.log('ms-qu-heads: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
