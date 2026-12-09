/* @family. — tools/checks/unit-powers.js A UNIT'S POWER IS NO NUMBER (owner: never a wrong score): js/mark-levels.js MARK_UNIT_POW and
   js/shared-marking.js MARK_UNIT. A page that drops cm³ to the line writes "10 cm 3"; the 3 is the unit's, not a second answer, so a key or a
   typed "10 cm 3" is one number, 10. Made-up answers: 10 cm 3, 24 000 cm 3, 5 m 2 and 50700 dm 3 are right; 12 cm 3 is wrong; a bare
   "10 3" (no unit) is two numbers and so wrong for one; "3 cm 3 4" is two numbers. Planted: the power not read (a right answer scored 0);
   any number after a space taken as a power (a wrong "10 3" scored right). because: owner */
'use strict';
const vm = require('vm');
/* [rule, typed, marks it must get] */
const CASES = [['rule: count 1, each eq 10', '10 cm 3', 1], ['rule: count 1, each eq 10', '10 cm³', 1], ['rule: count 1, each eq 24000', '24 000 cm 3', 1],
  ['rule: count 1, each eq 5', '5 m 2', 1], ['rule: count 1, each eq 50700', '50700 dm 3', 1], ['rule: count 1, each eq 10', '12 cm 3', 0],
  ['rule: count 1, each eq 10', '10 3', 0], ['rule: count 2, at 1 eq 3, at 2 eq 4', '3 cm 3 4', 1], ['rule: count 1, each eq 2', '2 × 10 3', 0]];
function faults(read, plant) {
  let lv = read('js/mark-levels.js');
  if (plant === 'off') lv = lv.replace(".replace(MARK_UNIT_POW, '$1 $2^$3')", '');
  if (plant === 'wide') lv = lv.replace(".replace(MARK_UNIT_POW, '$1 $2^$3')", ".replace(/(\\d)\\s+[23](?![\\d.])/g, '$1')");
  const box = { WORDS_FILE: {} }; try { vm.runInNewContext(read('js/shared-marking.js') + '\n' + lv + '\nthis.R = markRule_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([rule, typed, want]) => { const r = box.R(rule, typed, { marks: 1 }, '|', { rows: [] }, ''), got = r ? (r.marks >= r.of ? 1 : 0) : null;
    if (got !== want) out.push(rule + ' marks ' + JSON.stringify(typed) + ' ' + got + ', not ' + want); });
  return out;
}
module.exports = { fail: 'a unit\'s power is read as a number', pass: 'a length unit\'s power on the line (10 cm 3) is the unit\'s, and a bare number after a space still counts',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the power not read', p: 'off' }, { what: 'any number after a space a power', p: 'wide' }] };
