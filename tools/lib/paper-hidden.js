/* @family. — tools/lib/paper-hidden.js NOTHING HALF-MADE SHOWS (owner, 25 Dec): a past paper the nightly walk failed (tools/paper-cards.js
   --live --all --hidden FILE, .github/workflows/paper-walk.yml) is not offered until its words change. The walk keeps, per failing paper, its
   fault classes and a checksum of its rows' Ledger checksums (`?cards=sums`); the deploy (tools/machine-cards.js) sets every row of a paper
   still failing, its checksum unchanged, broken for that deploy, so the Finder never offers it. A re-read that changes its words shows it
   again, and the next walk judges it. Never a hand list. */
'use strict';
const crypto = require('crypto');
const byPaper = rows => { const m = new Map(); (rows || []).forEach(r => { if (r && r.paper_id && /^Q-/.test(String(r.row_id || ''))) (m.get(r.paper_id) || m.set(r.paper_id, []).get(r.paper_id)).push(r.row_id); }); return m; };
const sumOf = (ids, sums) => crypto.createHash('sha1').update((ids || []).slice().sort().map(i => i + '=' + ((sums || {})[i] || '')).join('\n')).digest('hex').slice(0, 16);
/* the walk's file: { at, failed: { paper_id: { classes, sum } } } */
function made(failed, rows, sums) {
  const P = byPaper(rows), out = {};
  Object.keys(failed).sort().forEach(pid => { out[pid] = { classes: [...new Set(failed[pid])].sort(), sum: sumOf(P.get(pid), sums) }; });
  return { at: new Date().toISOString(), failed: out };
}
/* the papers still hidden now: failing at the walk, their rows' checksums as they were */
function hiddenNow(file, rows, sums) {
  const P = byPaper(rows), f = (file && file.failed) || {};
  return new Set(Object.keys(f).filter(pid => P.has(pid) && f[pid].sum === sumOf(P.get(pid), sums)));
}
module.exports = { byPaper, sumOf, made, hiddenNow };
