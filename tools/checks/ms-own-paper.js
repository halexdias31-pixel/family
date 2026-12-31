/* @family. — tools/checks/ms-own-paper.js A PAPER READS ITS OWN PART OF A SCHEME BOOKLET FOR SEVERAL (paper walk, 31 Dec: STA KS2 2026's one
   booklet holds "7. Mark schemes for Paper 1: arithmetic" to "9. … Paper 3: reasoning"; Paper 1's answers were read from Paper 3's, its 24
   to 36 had none): tools/gen/paper-pdfs.js ownPaperOf gives "-P1" its own heads' text, never its contents' lines, and leaves any other
   scheme whole. Planted: the contents read as heads; the whole booklet kept. because: should.true */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  let f = P.ownPaperOf;
  if (plant && plant.p !== 'table') { const src = f.toString().replace(plant.p === 'contents' ? ".filter(m => !/\\s\\d{1,3}\\s*$/.test(m[0]))" : 'if (i < 0) return t;', plant.p === 'contents' ? '' : 'return t;'); f = new Function('return ' + src)(); }
  const B = '  7. Mark schemes for Paper 1: arithmetic        17\n  8. Mark schemes for Paper 2: reasoning         23\n\f7. Mark schemes for Paper 1: arithmetic\n1   7.86   1m\n\f8. Mark schemes for Paper 2: reasoning\n1   Award ONE mark for two boxes ticked   1m\n', out = [];
  const one = f(B, 'P-STA-KS2-2026-P1'), two = f(B, 'P-STA-KS2-2026-P2'), other = 'Question 1   Award one mark\n';
  const P2 = /boxes ticked/;
  if (!/7\.86/.test(one) || P2.test(one) || /\s17\n/.test(one)) out.push('Paper 1 of a booklet read beyond its own part: ' + JSON.stringify(one));
  if (!P2.test(two) || /7\.86/.test(two)) out.push('Paper 2 of a booklet read beyond its own part: ' + JSON.stringify(two));
  if (f(other, 'P-AQA-7152-2306-2') !== other || f(B, 'P-STA-KS2-2026-R') !== B) out.push('a scheme for one paper, or a paper with no number, is cut');
  /* an older booklet's "Test A questions 1–4" heads (STA KS2 2008 maths: Paper 1 is Test A, Paper 2 Test B) */
  const AB = '        Test A questions 1-4\n 1   421   1m\n\f        Test A questions 5-9\n 5a   \u00a350   1m\n\f        Test B questions 1-2\n 1   Award TWO marks   2m\n', a = f(AB, 'P-STA-KS2-2008-P1'), b = f(AB, 'P-STA-KS2-2008-P2');
  if (!/421/.test(a) || !/\u00a350/.test(a) || /Award TWO/.test(a) || !/Award TWO/.test(b) || /421/.test(b)) out.push('a booklet headed by "Test A/B questions" is read whole: ' + JSON.stringify([a, b]));
  /* and its "Question  Requirement  Mark" table's deep numbers brought to the margin */
  const src = read ? read('tools/gen/paper-pdfs.js') : require('fs').readFileSync(require('path').join(__dirname, '../gen/paper-pdfs.js'), 'utf8'), k = src.indexOf(".replace(/^[ \\t]{17,30}(?=\\d{1,2}[a-h]?");
  const rule = k < 0 || (plant && plant.p === 'table') ? '' : src.slice(k, src.indexOf('\n', k)).trim();
  let t = ''; try { t = new Function('t', 'msRaw', 'return t' + rule + ';')('             Question     Requirement     Mark\n                     5a   \u00a350      1m\n', '             Question     Requirement     Mark\n'); } catch (e) { t = 'threw ' + e.message; }
  if (!/^5a {3}/m.test(t)) out.push('a "Question  Requirement" table\'s deep numbers are not brought to the margin: ' + JSON.stringify(t));
  return out;
}
module.exports = { run, breaks: [{ what: 'the deep table numbers kept', p: 'table' }, { what: 'the contents read as heads', p: 'contents' }, { what: 'the whole booklet kept', p: 'whole' }], fail: 'a paper reads another paper\'s part of its scheme booklet', pass: 'a paper reads its own part of a scheme booklet for several' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('ms-own-paper: ' + x)); console.log('ms-own-paper: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
