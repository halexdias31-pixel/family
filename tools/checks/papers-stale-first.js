/* @family. — tools/checks/papers-stale-first.js A PAPER AN OLDER READER READ IS READ FIRST UNTIL READ AGAIN (1 Jan: 1,120 papers whose
   Ledger words were withheld for maths flattened or a figure lost, whole when read by today's reader, waited behind every other):
   tools/gen/paper-pdfs.js readOrder takes the papers tools/gen/stale-read.json names, not yet read since its `since` (staleLeft, by the
   cache's fresh.json), after the walk's failed and before all else; each paper read is written in fresh.json, so any run drains the list.
   The stale are read in the list's order, its most withheld first. Planted: the list ignored; the fresh dates ignored; a read not written down; the held order. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), out = [], src = fs.readFileSync(FILE, 'utf8');
  const papers = ['P-S-1', 'P-S-2', 'P-S-3', 'P-S-NEW'].flatMap(id => [{ paper_id: id, role: 'qp' }, { paper_id: id, role: 'ms' }]);
  const list = { since: '2027-01-01', papers: ['P-S-2', 'P-S-3'] }, fresh = plant === 'fresh' ? {} : { 'P-S-3': '2027-01-02', 'P-S-1': '2026-12-01' };
  const st = P.staleLeft(list, fresh);
  if ([...st].join() !== 'P-S-2') out.push('the stale papers left are ' + JSON.stringify([...st]) + ', not P-S-2 (P-S-3 read since)');
  const ids = ['P-S-1', 'P-S-2', 'P-S-3'];
  const got = P.readOrder(ids, papers, new Set(ids), new Set(), new Set(), new Set(), plant === 'ignored' ? undefined : st);
  if (got[0] !== 'P-S-2') out.push('read order ' + got.join(', ') + ': the stale paper is not first');
  /* the stale in the list's order (its most withheld first), whatever the held papers' order */
  const RO = plant === 'held-order' ? new Function('return ' + /function readOrder[\s\S]*?\n\}/.exec(src)[0].replace('[...st].filter(p => hs.has(p) && !f.has(p))', 'held.filter(p => !f.has(p) && st.has(p))'))() : P.readOrder;
  const ord = RO(ids, papers, new Set(ids), new Set(), new Set(), new Set(), new Set(['P-S-3', 'P-S-1']));
  if (ord.slice(0, 2).join() !== 'P-S-3,P-S-1') out.push('the stale papers are read in ' + ord.slice(0, 2).join(', ') + ', not the list\'s order P-S-3, P-S-1');
  if (!/if \(got\) \{ const fr = readJson\(FRESH_FILE\(\), \{\}\); fr\[pid\] = /.test(plant === 'unwritten' ? '' : src)) out.push('a paper read is not written in fresh.json');
  /* A PAPER A LIVE WALK DATED (`after`, tools/live-unmarked.js --stale): one read earlier the same day is still read again; one read after is not */
  { let S = P.staleLeft; if (plant === 'sameday') { const js = src.replace("(list.after || {})[p] || list.since", 'list.since'), tmp = FILE.replace(/\.js$/, '.stale-first.tmp.js');
      fs.writeFileSync(tmp, js); try { delete require.cache[tmp]; S = require(tmp).staleLeft; } finally { fs.rmSync(tmp, { force: true }); } }
    const l = { since: '2027-01-01', papers: ['P-S-4', 'P-S-5'], after: { 'P-S-4': '2027-01-01T15:00:00.000Z', 'P-S-5': '2027-01-01T15:00:00.000Z' } };
    const left = [...S(l, { 'P-S-4': '2027-01-01T14:00:00.000Z', 'P-S-5': '2027-01-01T16:00:00.000Z' })].join();
    if (left !== 'P-S-4') out.push('a paper read earlier the same day as the walk that dated it is passed over (left: ' + left + ')'); }
  { const fr = /fr\[pid\] = ([^;]*);/.exec(plant === 'dayonly' ? src.replace(/(fr\[pid\] = [^;]*toISOString\(\))/, '$1.slice(0, 10)') : src);
    if (!fr || !/toISOString\(\)$/.test(fr[1])) out.push('fresh.json keeps a read\'s day only, so a read earlier the same day is taken as after the walk'); }
  const L = JSON.parse(fs.readFileSync(P.STALE_FILE, 'utf8'));
  if (isNaN(Date.parse(L.since)) || !Array.isArray(L.papers) || L.papers.some(p => !/^[PW]-/.test(p)) || (L.after && Object.values(L.after).some(t => isNaN(Date.parse(t))))) out.push('tools/gen/stale-read.json is not { since, papers: [paper ids], after?: { paper: time } }');
  return out;
}
const PLANTS = ['ignored', 'fresh', 'unwritten', 'held-order', 'sameday', 'dayonly'];
module.exports = { fail: 'a paper an older reader read waits behind every other', pass: 'a paper an older reader read is read first until read again',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-stale-first: ' + x)); console.log('papers-stale-first: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
