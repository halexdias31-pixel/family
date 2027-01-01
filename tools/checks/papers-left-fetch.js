/* @family. — tools/checks/papers-left-fetch.js A PAPER WHOSE FILE CAN NOT BE FETCHED WAITS FOR ITS ADDRESS TO CHANGE (1 Jan, papers run
   53073983436: 35 cdn.sanity.io PDFs fetched and failed again every run, in the budget's way): tools/gen/paper-pdfs.js keeps a new paper
   whose read failed in left.json as it keeps one left unmade, its stamp the reader's and its files' addresses (leftStampOf), and passes it
   over while the stamp holds; a changed address or another reader reads it again. Planted: a failed fetch not kept; the addresses not in the
   stamp. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let src = R('tools/gen/paper-pdfs.js');
  if (p === 'kept') src = src.replace("if (!M.papers.has(pid)) { leftNew[pid] = { v: leftStamp(pid), at: Date.now(), why: String(e.message).slice(0, 80) }; keepLeft(); }", '');
  if (!/tally\('paper not read: '[^\n]*if \(!M\.papers\.has\(pid\)\) \{ leftNew\[pid\] = \{ v: leftStamp\(pid\)/.test(src)) out.push('a new paper whose file could not be fetched is not kept as left: it is fetched again every run');
  if (!/if \(leftNew\[pids\[i\]\] && leftNew\[pids\[i\]\]\.v === leftStamp\(pids\[i\]\)\) pids\.splice\(i, 1\);/.test(src)) out.push('a left paper is not passed over by its stamp');
  const of = p === 'addr' ? (v => v) : P.leftStampOf, a = [{ paper_id: 'P-X', role: 'qp', url: 'https://cdn.example/1.pdf' }], b = [{ paper_id: 'P-X', role: 'qp', url: 'https://cdn.example/2.pdf' }];
  if (of('r1', a, 'P-X') === of('r1', b, 'P-X')) out.push('a changed address does not read the paper again');
  if (of('r1', a, 'P-X') === of('r2', a, 'P-X')) out.push('another reader does not read the paper again');
  if (of('r1', a, 'P-X') !== of('r1', a.concat([{ paper_id: 'P-Y', role: 'qp', url: 'x' }]), 'P-X')) out.push('another paper\'s address changes this one\'s stamp');
  return out;
}
module.exports = { run, fail: 'an unfetchable paper is fetched again every run', pass: 'a paper whose file can not be fetched waits for its address or the reader to change',
  breaks: [{ what: 'a failed fetch not kept', p: 'kept' }, { what: 'the addresses not in the stamp', p: 'addr' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('papers-left-fetch: ' + x));
  console.log('papers-left-fetch: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
