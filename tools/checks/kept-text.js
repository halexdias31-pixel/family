/* @family. — tools/checks/kept-text.js A PAPER'S KEPT TEXT IS READ UNDER TODAY'S PAGE RULES (28 Dec: Edexcel 9BS0 Nov 2020 Paper 2 Q2e held a
   table of OCR junk from a page read by an older rule, its text kept and never read again). tools/gen/paper-pdfs.js keeps each paper's text
   with the page rules' stamp beside it; a kept text with no stamp, or another rules' stamp, is not fresh (the paper is read again), one with
   today's is. Its break: the stamp not looked at. A rule of tools/ci.js. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
function run(text, tracked, plant) {
  let file = SRC;
  if (plant) { const s = fs.readFileSync(SRC, 'utf8'), a = "try { if (fs.readFileSync(file + '.txt.v', 'utf8') !== TEXT_RULES()) return false; } catch (e) { return false; }";
    if (s.indexOf(a) === -1) return ['the planted break did not apply']; file = path.join(path.dirname(SRC), '.kept-text-plant.js'); fs.writeFileSync(file, s.replace(a, '')); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-')), out = [];
  try {
    delete require.cache[file]; const P = require(file), f = path.join(tmp, 'P-X-1.pdf'); fs.writeFileSync(f + '.txt', 'Question 1 words\n');
    if (P.keptFresh(f)) out.push('a kept text with no stamp of the page rules is taken as fresh, never read again');
    fs.writeFileSync(f + '.txt.v', 'older'); if (P.keptFresh(f)) out.push('a kept text read under other page rules is taken as fresh');
    fs.writeFileSync(f + '.txt.v', P.TEXT_RULES()); if (!P.keptFresh(f)) out.push('a kept text read under today\'s page rules is read again');
    return out;
  } catch (e) { return ['paper-pdfs did not load: ' + e.message]; } finally { fs.rmSync(tmp, { recursive: true, force: true }); if (file !== SRC) { delete require.cache[file]; fs.rmSync(file, { force: true }); } }
}
module.exports = { run, breaks: [{ what: 'the page rules\' stamp not looked at' }],
  fail: 'a paper\'s kept text read under older page rules is taken as fresh', pass: 'a kept text is fresh only under today\'s page rules' };
if (require.main === module) { const o = run(), caught = run(null, null, module.exports.breaks[0]).length > 0;
  o.forEach(x => console.error('kept-text: ' + x)); console.log('kept-text: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
