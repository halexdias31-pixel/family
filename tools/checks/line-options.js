/* @family. — tools/checks/line-options.js OPTIONS PRINTED ON ONE LINE ARE THE QUESTION'S CHOICES (1 Jan: AQA 8464C June 2018 1F 03.1,
   "Tick one box." then "Cl–   H+   Na+   OH–", kept as words, so a wrong option was marked by nothing): tools/lib/shape.js lineOptions, called
   by the reader's rows (tools/gen/paper-pdfs.js rowOf), moves the options after a tick-one or choose-the-answer line into `choices` and
   keys the one its key names as `choice_right`; options one to a line at the end too ("A" "B" "C"), and the sentence a box's words complete
   is kept. Never a line whose options hold no key ("11   7.5   9" where 9.5 is written). Planted: the rule not called; the key not matched.
   because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const S = require('../lib/shape.js'), out = [], lo = plant === 'key' ? w => { const o = S.lineOptions(Object.assign({}, w, { answer: w.choicesKey })); return o; } : S.lineOptions;
  const ion = lo({ html: '<p>Which ion is found in all acids?</p><p>Tick one box.</p><p>Cl\u2013                  H+                  Na+              OH\u2013</p>', answer: '<p>H+</p>' });
  if (!ion || ion.choices.join('|') !== 'Cl\u2013|H+|Na+|OH\u2013' || ion.choice_right !== 'B' || /H\+/.test(ion.html)) out.push('"Cl–   H+   Na+   OH–" is not choices keyed B: ' + JSON.stringify(ion));
  const box = lo({ html: '<p>Choose the answer from the box.</p><p>less than                  the same as                  greater than</p><p>the lift will be                the weight.</p>', answer: '<p>less than</p>' });
  if (!box || box.choice_right !== 'A' || !/the lift will be/.test(box.html)) out.push('a box\'s options with their sentence after are not read: ' + JSON.stringify(box));
  const each = lo({ html: '<p>Which sample?</p><p>Tick (\u2713) one box.</p><p>A</p><p>B</p><p>C</p>', answer: '<p>C</p>' });
  if (!each || each.choice_right !== 'C') out.push('options one to a line are not read: ' + JSON.stringify(each));
  const page = S.lineOptions({ html: '<p>Tick one box.</p><p>Blue       Green       Red       17</p>', answer: '<p>blue</p>' });
  if (!page || page.choices.join('|') !== 'Blue|Green|Red') out.push('a page number set on the options line is taken as an option: ' + JSON.stringify(page));
  if (S.lineOptions({ html: '<p>Tick one box.</p><p>11     7.5     9</p>', answer: '<p>9.5</p>' })) out.push('a line whose options hold no key is taken as choices');
  const src = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8');
  if (plant === 'uncalled' || !/const rowOf = [^\n]*require\('\.\.\/lib\/shape\.js'\)\.lineOptions\(w\)/.test(src)) out.push('the reader\'s rows do not call lineOptions');
  return out;
}
const PLANTS = ['uncalled', 'key'];
module.exports = { fail: 'options printed on one line are kept as words, so a wrong one is marked by nothing', pass: 'options printed on one line are the question\'s choices, keyed',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('line-options: ' + x)); console.log('line-options: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
