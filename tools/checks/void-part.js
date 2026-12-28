/* @family. — tools/checks/void-part.js A QUESTION ITS BOARD WITHDREW NEVER HOLDS BACK ITS PAPER (papers run, 27 Dec: ENEM 2023 day 2 left
   unmade, "some part lacks marks or answer": its key says Q177 "Anulado", so that part has no answer). tools/lib/columns-paper.js parts marks
   a withdrawn question `void`; tools/gen/paper-pdfs.js partShort lets it through without an answer, and still stops any other part with none.
   Planted: the withdrawn part not marked void. A rule of tools/ci.js. */
'use strict';
const C = require('../lib/columns-paper.js'), P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const layout = { marks: 1, void: '^Anulad[oa]$' }, key = new Map([[136, 'A'], [137, 'ANULADO']]);
  const paper = { questions: [136, 137, 138].map(q => ({ q, lines: ['Questão ' + q], withheld: [] })) };
  const got = C.parts(paper, key, 'P-X-1', layout).map(g => plant && plant.p ? Object.assign({}, g, { void: undefined }) : g), out = [];
  if (P.partShort(got[1], false, false)) out.push('a withdrawn question holds back its paper');
  if (!P.partShort(got[2], false, false)) out.push('a question with no answer in a keyed paper is let through');
  if (P.partShort(got[0], false, false)) out.push('a whole question is held back');
  const made = (plant && plant.made ? g => g : P.madeParts)(got);
  if (made.some(g => g.void) || made.length !== 2) out.push('a withdrawn question is made a row (no key: set broken at deploy, its whole paper hidden)');
  return out;
}
module.exports = { run, breaks: [{ what: 'the withdrawn part not marked void', p: 1 }, { what: 'the withdrawn part made a row', made: 1 }], fail: 'a withdrawn question holds back its paper', pass: 'a question its board withdrew is not made; its paper is' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('void-part: ' + x)); console.log('void-part: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
