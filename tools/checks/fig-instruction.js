/* @family. — tools/checks/fig-instruction.js AN INSTRUCTION TO MAKE A DIAGRAM NAMES NO FIGURE SHOWN (1 Jan: "Use a tree diagram to work out…"
   and "Use a scatter diagram to identify…" were dropped as figures lost, js/shared-lost.js figNeedOf_, and the Finder offered Tree diagrams,
   a tap to nothing): "use/draw/sketch/construct/make a(n) <kind> diagram" needs none; "use the tree diagram", "complete the tree diagram",
   "here is a scatter diagram" still name one. Planted: the instruction rule taken out. because: word:shows */
'use strict';
const RULE = ".replace(/\\b(?:use|using|draw(?:ing)?|sketch(?:ing)?|construct(?:ing)?|make|making) an? (?:[a-z]+(?:-[a-z]+)? ){0,2}diagrams?\\b/gi, '')";
const CASES = [['Use a tree diagram to work out the probability that at least one lands on red.', false], ['Draw a Venn diagram to show this.', false],
  ['Use a scatter diagram to identify a correlation.', false], ['Use the tree diagram to work out p.', true], ['Complete the tree diagram.', true], ['Here is a scatter diagram.', true]];
function faults(read, plant) {
  let src = read('js/shared-lost.js'); if (src.indexOf(RULE) === -1) return ['js/shared-lost.js has no instruction rule'];
  if (plant) src = src.replace(RULE, '');
  const b = {}; require('vm').runInNewContext(src + ';this.f = learnFigNeed_', b);
  return CASES.filter(([t, need]) => b.f('<p>' + t + '</p>') !== need).map(([t, need]) => '"' + t + '" ' + (need ? 'names a figure but is read as none' : 'is read as naming a figure it only asks for'));
}
module.exports = { fail: 'an instruction to make a diagram is read as a figure lost', pass: 'asking for a diagram names none; "the diagram" still one',
  run: (read, tr, p) => faults(read, p && p.p), breaks: [{ what: 'the instruction rule taken out', p: 'rule' }] };
if (require.main === module) { const read = f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8'); const f = faults(read, process.argv[2] === '--plant'); f.forEach(x => console.error('fig-instruction: ' + x)); console.log('fig-instruction: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
