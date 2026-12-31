/* @family. — tools/checks/ms-qu-pt.js A SCHEME'S "Qu   Pt" TABLE SET WIDE IS STILL READ BY PART (paper walk, 31 Dec: AQA 8035 Nov 2020 Paper 1
   sets "01          1    Which one of the following…" under "Qu   Pt   Marking guidance", its gap wider than a boxed number's, so 1.1, 1.3,
   1.4 and 3.1 to 3.4 had no scheme): tools/gen/paper-pdfs.js reads such a line as its part ("01.1") only under that head (QU_PT); the same
   line in any other scheme is left as it is. Planted: the wide rule dropped. because: should.true */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const out = [], src = (read || (f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8')))('tools/gen/paper-pdfs.js');
  let line = (/^[ \t]*\.replace\((\/\^\(0\\d\)\[ \\t\]\{9,\d+\}[^\n]*?\/gm), \(m, q, p\) => \(QU_PT\.test\(msRaw\) \? q \+ '\.' \+ p : m\)\)$/m.exec(src) || [])[1];
  if (plant) line = null;
  if (!line) return ['the scheme reader has no rule for a "Qu   Pt" table set wide'];
  const re = new Function('return ' + line)(), apply = t => t.replace(re, (m, q, p) => (P.QU_PT.test(t) ? q + '.' + p : m));
  const head = 'Qu          Pt   Marking guidance                                       Total\n';
  const got = apply(head + '01          1    Which one of the following statements is true?    1\n03          4    Using Figure 14, what is the rate?    1\n');
  if (!/^01\.1 /m.test(got) || !/^03\.4 /m.test(got)) out.push('a wide "Qu   Pt" line is not read as its part: ' + JSON.stringify(got.split('\n').slice(1, 3)));
  const other = '01          1    Which one of the following statements is true?    1\n';
  if (apply(other) !== other) out.push('a wide line in a scheme with no "Qu   Pt" head was changed');
  return out;
}
module.exports = { run, breaks: [{ what: 'the wide rule dropped', p: 'none' }], fail: 'a "Qu   Pt" table set wide is not read by part', pass: 'a "Qu   Pt" table set wide is read by part, and only under that head' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('ms-qu-pt: ' + x)); console.log('ms-qu-pt: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
