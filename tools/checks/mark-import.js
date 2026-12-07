/* @family. — tools/checks/mark-import.js A PAPER WITH NO SCHEME IS MARKABLE FROM IMPORT (owner, 7 Dec; tools/lib/mark-import.js): made-up rows
   through the importer's marking step: an AQA 8700 Paper 1 Q4 with no scheme gets `rule: levels p1q4`, a linear equation with no key gets its
   computed root, a row whose scheme gave a key or a rule keeps it untouched, and tools/content.js `keys` runs the step. Planted: the step
   overwriting a scheme's own rule; content.js no longer running it. because: owner */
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
  return out;
}
module.exports = { fail: 'an imported question is not given its rule', pass: 'each imported question given its type\'s rule or its computed key, a scheme\'s own rule kept',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'a scheme rule overwritten', p: 'overwrite' }, { what: 'the importer not running the step', p: 'unrun' }] };
