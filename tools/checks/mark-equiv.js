/* @family. — tools/checks/mark-equiv.js AN EQUAL ALGEBRA ANSWER GETS THE MARK, AN UNEQUAL ONE NEVER (owner, 14 Dec: 2(x + 1) for 2x + 2;
   no AI in marking; never a wrong score): js/mark-levels.js markEquivKey_ through the one marker's entry, markAnswer_. Made-up questions:
   an equal answer in another form is right where no form is asked; under "simplify" only a simplified equal one; under a form asked
   (complete the square, a form) only the key's own form spelt another way; under factorise or expand alone an equal answer in that
   form is right and one wholly in the other form (x^2 - 9 for (x - 3)(x + 3)) wrong; an answer holding the key's words but unequal ((2x + 2) + 1)
   is wrong, with or without a rule; a letter the question does not write as a variable (a unit, m) is not read as algebra.
   Planted: the form asked not looked at; the key's words deciding over the algebra; a unit read as a variable (the rule path's unequal
   answers are held by tools/checks/wrong-awards.js). because: owner */
'use strict';
const vm = require('vm');
const PLANTS = {
  form: s => s.replace('if (MARK_FORM_ASK.test(w)) {', 'if (false) {'),
  unequal: s => s.replace("if (Q && Q.marks === 0) return false;", ''),
  opposite: s => s.replace("markFormOpposite_(f, g) ? false", "true ? true"),
  andrange: s => s.replace("(R[3] !== 'and' || R[1])", 'true'),
  unit: s => s.replace("vs.some(v => !new RegExp('<i>\\\\s*' + v + '\\\\s*</i>', 'i').test(h))", 'false'),
};
function load(read, plant) {
  const lv = (PLANTS[plant] || (s => s))(read('js/mark-levels.js'));
  const box = { WORDS_FILE: {}, module: undefined };
  vm.runInNewContext(read('js/shared-marking.js') + '\n' + lv + '\nthis.M = markAnswer_;', box);
  return { M: box.M, D: { rows: require('../lib/marking-rows.js')(read) } };
}
const A = { key: 'answer', accept: 'accept', or: '|' }, Q = (html, answer, accept) => ({ html, answer, accept: accept || '' });
/* [question, typed answer, true right / false wrong / null can not be marked] */
const CASES = [
  [Q('<p>Work out the two angles.</p>', '101.31 and 281.31'), '180', false], [Q('<p>How long?</p>', 'between 12 and 13'), '12.5', true], /* "a and b" two answers, "between a and b" a range (maths audit, 1 Jan) */
  [Q('<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', '2<i>x</i> + 2'), '2(x+1)', true],
  [Q('<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', '2<i>x</i> + 2'), '2 + 2x', true],
  [Q('<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', '2<i>x</i> + 2'), '(2x + 2) + 1', false],
  [Q('<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', '2<i>x</i> + 2'), '2x + 3', false],
  [Q('<p>Work out f(<i>x</i>) + g(<i>x</i>)</p>', '<i>x</i>'), 'x + 1/10000000000', null],
  [Q('<p>Work out fg(<i>x</i>)</p><p>Fully simplify your answer.</p>', '<i>x</i><sup>2</sup> + 10'), 'x^2 + 10', true],
  [Q('<p>Work out fg(<i>x</i>)</p><p>Fully simplify your answer.</p>', '<i>x</i><sup>2</sup> + 10'), 'x^2 + 4 + 6', false],
  [Q('<p>Factorise <i>x</i><sup>2</sup> + 5<i>x</i> + 6</p>', '(<i>x</i> + 2)(<i>x</i> + 3)'), '(x+3)(x+2)', true],
  [Q('<p>Factorise <i>x</i><sup>2</sup> + 5<i>x</i> + 6</p>', '(<i>x</i> + 2)(<i>x</i> + 3)'), '(x + 2)(x + 3)', true],
  [Q('<p>Write <i>x</i><sup>2</sup> + 6<i>x</i> + 11 in the form (<i>x</i> + <i>a</i>)<sup>2</sup> + <i>b</i></p>', '(<i>x</i> + 3)<sup>2</sup> + 2'), 'x^2 + 6x + 11', false],
  [Q('<p>Write <i>x</i><sup>2</sup> + 6<i>x</i> + 11 in the form (<i>x</i> + <i>a</i>)<sup>2</sup> + <i>b</i></p>', '(<i>x</i> + 3)<sup>2</sup> + 2'), '(x + 3)² + 2', true],
  [Q('<p>Factorise 6<i>x</i> + 3</p>', '3(2x + 1)', 'rule: simplest factorise 6x + 3'), '3(2x + 1) + 1', false],
  [Q('<p>Simplify 2<i>x</i><sup>2</sup>/8</p>', 'x^2/4', 'rule: simplest simplify x^2/4'), 'x^2/4 + 1', false],
  [Q('<p>Simplify 2<i>x</i><sup>2</sup>/8</p>', 'x^2/4', 'rule: simplest simplify x^2/4'), 'x^2/4', true],
  [Q('<p>Factorise <i>x</i><sup>2</sup> &minus; 9</p>', '(<i>x</i> &minus; 3)(<i>x</i> + 3)'), '(x+3)(x-3)', true], [Q('<p>Factorise <i>x</i><sup>2</sup> &minus; 9</p>', '(<i>x</i> &minus; 3)(<i>x</i> + 3)'), '(3 + x)(-3 + x)', true],
  [Q('<p>Factorise <i>x</i><sup>2</sup> &minus; 9</p>', '(<i>x</i> &minus; 3)(<i>x</i> + 3)'), 'x^2 - 9', false],
  [Q('<p>Factorise <i>x</i><sup>2</sup> &minus; 9</p>', '(<i>x</i> &minus; 3)(<i>x</i> + 3)'), '(x+3)(x-4)', false],
  [Q('<p>Factorise 4<i>x</i> + 8</p>', '4(<i>x</i> + 2)'), '2(2x + 4)', null],
  [Q('<p>Expand 2(<i>x</i> + 3)</p>', '2<i>x</i> + 6'), '6 + 2x', true],
  [Q('<p>Expand 2(<i>x</i> + 3)</p>', '2<i>x</i> + 6'), '2(x+3)', false],
  [Q('<p>Expand and simplify (<i>x</i> + 2)(<i>x</i> + 3)</p>', '<i>x</i><sup>2</sup> + 5<i>x</i> + 6'), '6 + x^2 + 5x', true],
  [Q('<p>How far did the car go?</p>', '35 m'), '35m', true],
  [Q('<p>How far did the car go?</p>', '35 m'), '70m/2', false],
];
function faults(read, plant) {
  let L; try { L = load(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([x, typed, want]) => { let got; try { got = L.M(x, typed, null, A, L.D); } catch (e) { got = 'threw ' + e.message; }
    if (got !== want) out.push(JSON.stringify(typed) + ' against ' + JSON.stringify(x.answer) + ' (' + x.html.replace(/<[^>]+>/g, '').slice(0, 60) + ') is marked ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  return out;
}
module.exports = { fail: 'an algebra answer is marked wrongly against a plain key', pass: 'an equal algebra answer is right, an unequal one wrong, the form asked and units looked at',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'two answers joined by and read as a range', p: 'andrange' }, { what: 'the form asked not looked at', p: 'form' }, { what: 'the key\'s words deciding over the algebra', p: 'unequal' }, { what: 'a unit read as a variable', p: 'unit' }, { what: 'a factorise question accepting the expanded form', p: 'opposite' }] };
