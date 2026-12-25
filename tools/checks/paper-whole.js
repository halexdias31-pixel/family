/* @family. — tools/checks/paper-whole.js A PAPER IS OFFERED WHOLE OR NOT AT ALL (owner, 25 Dec: nothing half-made shows; tools/machine-cards.js
   wholeOrNone): one question withheld withholds every row of its paper, its stems too; a paper with none withheld is untouched. because: owner */
'use strict';
const { wholeOrNone } = require('../machine-cards.js');
module.exports = { fail: 'a paper with a withheld question must not be offered in part', pass: 'a paper with a withheld question is withheld whole; whole papers untouched',
  run: () => { const rows = [{ row_id: 'Q-A-3-0', paper_id: 'P-A', kind: 'preamble' }, { row_id: 'Q-A-3a', paper_id: 'P-A', kind: 'question' }, { row_id: 'Q-A-4', paper_id: 'P-A', kind: 'question' }, { row_id: 'Q-B-1', paper_id: 'P-B', kind: 'question' }];
    const w = wholeOrNone(rows, { 'Q-A-3a': 'broken' }), bad = [];
    if (w.more.sort().join() !== 'Q-A-3-0,Q-A-4') bad.push('rows withheld with it: ' + w.more.join(' '));
    if (wholeOrNone(rows, {}).more.length) bad.push('a whole paper was withheld');
    return bad; } };
