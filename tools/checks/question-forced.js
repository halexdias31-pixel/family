/* @family. — tools/checks/question-forced.js A CHOICE ONLY A QUESTION ANSWERS BRINGS ITS SLICES (live sweep, 26 Dec: AQA › KS4 › Any subject ›
   Foundation › November 2019 offered question 11 from its forced slices; tapped, the address was over the limit and unforced, no question was
   a row, the empty door stepped back and the tap was dead). js/learn.js learnSlicesAt_, in a vm with two made-up slices over the limit: with no
   question chosen it is over; with a question number chosen (a detail no paper card says) it uses both. Planted: the question rule gone. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..');
function run(read, tracked, plant) {
  let t = fs.readFileSync(path.join(R, 'js/learn.js'), 'utf8'); if (plant) t = plant.edit(t);
  const m = t.match(/function learnSlicesAt_\(\) \{[\s\S]*?\n\}\n/); if (!m) return ['js/learn.js has no learnSlicesAt_'];
  const S = { ANY_: '\u2217', LEARN_: { papersKept: 9 }, LEARN_FORCED_: new Set(), LEARN_CARDS_: new WeakMap(), LEARN_PROBE_: new WeakMap(), LEARN_SAID_: new WeakMap(), LEARN_QONLY_: new WeakMap(),
    LIB_ROW_: new WeakSet(), libOf_: () => ({ joined: {} }), learnKindOf_: () => ({}), recE_: () => ({}), triedKeys_: () => [], kept_: () => true, spellKey_: v => String(v).toLowerCase(),
    detailDef_: d => ({ detail: d }), detailOwn_: (f, c) => (c[f.detail] != null ? [c[f.detail]] : []),
    LEARN: { slices: {}, index: { at: { A: 0, B: 1 }, slices: [{ file: 'a.json', bytes: 10 }, { file: 'b.json', bytes: 10 }], cards: [{ paper_id: 'A', subject: 'Biology' }, { paper_id: 'B', subject: 'Physics' }] } },
    STUFF: { filters: [{ detail: 'subject', value: '\u2217' }] } };
  vm.createContext(S); vm.runInContext(m[0] + ';this.at = learnSlicesAt_;', S);
  const out = [], a = S.at(); if (!a.over) out.push('two slices over the limit with no question chosen were not over (the made-up case is wrong)');
  S.STUFF.filters = S.STUFF.filters.concat([{ detail: 'question', value: '11' }]); const b = S.at();
  if (b.over || (b.use || []).length !== 2) out.push('a question number chosen under a path over the limit brought no slice, so its tap is dead (js/learn.js learnSlicesAt_)');
  return out;
}
module.exports = { run, fail: 'a question number offered from slices brings none once tapped', pass: 'a choice only a question answers brings the slices it was offered from',
  breaks: [{ what: 'the question rule gone', edit: t => t.replace('sum > big && !qChosen &&', 'sum > big &&') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('question-forced: ' + x)); const c = module.exports.breaks.map(b => run(null, null, b).length);
  console.log('question-forced: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(c)); process.exit(o.length || c.some(n => !n) ? 1 : 0); }
