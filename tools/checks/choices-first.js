/* @family. — tools/checks/choices-first.js A MULTIPLE-CHOICE QUESTION IS ANSWERED BY TYPING (owner, 29 Dec: "Multiple choice: type the answer;
   options shown as text"): its options are drawn as words (js/shell.js cardParts_), never as tags to tap, and the one typed box answers it;
   what is typed is marked against `choice_right` by the options' letters ("b", "(B)", "A and C") or their words (js/shared-mark-one.js
   markChoiceTyped_, inside markOne_). Run on made-up rows, the site's own functions with their helpers stubbed. Planted: the options drawn as
   tags; a typed letter not matched. because: owner */
'use strict';
const vm = require('vm');
const fnSrc = (src, head) => { const i = src.indexOf(head); if (i === -1) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); };
function faults(read, plant) {
  let L = read('js/learn.js'), M = read('js/shared-mark-one.js'); const out = [];
  if (plant === 'tags') L = L.replace("html: [pad ? learnPad_(x, t) : '', box(true)", "html: [pad ? learnPad_(x, t) : '', typeof x.choices === 'string' && x.choices ? x.choices.split('|').map(c => pill_('choice', { do: 'pick', data: { k: t, v: c }, text: c })).join('') : '', box(true)");
  if (plant === 'letter') M = M.replace("if (ls.length && ls.every(t => /^[a-z]$/.test(t)))", "if (false)");
  if (plant === 'printed') M = M.replace("let got = named(firm); if (!got.length) got = named(tight);", "let got = named(t => String(t).toLowerCase().trim());");
  if (plant === 'lettered') M = M.replace("lettered = opts.every(", "lettered = false && opts.every(");
  if (plant === 'override') M = M.replace("if (named === false) { ok = false;", "if (false) {");
  /* the answer place of an untried question with choices: one typed box, no tag to tap */
  const stubs = `var LEARN = { tried: {} }, pill_ = (is, o) => { o = o || {}; return '<' + is + (o.do ? ' data-do="' + o.do + '"' : '') + '>' + (o.html != null ? [].concat(o.html).join('') : o.text || '') + '</' + is + '>'; };
    var tickListed_ = () => false, taskAct_ = () => 'answer', learnAsk_ = () => true, learnHabit_ = () => null, learnWire_ = x => x.row_id, learnFill_ = () => {}, entryKeyOf_ = () => '',
      learnKeypad_ = () => ({ attrs: {} }), learnShown_ = () => [], learnPadIs_ = () => false, learnPad_ = () => '', learnHtml_ = s => s, learnScore_ = () => ({});`;
  const box = {};
  try { vm.runInNewContext(stubs + '\n' + fnSrc(L, 'function learnAnswerPart_(x) {') + '\nthis.ans = learnAnswerPart_;', box); } catch (e) { return ['the answer path would not run: ' + e.message]; }
  const row = { row_id: 'Q-X-1', kind: 'question', answer_type: 'multiple choice', marks: '1', html: '<p>What should you do?</p>', choices: 'Slow down|Speed up|Stop', choice_right: 'B' };
  let a = ''; try { a = box.ans(row); } catch (e) { return ['the answer path threw on a row with choices: ' + e.message]; }
  if (/<choice\b|data-do="pick"/.test(a)) out.push('a multiple-choice question\'s options are drawn as tags to tap, not typed');
  if (!/<box>|<long-box>/.test(a)) out.push('a multiple-choice question has no box to type in');
  /* the mark of what is typed */
  const mbox = {};
  try { vm.runInNewContext('var markIsScheme_ = () => false, markKeyLost_ = () => false, markAnswer_ = (x, g) => (x.valueTakes && x.valueTakes === g ? true : null), markCriteria_ = () => undefined, markLeadKey_ = () => null, givenInks_ = g => ({ typed: g });\n' +
      fnSrc(M, 'function markChoiceTyped_(') + fnSrc(M, 'function markOne_(') + '\nthis.one = markOne_;', mbox); } catch (e) { return out.concat('the marker would not run: ' + e.message); }
  if (typeof mbox.one !== 'function') return out.concat('markOne_ was not found');
  const A = { key: 'answer', form: {} }, ok = g => (mbox.one(row, g, null, A, null) || {}).ok;
  [['b', true], ['(B)', true], ['Speed up', true], ['speed up', true], ['A', false], ['Slow down', false]].forEach(([g, want]) => { if (ok(g) !== want) out.push('typed "' + g + '" marked ' + ok(g) + ', not ' + want + ' (choice_right B)'); });
  const two = Object.assign({}, row, { choice_right: 'A,C' });
  if ((mbox.one(two, 'A and C', null, A, null) || {}).ok !== true) out.push('typed "A and C" not marked right for choice_right A,C');
  /* (31 Dec) AN OPTION TYPED AS IT READS: printed markup typed plainly ("P = I^2R", "P=I²R"); a punctuation question's options by their
     punctuation and capitals; options that are themselves letters (C | D | E | G) by the letter printed; another option's words wrong even
     where the key's value takes them */
  const C = (choices, right, extra) => Object.assign({}, row, { choices, choice_right: right }, extra || {});
  const P = C('<i>P</i> = <i>I</i>/<i>R</i> | <i>P</i> = <i>I</i><sup>2</sup><i>R</i> | <i>P</i> = <i>IR</i>', 'B'), S = C('Yes, he said. | Yes he said. | yes, he said.', 'A'),
    G = C('C | D | E | G', 'D'), M2 = C('(M/R)<sup>&minus;1/2</sup> | (M/R)<sup>1/2</sup> | M/R', 'B', { valueTakes: 'M/R' }), Q2 = C('&radic;2<i>d</i> | 2<i>d</i> | 4<i>d</i>', 'C');
  [[P, 'P = I^2R', true], [P, 'P=I²R', true], [P, 'P = IR', false], [P, 'P = I/R', false], [S, 'Yes, he said.', true], [S, 'Yes he said.', false], [S, 'yes, he said.', false],
    [G, 'G', true], [G, 'D', false], [G, '(G)', true], [G, '(D)', false], [M2, 'M/R', false], [Q2, '4d', true], [Q2, '2d', false]].forEach(([r, g, want]) => { const k = (mbox.one(r, g, null, A, null) || {}).ok;
    if (k !== want) out.push('typed "' + g + '" against ' + JSON.stringify(r.choices) + ' marked ' + k + ', not ' + want); });
  return out;
}
module.exports = { fail: 'a multiple-choice question is not answered by typing', pass: 'multiple choice is typed: options as words, the typed letter or words marked against choice_right',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the options drawn as tags', p: 'tags' }, { what: 'a typed letter not matched', p: 'letter' }, { what: 'an option read only as printed', p: 'printed' },
    { what: 'a lettered option read by its place', p: 'lettered' }, { what: 'another option taken by the key\'s value', p: 'override' }] };
