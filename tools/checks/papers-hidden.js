/* @family. — tools/checks/papers-hidden.js A PAPER THE WALK FAILED IS NOT OFFERED UNTIL ITS WORDS CHANGE (owner, 25 Dec: nothing half-made
   shows; tools/lib/paper-hidden.js): failing and unchanged, hidden; failing but re-read since (a row's checksum moved), shown again for the
   next walk; passing, shown. because: owner */
'use strict';
const H = require('../lib/paper-hidden.js');
module.exports = { fail: 'a paper the walk failed must be hidden until its words change, and shown again once they do',
  pass: 'failing papers hidden while unchanged; a re-read paper shown again; passing papers shown',
  run: () => {
    const rows = [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-A-2', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'D-P-A', paper_id: 'P-A' }];
    const sums = { 'Q-A-1': 'x', 'Q-A-2': 'y', 'Q-B-1': 'z' }, f = JSON.parse(JSON.stringify(H.made({ 'P-A': ['junk:copyright'] }, rows, sums))), bad = [];
    if (![...H.hiddenNow(f, rows, sums)].includes('P-A')) bad.push('a failing paper, unchanged, was offered');
    if (H.hiddenNow(f, rows, sums).has('P-B')) bad.push('a paper that passed was hidden');
    if (H.hiddenNow(f, rows, Object.assign({}, sums, { 'Q-A-2': 'new' })).size) bad.push('a failing paper re-read since stayed hidden');
    return bad; } };
