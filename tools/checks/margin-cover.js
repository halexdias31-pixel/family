/* @family. — tools/checks/margin-cover.js A PAPER READ BY ITS MARGIN CODES NEVER GIVES QUESTION 1 ITS COVER (STA KS2 2008 Reading: question
   1's words opened with the booklet's cover and instructions, "English test … First name"): tools/gen/paper-pdfs.js marginParts starts
   the first part on its code's own page. Over a made-up two-page booklet. Planted: the first part from the start. because: should.true */
'use strict';
const P = require('../gen/paper-pdfs.js'), fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  let f = P.marginParts;
  if (plant) { const src = read ? read('tools/gen/paper-pdfs.js') : fs.readFileSync(path.join(__dirname, '../gen/paper-pdfs.js'), 'utf8');
    const M = {}; new Function('module', 'require', '__dirname', src.replace('start: out.length ? from : Math.max(from, pageStart(i)),', 'start: from,'))(M, require, path.join(__dirname, '../gen')); f = M.exports.marginParts; }
  const pad = ' '.repeat(60), T = 'English test\nReading answer booklet\nFirst name   ______\n\fSECTION 1\nPut a ring around your choice.\nThe girl looked up at the sky\n   hot   cold   wet' + pad + '1\n' + pad + '  1 mark\nIt had not rained for weeks\n   hopeful   angry' + pad + '2\n' + pad + '  1 mark\n';
  const got = f(T, 'P-STA-KS2-2008-R'), out = [];
  if (!got.length || /First name|answer booklet/.test(got[0].text) || !/Put a ring/.test(got[0].text)) out.push('question 1 read by its margin code opens with the cover: ' + JSON.stringify(got[0] && got[0].text));
  return out;
}
module.exports = { run, breaks: [{ what: 'the first part from the start', p: 'start' }], fail: 'question 1 opens with its booklet\'s cover', pass: 'question 1 read by its margin starts on its own page' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('margin-cover: ' + x)); console.log('margin-cover: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
