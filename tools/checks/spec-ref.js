/* @family. — tools/checks/spec-ref.js EACH PART'S SPEC POINT, READ FROM ITS SCHEME (owner's learning web, 30 Dec): AQA prints an "AO / Spec. Ref."
   column, the point after each part's AO at its line's end ("AO1" over "4.2.4.3"); the reader puts it on the part's card as spec_ref
   "aqa-<spec>:<point>", new or held. Never a decimal of the answer, never on a scheme with no such column; planted. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const PLANTS = ['decimal', 'held', 'new'];
function faults(plant) {
  const out = []; let src = R('tools/gen/paper-pdfs.js');
  if (plant === 'decimal') src = src.replace('(\\d{1,2}(?:\\.\\d{1,2}){2,4})[ \\t]*(?=\\n|$)/g', '(\\d{1,2}(?:\\.\\d{1,2}){1,4})/g');
  if (plant === 'held') src = src.replace("      else if (g.spec && c && doorCard(c) && !c.spec_ref) r.card = JSON.stringify(Object.assign({}, c, { spec_ref: g.spec }));", '');
  if (plant === 'new') src = src.replace('g && g.spec && !r.spec_ref ? Object.assign({}, r, { spec_ref: g.spec }) : r', 'r');
  const m = /const SPEC_REF = (\{[^\n]+\});/.exec(src); if (!m) return ['the reader reads no spec column'];
  const S = eval('(' + m[1] + ')'), pts = t => [...t.matchAll(S.point)].map(x => x[1]);
  if (!S.head.test(' Question   Answers   Mark   AO /\n                      Spec. Ref.\n')) out.push('AQA\'s "AO / Spec. Ref." heading is not seen');
  if (S.head.test('Question  Answer  Marks  Guidance')) out.push('a scheme with no spec column is read as having one');
  const a = '    01.1     increase      must be in this order       1       AO1\n                                                          4.2.4.3\n';
  const b = '    03.1    polarity of the potential   allow direction   1       AO1\n            difference doesn\u2019t change   difference            4.2.3.1\n';
  const c = '    01.3     1.60 \u00d7 10 = 2000 \u00d7 R     1       AO2\n             R = 1.60   2.5\n';
  if (pts(a).join() !== '4.2.4.3') out.push('the point under its AO is not read (' + pts(a) + ')');
  if (pts(b).join() !== '4.2.3.1') out.push('the point at the end of the next line, after answer words, is not read (' + pts(b) + ')');
  if (pts(c).length) out.push('a decimal of the answer is read as a spec point (' + pts(c) + ')');
  if (!/g && g\.spec && !r\.spec_ref \? Object\.assign\(\{\}, r, \{ spec_ref: g\.spec \}\) : r/.test(src)) out.push('a new part\'s card does not carry its spec point');
  if (!/else if \(g\.spec && c && doorCard\(c\) && !c\.spec_ref\) r\.card = /.test(src)) out.push('a held part\'s card never takes its spec point');
  return out;
}
module.exports = { fail: "a part's spec point, printed in its scheme, is not on its card (or a wrong one is)", pass: "each part's printed spec point is on its card",
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: p + ' planted', p })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('spec-ref: ' + x)); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  if (f.length) { console.error(f.join('\n')); process.exit(1); } console.log('spec-ref: ok'); }
