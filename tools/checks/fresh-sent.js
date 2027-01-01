/* @family. — tools/checks/fresh-sent.js A PAPER READ IS NOT DONE UNTIL IT LANDS (drain 53170087280, 1 Jan: ~400 papers read at the stale
   list's head, 25 sent, 206 packs left for a run that would read others: fresh.json said each read, so the stale tier passed the unsent ones
   over). tools/gen/paper-pdfs.js strikes each paper it packs from fresh.json; tools/send-packs.js writes it back when its part lands. Made-up
   papers in a scratch folder: a packed, unsent paper is stale again, a landed one is not. Planted: the reader strikes nothing; a landing
   writes nothing. because: owner (every fix reaches the Ledger) */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
function faults(plant) {
  const out = [], R = path.join(__dirname, '..', '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-'));
  let src = fs.readFileSync(path.join(R, 'tools/gen/paper-pdfs.js'), 'utf8');
  if (plant === 'struck') src = src.replace('todo.forEach(([pid]) => { if (fr[pid]) { delete fr[pid]; n++; } });', '');
  const strike = /todo\.forEach\(\(\[pid\]\) => \{ if \(fr\[pid\]\) \{ delete fr\[pid\]; n\+\+; \} \}\);/.test(src);
  if (!strike) out.push('tools/gen/paper-pdfs.js leaves a packed paper read in fresh.json: unsent, it is passed over by the stale tier');
  const { staleLeft } = require('../gen/paper-pdfs.js'), { freshLanded } = require('../send-packs.js'), list = { since: '2027-01-01', papers: ['P-A', 'P-B'] };
  const fr = { 'P-A': '2027-01-01T17:00:00Z', 'P-B': '2027-01-01T17:01:00Z' };
  if (strike) delete fr['P-B']; /* P-B packed, its part left unsent */
  fs.writeFileSync(path.join(dir, 'fresh.json'), JSON.stringify(fr));
  if (![...staleLeft(list, fr)].includes('P-B')) out.push('a paper packed and not sent is not read again first');
  if (plant !== 'landed') freshLanded(['P-B'], dir);
  const after = JSON.parse(fs.readFileSync(path.join(dir, 'fresh.json'), 'utf8'));
  if (staleLeft(list, after).size) out.push('a paper whose part landed is still stale: ' + [...staleLeft(list, after)].join(' '));
  const sp = fs.readFileSync(path.join(R, 'tools/send-packs.js'), 'utf8');
  if (!/freshLanded\(Object\.keys\(r\), '\.cache\/papers'\)/.test(sp)) out.push('tools/send-packs.js does not write a landed paper read');
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}
module.exports = { fail: 'a paper read but never sent is passed over as read', pass: 'a paper is read done only once it lands', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the reader strikes nothing', p: 'struck' }, { what: 'a landing writes nothing', p: 'landed' }] };
if (require.main === module) { const f = faults(); ['struck', 'landed'].forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('fresh-sent: ' + x)); console.log('fresh-sent: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
