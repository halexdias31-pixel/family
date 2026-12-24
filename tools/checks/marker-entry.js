/* @family. — tools/checks/marker-entry.js THE MARKER'S ENTRY POINTS (owner, 9 Dec: one marker entry point; no AI in marking): the engine's
   scoring functions are called only inside the marker (js/shared-marking.js, js/mark-levels.js) and from its two entries: the site's
   markOne_ (js/shared-mark-one.js, run on the server: owner, 24 Dec) and the emailed sheet's sheetMarkPure_ (js/shared-print.js), both through the one entry markAnswer_ (js/mark-levels.js).
   A third caller is a second marker. Planted: a card that scores an answer by itself. because: owner */
'use strict';
const ENGINE = /\b(?:markTyped_|markRule_|markByScheme_|markLevels_|markScheme_)\(/, OK = ['js/shared-marking.js', 'js/mark-levels.js'];
/* ONE ENTRY: markAnswer_ (js/mark-levels.js), called by the server's one mark markOne_ (js/shared-mark-one.js) and the emailed sheet's sheetMarkPure_ (js/shared-print.js) */
const ENTRY = { 'js/shared-mark-one.js': /ok = markAnswer_\(x, g, verdict, A, D\)/, 'js/shared-print.js': /markAnswer_\(c, given, 'sent', a, D \|\| null\)/,
  /* the emailed sheet marks with the site's data (markRows, word-freq.json), so levels and PEEL rules mark as on the site */
  'backend/email-sheet.gs': /D = sheetMarkData_\(\)[\s\S]*sheetMarkPure_\([^;]*, null, D\)/ };
function run(read, tracked, plant) {
  const src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f);
  const files = (plant && plant.files ? Object.keys(plant.files) : tracked.filter(f => /^(?:js\/.*\.js|backend\/.*\.gs)$/.test(f))).filter(f => !OK.includes(f));
  const bad = files.filter(f => ENGINE.test(src(f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))).map(f => f + ' calls the marker\'s engine itself (mark through markAnswer_)');
  Object.keys(ENTRY).forEach(f => { if ((!plant || !plant.files || f in plant.files) && !ENTRY[f].test(src(f))) bad.push(f + ' does not mark through the one entry (js/mark-levels.js markAnswer_)'); });
  return bad;
}
module.exports = { run,
  fail: 'something other than the marker\'s two entries scores an answer',
  pass: 'one marker entry (markAnswer_) for the site and emailed sheets',
  breaks: [{ what: 'a card scoring an answer by itself', files: { 'js/shell.js': 'const ok = markTyped_(given, x.answer, x.accept, "|");' } },
    { what: 'the emailed sheet marking without the site\'s data', files: { 'backend/email-sheet.gs': 'sheetMarkPure_(o.papers, content, answers).forEach(q => q);' } },
    { what: 'the emailed sheet marking by its own test', files: { 'js/shared-print.js': "verdict: markTyped_(given, c[a.key], c[a.accept], a.or) ? 'right' : 'wrong'" } }] };
