/* @family. — tools/checks/marker-entry.js THE MARKER'S ENTRY POINTS (owner, 9 Dec: one marker entry point; no AI in marking): the engine's
   scoring functions are called only inside the marker (js/shared-marking.js, js/mark-levels.js) and from its two entries: the site's
   learnMarkOf_ (js/learn.js) and the emailed sheet's sheetMarkPure_ (js/shared-print.js, typed keys only, "sent" otherwise). A third caller
   is a second marker. Planted: a card that scores an answer by itself. because: owner */
'use strict';
const ENGINE = /\b(?:markTyped_|markRule_|markByScheme_|markLevels_|markScheme_)\(/, OK = ['js/shared-marking.js', 'js/mark-levels.js', 'js/learn.js', 'js/shared-print.js'];
function run(read, tracked, plant) {
  const src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f);
  const files = (plant && plant.files ? Object.keys(plant.files) : tracked.filter(f => /^(?:js\/.*\.js|backend\/.*\.gs)$/.test(f))).filter(f => !OK.includes(f));
  return files.filter(f => ENGINE.test(src(f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))).map(f => f + ' calls the marker\'s engine itself (mark through learnMarkOf_ or sheetMarkPure_)');
}
module.exports = { run,
  fail: 'something other than the marker\'s two entries scores an answer',
  pass: 'the marker is entered only by learnMarkOf_ (site) and sheetMarkPure_ (emailed sheets)',
  breaks: [{ what: 'a card scoring an answer by itself', files: { 'js/shell.js': 'const ok = markTyped_(given, x.answer, x.accept, "|");' } }] };
