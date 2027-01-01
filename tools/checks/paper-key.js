/* @family. — tools/checks/paper-key.js ONE PAPER, ONE KEY, WHATEVER ID NAMES IT (1 Jan: Pearson 9MA0's "(9MA0/01) Paper 1" held as
   P-9MA0-2306-01, named P-9MA0-2306-P1 in the chain; no papers run read its held rows, and a read would have carded P1 beside 01):
   tools/lib/paper-id.js key is the one rule ("P<n>" and "0<n>" one paper, a June paper held as 05 or 06), called by tools/gen/regulator-chain.js
   heldKey and by tools/gen/paper-pdfs.js heldAs, which reads a chain paper held under another id of its series as the held id. Made-up ids.
   Both named in one list are two papers (Medly's 9BS0 June 2018). Planted: P1 minted beside 01 (the key reads the paper as printed). because: owner (one id rule) */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  let PID = require('../lib/paper-id.js');
  if (plant) PID = Object.assign({}, PID, { key: pid => { const m = PID.parse(pid); return m ? m.slice(1).join('|') : ''; } });
  const out = [], P = require('../gen/paper-pdfs.js');
  if (PID.key('P-9ZZ9-2306-P1') !== PID.key('P-9ZZ9-2306-01')) out.push('P-9ZZ9-2306-P1 and -01 are not one paper');
  const both = new Set(['P-9ZZ9-1806-P1', 'P-9ZZ9-1806-01']);
  if (PID.key('P-9ZZ9-1806-P1', '', both) === PID.key('P-9ZZ9-1806-01', '', both)) out.push('a list naming both P1 and 01 of a series takes them as one paper');
  if (PID.key('P-9ZZ9-2306-P1') === PID.key('P-9ZZ9-2306-02') || PID.key('P-9ZZ9-2306-31') === PID.key('P-9ZZ9-2306-01')) out.push('two papers of a series share a key');
  /* the reader: a chain paper P1 with its rows held as 01 is read as 01 (never a new P1); one held as its own id is left */
  const src = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8');
  const heldAs = plant ? (papers, held) => { const by = new Map([...held.keys()].map(id => [PID.key(id), id])); papers.forEach(x => { if (!held.has(x.paper_id) && by.has(PID.key(x.paper_id)) && by.get(PID.key(x.paper_id)) !== x.paper_id) x.paper_id = by.get(PID.key(x.paper_id)); }); return papers; } : P.heldAs;
  const chain = [{ paper_id: 'P-9ZZ9-2306-P1', role: 'qp' }, { paper_id: 'P-9ZZ9-2406-P1', role: 'qp' }, { paper_id: 'P-9ZZ9-1806-P1', role: 'qp' }, { paper_id: 'P-9ZZ9-1806-01', role: 'qp' }],
    held = new Map([['P-9ZZ9-2306-01', [{}]], ['P-9ZZ9-2406-P1', [{}]], ['P-9ZZ9-1806-01', [{}]]]);
  heldAs(chain, held, new Set());
  if (chain[0].paper_id !== 'P-9ZZ9-2306-01') out.push('P1 minted beside 01: the chain\'s P-9ZZ9-2306-P1 is read as ' + chain[0].paper_id + ', not the held -01');
  if (chain[1].paper_id !== 'P-9ZZ9-2406-P1') out.push('a paper held under its own id is renamed: ' + chain[1].paper_id);
  if (chain[2].paper_id !== 'P-9ZZ9-1806-P1') out.push('a chain P1 beside its own 01 (two papers) is read as the 01: ' + chain[2].paper_id);
  if (!/const k = require\('\.\.\/lib\/paper-id\.js'\)\.key\(pid, printed, ids\)/.test(fs.readFileSync(path.join(__dirname, '..', 'gen', 'regulator-chain.js'), 'utf8'))) out.push('regulator-chain.js heldKey does not call paper-id.js key');
  if (!/heldAs\(chain\.papers, held, M\.papers\)/.test(src)) out.push('the reader does not read a chain paper as its held id (heldAs)');
  return out;
}
module.exports = { fail: 'one paper under two ids is read as two', pass: 'one paper under any id of its series is one key', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'P1 minted beside 01', p: 'printed' }] };
if (require.main === module) { const f = faults(); if (!faults('printed').length) f.push('plant not caught');
  f.forEach(x => console.error('paper-key: ' + x)); console.log('paper-key: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
