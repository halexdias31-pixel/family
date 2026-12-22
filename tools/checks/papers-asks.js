/* @family. — tools/checks/papers-asks.js A PAPERS RUN GOES ON BY ITSELF, AND A RETIRED SOURCE STAYS RETIRED (22 Dec: a long re-read needed a dispatch
   per run; the owner retired every company worksheet). .github/workflows/papers.yml asks for the next run when papers wait on its budget;
   a retired source (settings contentSources `retired`) is neither fetched (tools/lib/sources.js worksheets) nor read (tools/gen/paper-pdfs.js),
   and its rows are made inactive at the build (tools/machine-cards.js retiredIds), kept. Planted: no next run; a retired set offered. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  let y = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'papers.yml'), 'utf8'); const out = [];
  if (plant === 'next') y = y.replace(/papers\.yml\/dispatches/g, 'x');
  if (!/more\.txt[\s\S]*papers\.yml\/dispatches/.test(y)) out.push('a run with work left does not ask for the next one');
  const S = require('../lib/sources.js').load(), off = S.retired(), MC = require('../machine-cards.js');
  ['1CM', 'CBM', 'GL'].forEach(id => { if (!off.includes(id)) out.push('source ' + id + ' is not retired (owner, 22 Dec: company worksheets, and the GL Assessment 11+ sets for good)'); });
  if (S.worksheets().some(w => off.includes(w.id))) out.push('a retired source is still fetched');
  const rows = [{ paper_id: 'W-CBM-a', active: 'True' }, { paper_id: 'P-AQA-8300-1711-2H', active: 'True' }, { paper_id: 'P-CBM-5AD-F-0601', active: 'True' }, { paper_id: 'T-GL-11P-maths-8', active: 'True' }];
  if (plant !== 'offer') MC.retiredIds(rows, off);
  if (rows[0].active !== 'False' || rows[2].active !== 'False' || rows[3].active !== 'False' || rows[1].active !== 'True') out.push('a retired source\'s set is offered, or a past paper retired with it');
  return out;
}
module.exports = { fail: 'a papers run stalls, or a retired source comes back', pass: 'papers runs go on by themselves; retired worksheet sources stay retired, kept',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'no next run', p: 'next' }, { what: 'a retired set offered', p: 'offer' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('papers-asks: ' + x)); console.log('papers-asks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
