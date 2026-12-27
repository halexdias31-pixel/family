/* @family. — tools/checks/mark-choice.js A CHOICE NAMED EITHER WAY IS NEVER A WRONG SCORE (owner: no AI in marking, never a wrong score;
   26 Dec: "(D)" marked wrong where the key is D, and "7" typed for D where D is 7 marked wrong). Through the one mark as the server runs it
   (js/shared-mark-one.js markOne_, loaded as tools/checks/key-self.js loads it), on made-up multiple-choice questions printed the ways papers
   print their choices ("(A) 4" lines, "A) 4", an inline run "(A) 4 (B) 5", a value with a thousands space "2 400,00"):
     right  the key's letter in any common wrapping (D, d, (D), D), D., option D, alternativa D, "(D) 7") or its choice's exact value;
     wrong  another choice by letter or value, two choices named ("A or D", "(A) (D)", "A, D"), a letter with another choice's value;
     left   an algebra key of one small letter is never read as a choice.
   Planted: the wrappings not read, values not read, two choices not refused, the choice reader not called. because: owner */
'use strict';
const PLANTS = {
  wrap: ['const MARK_CHOICE_WRAP_ = /^(?:(?:the\\s+)?(?:answer|option|choice|alternativ[ea]|letra|resposta)\\s*(?:is|é|:|=)?\\s*)?\\(?([A-H])\\)?[.):]?$/i;', 'const MARK_CHOICE_WRAP_ = /^([A-H])$/i;'],
  value: ['if (hit.length === 1) named.add(hit[0]);', ''],
  two: ['return named.size === 1 && named.has(K);', 'return named.has(K);'],
  call: ['const ch = g.trim() ? markChoice_(x, g, A) : undefined;', 'const ch = undefined;'],
};
const Q = (html, key) => ({ marks: '1', html, answer: key });
const LINES = Q('<p>Quanto é 3 + 4?</p><p>(A) 4</p><p>(B) 5</p><p>(C) 6</p><p>(D) 7</p><p>(E) 8</p>', 'D');
const PAREN = Q('<p>Which is prime?</p><p>A) 4<br>B) 9<br>C) 11<br>D) 15</p>', 'C');
const INLINE = Q('<p>O custo será (A) 2 400,00. (B) 2 520,00. (C) 2 550,00. (D) 2 700,00. (E) 2 800,00.</p>', 'C');
const CASES = [
  [LINES, 'D', true], [LINES, 'd', true], [LINES, '(D)', true], [LINES, 'D)', true], [LINES, 'D.', true], [LINES, 'option D', true],
  [LINES, 'alternativa D', true], [LINES, '7', true], [LINES, '(D) 7', true], [LINES, ' (d) ', true],
  [LINES, 'B', false], [LINES, '(B)', false], [LINES, '5', false], [LINES, 'A or D', false], [LINES, '(A) (D)', false], [LINES, 'A, D', false],
  [LINES, 'D or E', false], [LINES, '(B) 7', false],
  [PAREN, 'C)', true], [PAREN, '11', true], [PAREN, '(c)', true], [PAREN, '9', false], [PAREN, 'B and C', false],
  [INLINE, '2 550,00', true], [INLINE, '2550,00', true], [INLINE, '(C)', true], [INLINE, '2 400,00', false],
];
function faults(read, plant) {
  const rd = plant ? f => (f === 'js/mark-levels.js' ? read(f).replace(PLANTS[plant][0], PLANTS[plant][1]) : read(f)) : read;
  let mark; try { mark = require('./key-self.js').marker(rd, null); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([x, g, want]) => { const r = mark.of(x, g); if (r !== want) out.push('"' + g + '" for key ' + x.answer + ' of "' + x.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) + '…" is ' + (r === null ? 'left unmarked' : r ? 'right' : 'wrong') + ', not ' + (want ? 'right' : 'wrong')); });
  /* an algebra key of one small letter stays algebra: "(a)" is not a choice's letter there */
  const alg = mark.of(Q('<p>Simplify 3a − 2a</p>', 'a'), 'b'); if (alg === true) out.push('a small-letter algebra key was read as a choice');
  return out;
}
module.exports = {
  fail: 'a multiple-choice answer naming the right choice is marked wrong, or one naming another or two is not',
  pass: 'a choice named by its letter in any wrapping or by its value is marked by the choice it names; two named are wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: Object.keys(PLANTS).map(p => ({ what: 'planted: ' + p, p })),
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('mark-choice: ' + x)); console.log('mark-choice: ' + (f.length ? 'FAIL' : module.exports.pass));
  Object.keys(PLANTS).forEach(p => console.log('  planted ' + p + ': ' + (faults(R, p).length ? 'caught' : 'MISSED'))); process.exit(f.length ? 1 : 0); }
