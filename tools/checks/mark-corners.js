/* @family. — tools/checks/mark-corners.js A SHAPE KEYED BY ITS CORNERS, MARKED BY THEM IN ANY ORDER (owner.json "Marking coverage"; owner:
   never a wrong score): a rotated, reflected, enlarged or translated shape whose key names its vertices (the 5-a-day transformations, 27 held)
   had its own corners typed marked wrong, as the plain key's words were wanted. js/mark-levels.js markCornersKey_ gives such a key
   `rule: corners` from the question's type (markTypeRule_), read by markCorners_ through the one marker, markOne_. Made-up questions: the
   corners in the key's order, reversed, with minus signs and a/b fractions are right; a corner wrong, missing or added is 0; words with no
   corner are not read by the rule; a plotted line or curve (its path matters) gets no corners rule. Planted: the rule never given; the
   corners compared in order; a missing corner let through. because: owner */
'use strict';
const vm = require('vm');
const PLANTS = {
  none: s => s.replace('|| markCornersKey_(x); if (al)', '; if (al)'),
  order: s => s.replace('const i = left.findIndex(k => same(k, g));', 'const i = same(left[0], g) ? 0 : -1;'),
  missing: s => s.replace('const ok = G.length === K.length && ', 'const ok = '),
  drawn: s => s.replace("(x.draw_answer && !drawn)", "x.draw_answer"),
};
const A = { key: 'answer', accept: 'accept', or: '|', form: { drawn: 'draw_answer' } };
const ROT = { marks: 1, html: '<p>Rotate triangle B 90° clockwise about the origin.</p>', answer: 'A triangle with corners at (1, &minus;4), (1, &minus;2) and (4, &minus;2) &mdash; each corner turns about (0, 0).' };
const REG = { marks: 2, html: '<p>Shade the region R.</p>', answer: 'The quadrilateral with corners (0, 2), (0, 3), (2, 5) and (2, 2 &frasl; 3) &mdash; draw the lines.' };
const DRW = Object.assign({}, ROT, { draw_answer: 'poly 1,-4 1,-2 4,-2' }); /* a drawn key too (the 5-a-day transformations): typed corners still marked */
const LINE = { marks: 2, html: '<p>Draw the graph.</p>', answer: 'A straight line through (0, 1), (1, 3) and (2, 5) &mdash; plot the points.' };
/* [question, typed, true right / false wrong] */
const CASES = [[ROT, '(1, -4), (1, -2), (4, -2)', true], [ROT, '(4,−2) (1,−2) (1,−4)', true], [ROT, '(1, -4), (1, -2), (4, 2)', false],
  [ROT, '(1, -4), (1, -2)', false], [ROT, '(1, -4), (1, -2), (4, -2), (5, 5)', false], [REG, '(2, 2/3), (2, 5), (0, 3), (0, 2)', true], [REG, '(2, 0.6), (2, 5), (0, 3), (0, 2)', false],
  [DRW, '(4, -2), (1, -4), (1, -2)', true], [DRW, '(4, -2), (1, -4), (1, 2)', false]];
function faults(read, plant) {
  const box = { WORDS_FILE: {}, module: undefined }, ml = (PLANTS[plant] || (s => s))(read('js/mark-levels.js'));
  try { vm.runInNewContext(['js/shared-lost.js', 'js/shared-marking.js'].map(read).join('\n') + '\n' + ml + '\n' + ['js/mark-words.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(read).join('\n') +
    '\nthis.M = markOne_; this.T = markTypeRule_; this.C = markCorners_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const D = { rows: require('../lib/marking-rows.js')(read), freq: new Map() }, bad = [];
  CASES.forEach(([x, typed, want]) => { const r = box.M(x, typed, 'sent', A, D);
    if (r.ok !== want) bad.push(JSON.stringify(typed) + ' against "' + x.answer.slice(0, 50) + '" is marked ' + JSON.stringify(r.ok) + ', not ' + want); });
  if (box.T(LINE, D)) bad.push('a plotted line is given a corners rule (its path matters): ' + box.T(LINE, D));
  if (box.C('1,-4/1,-2/4,-2', 'a triangle', 1) !== null) bad.push('words with no corner are read by the corners rule (they can not be marked by it)');
  return bad;
}
module.exports = { fail: 'a shape keyed by its corners is not marked by its corners in any order', pass: 'a shape keyed by its corners: the same corners in any order are right, any other set 0',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the corners rule never given', p: 'none' }, { what: 'the corners compared in order', p: 'order' }, { what: 'a missing corner let through', p: 'missing' }, { what: 'typed corners of a drawn-key question not read', p: 'drawn' }] };
