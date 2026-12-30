/* @family. — tools/checks/question-health.js NO MORE BROKEN QUESTIONS THAN TODAY (owner, 14 Dec): tools/question-health.js sorts every question
   the site shows into its broken classes (missing content, a figure named and not shown, empty, garbled or escaped text, a placeholder left
   in, a list said twice, no key where one is expected, choices not drawn); tools/question-health.json holds each class's count, which may
   only go down: above it fails, below it passes and tools/ratchet-lower.js lowers it on main. Counted only where the held words are (data-private/, never in CI),
   as figure-shown is; 'no-words' (rows whose words this machine does not hold) is reported, never held. A rule of tools/ci.js. */
'use strict';
const R = require('../lib/ratchet.js');
const fs = require('fs'), path = require('path');
/* EACH CLASS ON MADE-UP ROWS (always, CI too): a broken row of the class is flagged, a sound one is not. A break silences a class. */
const MADE = { 'entities-left': [{ html: '<p>a &amp;nbsp; b</p>' }, { html: '<p>a &nbsp; &Sigma; b</p>' }], 'duplicate-list': [{ html: '<p>Pick one.</p><ul><li>A</li><li>B</li><li>A</li></ul>' }, { html: '<p>Pick one.</p><ul><li>A</li><li>B</li></ul>' }],
  'key-lost-glyph': [{ html: '<p>Work out 5%</p>', answer: '5% = 4 \uf0d3' }, { html: '<p>Work out 5%</p>', answer: '5% = 4 \u2716' }],
  'no-key': [{ html: '<p>Work out 3 + 4</p>', answer_type: 'calculation' }, { html: '<p>Work out 3 + 4</p>', answer_type: 'calculation', answer: '7' }],
  'missing-content': [{ html: '<p>Circle the prime numbers.</p>' }, { html: '<p>Circle the prime numbers.</p>', choices: '2 | 4 | 7' }] };
function made(plant) {
  const C = require('../question-health.js').CLASSES, out = [];
  Object.keys(MADE).forEach(c => { const test = plant && plant.off === c ? () => false : C[c], [bad, good] = MADE[c].map(x => Object.assign({ _words: true }, x));
    if (!test(bad, { lost: () => false })) out.push(c + ' does not flag a made-up broken row: ' + JSON.stringify(bad));
    if (test(good, { lost: () => false })) out.push(c + ' flags a made-up sound row: ' + JSON.stringify(good)); });
  /* THE ONE WITHHOLD RULE (js/learn.js learnWordsLost_): a placeholder left in, or words saying nothing, is withheld; sound words are not */
  const L = require('../question-health.js').learnBox(f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8'));
  const wl = plant && plant.off === 'withhold' ? () => false : L.wordsLost;
  [[{ html: '<p>[FUNCTION NOT EXTRACTED] Find k.</p>' }, true], [{ html: '<p>Figure 2 cannot be reproduced here due to third-party copyright restrictions.</p><p>Name part X.</p>' }, true], [{ html: '<p>&#9744; &times; &#9744; = &#9744;</p>' }, true], [{ html: '<p>6&sup3;</p>' }, false], [{ html: '<p>Find k.</p>' }, false], [{ html: '<p>Which sentence uses a comma? Tick <b>one</b>.</p>' }, true], [{ html: '<p>Which sentence uses a comma? Tick one.</p>', choices: 'A | B' }, false]]
    .forEach(([x, want]) => { if (!!wl(x) !== want) out.push('js/learn.js learnWordsLost_ ' + (want ? 'shows ' : 'withholds ') + JSON.stringify(x.html)); });
  return out;
}
function run(read, tracked, plant) {
  const m = made(plant); if (plant && plant.off) return m; if (m.length) return m;
  const ROOT = process.env.LIB_ROOT || path.join(__dirname, '../..');
  if (!fs.existsSync(path.join(ROOT, 'data-private/questions.json'))) return [];
  const r = require('../question-health.js').audit(read), max = JSON.parse(read('tools/question-health.json')).max, out = [];
  /* COVERAGE (14 Dec): the counts hold only where the local words cover every question; a partial copy reports and does not fail (a full library pull is its home) */
  if (r.wordless) { console.log('question-health: words for ' + (r.total - r.wordless) + ' of ' + r.total + ' questions here, so not held: ' + Object.keys(max).map(c => c + ' ' + (r.by[c] || []).length).join(', ')); return out; }
  Object.keys(max).forEach(c => { const n = (r.by[c] || []).length;
    if (n > max[c]) out.push(c + ': ' + n + ' questions, above the ' + max[c] + ' allowed (' + (r.by[c] || []).slice(0, 5).join(', ') + ')');
    else if (!plant && n < max[c]) R.json('tools/question-health.json', ['max', c], n); });
  return out;
}
module.exports = { run, breaks: [{ what: 'the withhold rule silenced', off: 'withhold' }, { what: 'a list said twice not seen', off: 'duplicate-list' }, { what: 'no key not seen', off: 'no-key' }, { what: 'a key with a lost glyph not seen', off: 'key-lost-glyph' }],
  fail: 'more broken questions than the ratchet allows (node tools/question-health.js)', pass: 'broken questions only go down, class by class' };
