/* @family. — tools/checks/held-no-place.js A PAPER WHOSE EVERY QUESTION IS WITHHELD HAS NO PLACE IN THE INDEX (live, 26 Dec: STA KS1 2024 Maths,
   every question withheld at the deploy, was offered as a subject from its card before its slice came, then dropped when tapped): over made-up
   slices, tools/split-library.js placeOf gives a paper a slice only by a question not `broken`, so its card alone says it holds nothing to
   answer (js/learn.js bare_). Planted: the status not read. because: word:shows */
'use strict';
function run(read, tracked, plant) {
  const L = require('../split-library.js'), out = [], REL = 'data/q/';
  const list = [{ file: REL + 'a.json' }], slices = { a: { rows: [{ row_id: 'q1', paper_id: 'P-held' }, { row_id: 'q2', paper_id: 'P-held' }, { row_id: 'q3', paper_id: 'P-half' }, { row_id: 'q4', paper_id: 'P-half' }], status: { q1: 'broken', q2: 'broken', q3: 'broken' } } };
  if (plant) delete slices.a.status; /* as if placeOf never read it */
  const at = L.placeOf(list, slices);
  if (at['P-held'] != null) out.push('a paper whose every question is withheld still has a place: its subject is offered, then dropped when tapped');
  if (at['P-half'] !== 0) out.push('a paper with a question not withheld has no place: it is never offered');
  return out;
}
module.exports = { run, fail: 'a wholly withheld paper keeps a place in the index', pass: 'only a question not withheld gives its paper a place', breaks: [{ what: 'the status not read', p: 'blind' }] };
