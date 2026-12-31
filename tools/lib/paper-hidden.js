/* @family. — tools/lib/paper-hidden.js NOTHING HALF-MADE SHOWS (owner, 25 Dec): a past paper the nightly walk failed (tools/paper-cards.js
   --live --all --hidden FILE, .github/workflows/paper-walk.yml) is not offered until its words change. The walk keeps, per failing paper, its
   fault classes and a checksum of its rows' Ledger checksums (`?cards=sums`); the deploy (tools/machine-cards.js) sets every row of a paper
   still failing, its checksum unchanged, broken for that deploy, so the Finder never offers it. A re-read that changes its words shows it
   again, and the next walk judges it. Never a hand list. */
'use strict';
const crypto = require('crypto');
const byPaper = rows => { const m = new Map(); (rows || []).forEach(r => { if (r && r.paper_id && /^Q-/.test(String(r.row_id || ''))) (m.get(r.paper_id) || m.set(r.paper_id, []).get(r.paper_id)).push(r.row_id); }); return m; };
const sumOf = (ids, sums) => crypto.createHash('sha1').update((ids || []).slice().sort().map(i => i + '=' + ((sums || {})[i] || '')).join('\n')).digest('hex');
/* the walk's file: { at, failed: { paper_id: { classes, sum } } } */
function made(failed, rows, sums) {
  const P = byPaper(rows), out = {};
  Object.keys(failed).sort().forEach(pid => { out[pid] = { classes: [...new Set(failed[pid])].sort(), sum: sumOf(P.get(pid), sums) }; });
  return { at: new Date().toISOString(), failed: out };
}
/* the papers still hidden now: failing at the walk, their rows' checksums as they were */
/* (and never by time alone: a file written before the walk told a slow answer from an empty one, no `slow` count in it, may hold a slow
   night's "scheme-empty" and "no-cards" (31 Dec: 318 papers); a paper failing by those alone in such a file is offered, the next walk judges it) */
const byTime = (file, cls) => { const T = file && file.slow != null ? ['walk-error'] : ['walk-error', 'scheme-empty', 'no-cards']; return (cls || []).length > 0 && cls.every(k => T.includes(k)); };
function hiddenNow(file, rows, sums) {
  const P = byPaper(rows), f = (file && file.failed) || {};
  return new Set(Object.keys(f).filter(pid => P.has(pid) && f[pid].sum === sumOf(P.get(pid), sums) && !byTime(file, f[pid].classes)));
}
/* THE PAPERS THIS WALK COULD NOT SEE STAY HIDDEN (26 Dec: the walk lists only the papers the site offers, so a paper hidden by the last walk
   was never walked, left out of the new file, and offered again unwalked: 2347 hidden, then 109, and deploys red on them): each entry of the
   last file whose paper this walk did not walk is kept as it was, its own checksum, so a re-read still shows it again (hiddenNow). */
function carried(file, prev, walked) {
  const f = Object.assign({}, (file && file.failed) || {}), w = new Set(walked || []), p = (prev && prev.failed) || {};
  /* (never an entry the last walk made by time alone: carried into a file with a slow count it would hide again; 31 Dec) */
  Object.keys(p).forEach(pid => { if (!w.has(pid) && !f[pid] && !byTime(prev, p[pid].classes)) f[pid] = p[pid]; });
  return Object.assign({}, file, { failed: f });
}
/* ONE FILE FROM PARTS WALKED SIDE BY SIDE (31 Dec, paper-walk.yml: eight parts at once, each carrying the last walk's entries for the papers
   it did not walk): each paper's entry is taken from the part that walked it (its file's walked list), failing or passing; a paper no part
   walked keeps the last walk's entry. */
function joined(prev, parts) {
  const f = {}, walked = []; Object.entries((prev && prev.failed) || {}).forEach(([pid, e]) => { if (!byTime(prev, e.classes)) f[pid] = e; }); /* (none by time alone) */
  /* (a part whose walk errors outnumber its passes, a backend too slow to judge by, is not taken: its papers stay as the last walk left them) */
  const refused = [];
  (parts || []).filter(p => { const bad = p && (p.slow || 0) > (p.passed || 0); if (bad) refused.push(p); return p && !bad; }).forEach(p => (p.walked || []).forEach(pid => { walked.push(pid); if (p.failed && p.failed[pid]) f[pid] = p.failed[pid]; else delete f[pid]; }));
  return { at: new Date().toISOString(), failed: f, walked, refused: refused.length };
}
module.exports = { byTime, byPaper, sumOf, made, hiddenNow, carried, joined };
