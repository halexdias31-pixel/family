/* @family. — tools/checks/one-text.js ONE MAKER OF WORDS (site.form, owner 4 Dec): every word, name, time, number, mark and label shown passes
   through view.js say_ (its TEXT block): no other front-end code calls esc, text_, W_, statusWord_, fmtWhen_ or fmtMoney_. ONE NUMBER STYLE:
   no word in words.json spells a number or an ordinal (2, never two or 2nd). NOTHING IS NO WORDS: no front-end code says a word for "nothing
   here" (a key ending -none, -empty or nothing-). Run in-process by tools/check.js, which proves each break is caught. because: site.form */
'use strict';
const FRONT = /^js\/(store|sign|shell|access|view|learn)\.js$/, WORDS = 'data/settings/words.json';
const block = (t, name) => { const a = t.indexOf('/* ' + name + ': begin */'), z = t.indexOf('/* ' + name + ': end */'); return a < 0 || z < 0 ? t : t.slice(0, a) + t.slice(a, z).replace(/[^\n]/g, '') + t.slice(z); };
const code = l => l.replace(/\/\*.*?\*\/|\/\/.*$/g, '');
const CALL = /(?<![\w.])(esc|text_|W_|statusWord_|fmtWhen_|fmtMoney_)\(/, NONE = /\bw:\s*'(?:[a-z-]*-(?:none|empty)|nothing[a-z-]*|no-results?)'/;
const SPELT = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|hundred|\d+(?:st|nd|rd|th))\b/i;
module.exports = {
  files: f => FRONT.test(f) || f === WORDS,
  scan: (f, text) => {
    if (f === WORDS) { let w = {}; try { w = JSON.parse(text).words || {}; } catch (e) { return [f + ': not JSON']; }
      return Object.keys(w).filter(k => typeof w[k] === 'string' && SPELT.test(w[k])).map(k => f + ' ' + k + ': "' + w[k] + '" spells a number'); }
    return block(block(text, 'TEXT'), 'PILL').split('\n').map((l, i) => { const c = code(l); return CALL.test(c) || NONE.test(c) ? f + ':' + (i + 1) : null; }).filter(Boolean); },
  breaks: [['js/shell.js', "const h = esc(f.head);"], ['js/learn.js', "const q = text_('did-you', { what: t });"], ['js/sign.js', "placeholder: W_('name')"], ['js/view.js', "return fmtWhen_(d, o);"],
    ['js/shell.js', "if (!items.length) return pill_('said', { text: { w: 'nothing-here' } });"], [WORDS, '{"words": {"n": "Your 2nd lesson"}}'], [WORDS, '{"words": {"n": "Two lessons left"}}']],
  clean: [['js/shell.js', "const h = say_(f.head);"], ['js/learn.js', "text: { w: 'did-you', vars: { what: t } }"], ['js/view.js', "const n = escape_(x) + mytext_(y);"], [WORDS, '{"words": {"n": "{n} lessons", "o": "one reference"}}']],
  fail: 'say every word through say_ (js/view.js), numbers in figures, and nothing for nothing',
  pass: 'one maker of words'
};
