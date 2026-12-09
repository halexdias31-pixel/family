/* @family. — tools/checks/mark-algebra.js ALGEBRA MARKED EXACTLY (owner, 8 Dec; data/settings/owner.json: no AI in marking, never a wrong score):
   js/shared-marking.js markAlgebra_ (`rule: equiv E`, `rule: simplest simplify|expand|factorise E`) and js/mark-levels.js markAlgebraKey_ and markExprKey_ (an expression or nth term's key, `rule: simplest tidy K`)
   (the key from a simplify, expand or factorise question's own expression, marking.json `compute` rows). Made-up answers: equal forms in
   any order, typed with − × ÷ and raised powers, are right; unequal ones are wrong; an equal answer not in the form asked is 0 under
   `simplest`; an answer whose exact form and values disagree (x + 1/10000000000 against x), or that can not be read (1/2x, √x), can not be
   marked (null), never scored. Keys computed from made-up questions, and a question with a power drawn beside a fraction's bar refused.
   Planted: an unequal answer accepted; the form not looked at; the values alone deciding. because: owner */
'use strict';
const vm = require('vm');
function load(read, plant) {
  let sm = read('js/shared-marking.js'), lv = read('js/mark-levels.js');
  if (plant === 'nonequiv') sm = sm.replace("if (!same) return { marks: 0, of, met: [], missed: ['equal to ' + m[2].trim()] };", "");
  if (plant === 'form') sm = sm.replace("const f = ALG_FORM[form](T); if (f === 'unsure') return null;", "const f = 'yes';");
  if (plant === 'tidy') sm = sm.replace("tidy: e => algSimplified_(e) === 'yes' ? 'yes' : 'unsure'", "tidy: e => 'yes'");
  if (plant === 'unit') { lv = lv.replace("vs.some(v => /[gmslphij]/.test(v) &&", "vs.some(v => false &&"); }
  if (plant === 'numeric') sm = sm.replace("return exact === null || value === null || exact !== value ? null : exact;", "return value;");
  const box = { WORDS_FILE: {} }; vm.runInNewContext(sm + '\n' + lv + '\nthis.A = markAlgebra_; this.K = markAlgebraKey_; this.E = markExprKey_;', box);
  return { A: box.A, K: box.K, E: box.E, D: { rows: JSON.parse(read('data/settings/marking.json')) } };
}
/* [rule body type, body, typed answer, marks it must get (1 full, 0, null can not be marked)] */
const CASES = [['equiv', 'x^2 + 5x + 6', '6 + 5x + x²', 1], ['equiv', 'x^2 + 5x + 6', '(x+2)(x+3)', 1], ['equiv', 'x^2 + 5x + 6', '(x+2)(x+4)', 0],
  ['equiv', 'x^2 + 5x + 6', 'x^2 + 5x + 7', 0], ['equiv', '3xyz/4', '42xyz/56', 1], ['equiv', 'x', 'x + 1/10000000000', null], ['equiv', 'x/2', '1/2x', null],
  ['equiv', 'x', '√(x^2)', null], ['equiv', '2c + 5/3', '2c + 1 + 2/3', 1], ['equiv', '6x', '2 × 3 × x', 1], ['equiv', 'x - 3', 'x − 3', 1],
  ['simplest', 'simplify 3xyz/4', '3xyz/4', 1], ['simplest', 'simplify 3xyz/4', '42xyz/56', 0], ['simplest', 'simplify 3x + 4', '4 + 3x', 1],
  ['simplest', 'simplify 3x + 4', 'x + 2x + 4', 0], ['simplest', 'simplify 3x + 4', '3x + 5', 0], ['simplest', 'simplify x^6', 'x^2 × x^4', 0],
  ['simplest', 'simplify (3(x - 10))/(6x - 5)', '3(x − 10)/(6x − 5)', 1], ['simplest', 'simplify (3(x - 10))/(6x - 5)', '(3x² − 300)/(6x² + 55x − 50)', 0],
  ['simplest', 'expand x^2 + 5x + 6', 'x²+6+5x', 1], ['simplest', 'expand x^2 + 5x + 6', '(x + 2)(x + 3)', 0], ['simplest', 'expand x^2 + 5x + 6', 'x^2 + 2x + 3x + 6', 0],
  ['simplest', 'factorise (x + 2)(x + 3)', '(x+3)(x+2)', 1], ['simplest', 'factorise (x + 2)(x + 3)', 'x^2 + 5x + 6', 0], ['simplest', 'factorise 2(x + 3)', '2x + 6', 0],
  ['simplest', 'factorise 4(x + 2)', '2(2x + 4)', 0], ['simplest', 'factorise 3x(2x + 5)', 'x(6x + 15)', 0], ['simplest', 'factorise 3x(2x + 5)', '(2x+5)×3x', 1],
  ['simplest', 'tidy 3n + 3', '3 + 3n', 1], ['simplest', 'tidy 3n + 3', '3(n + 1)', 1], ['simplest', 'tidy 3n + 3', '3n + 4', 0], ['simplest', 'tidy 3n + 3', 'n + 2n + 3', null],
  ['simplest', 'tidy -2n + 7', '7 - 2n', 1], ['simplest', 'tidy -2n + 7', '2n - 7', 0], ['simplest', 'tidy -2n + 7', '7 - 4n + 2n', null], ['simplest', 'tidy 12/(n + 12)', '12/(12 + n)', 1],
  ['simplest', 'factorise (x - 6)(x + 6)', '(x + 6)(x - 6)', 1], ['simplest', 'factorise 2(x - 2y)(x + 2y)', '2(x^2 - 4y^2)', 0]];
