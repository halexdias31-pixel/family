/* @family. — tools/checks/mark-coverage.js THE ONE MARKER'S COVERAGE, IN EVERY CI RUN (owner, 7 Dec): over the public cards (data/questions.json)
   how many questions there are, how many are drawn and how many have a type that gives their rule (marking.json `type` rows); said as this
   rule's pass line. The keys themselves are private, so the full count (rules read, keys that score themselves, essay levels against an
   examiner) is tools/mark-coverage.js where the words are held. Fails only if no question at all is typed. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function count(read) {
  const cards = JSON.parse(read('data/questions.json')).filter(c => c.kind === 'question'), types = JSON.parse(read('data/settings/marking.json')).filter(r => r.kind === 'type').map(r => new RegExp(r.row));
  return { n: cards.length, drawn: cards.filter(c => /\bdraw_answer\b/.test(c.lib_has || '')).length, typed: cards.filter(c => types.some(t => t.test(c.row_id))).length };
}
let C = null; try { C = count(f => fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { /* read again in run */ }
module.exports = { fail: 'no question is typed for the one marker',
  pass: C ? 'one marker: ' + C.n + ' public questions, ' + C.drawn + ' drawn, ' + C.typed + ' typed by position (their rule from the type); full coverage: node tools/mark-coverage.js where the words are held' : 'one marker coverage',
  run: (read, tracked, plant) => { const c = count(plant ? f => (f === 'data/settings/marking.json' ? '[]' : read(f)) : read); return c.typed ? [] : ['no question is typed']; },
  breaks: [{ what: 'the type rows gone' }] };
