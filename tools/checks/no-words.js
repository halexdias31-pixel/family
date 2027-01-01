/* @family. — tools/checks/no-words.js A CARD WITH NO WORDS IS NEVER OFFERED (owner, 22 Dec: 396 GL Assessment 11+ cards shown blank, data/question-status.json
   saying them ok). tools/machine-cards.js noWords sets broken, at every deploy, each paper question whose card names no detail holding words and
   carries none of its own; a generated question and a mark scheme's twin are left. Planted: the rule taken out. because: owner */
'use strict';
function faults(plant) {
  const MC = require('../machine-cards.js'), out = [];
  const rows = [{ row_id: 'Q-T-GL-11P-maths-8-1', paper_id: 'T-GL-11P-maths-8', kind: 'question', active: 'True' },
    { row_id: 'Q-X-1', paper_id: 'P-X', kind: 'question', active: 'True', lib_has: 'html answer' },
    { row_id: 'Q-GEN-add-1', paper_id: 'P-GEN', kind: 'question', active: 'True' },
    { row_id: 'Q-X-2', paper_id: 'P-X', kind: 'question', active: 'True', html: '<p>Work out 3 + 4</p>' },
    { row_id: 'S-Q-X-1', paper_id: 'P-X', kind: 'question', active: 'True', same_as: 'Q-X-1' },
    { row_id: 'Q-X-3', paper_id: 'P-X', kind: 'question', active: 'False' }];
  const got = plant === 'gone' ? [] : MC.noWords(rows);
  if (got.join() !== 'Q-T-GL-11P-maths-8-1') out.push('a card with no words is offered, or a card with words withheld (' + JSON.stringify(got) + ')');
  if (!/noWords\(rows\)(?:\.concat\(emptyStems\(rows\)\))?; let b = 0;\s*\n\s*none\.forEach\(id => \{ if \(WHY\.broken\(st, id, 'no words'\)\) b\+\+; \}\);/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'machine-cards.js'), 'utf8'))) out.push('the deploy no longer sets a card with no words broken (tools/machine-cards.js run)');
  return out;
}
module.exports = { fail: 'a card with no words can be offered', pass: 'every paper card with no words is set broken at deploy', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the rule taken out', p: 'gone' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('no-words: ' + x)); console.log('no-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
