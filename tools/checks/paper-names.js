/* @family. — tools/checks/paper-names.js NO FILE THAT IS NO PAPER OF ITS OWN (coordinator, 31 Dec: of the papers with no mark scheme, OCR
   H433 "2401-01" was its June 2024 paper again, the scheme under 2406; J560 "2606-04" a formulae sheet; H409 "1606-02" and J292 "2606-01"
   sample material): tools/lib/paper-names.js kept drops a file its printed paper already holds, a formulae sheet, and sample material under a
   real series, then any paper left with no question paper; a paper whose own file stays, and a sample paper by its id (SAM, SPn), stay.
   Both the crawl (tools/gen/board-sitemaps.js) and the reader (tools/gen/paper-pdfs.js chainOf) use it. Planted: each rule dropped. because: should.true */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')), out = [];
  let lib = R('tools/lib/paper-names.js');
  if (p === 'dup') lib = lib.replace("const own = x => !(x.printed_id && ", 'const own = x => !(false && ');
  if (p === 'formulae') lib = lib.replace("!(x.role === 'qp' && FORMULAE.test(x.url))", 'true');
  if (p === 'sample') lib = lib.replace("!(x.role === 'qp' && SAMPLE.test(x.url) && ", '!(false && ');
  const M = {}; try { new Function('module', lib)(M); } catch (e) { return ['tools/lib/paper-names.js does not run: ' + e.message]; }
  const L = [{ paper_id: 'P-O-H433-2406-01', role: 'qp', url: 'u/1-question-paper.pdf' }, { paper_id: 'P-O-H433-2406-01', role: 'ms', url: 'u/2-mark-scheme.pdf' },
    { paper_id: 'P-O-H433-2401-01', role: 'qp', url: 'u/1-question-paper.pdf', printed_id: 'P-O-H433-2406-01' },
    { paper_id: 'P-O-J560-2606-04', role: 'qp', url: 'u/3-higher-tier-formulae-sheet.pdf' },
    { paper_id: 'P-O-J560-2206-01', role: 'qp', url: 'u/4-question-paper-paper-1.pdf' }, { paper_id: 'P-O-J560-2206-01', role: 'qp', url: 'u/5-paper-1-formulae-sheet.pdf' },
    { paper_id: 'P-O-H409-1606-02', role: 'qp', url: 'u/6-unit-h409-02-sample-assessment-material.pdf' },
    { paper_id: 'P-1MA1-SAM-1F', role: 'qp', url: 'u/specification-and-sample-assesment/SAM.pdf' }];
  const k = M.exports.kept(L), ids = [...new Set(k.map(x => x.paper_id))].sort().join(' ');
  if (ids !== 'P-1MA1-SAM-1F P-O-H433-2406-01 P-O-J560-2206-01') out.push('the papers kept are "' + ids + '"');
  if (k.some(x => /formulae/.test(x.url))) out.push('a formulae sheet was kept as a paper');
  if (!/require\('\.\.\/lib\/paper-names\.js'\)\.kept\(/.test(R('tools/gen/board-sitemaps.js')) || (R('tools/gen/paper-pdfs.js').match(/require\('\.\.\/lib\/paper-names\.js'\)\.kept\(/g) || []).length < 2) out.push('the crawl or the reader does not use paper-names kept');
  return out;
}
module.exports = { run, fail: 'a file that is no paper of its own is read as a paper', pass: 'no duplicate, formulae sheet or misnamed sample is read as a paper',
  breaks: [{ what: 'a printed duplicate kept', p: 'dup' }, { what: 'a formulae sheet kept', p: 'formulae' }, { what: 'a sample kept under a real series', p: 'sample' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('paper-names: ' + x));
  console.log('paper-names: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
