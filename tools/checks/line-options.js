/* @family. — tools/checks/line-options.js OPTIONS PRINTED ON ONE LINE ARE THE QUESTION'S CHOICES (1 Jan: AQA 8464C June 2018 1F 03.1,
   "Tick one box." then "Cl–   H+   Na+   OH–", kept as words, so a wrong option was marked by nothing): tools/lib/shape.js lineOptions, called
   by the reader's rows (tools/gen/paper-pdfs.js rowOf), moves the options after a tick-one or choose-the-answer line into `choices` and
   keys the one its key names as `choice_right`; options one to a line at the end too ("A" "B" "C"), and the sentence a box's words complete
   is kept. Never a line whose options hold no key ("11   7.5   9" where 9.5 is written). Planted: the rule not called; the key not matched; letters not from A taken; a typed key kept beside the letter; a one-word option dropped as a barcode (1 Jan).
   because: owner (nothing hand-typed: a rule, checked) */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
/* a module as the repository has it, or with one planted change (its own requires resolved beside it) */
function loadWith(rel, from, to) { const f = path.join(__dirname, '..', rel), src = fs.readFileSync(f, 'utf8'); if (!from) return require(f);
  const t = src.replace(from, to); if (t === src) throw new Error('plant found nothing to change in ' + rel); const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(t, f); return m.exports; }
const PLANT_SRC = {
  letters: ['lib/shape.js', "(o.every(x => /^[A-Z]$/.test(x)) && !o.every((x, i) => x === L[i]))", 'false'],
  accept: ['gen/paper-pdfs.js', '  if (o) delete w.accept;', '  if (o) void 0;'],
  furniture: ['gen/paper-pdfs.js', ' && !tickOption(A, i)', ''],
};
function faults(plant) {
  const P0 = PLANT_SRC[plant], S = P0 && P0[0] === 'lib/shape.js' ? loadWith(P0[0], P0[1], P0[2]) : require('../lib/shape.js'), out = [], lo = plant === 'key' ? w => { const o = S.lineOptions(Object.assign({}, w, { answer: w.choicesKey })); return o; } : S.lineOptions;
  const ion = lo({ html: '<p>Which ion is found in all acids?</p><p>Tick one box.</p><p>Cl\u2013                  H+                  Na+              OH\u2013</p>', answer: '<p>H+</p>' });
  if (!ion || ion.choices.join('|') !== 'Cl\u2013|H+|Na+|OH\u2013' || ion.choice_right !== 'B' || /H\+/.test(ion.html)) out.push('"Cl–   H+   Na+   OH–" is not choices keyed B: ' + JSON.stringify(ion));
  const box = lo({ html: '<p>Choose the answer from the box.</p><p>less than                  the same as                  greater than</p><p>the lift will be                the weight.</p>', answer: '<p>less than</p>' });
  if (!box || box.choice_right !== 'A' || !/the lift will be/.test(box.html)) out.push('a box\'s options with their sentence after are not read: ' + JSON.stringify(box));
  const each = lo({ html: '<p>Which sample?</p><p>Tick (\u2713) one box.</p><p>A</p><p>B</p><p>C</p>', answer: '<p>C</p>' });
  if (!each || each.choice_right !== 'C') out.push('options one to a line are not read: ' + JSON.stringify(each));
  const page = S.lineOptions({ html: '<p>Tick one box.</p><p>Blue       Green       Red       17</p>', answer: '<p>blue</p>' });
  if (!page || page.choices.join('|') !== 'Blue|Green|Red') out.push('a page number set on the options line is taken as an option: ' + JSON.stringify(page));
  if (S.lineOptions({ html: '<p>Tick one box.</p><p>11     7.5     9</p>', answer: '<p>9.5</p>' })) out.push('a line whose options hold no key is taken as choices');
  /* (letters not running from A are lettered otherwise on the card: never choices, AQA 8464B June 2025 1H 01.2's "C D E F" keyed F) */
  if (S.lineOptions({ html: '<p>Tick (\u2713) one box.</p><p>C      D      E      F</p>', answer: '<p>F</p>' })) out.push('options "C D E F" taken as choices (the card would letter F as D)');
  /* (two options alike: no sure letter) */
  if (S.lineOptions({ html: '<p>Tick one box.</p><p>H+     H+     OH\u2013</p>', answer: '<p>H+</p>' })) out.push('two options alike taken as choices');
  /* (a rule among the typed alternatives is the marker's, the option named after it still the key) */
  const alt = S.lineOptions({ html: '<p>Tick one box.</p><p>Cl\u2013     H+     OH\u2013</p>', answer: '<p>see the scheme</p>', accept: 'rule: points max 1 | H+' });
  if (!alt || alt.choice_right !== 'B') out.push('a key named by an alternative after a rule is not read: ' + JSON.stringify(alt));
  /* THE READER'S ROW (tools/gen/paper-pdfs.js rowOf): the options its choices, one key (the letter), no typed key beside it */
  const P = P0 && P0[0] === 'gen/paper-pdfs.js' ? loadWith(P0[0], P0[1], P0[2]) : require('../gen/paper-pdfs.js');
  const row = P.rowOf('Q-X-1', { words: 'Which ion is found in all acids?\nTick one box.\nCl\u2013                  H+                  Na+              OH\u2013', answer: 'H+', accept: 'H+ | hydrogen ion' });
  if (row.choice_right !== 'B' || row.accept) out.push('the reader\'s row keeps a typed key beside its choice\'s letter, or no letter: ' + JSON.stringify(row));
  /* A WORD ALONE ON ITS LINE IS NO BARCODE (AQA 8464C June 2018 1F 03.3: "Insoluble" and "Reactant", two of its four options a line each, dropped
     as furniture, so the two left would have been its choices) */
  const w = P.words('          Tick one box.\n\n          Dissolved in water\n\n          Insoluble\n\n          Not all reacted\n\n          Reactant\n   *P53123A0128*\n');
  if (w !== 'Tick one box.\nDissolved in water\nInsoluble\nNot all reacted\nReactant') out.push('the reader drops a one-word option as furniture (or keeps a barcode): ' + JSON.stringify(w));
  const src = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8');
  if (plant === 'uncalled' || !/const rowOf = [^\n]*require\('\.\.\/lib\/shape\.js'\)\.lineOptions\(w\)/.test(src)) out.push('the reader\'s rows do not call lineOptions');
  return out;
}
const PLANTS = ['uncalled', 'key', 'letters', 'accept', 'furniture'];
module.exports = { fail: 'options printed on one line are kept as words, so a wrong one is marked by nothing', pass: 'options printed on one line are the question\'s choices, keyed',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('line-options: ' + x)); console.log('line-options: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
