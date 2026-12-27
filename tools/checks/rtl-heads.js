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
  if (/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(got)) out.push('a direction mark is left in the text');
  if (!/^0 3\s+Point/.test(got)) out.push('a wrapped question number does not begin its line (' + JSON.stringify(got.slice(0, 12)) + ')');
  if (un('\u05d0\u05d1 abc') !== '\u05d0\u05d1 abc') out.push('Hebrew letters themselves were touched');
  return out;
}
module.exports = { run, breaks: [{ what: 'the direction marks kept', keep: true }],
  fail: 'a right-to-left paper keeps its direction marks', pass: 'a right-to-left paper\'s question numbers are seen' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('rtl-heads: ' + x)); console.log('rtl-heads: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