const KEYS = [['<p>Simplify &nbsp;<sup>42<i>xyz</i></sup>&frasl;<sub>56</sub></p>', 'rule: simplest simplify 3xyz/4'], ['<p>Expand and simplify (<i>x</i> + 2)(<i>x</i> + 3)</p>', 'rule: simplest expand x^2 + 5x + 6'],
  ['<p>Factorise &nbsp;<i>x</i><sup>2</sup> + 5<i>x</i> + 6</p>', 'rule: simplest factorise (x + 2)(x + 3)'], ['<p>Simplify 4<i>x</i> + 7 &minus; <i>x</i> &minus; 3</p>', 'rule: simplest simplify 3x + 4'],
  ['<p>Simplify fully <sup><i>x</i><sup>2</sup> + 5<i>x</i> + 6</sup>&frasl;<sub><i>x</i> + 2</sub></p>', 'rule: simplest simplify x + 3'],
  ['<p>Simplify 32<i>q</i><sup>9</sup><i>r</i><sup>4</sup>&frasl;<sub>4<i>q</i><sup>3</sup><i>r</i></sub></p>', null], ['<p>Simplify &radic;50</p>', null], ['<p>Simplify 12 : 18</p>', null],
  ['<p>Expand x(x + 2) where x is positive</p>', null]];
/* AN EXPRESSION KEY (markExprKey_): [question, key, rule it must be given] */
const EXPRS = [['<p>Find an expression for the nth term of the sequence 3, 5, 7, 9, ...</p>', '2n + 1', 'rule: simplest tidy 2n + 1'],
  ['<p>Write an expression for the perimeter of the rectangle.</p>', '6x + 20', 'rule: simplest tidy 6x + 20'], ['<p>Find an expression for the nth term.</p>', undefined, null],
  ['<p>Find an expression for the mass of the box.</p>', '3x g', null], ['<p>Find an expression for the length.</p>', '4x cm', null], ['<p>Find an expression for the length of the rope.</p>', '5 m', null], ['<p>Find an expression for the length when it is m long.</p>', '5m', 'rule: simplest tidy 5m'], ['<p>Work out the area.</p>', '6x', null],
  ['<p>Find an expression in the form an + b.</p>', '2n + 1', null], ['<p>Find an expression for the nth term.</p>', 'n + n + 1', null], ['<p>Find an expression for y.</p>', 'y = 2x', null]];
const NOBRACKET = { html: '<p>Find an expression for the nth term.</p>', answer: '4n - 3', accept: 'rule: expr 4n - 3, nobracket' };
function faults(read, plant) {
  let M; try { M = load(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([t, body, given, want]) => { const r = M.A(t, body, given, 1), got = r ? r.marks : null; if (got !== want) out.push('rule: ' + t + ' ' + body + ' marks ' + JSON.stringify(given) + ' ' + got + ', not ' + want); });
  KEYS.forEach(([html, want]) => { const got = M.K({ html }, M.D) || null; if (got !== want) out.push(JSON.stringify(html) + ' is given ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  EXPRS.forEach(([html, answer, want]) => { const got = M.E({ html, answer }, M.D) || null; if (got !== want) out.push(JSON.stringify(html) + ' with key ' + answer + ' is given ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  if (M.E(NOBRACKET, M.D)) out.push('a scheme that wants no bracket given rule: simplest tidy');
  /* a scheme key that disagrees with the computed one: no rule, the scheme marks alone */
  if (M.K({ html: KEYS[2][0], answer: '(x + 1)(x + 6)' }, M.D)) out.push('a computed algebra key given over a scheme key that is not equal to it');
  return out;
}
module.exports = { fail: 'an algebra answer is marked wrongly', pass: 'algebra marked by exact form and values together, the form asked looked at, the undecidable left unmarked',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'an unequal answer accepted', p: 'nonequiv' }, { what: 'an unsimplified answer accepted under simplest', p: 'form' }, { what: 'the values alone deciding', p: 'numeric' }, { what: 'an unsimplified expression accepted under tidy', p: 'tidy' }, { what: 'a unit letter read as algebra', p: 'unit' }] };
