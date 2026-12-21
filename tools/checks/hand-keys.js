/* @family. — tools/checks/hand-keys.js A HANDWRITTEN ANSWER IS A KEY ONLY WHERE THE SITE'S OWN WORKING AGREES (owner, 8 Dec: never a wrong score;
   14 Dec hard rule: no AI, a read only where it agrees with the site's own working; tools/hand-read.py, tools/lib/mark-import.js handKey):
   a read becomes the key only where it equals the question's computed key; two reads alike that disagree with the computed key unmark the
   question; with nothing computed, no read is a key, however alike its reads; a question whose answer lines do not match its parts gives
   nothing. Planted: a disagreeing read taken, reads alike with nothing computed taken, lines given to parts whose count differs. because: owner */
'use strict';
const path = require('path');
const SOLVE = { html: '<p>Solve 2x + 1 = 7</p>' }, CASES = [
  ['agrees with the computed key', SOLVE, ['3', 'Q'], 'rule: count 1, each eq 3', { rule: 'rule: count 1, each eq 3', answer: '3' }],
  ['read twice as another number than the computed key', SOLVE, ['8', '8'], 'rule: count 1, each eq 3', { rule: '', answer: '' }],
  ['reads that agree on nothing leave the computed key', SOLVE, ['8', 'B'], 'rule: count 1, each eq 3', { rule: 'rule: count 1, each eq 3', answer: '' }],
  ['read twice alike, nothing computed', { html: '<p>Solve h/0.5 = 20</p>' }, ['10', '10'], '', { rule: '', answer: '' }],
  ['reads differ ("6S" for 65)', { html: '<p>Work out the area.</p>' }, ['65', '6S'], '', { rule: '', answer: '' }],
  ['two engines read the same number (tesseract "1O", TrOCR "1 0"), trusted', { html: '<p>Work out the area.</p>' }, ['|O', '1O', '1 0'], '', { rule: 'rule: count 1, each eq 10', answer: '10' }, ['computed', 'engines']],
  ['two engines agree but the source does not trust them', { html: '<p>Work out the area.</p>' }, ['|O', '1O', '1 0'], '', { rule: '', answer: '' }, ['computed']],
  ['the engines differ (8483 against 8783)', { html: '<p>Work out x.</p>' }, ['1-4 6628483', '1-4 6628483', '1.46628783'], '', { rule: '', answer: '' }, ['computed', 'engines']],
  ['a long decimal both engines read is met near, to the places given', { html: '<p>Work out x.</p>' }, ['0-7577088', '', '0.7577 088'], '', { rule: 'rule: count 1, each near 0.7577088', answer: '0.7577088' }, ['computed', 'engines']],
  ['two engines agree on a question of money (a written pound sign reads as a digit)', { html: '<p>How much did it cost before the sale? £</p>' }, ['824.50', '', '8 24.50'], '', { rule: '', answer: '' }, ['computed', 'engines']],
  ['two engines agree on a question that asks for no number', { html: '<p>Explain why.</p>' }, ['4', '4', '4'], '', { rule: '', answer: '' }, ['computed', 'engines']],
  ['two engines agree against the computed key', SOLVE, ['8', '', '8'], 'rule: count 1, each eq 3', { rule: '', answer: '' }, ['computed', 'engines']],
  ['its own type rule stands', { html: '<p>Write down the value.</p>' }, ['4', '4'], 'rule: points 1', { rule: 'rule: points 1', answer: '' }]];
function load(read, plant) {
  let src = read('tools/lib/mark-import.js');
  if (plant === 'disagree') src = src.replace("if (twice || enginesAgree(hh)) return { rule: '', answer: ''", "if (false) return { rule: '', answer: ''");
  if (plant === 'engines') src = src.replace("if (r.length < 3 || !HAND_NUM.test(e) || !r.slice(0, 2).some(t => sameNum(tessOf(t), e))) return '';", "if (!HAND_NUM.test(e)) return '';");
  if (plant === 'alone') src = src.replace("  return { rule: '', answer: '', why: r.some(Boolean) ?", "  if (twice) return { rule: 'rule: count 1, each eq ' + +r[0], answer: r[0], why: 'alike' };\n  return { rule: '', answer: '', why: r.some(Boolean) ?");
  if (plant === 'count') src = src.replace('if (L.length === parts[q].length) parts[q]', 'parts[q]');
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require, path.join(__dirname, '..', 'lib')); return m.exports;
}
function faults(read, plant) {
  let M; try { M = load(read, plant); } catch (e) { return ['tools/lib/mark-import.js does not load: ' + e.message]; }
  const out = [];
  CASES.forEach(([what, row, reads, rule, want, trust]) => { const k = M.handKey(row, { reads, specks: 0 }, rule, trust);
    if (k.rule !== want.rule || k.answer !== want.answer) out.push(what + ': reads ' + JSON.stringify(reads) + ' gave ' + JSON.stringify([k.rule, k.answer]) + ', not ' + JSON.stringify([want.rule, want.answer])); });
  /* a question of two parts with three answer lines (one for working): no read is given to either part */
  const got = [{ id: 'a', place: '1a' }, { id: 'b', place: '1b' }, { id: 'c', place: '2' }], L = n => ({ q: n, reads: ['5', '5'], specks: 0 });
  const f = M.handFor(got, [L(1), L(1), L(1), L(2)]);
  if (f.has('a') || f.has('b')) out.push('a question whose answer lines (3) are not its parts (2) was given reads');
  if (!f.has('c')) out.push('a question of one part and one answer line was given no read');
  /* the one marker meets a long hand key near (js/mark-levels.js markNear_): to the places given, three figures at least */
  try { const box = { WORDS_FILE: {} }; require('vm').runInNewContext(read('js/shared-marking.js') + '\n' + (plant === 'near' ? read('js/mark-levels.js').replace('if (sig < 3) return false;', '') : read('js/mark-levels.js')) + '\nthis.t = markTests_;', box);
    [['0.758', true], ['0.7577', true], ['0.75770880', true], ['0.759', false], ['0.76', false], ['1', false]].forEach(([g, want]) => {
      if (box.t(+g, 'near 0.7577088') !== want) out.push('the answer ' + g + ' against the hand key 0.7577088 was ' + (want ? 'not taken' : 'taken')); });
  } catch (e) { out.push('js/mark-levels.js does not load: ' + e.message); }
  return out;
}
module.exports = { fail: 'a handwritten read could become a key it should not', pass: 'a handwritten read is a key only where the site\'s computed key or a second, independent engine agrees',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a read that disagrees with the computed key taken', p: 'disagree' }, { what: 'reads alike with nothing computed taken', p: 'alone' }, { what: 'reads given where lines and parts differ', p: 'count' }, { what: 'the handwriting engine taken without tesseract agreeing', p: 'engines' }, { what: 'a two-figure answer taken against a long hand key', p: 'near' }] };
