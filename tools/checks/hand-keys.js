/* @family. — tools/checks/hand-keys.js A HANDWRITTEN ANSWER IS A KEY ONLY WHERE IT IS SURE (owner, 8 Dec: never a wrong score; data/settings/
   sources.json `solutions.read: "handwritten"`, tools/hand-read.py, tools/lib/mark-import.js handKey): a read becomes the key only where it equals
   the question's computed key, or where both reads (two preprocessings) are the same number, nothing was computed and the question asks for a
   number and its source trusts that (`solutions.trust` "twice"); a twice-alike read that disagrees with the computed key unmarks the question; a dropped decimal point, reads that differ, a read that
   is no number, and a question whose answer lines do not match its parts give nothing. Planted: a disagreeing read taken, one read enough, the
   decimal-point guard dropped, the source's trust ignored, lines given to parts whose count differs. because: owner */
'use strict';
const path = require('path');
const SOLVE = { html: '<p>Solve 2x + 1 = 7</p>' }, CASES = [
  ['agrees with the computed key', SOLVE, ['3', 'Q'], 'rule: count 1, each eq 3', 0, { rule: 'rule: count 1, each eq 3', answer: '3' }],
  ['read twice as another number than the computed key', SOLVE, ['8', '8'], 'rule: count 1, each eq 3', 0, { rule: '', answer: '' }],
  ['reads that agree on nothing leave the computed key', SOLVE, ['8', 'B'], 'rule: count 1, each eq 3', 0, { rule: 'rule: count 1, each eq 3', answer: '' }],
  ['read twice alike, nothing computed', { html: '<p>Solve h/0.5 = 20</p>' }, ['10', '10'], '', 0, { rule: 'rule: count 1, each eq 10', answer: '10' }],
  ['reads differ ("6S" for 65)', { html: '<p>Work out the area.</p>' }, ['65', '6S'], '', 0, { rule: '', answer: '' }],
  ['read twice alike, but no number', { html: '<p>Work out the area.</p>' }, ['6S', '6S'], '', 0, { rule: '', answer: '' }],
  ['a decimal point the reads lost ("6·5" read 65)', { html: '<p>Work out the area.</p>' }, ['65', '65'], '', 1, { rule: '', answer: '' }],
  ['the question asks for an expression', { html: '<p>Simplify 6x &divide; 2</p>' }, ['3', '3'], '', 0, { rule: '', answer: '' }],
  ['read twice alike, but the source trusts only computed keys', { html: '<p>Solve h/0.5 = 20</p>' }, ['10', '10'], '', 0, { rule: '', answer: '' }, ['computed']],
  ['its own type rule stands', { html: '<p>Write down the value.</p>' }, ['4', '4'], 'rule: points 1', 0, { rule: 'rule: points 1', answer: '' }]];
function load(read, plant) {
  let src = read('tools/lib/mark-import.js');
  if (plant === 'disagree') src = src.replace("if (twice) return { rule: '', answer: ''", "if (false) return { rule: '', answer: ''");
  if (plant === 'one') src = src.replace('twice = r.length === 2 && r[0] === r[1] && HAND_NUM.test(r[0])', 'twice = num.length > 0');
  if (plant === 'speck') src = src.replace("const dotLost = +specks > 0 &&", 'const dotLost = false &&');
  if (plant === 'trust') src = src.replace("if (twice && trust && !trust.includes('twice'))", 'if (false)');
  if (plant === 'count') src = src.replace('if (L.length === parts[q].length) parts[q]', 'parts[q]');
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require, path.join(__dirname, '..', 'lib')); return m.exports;
}
function faults(read, plant) {
  let M; try { M = load(read, plant); } catch (e) { return ['tools/lib/mark-import.js does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([what, row, reads, rule, specks, want, trust]) => { const k = M.handKey(row, reads, rule, specks, trust || ['computed', 'twice']);
    if (k.rule !== want.rule || k.answer !== want.answer) out.push(what + ': reads ' + JSON.stringify(reads) + ' gave ' + JSON.stringify([k.rule, k.answer]) + ', not ' + JSON.stringify([want.rule, want.answer])); });
  /* a question of two parts with three answer lines (one for working): no read is given to either part */
  const got = [{ id: 'a', place: '1a' }, { id: 'b', place: '1b' }, { id: 'c', place: '2' }], L = n => ({ q: n, reads: ['5', '5'], specks: 0 });
  const f = M.handFor(got, [L(1), L(1), L(1), L(2)]);
  if (f.has('a') || f.has('b')) out.push('a question whose answer lines (3) are not its parts (2) was given reads');
  if (!f.has('c')) out.push('a question of one part and one answer line was given no read');
  return out;
}
module.exports = { fail: 'a handwritten read could become a key it should not', pass: 'a handwritten read is a key only where it agrees with the computed key or with itself read twice, as a number',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a read that disagrees with the computed key taken', p: 'disagree' }, { what: 'one read enough', p: 'one' }, { what: 'the decimal-point guard dropped', p: 'speck' }, { what: 'reads given where lines and parts differ', p: 'count' }, { what: 'twice-alike reads taken where the source trusts only computed keys', p: 'trust' }] };
