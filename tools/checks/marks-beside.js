/* @family. — tools/checks/marks-beside.js A PART'S MARK PRINTED BESIDE THE NEXT PART'S LABEL IS THE PART BEFORE'S (7 Dec, #1736: 1st Class Maths
   Angle Facts 12: "(b) Find the value of y.   (2)" is (a)'s mark). Made-up question 12 with that layout: (a) gets 2, (b) keeps 2, and a part
   that reads its own one mark is left alone. because: should.true */
'use strict';
const path = require('path'), P = require(path.join(__dirname, '../gen/paper-pdfs.js'));
function run(read, tracked, plant) {
  const bad = [], fix = plant && plant.fix || P.markBesideNext;
  const mine = [{ id: 'a', marks: 0 }, { id: 'b', marks: 4 }, { id: 'c', marks: 2 }];
  const qText = new Map([['a', 'Find the value of x.\n   x ='], ['b', 'Find the value of y.                 (2)\n   x =\n                  (2)'], ['c', 'Find z.\n           (2)']]);
  fix(mine, qText);
  if (mine.map(g => g.marks).join() !== '2,2,2') bad.push('the mark beside (b)\'s label is not (a)\'s: ' + mine.map(g => g.marks).join());
  const own = [{ id: 'a', marks: 0 }, { id: 'b', marks: 3 }], t2 = new Map([['a', 'x'], ['b', 'y    (3)']]);
  fix(own, t2);
  if (own.map(g => g.marks).join() !== '0,3') bad.push('a part reading one mark gave it away');
  return bad;
}
module.exports = { run, fail: 'a mark printed beside the next part\'s label must go to the part before', pass: 'a mark beside the next label goes to the part before',
  breaks: [{ what: 'the rule gone', fix: () => {} }] };
