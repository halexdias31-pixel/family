/* @family. — tools/checks/rtl-heads.js A RIGHT-TO-LEFT PAPER'S QUESTIONS ARE SEEN (live, 27 Dec: AQA 7677 Biblical Hebrew's text layer wraps every
   line in direction marks, U+202B/U+202A ... U+202C, so "0 3" never began a line and question 2 swallowed the rest of the paper). The reader's
   text (tools/gen/paper-pdfs.js pdfText, unbidi) holds no bidi control, and a question number so wrapped stands at its line's start again.
   Planted: the marks kept. A rule of tools/ci.js. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const un = plant && plant.keep ? t => t : P.unbidi, out = [];
  const line = '\u202b\u202a0 3\u202c\u202c    \u202b\u202aPoint the following passage:\u202c\u202c';
  const got = un(line);
  if (got !== '0 3    Point the following passage:') out.push('a direction mark is left, or a wrapped question number does not begin its line (' + JSON.stringify(got.slice(0, 12)) + ')');
  /* and its marks, a bracket the run mirrored (2022 Q03 "][5 marks", so the part read no marks) */
  const m = (plant && plant.flip ? t => P.unbidi(t).replace('[5 marks]', '][5 marks') : un)('\u202b]\u202a[5 marks\u202c\u202c');
  if (!(plant && plant.keep) && m !== '[5 marks]') out.push('a mirrored marks bracket is left (' + JSON.stringify(m) + ')');
  if (un('\u05d0\u05d1 abc') !== '\u05d0\u05d1 abc') out.push('Hebrew letters themselves were touched');
  /* and a Hebrew booklet's page is kept (bookletText counted and read Latin letters only: five 7677 booklets read as no text, 27 Dec) */
  const verse = '\u05d5\u05d9\u05d0\u05de\u05e8 \u05d4\u05d0\u05d9\u05e9 \u05d0\u05dc \u05e2\u05dc\u05d9 \u05d0\u05e0\u05db\u05d9 \u05d4\u05d1\u05d0 \u05de\u05df \u05d4\u05de\u05e2\u05e8\u05db\u05d4';
  const page = ['Passage 1'].concat(Array.from({ length: 12 }, () => verse)).join('\n');
  if (!(plant && plant.keep) && P.bookletText(page).indexOf(verse) < 0) out.push('a Hebrew booklet page reads as no text');
  return out;
}
module.exports = { run, breaks: [{ what: 'the direction marks kept', keep: true }, { what: 'a mirrored marks bracket left', flip: true }],
  fail: 'a right-to-left paper keeps its direction marks', pass: 'a right-to-left paper\'s question numbers are seen' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('rtl-heads: ' + x)); console.log('rtl-heads: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
