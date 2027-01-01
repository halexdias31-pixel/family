/* @family. — tools/lib/papers-asks.js WHAT A PAPERS RUN READS (papers.yml, one group for every run, 1 Jan: a dispatch waited in its own group
   beside a drain, each saved its own cache and the later save dropped the other's progress). One run waits at a time, so a newer run cancels
   the one waiting: this run takes its own asks and those of every run cancelled since the last one that went ahead. A full run (a push, or
   a dispatch naming nothing) among them makes this run full: every paper, in the reader's order; else the papers and worksheets named. */
'use strict';
/* the papers a run's name asks for: "[p:P-A P-B]" (papers.yml run-name) */
const paperAsks = t => ((/\[p:([^\]]*)\]/.exec(t || '') || [])[1] || '').split(/\s+/).filter(Boolean);
function asks(runs, me, P, W) {
  const p = new Set(P || []), w = new Set(W || []), mine = (runs || []).find(r => r.id === me), at = new Date(mine ? mine.created_at : Date.now());
  const named = t => /\[[pw]:[^\]]*\]/.test(t || '');
  let full = !!(mine && !named(mine.display_title) && !p.size && !w.size);
  const before = (runs || []).filter(r => r.id !== me && new Date(r.created_at) < at).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  for (const r of before) {
    if (r.conclusion !== 'cancelled') break;
    const t = r.display_title || '';
    if (!named(t)) { full = true; continue; }
    paperAsks(t).forEach(x => p.add(x));
    ((/\[w:([^\]]*)\]/.exec(t) || [])[1] || '').split('|').map(s => s.trim()).filter(Boolean).forEach(x => w.add(x));
  }
  return full ? { papers: [], sheets: [...w], full } : { papers: [...p], sheets: [...w], full };
}
module.exports = { asks, paperAsks };
