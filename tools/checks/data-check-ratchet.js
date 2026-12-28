/* @family. — tools/checks/data-check-ratchet.js THE SCHEMA REFUSES, SO FEWER CHECKS GUARD THE DATA (owner, 12 Dec "One schema"):
   tools/data-check-audit.js counts the rules tagged `guards: 'rows'` (they only guard stored rows' values); this fails when that count is above tools/data-check-ratchet.json `max`.
   Move a rule into the schema (refused at save and import), delete the check, and the ceiling comes down (tools/ratchet-lower.js). A rule of tools/ci.js. */
'use strict';
const R = require('../lib/ratchet.js');
const A = require('../data-check-audit.js');
function run(text, tracked, plant) {
  const files = A.trackedFiles(), max = JSON.parse(text('tools/data-check-ratchet.json')).max;
  if (plant) Object.assign(files, plant.files);
  const n = A.audit(files).length;
  if (!plant && n < max) R.json('tools/data-check-ratchet.json', ['max'], n);
  return n > max ? ['data checks: ' + n + ' rules guard stored rows, more than the ratchet ' + max + ' (node tools/data-check-audit.js --list): make the schema refuse the row instead'] : [];
}
module.exports = { run, breaks: [{ what: 'a new check that only guards stored rows', files: { 'tools/checks/planted-rows.js': "module.exports = { guards: 'rows', run: () => [] };" } }],
  fail: 'a new check guards stored data: make the schema refuse the bad row at save and import instead', pass: 'no more data-guarding checks than the ratchet' };
