/* @family. — tools/checks/fig-need-kinds.js WORDS THAT SPEAK OF A DIAGRAM WITHOUT SHOWING ONE NEED NO FIGURE (31 Dec: of 59 papers read again,
   four questions withheld as "a figure lost" needed none: "a tree diagram is not the best method" names a kind of diagram, "faces labelled 0,
   1, 2, 3, 4" numbers a spinner, and a tick box's choices "100 km" "6400 km" are no figure's labels). js/shared-lost.js learnFigNeed_ run on
   made-up words: those need none; a diagram shown ("Here is a scatter diagram", "shows this in a scatter diagram", "the diagram below"), labels
   read as lines above a tick box, and "labelled X" still need one. A triangle given by its vertices (OCR H630 June 2022 01 Q10, its coordinates read apart) needs none either. Planted: each rule taken out. because: should.now */
'use strict';
const vm = require('vm');
const NONE = ['<p>Give a reason why a tree diagram is not the best method to use.</p>', '<p>These form a triangle in an Argand diagram.</p>', '<p>Evaluate the view that they are negatively labelled.</p>', '<p>All devices must be clearly labelled.</p>', '<p>A fair spinner has five faces, labelled 0, 1, 2, 3, 4.</p>', '<p>A triangle has vertices ( , ), 1 4 A and 7 0 B.</p><p>Show that the equation of the line AC is y = x + 3.</p>',
  '<p>Which of the following could be an approximate depth of the atmosphere? Tick (✓) one box.</p><p>100 km</p><p>6400 km</p><p>100 000 km</p>'];
const NEED = ['<p>Here is a scatter diagram representing his data.</p>', '<p>Beth shows this information in a scatter diagram.</p>', '<p>Use the diagram below.</p>', '<p>Plot this point on the scatter diagram.</p>',
  '<p>8 cm</p><p>28°</p><p>Work out x. Tick (✓) one box.</p>', '<p>What is the vessel labelled X?</p>', '<p>The diagram shows a pair of chromosomes.</p>'];
const PLANTS = { kind: [/\.replace\(\/\(\?<!\\b\(\?:is\|are[^\n]*?diagram\\b\(\?![^\n]*?\/gi, ''\)/, ''], list: [/\.replace\(\/\\blabelled \\d\+\(\?:, \\d\+\)\+[^\n]*?\/gi, ''\)/, ''], vertices: [/\|\\bvertices\\b/, ''], argand: [/\.replace\(\/\\b\(\?:in\|on\) an Argand diagram\\b\/gi, ''\)/, ''], labelled: [/labelled\(\?= \+[^\n]*?as shown\)\)/, 'labelled'], stem: [/ && !\(t\.indexOf\('~pts'\) !== -1 && given\.has\(k\(r\)\)\)/, ''], tick: [/\.split\(\/\\b\(\?:tick\|shade\)[^\n]*?\/i\)\[0\]/, ''] };
function run(read, tracked, plant) {
  let src = read('js/shared-lost.js'); const p = plant && plant.p, out = [];
  if (p) { const [re, to] = PLANTS[p]; if (!re.test(src)) return ['plant ' + p + ' found nothing to take out']; src = src.replace(re, to); }
  const b = {}; try { vm.runInNewContext(src + '\nthis.need = learnFigNeed_; this.tok = lostTokens_; this.ids = lostIds_;', b); } catch (e) { return ['js/shared-lost.js does not load: ' + e.message]; }
  NONE.forEach(t => { if (b.need(t)) out.push('a figure asked of words that show none: ' + t.replace(/<[^>]+>/g, ' ').trim()); });
  NEED.forEach(t => { if (!b.need(t)) out.push('no figure asked of words that show one: ' + t.replace(/<[^>]+>/g, ' ').trim()); });
  /* a part asking a figure by its points alone, its stem giving them as vertices: none needed; one naming the diagram still is (H630 June 2022 01 Q10) */
  const W = { s: '<p>A triangle has vertices A(1, 4), B(7, 0) and C(\u22124, \u22121).</p>', a: '<p>Show that the equation of the line AC is y = x + 3.</p>', d: '<p>The diagram shows the line AC.</p>', o: '<p>Show that the equation of the line AC is y = x + 3.</p>' };
  const R = [['s', '10'], ['a', '10'], ['d', '10'], ['o', '11']].map(([id, q]) => ({ row_id: id, paper_id: 'P', question: q })), H = {}; Object.keys(W).forEach(k => { H[k] = b.tok({ html: W[k] }).join(' '); });
  const lost = b.ids(R, H).join();
  if (lost !== 'd,o') out.push('withheld as a figure lost: ' + lost + ', not d,o (a part whose stem gives its points as vertices needs none; one naming the diagram, or with no stem giving them, does)');
  return out;
}
module.exports = { run, fail: 'learnFigNeed_ asks a figure of words that show none, or none of words that show one', pass: 'a diagram named, a numbered list or a tick box\'s choices ask no figure; a diagram shown still does',
  breaks: Object.keys(PLANTS).map(p => ({ what: 'rule ' + p + ' taken out', p })) };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); module.exports.breaks.forEach(b => { if (!run(read, null, b).length) o.push('break ' + b.what + ' not caught'); });
  o.forEach(x => console.error('fig-need-kinds: ' + x)); console.log('fig-need-kinds: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
