/* @family. — tools/checks/paper-reports.js EACH ESSAY PART HOLDS WHAT ITS EXAMINER REPORT SAYS THE BEST ANSWERS DID, AND THE MARKER READS IT
   (owner, 1 Jan: essays marked by the site from the boards' own words; never learned from students). Before, the chain listed 2,932 reports
   and none reached a question. tools/gen/paper-reports.js give, over made-up reports in the boards' forms: OCR's "Question 1 (a)" head on a
   line of its own, and AQA's "1.1 Examine why…" (the part's number and its own opening words). Only sentences praising answers are kept,
   never what weaker ones did. The reader (tools/gen/paper-pdfs.js) gives it as the row's examiner_report and the marker (js/mark-levels.js
   markExtras_) reads it. Cached: AQA 7062 2B, 8 of its 8 parts of 4+ marks. Prose reports with no per-question heads (AQA 8702, OCR H472)
   give none. Planted: the own-words heads unread, the praise filter off, the reader unwired, the marker unwired. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '..', '..');
const OCR = 'Report\fQuestion 1 (a)\nThe best answers explored the imagery of the storm. Weaker answers retold the plot.\fQuestion 2\nStronger responses compared both poems closely.\n';
const AQA = 'REPORT ON THE EXAMINATION\n1.1 Examine why there are different Christian views about dominion. [10\nmarks]\n\nThe best answers considered different creation narratives. '
  + 'Weaker answers listed views without explanation.\n\n1.2 Evaluate the claim that the Trinity makes sense. [15 marks]\nGood answers weighed both sides.\n';
const PARTS = () => [{ place: '1a', marks: '15', words: 'Discuss the passage' }, { place: '2', marks: '30', words: 'Compare the poems' }];
const PARTS2 = () => [{ place: '1.1', marks: '10', words: 'Examine why there are different Christian views' }, { place: '1.2', marks: '15', words: 'Evaluate the claim that' },
  { place: '1.3', marks: '2', words: 'Name one thing' }];
const WANT = { '1a': /imagery of the storm/, 2: /compared both poems/, 1.1: /creation narratives/, 1.2: /weighed both sides/ };
const PLANTS = { own: ['own = by.size ? new Map() : byOwnWords(got, rep.raw)', 'own = new Map()'], praise: ['.filter(x => PRAISE.test(x) && !BLAME.test(x))', ''],
  reader: ['g.report ? { examiner_report: g.report } : {}', '{}'], marker: ['x.examiner_note, x.examiner_report]', 'x.examiner_note]'] };
function load(src, file) { const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; }
function faults(read, plant) {
  const out = [], P = PLANTS[plant] || ['\u0000', ''], ed = t => t.replace(P[0], P[1]);
  const R = load(ed(read('tools/gen/paper-reports.js')), path.join(ROOT, 'tools/gen/paper-reports.js'));
  const a = PARTS(), b = PARTS2(); R.give(a, R.split(OCR)); const r2 = R.split(AQA); r2.raw = AQA; R.give(b, r2);
  a.concat(b).forEach(g => { const w = WANT[g.place], t = g.report || '';
    if (w && !w.test(t)) out.push('part ' + g.place + ' holds no report of its own ("' + t.slice(0, 40) + '")');
    if (!w && t) out.push('part ' + g.place + ' (' + g.marks + ' marks) was given a report');
    if (/weaker|retold|listed views/i.test(t)) out.push('part ' + g.place + '\'s report keeps what weaker answers did: "' + t.slice(0, 60) + '"'); });
  if (ed(read('tools/gen/paper-pdfs.js')).indexOf(PLANTS.reader[0]) === -1 || read('tools/gen/paper-pdfs.js').indexOf('REP.give(got, r)') === -1) out.push('the reader no longer gives a part its report as examiner_report');
  if (ed(read('js/mark-levels.js')).indexOf(PLANTS.marker[0]) === -1) out.push('the marker does not read examiner_report among its extras');
  return out;
}
module.exports = { fail: 'an essay part\'s examiner report does not reach the marker', pass: 'each essay part holds what its report says the best answers did, read by the marker',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['own', 'AQA\'s number-and-words heads unread'], ['praise', 'weaker answers\' words kept'], ['reader', 'the reader not giving it'], ['marker', 'the marker not reading it']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('paper-reports: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('paper-reports: break "' + b.what + '" not caught'); });
  console.log('paper-reports: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
