/* @family. — tools/checks/words-run-together.js WORDS RUN TOGETHER ARE SPLIT (owner, 25 Dec: "gridbelow"; OCR rows "thedrum"): the paper
   reader (tools/gen/paper-pdfs.js unrun) splits a once-met token into a joining word and a word the paper prints apart, and never a real word
   ("without", "yourself", "income") nor a Latin or chemical word the paper never prints apart. Planted: a reader that splits nothing, one
   that splits every joining word. because: owner */
'use strict';
const CASES = [['Use the grid below. Draw on the gridbelow. The grid is square.', 'Draw on the grid below.'],
  ['Hit the drum. The drum is loud. Hit thedrum again.', 'Hit the drum again.'],
  ['Go without water. The water is cold. Water flows.', 'Go without water.'],
  ['Write yourself a note. Your self. The self.', 'Write yourself a note.'],
  ['Marcus inquit: veni. Quit.', 'Marcus inquit: veni.'],
  ['Add limewater to the lime. Lime and water.', 'Add limewater to the lime.']];
function run(read, tracked, plant) {
  const unrun = plant && plant.unrun || require('../gen/paper-pdfs.js').unrun;
  return CASES.filter(([t, want]) => !unrun(t).includes(want)).map(([t, want]) => '"' + t + '" not read as "' + want + '"');
}
module.exports = { run,
  fail: 'words run together are not split, or a real word is',
  pass: 'a joining word run into a word the paper prints apart is split; real, Latin and chemical words are kept',
  breaks: [{ what: 'a reader that splits nothing', unrun: t => t }, { what: 'a reader that splits every joining word', unrun: t => t.replace(/\b(the|with|your)(\w{3,})/g, '$1 $2') }] };
