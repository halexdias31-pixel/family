/* @family. — tools/checks/paper-stops.js A PAPER THAT PRINTS "1." IS READ AT ITS NUMBERS (10 Dec: Medly's copies of Pearson's June 2024 A level
   maths print "1.", "12. (a)", "6." alone; none of their parts was read, and nothing was sent). A made-up paper in that layout must read
   every part through tools/gen/paper-pdfs.js stopRead, and a paper that reads whole as printed keeps that reading. because: should.true */
'use strict';
const path = require('path');
const P = require(path.join(__dirname, '../gen/paper-pdfs.js'));
const PID = 'P-9ZZ0-2406-P1';
const page = stop => [
  '1' + stop + '\t\t  Given that (x - 3) is a factor of g(x), find the value of k.', '                                        (3)',
  '\f2' + stop + ' (a) Find the first four terms of the expansion.', '                                        (3)',
  '   (b) Explain why the expansion is not valid for x = 1', '                                        (1)',
  '\f3' + stop, '        The figure shows the curve C.', '   (a) Find the gradient of C at P.', '                                        (2)',
  '   (b) Find the area of R.', '                                        (4)',
  '\f4' + stop + ' Prove that the sum is even.', '                                        (4)'
].join('\n');
const WANT = '1 2a 2b 3a 3b 4';
function run(read, tracked, plant) {
  const stopRead = (plant && plant.stopRead) || P.stopRead, bad = [];
  const got = t => stopRead(t, PID, P.parts(t, PID)).filter(x => !x.id.startsWith('S-')).map(x => x.id.split('-').pop()).join(' ');
  const a = got(page('.')), b = got(page(''));
  if (a !== WANT) bad.push('a paper printing "1." reads ' + JSON.stringify(a) + ', not ' + WANT);
  if (b !== WANT) bad.push('a paper printing "1" reads ' + JSON.stringify(b) + ', not ' + WANT);
  return bad;
}
module.exports = { run,
  fail: 'a paper that prints its numbers with a full stop must be read at its numbers',
  pass: 'a paper printing "1." reads every part, and one printing "1" reads as before',
  breaks: [
    { what: 'the stop kept', stopRead: (t, pid, q) => q },
    { what: 'every paper read with its stops taken off, its own reading lost', stopRead: (t, pid) => P.parts(String(t).replace(/^(\f?[ \t]{0,3}\d{1,2})\./gm, '$1 ').replace(/\(a\)/g, '(z)'), pid) }
  ]
};
