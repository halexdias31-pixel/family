/* @family. — tools/checks/mark-import.js A PAPER WITH NO SCHEME IS MARKABLE FROM IMPORT (owner, 7 Dec; tools/lib/mark-import.js): made-up rows
   through the importer's marking step: an AQA 8700 Paper 1 Q4 with no scheme gets `rule: levels p1q4`, a linear equation with no key gets its
   computed root, a row whose scheme gave a key or a rule keeps it untouched, and tools/content.js `keys` runs the step; the papers workflow's one row-making step
   (tools/gen/paper-pdfs.js keyer, for a new paper and a held one alike) gives a past paper's question its rule exactly as a worksheet's, no per-kind branch (owner, 8 Dec). Planted:
   the step overwriting a scheme's own rule; content.js no longer running it; newRows giving rules to worksheets only. because: owner */
'use strict';
const path = require('path');
function faults(read, plant) {
  const lib = require(path.join(__dirname, '..', 'lib', 'mark-import.js')), out = [];
  const rows = [{ row_id: 'Q-AQA-8700-2606-1-4', kind: 'question', html: 'Evaluate the statement.' }, { row_id: 'Q-X-1', kind: 'question', html: '<p>Solve 3<i>x</i> + 5 = 20</p>' },
    { row_id: 'Q-X-2', kind: 'question', html: '<p>Solve 3<i>x</i> + 5 = 20</p>', answer: '5' }, { row_id: 'Q-AQA-8700-2606-1-2', kind: 'question', accept: 'rule: levels p1q2; mine' }];
  if (plant === 'overwrite') rows[3].accept = '';
  lib.rulesAtImport(rows);
  const want = ['rule: levels p1q4', 'rule: count 1, each eq 5', undefined, 'rule: levels p1q2; mine'];
  rows.forEach((r, i) => { if (r.accept !== want[i]) out.push(r.row_id + ' at import: ' + JSON.stringify(r.accept) + ', not ' + JSON.stringify(want[i])); });
  const src = plant === 'unrun' ? read('tools/content.js').replace("require('./lib/mark-import.js').rulesAtImport(spec.rows);", '') : read('tools/content.js');
  if (!/require\('\.\/lib\/mark-import\.js'\)\.rulesAtImport\(spec\.rows\);/.test(src)) out.push("tools/content.js keys does not give each question its rule (mark-import)");
  /* THE PAPERS' ROW STEP: a past paper's question with no read key gets its computed one; one with a key keeps the scheme's (no computed key) */
  const P = require(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'));
  const made = P.newRows('P-X-2606-1', [{ id: 'Q-X-2606-1-1', words: 'Solve 3x + 5 = 20' }, { id: 'Q-X-2606-1-2', words: 'Solve 3x + 5 = 20', answer: '6' }],
    [{ row_id: 'Q-X-2606-1-1' }, { row_id: 'Q-X-2606-1-2' }]);
  if (made[0].accept !== 'rule: count 1, each eq 5') out.push('a past paper\'s question with no key is not given its computed key at import: ' + JSON.stringify(made[0].accept));
  if (/eq 5/.test(made[1].accept || '')) out.push('a past paper\'s scheme key replaced by a computed one: ' + JSON.stringify(made[1].accept));
  const pp = plant === 'worksheets' ? read('tools/gen/paper-pdfs.js').replace('if (!g || !w.html) return w;', 'if (!g || !w.html || !/^W-/.test(pid)) return w;') : read('tools/gen/paper-pdfs.js');
  if (/\/\^W-\/\.test\(pid\)\)\s*(?:\{\s*(?:const|let) rule|return w;)/.test(pp) || !/sheetRule\(/.test(pp)) out.push('tools/gen/paper-pdfs.js newRows gives rules to worksheets only: every question goes through the one step');
  return out;
}
module.exports = { fail: 'an imported question is not given its rule', pass: 'each imported question given its type\'s rule or its computed key, a scheme\'s own rule kept',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'a scheme rule overwritten', p: 'overwrite' }, { what: 'the importer not running the step', p: 'unrun' }, { what: 'rules for worksheets only', p: 'worksheets' }] };
