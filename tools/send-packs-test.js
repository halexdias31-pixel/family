#!/usr/bin/env node
/* @family. — tools/send-packs-test.js A PACK TOO BIG FOR ONE CALL STILL LANDS, IN PARTS (tools/send-packs.js; push run 52187864017, 28 Dec).
   A pretend Ledger drops any call holding more than a few papers (as Apps Script's six minutes did) and once says its lock is held: every
   paper must land once, the lock waited out, and only the parts that landed recorded. `--plants`: a dropped call taken for the lock (sent
   again whole, the old way); the whole pack recorded when only a part landed. Run in the checks workflow's redraw job. */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'send-packs.js'), 'utf8');
const PLANTS = {
  resend: ["DROPPED.test(d.error) || !BUSY.test(d.error)", "!BUSY.test(d.error) && !DROPPED.test(d.error)"],
  ids: ["['Q-', 'D-P-', 'D-'].some(p => id === p + b || id.startsWith(p + b + '-'))", "id.indexOf(k) !== -1"],
  whole: ["Object.fromEntries(keys.map(k => [k, sentRec[k]]))", "sentRec"],
};
function load(plant) {
  const s = plant ? SRC.replace(PLANTS[plant][0], PLANTS[plant][1]) : SRC, m = { exports: {} };
  new Function('module', 'require', '__dirname', s.replace(/^#![^\n]*/, '').replace(/if \(require\.main === module\)[^\n]*/, ''))(m, require, __dirname);
  return m.exports;
}
async function check(plant) {
  const S = load(plant), papers = Array.from({ length: 12 }, (_, i) => 'P-X-' + i), rec = Object.fromEntries(papers.map(p => [p, 'h' + p]));
  const pack = { version: 1, files: { questions: [].concat(...papers.map(p => [{ id: 'Q-' + p.slice(2) + '-01' }, { id: 'Q-' + p.slice(2) + '-02' }, { id: 'D-' + p }] /* as the reader names them: Q-X-1-01, D-P-X-1 (P-X-1 and P-X-11 both) */)) } };
  const CAP = 2, got = new Map(), landed = {}, dropped = new Map(), out = []; let busy = 1, calls = 0, last = '';
  const post = async p => {
    calls++; const rows = p.files.questions, ps = new Set(rows.map(r => r.id.replace(/^Q-/, 'P-').replace(/^D-/, '').replace(/-0\d$/, '')));
    if (calls > papers.length * 4) return { error: 'no answer' };
    if (busy-- > 0) return { error: 'busy (lock held)' };
    const set = [...ps].sort().join();
    if (ps.size > CAP) { dropped.set(set, (dropped.get(set) || 0) + 1); return { error: 'dropped: fetch failed' }; }
    last = set;
    rows.forEach(r => got.set(r.id, (got.get(r.id) || 0) + 1)); return { counts: { questions: rows.length } };
  };
  const bad = await S.sendOne(pack, rec, { post, tries: 6, wait: async () => {}, log: () => {}, landed: r => { if (Object.keys(r).sort().join() !== last) out.push('a part recorded as ' + Object.keys(r).length + ' papers, ' + last.split(',').length + ' landed'); Object.assign(landed, r); } });
  if ([...dropped.values()].some(n => n > 1)) out.push('a pack that dropped was sent again whole');
  if (bad.length) out.push('parts refused: ' + bad.join('; '));
  const rows = pack.files.questions.map(r => r.id);
  if (rows.some(id => got.get(id) !== 1)) out.push('not every row landed once (' + rows.filter(id => got.get(id) !== 1).length + ' of ' + rows.length + ')');
  if (Object.keys(landed).sort().join() !== papers.slice().sort().join()) out.push('what landed is not what was recorded');
  return out;
}
(async () => {
  const bad = await check(null); bad.forEach(b => console.log('send-packs: ' + b));
  let missed = 0;
  if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = await check(p); if (!g.length) { missed++; console.log('send-packs: planted break "' + p + '" was NOT caught'); } else console.log('send-packs: planted "' + p + '" caught: ' + g[0]); }
  console.log('send-packs: ' + (bad.length || missed ? 'FAIL' : 'a pack too big for one call lands in parts, each recorded once it lands'));
  process.exit(bad.length || missed ? 1 : 0);
})();
