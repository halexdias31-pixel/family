/* @family. — tools/checks/lead-in.js A LEAD-IN IS NOT A QUESTION (owner: "Can not be marked yet" only for a question that is asked):
   js/shared-marking.js markLeadIn_ and js/learn.js learnAsk_. Made-up rows: a question number's words with its parts held beside it
   (3 with 3a, 7-0 with 7a, 2a with 2ai), a 5-a-day `-pre` line and a `-stem` are lead-ins and get no answer box; a row with a key, an
   accept, options or a drawn key, a row whose words are not in yet but whose `lib_has` names a key, and a lone number (no parts held) are
   questions. Planted: the key no longer looked at; any row with parts beside it a lead-in; the site not asking. because: owner */
'use strict';
const vm = require('vm');
const HELD = new Set(['Q-X-3', 'Q-X-3a', 'Q-X-3b', 'Q-X-7-0', 'Q-X-7a', 'Q-X-2a', 'Q-X-2ai', 'Q-X-5', 'Q-X-9', 'Q-X-9a', 'Q-G-36-0-0']);
/* [id, row, lead-in?] */
const ROWS = [['Q-X-3', { html: 'A bag holds counters.' }, true], ['Q-X-7-0', { html: 'Here is a triangle.' }, true], ['Q-X-2a', { html: 'Here is a table.' }, true],
  ['Q-CBM-5AD-F-0601-pre1', { html: 'y = 3x + 3' }, true], ['Q-X-9c-stem', { html: 'A curve.' }, true],
  ['Q-X-3a', { html: 'Work out the mean.' }, false], ['Q-X-5', { html: 'Work out 3 + 4' }, false], ['Q-G-36-0-0', { html: 'Work out the area.' }, false],
  ['Q-X-9', { html: 'Find x.', answer: '4' }, false], ['Q-X-3', { html: 'A bag.', accept: '3 | three' }, false], ['Q-X-3', { html: 'A bag.', lib_has: 'html answer' }, false],
  ['Q-X-3', { html: 'Pick one.', choices: 'A | B', choice_right: 'A' }, false], ['Q-X-3', { html: 'Draw it.', draw_answer: '{}' }, false]];
function faults(read, plant) {
  let sm = read('js/shared-marking.js'), ln = read('js/learn.js');
  if (plant === 'key') sm = sm.replace(".some(f => (x[f] != null && x[f] !== '')", ".filter(() => false).some(f => (x[f] != null && x[f] !== '')");
  if (plant === 'parts') sm = sm.replace("has(base + p) && base + p !== id", "true");
  if (plant === 'site') ln = ln.replace("return markLeadIn_(", "return false && markLeadIn_(");
  const box = { WORDS_FILE: {}, TASK_KINDS: { answers: JSON.parse(read('data/settings/schema.json')).qengine.answers.details } }; try { vm.runInNewContext(sm + '\nthis.L = markLeadIn_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  ROWS.forEach(([id, x, want]) => { const got = box.L(id, x, i => HELD.has(i)); if (got !== want) out.push(id + ' ' + JSON.stringify(x) + (want ? ' is a lead-in, read as a question' : ' is a question, read as a lead-in')); });
  { const la = (/^const learnAsk_ = [^\n]*\n[^\n]*/m.exec(ln) || [''])[0], A = { answer: { type: 'text' } }, C = { A, defOf_: () => ({ answer: A }), markLeadIn_: id => id === 'LEAD', learnHas_: () => () => false };
    try { vm.runInNewContext(la + '; this.r = [learnAsk_({ row_id: "LEAD" }) === null, learnAsk_({ row_id: "Q1" }) === A].join();', C); } catch (e) { C.r = 'throws ' + e.message; }
    if (C.r !== 'true,true') out.push('js/learn.js learnAsk_ does not leave a lead-in without its answer box: ' + C.r); }
  return out;
}
module.exports = { fail: 'a lead-in is asked as a question, or a question is taken for a lead-in', pass: 'lead-ins (a number with its parts, a -pre, a -stem) ask nothing; every keyed or lone question is asked',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the key not looked at', p: 'key' }, { what: 'every row a lead-in', p: 'parts' }, { what: 'the site not asking', p: 'site' }] };
