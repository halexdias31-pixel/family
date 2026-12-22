/* @family. — tools/checks/tag-parts.js A VALUE WITH PARTS IS ONE TAG PER PART (owner, Cards v4: "1(ai)" showed as one tag): js/shell.js
   valueParts_ reads "1(ai)", "1(a)(i)", "3(c)(ii)", "Genesis 3:5" into their parts in order, no brackets, and a card's question number
   (cardNumberParts_, CARD_PILL_SAY_.question) is drawn one tag per part, so no tag holds a bracket or two parts. Planted: the number drawn whole. because: should.once */
'use strict';
const vm = require('vm');
const CASES = { '1(ai)': ['1', 'a', 'i'], '1(b)': ['1', 'b'], '1ai': ['1', 'a', 'i'], '3(c)(ii)': ['3', 'c', 'ii'], '12': ['12'], 'Genesis 3:5': ['Genesis', '3', '5'], '1(a)(iv)': ['1', 'a', 'iv'] };
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); const out = [];
  if (plant && plant.plant === 'whole') sh = sh.replace('cardNumberParts_(x, L).map(n =>', '[cardNumber_(x, L)].filter(Boolean).map(n =>');
  const grab = re => { const m = re.exec(sh); if (!m) throw new Error('not found: ' + re); return m[0]; };
  try {
    const ctx = { sayRaw_: () => '' };
    vm.runInNewContext([grab(/^const valueParts_ = .*\n.*$/m), grab(/^const cardNumberParts_ = .*$/m), grab(/^const cardNumber_ = .*$/m), grab(/^const CARD_PILL_SAY_ = .*$/m)].join('\n')
      + '\nthis.vp = valueParts_; this.np = cardNumberParts_; this.say = CARD_PILL_SAY_;', ctx);
    Object.keys(CASES).forEach(v => { const got = ctx.vp(v); if (JSON.stringify(got) !== JSON.stringify(CASES[v])) out.push('"' + v + '" reads as ' + JSON.stringify(got)); });
    const L = { title: { number: 'q', parts: ['p', 's'] } }, got = ctx.np({ q: '1', p: 'a', s: 'i' }, L);
    if (JSON.stringify(got) !== '["1","a","i"]') out.push('a question number 1(a)(i) gives ' + JSON.stringify(got));
    if (ctx.say.question('1(ai)').split(/\s+\u00b7\s+/).length !== 3) out.push('the question pill "1(ai)" is not three tags');
  } catch (e) { return ['js/shell.js valueParts_ does not load: ' + e.message]; }
  if (!/cardNumberParts_\(x, L\)\.map\(n =>/.test(sh)) out.push('a card draws its question number as one tag, not one per part');
  return out;
}
module.exports = { run, fail: 'a card tag holds a value with parts', pass: 'a value with parts (a question number, a reference) is one tag per part',
  breaks: [{ what: 'the question number drawn whole', plant: 'whole' }] };
