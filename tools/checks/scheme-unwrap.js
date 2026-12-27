/* @family. — tools/checks/scheme-unwrap.js A SCHEME'S SENTENCES ARE WHOLE (live walk, 27 Dec: AQA 7191 and 7677 schemes came one printed line a
   paragraph): tools/gen/paper-pdfs.js unwrap joins a wrapped line to the next, and keeps a line that ends a sentence and a new mark line apart.
   Planted: no joining. A rule of tools/ci.js. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const un = plant && plant.none ? t => t : P.unwrap, out = [];
  const got = un('13-16 Sound knowledge of some of the\n\nadvantages of positivist methods. Good understanding of\nthe question.\nAppropriate material applied.\nAccept: a man from\n\nRamah / Efratite /\n\nnobleman/ prophet');
  const want = '13-16 Sound knowledge of some of the advantages of positivist methods. Good understanding of the question.\nAppropriate material applied.\nAccept: a man from Ramah / Efratite / nobleman/ prophet';
  if (got !== want) out.push('a scheme read as ' + JSON.stringify(got.slice(0, 160)));
  return out;
}
module.exports = { run, breaks: [{ what: 'no joining', none: true }], fail: 'a scheme keeps the PDF\'s line breaks', pass: 'a scheme\'s sentences are whole' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('scheme-unwrap: ' + x)); console.log('scheme-unwrap: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
