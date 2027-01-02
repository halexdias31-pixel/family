/* @family. — tools/checks/mark-equation.js AN ANSWER EQUAL TO THE KEY SCORES; A WRONG ONE NEVER (GCSE maths audit, 1 Jan, E1): js/shared-marking.js
   markTyped_ over made-up questions in the shapes the audit found: an equation scaled, rearranged or solved for y scores for 6x+8y=35
   (markEqnSame_), another line never; a value not yet rounded scores within the accuracy the question asks or the key's own decimals
   (markRounds_), one less exact or rounding elsewhere never, nor any unrounded value where the question wants its display whole or a form
   simplified, nor for a whole-number count. A range [a, b], roots in any order and a display cut short (74.0656…) score (markPartsOf_); an ordered list stays ordered. Planted: equations as typed only, ranges read as words, unrounded values refused, the question's form ignored. because: owner (never a wrong score) */
'use strict';
const vm = require('vm');
const PLANTS = {
  eqn: s => s.replace('(markEqnSame_(given, a, q) || markRounds_', '(false || markRounds_'),
  round: s => s.replace('|| markRounds_(given, a, q) ||', '|| false ||'),
  parts: s => s.replace('|| markPartsOf_(given, a))))', ')))'),
  optdec: s => s.replace(".replace(/(\\d)\\s*\\(\\s*\\.0+\\s*\\)/g, '$1')", ''),
  optzero: s => s.replace(".replace(/(\\d\\.\\d+)\\s*\\(\\s*0+\\s*\\)/g, '$1')", ''),
  mfrac: s => s.replace(".replace(/\\u27e6f:([^\\u241f\\u27e7]*)\\u241f([^\\u27e7]*)\\u27e7/g, '$1/$2')", ''),
  form: s => s.replace('MARK_EXACT_.test(markPlain_(q || \'\'))) return false;', 'false) return false;'),
};
const LINE = ['6<i>x</i> + 8<i>y</i> = 35 &mdash; the tangent', '6x + 8y = 35', 'Find an equation of the tangent. Give your answer in the form ax + by = c.'];
const AREA = ['21.3 cm<sup>2</sup> &mdash; half ab sin C', '21.3 cm^2', 'Work out the area. Give your answer correct to 3 significant figures.'];
const DP = ['44.9 &mdash; by the formula', '', 'Work out the length. Give your answer to 1 decimal place.'];
const SHOWN = ['157.668254993', '157.668255 | 157.67', 'Write down all the figures on your calculator display.'];
const SIMP = ['3<i>x</i> + 4<i>y</i> = 5', '', 'Simplify your equation.'];
const COUNT = ['35', '', 'How many people came?'];
const CASES = [[LINE, '6x+8y=35', true], [LINE, '12x+16y=70', true], [LINE, '8y+6x=35', true], [LINE, 'y=-0.75x+4.375', true], [LINE, '6x+8y=36', false], [LINE, '3x+4y=35', false], [LINE, 'y=0.75x+4.375', false], [LINE, '0=0', false], [LINE, '6x=35', false],
  [AREA, '21.26', true], [AREA, '21.34', true], [AREA, '21.2', false], [AREA, '21', false], [AREA, '21.35', false], [AREA, '21.4', false],
  [DP, '44.94', true], [DP, '44.86', true], [DP, '44.8', false], [DP, '45', false], [DP, '44.96', false],
  [SHOWN, '157.668254992', false], [SHOWN, '157.668254993', true], [SIMP, '6x+8y=10', false], [SIMP, '3x+4y=5', true], [COUNT, '35.4', false], [COUNT, '35', true], [['-7', 'x = -7', 'Solve 3x + 6 = 2x - 1'], '3x + 6 = 2x - 1', false], [['[576, 587] or 590', '', 'Work it out.'], '583', true], [['[576, 587] or 590', '', 'Work it out.'], '588', false], [['[14.7, 14.71] : 1', '', 'Give the ratio in the form n : 1'], '14.7', true], [['[14.7, 14.71] : 1', '', 'Give the ratio in the form n : 1'], '1 : 14.7', false],
  [['&ndash;1 and 5', '', 'Solve.'], '5, -1', true], [['&ndash;1 and 5', '', 'Solve.'], '5', false], [['&ndash;1 and 5', '', 'Solve.'], '-1, 5, 7', false], [['74.0656&hellip;<br>or 74.1<br>or 74.07', '', 'Work it out.'], '74.0656', true], [['74.0656&hellip;<br>or 74.1<br>or 74.07', '', 'Work it out.'], '74.0657', false], [['13, 21', '', 'Write the next two terms.'], '21, 13', false],
  [['314(.00)', '', 'Work it out.'], '0', false], [['23.6(0)', '', 'Work it out.'], '0', false], [['23.6(0)', '', 'Work it out.'], '23.6', true], [['314(.00)', '', 'Work it out.'], '314', true], [['⟦f:3␟12⟧', '', 'Work it out.'], '3/12', true], [['⟦f:3␟12⟧', '', 'Work it out.'], '4/12', false],
  [['120', '', 'Estimate 3.9 × 28 by rounding each number to 1 significant figure.'], '160', false], [['120', '', 'Estimate 3.9 × 28 by rounding each number to 1 significant figure.'], '109.2', false]];
function faults(read, plant) {
  const src = read('js/shared-marking.js'), sm = (PLANTS[plant] || (s => s))(src);
  if (plant && sm === src) return ['the plant ' + plant + ' found nothing to undo'];
  const box = { WORDS_FILE: {}, module: undefined };
  try { vm.runInNewContext(sm + '\nthis.T = markTyped_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  return CASES.map(([Q, typed, want]) => { const got = !!box.T(typed, Q[0], Q[1], '|', Q[2]);
    return got === want ? null : JSON.stringify(typed) + ' for ' + JSON.stringify(Q[0].replace(/<[^>]*>|&mdash;.*/g, '').trim()) + ' (' + Q[2] + ') scores ' + (got ? 'the mark' : '0') + ', not ' + (want ? 'the mark' : '0'); }).filter(Boolean);
}
module.exports = { fail: 'an answer equal to the key scores 0, or a wrong one scores', pass: 'equations scaled or rearranged and values not yet rounded score within the question\'s accuracy and form; wrong answers 0',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'equations as typed only', p: 'eqn' }, { what: 'unrounded values refused', p: 'round' }, { what: 'the question\'s form ignored', p: 'form' }, { what: 'ranges, sets and cut displays read as plain words', p: 'parts' }, { what: 'optional decimals (.00) read as an answer of their own', p: 'optdec' }, { what: 'a trailing zero 23.6(0) read as an answer of its own', p: 'optzero' }, { what: 'the paper\'s fraction marker not read', p: 'mfrac' }] };
