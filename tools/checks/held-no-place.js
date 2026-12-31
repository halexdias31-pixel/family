/* @family. — tools/checks/held-no-place.js A PAPER WHOSE EVERY QUESTION IS WITHHELD HAS NO PLACE IN THE INDEX (live, 26 Dec: STA KS1 2024 Maths,
   every question withheld at the deploy, was offered as a subject from its card before its slice came, then dropped when tapped): over made-up
   slices, tools/split-library.js placeOf gives a paper a slice only by a question not `broken`, so its card alone says it holds nothing to
   answer (js/learn.js bare_). A paper whose only sound row is a stem has none either (live, 31 Dec: Edexcel Greek 1H). Planted: the status not read; a stem counted. because: word:shows */
'use strict';
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const L = require('../split-library.js'), out = [], REL = 'data/q/';
  const list = [{ file: REL + 'a.json' }], slices = { a: { rows: [{ row_id: 'q1', paper_id: 'P-held' }, { row_id: 'q2', paper_id: 'P-held' }, { row_id: 'q3', paper_id: 'P-half' }, { row_id: 'q4', paper_id: 'P-half' }, { row_id: 'q5', paper_id: 'P-stem', kind: 'preamble' }, { row_id: 'q6', paper_id: 'P-stem', kind: 'question' }], status: { q1: 'broken', q2: 'broken', q3: 'broken', q6: 'broken' } } };
  if (plant === 'stem') slices.a.rows.find(r => r.row_id === 'q5').kind = 'question'; /* as if a stem were a question */
  if (plant === 'blind') delete slices.a.status; /* as if placeOf never read it */
  const at = L.placeOf(list, slices);
  if (at['P-held'] != null) out.push('a paper whose every question is withheld still has a place: its subject is offered, then dropped when tapped');
  if (at['P-stem'] != null) out.push('a paper whose only sound row is a stem has a place (live, 31 Dec: Edexcel Greek 1H, offered, then dropped when its slice came)');
  if (at['P-half'] !== 0) out.push('a paper with a question not withheld has no place: it is never offered');
  /* THE WALK CAN STILL REACH IT (30 Dec: 1,363 papers the paper walk hid could never be reached again, "not-in-finder"): the build keeps a
     withheld paper's place apart (index.withheld, never read by the site), and the walk's page puts it back for the papers it re-walks */
  const all = plant === 'unkept' ? {} : L.placeOf(list, slices, true);
  if (all['P-held'] !== 0) out.push('a withheld paper keeps no place for the walk (placeOf any): the walk can never reach it again');
  const src = read('tools/split-library.js'), pc = read('tools/paper-cards.js');
  if (!/index\.withheld\s*=/.test(src)) out.push('tools/split-library.js no longer writes index.withheld');
  if (!/j\.withheld/.test(plant === 'unread' ? '' : pc)) out.push('tools/paper-cards.js no longer gives a re-walked paper its withheld place');
  return out;
}
module.exports = { run, fail: 'a wholly withheld paper keeps a place in the index', pass: 'only a question not withheld gives its paper a place', breaks: [{ what: 'the status not read', p: 'blind' }, { what: 'a stem counted as a question', p: 'stem' }, { what: 'no place kept for the walk', p: 'unkept' }, { what: 'the walk ignores the withheld places', p: 'unread' }] };
