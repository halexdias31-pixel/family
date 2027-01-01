/* @family. — tools/checks/papers-stale-first.js A PAPER AN OLDER READER READ IS READ FIRST UNTIL READ AGAIN (1 Jan: 1,120 papers whose
   Ledger words were withheld for maths flattened or a figure lost, whole when read by today's reader, waited behind every other):
   tools/gen/paper-pdfs.js readOrder takes the papers tools/gen/stale-read.json names, not yet read since its `since` (staleLeft, by the
   cache's fresh.json), after the walk's failed and before all else; each paper read is written in fresh.json, so any run drains the list.
   Planted: the list ignored; the fresh dates ignored; a read not written down. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), out = [], src = fs.readFileSync(FILE, 'utf8');
  const papers = ['P-S-1', 'P-S-2', 'P-S-3', 'P-S-NEW'].flatMap(id => [{ paper_id: id, role: 'qp' }, { paper_id: id, role: 'ms' }]);
  const list = { since: '2027-01-01', papers: ['P-S-2', 'P-S-3'] }, fresh = plant === 'fresh' ? {} : { 'P-S-3': '2027-01-02', 'P-S-1': '2026-12-01' };
  const st = P.staleLeft(list, fresh);
  if ([...st].join() !== 'P-S-2') out.push('the stale papers left are ' + JSON.stringify([...st]) + ', not P-S-2 (P-S-3 read since)');
  const got = P.readOrder(['P-S-1', 'P-S-2', 'P-S-3'], papers, new Set(['P-S-1', 'P-S-2', 'P-S-3']), new Set(), new Set(), new Set(), plant === 'ignored' ? undefined : st);
  if (got[0] !== 'P-S-2') out.push('read order ' + got.join(', ') + ': the stale paper is not first');
  if (!/if \(got\) \{ const fr = readJson\(FRESH_FILE\(\), \{\}\); fr\[pid\] = /.test(plant === 'unwritten' ? '' : src)) out.push('a paper read is not written in fresh.json');
  const L = JSON.parse(fs.readFileSync(P.STALE_FILE, 'utf8'));
  if (isNaN(Date.parse(L.since)) || !Array.isArray(L.papers) || L.papers.some(p => !/^[PW]-/.test(p))) out.push('tools/gen/stale-read.json is not { since, papers: [paper ids] }');
  return out;
}
const PLANTS = ['ignored', 'fresh', 'unwritten'];
module.exports = { fail: 'a paper an older reader read waits behind every other', pass: 'a paper an older reader read is read first until read again',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-stale-first: ' + x)); console.log('papers-stale-first: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
