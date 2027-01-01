#!/usr/bin/env node
/* @family. — tools/walk-vanished.js NO PAPER LEAVES THE WALK WITHOUT A NAMED REASON (1 Jan: the walk's list fell from 3,312 papers to 2,353 and
   it took a by-hand comparison to show every one was withheld, ~flatkey and lost, none vanished). After the join (paper-walk.yml), each
   paper the last walk walked and this one did not is given its reason from the site as served: its questions withheld (their causes, from
   data/question-status.json `why`), the walk hiding it, or no worded question left; a paper with none of these has vanished, and is named as
   the walk's fault. `node tools/walk-vanished.js <this walk's hidden file> <last walk's file> [base]`. tools/checks/walk-vanished.js */
'use strict';
const fs = require('fs');
/* the reason each paper left the walk: prev/now walked ids, rows [{row_id, paper_id, kind, active, lib_has}], status {row: 'broken'}, why {cause: [rows]}, hidden {pid} */
function explain(prevWalked, walked, rows, status, why, hidden) {
  const now = new Set(walked), W = {}; Object.keys(why || {}).forEach(c => (why[c] || []).forEach(id => (W[id] = W[id] || []).push(c)));
  const by = {}; (rows || []).forEach(x => { if (x && x.kind === 'question' && x.paper_id && x.active !== 'False' && /\S/.test(String(x.lib_has || ''))) (by[x.paper_id] = by[x.paper_id] || []).push(x.row_id); });
  const out = {};
  (prevWalked || []).filter(p => !now.has(p)).forEach(p => {
    if (hidden && hidden[p]) { out[p] = 'hidden by the walk (' + [].concat(hidden[p].classes || []).join(', ') + ')'; return; }
    const ids = by[p]; if (!ids) { out[p] = ''; return; } /* (no worded question anywhere: vanished, unless a reason below says otherwise) */
    if (ids.some(id => status[id] !== 'broken')) { out[p] = ''; return; } /* (offered, yet not walked) */
    const cs = new Set(); ids.forEach(id => (W[id] || []).forEach(c => { if (/^its paper has a question withheld/.test(c)) return; cs.add(/^lost: .*~flatkey/.test(c) ? 'lost (~flatkey)' : c.split(':')[0]); }));
    out[p] = cs.size ? 'withheld: ' + [...cs].sort().join(' + ') : ''; });
  return out;
}
async function main(nowF, prevF, base) {
  const now = JSON.parse(fs.readFileSync(nowF, 'utf8')), prev = JSON.parse(fs.readFileSync(prevF, 'utf8'));
  if (!Array.isArray(prev.walked) || !prev.walked.length) { console.log('walk-vanished: the last walk named no papers walked: nothing to compare'); return 0; }
  const B = (base || 'https://' + fs.readFileSync(require('path').join(__dirname, '..', 'CNAME'), 'utf8').trim()).replace(/\/$/, '') /* (the site's own name, as tools/paper-cards.js reads it) */, get = f => fetch(B + '/' + f).then(r => r.json());
  const ix = await get('data/q/index.json'), st = await get('data/question-status.json'), rows = [];
  for (const s of ix.slices || []) { const j = await get(s.file).catch(() => ({})); (j.rows || []).forEach(x => rows.push(x)); Object.assign(st.status, j.status || {}); }
  const r = explain(prev.walked, now.walked || [], rows, st.status || {}, st.why || {}, now.failed || {}), ids = Object.keys(r), gone = ids.filter(p => !r[p]);
  const t = {}; ids.forEach(p => { const k = r[p] || 'VANISHED'; t[k] = (t[k] || 0) + 1; });
  console.log('walk-vanished: ' + ids.length + ' paper(s) the last walk walked and this one did not: ' + Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, n]) => n + ' ' + k).join('; '));
  if (gone.length) console.log('::error::walk-vanished: ' + gone.length + ' paper(s) left the walk with no reason: ' + gone.join(' '));
  return gone.length ? 1 : 0;
}
module.exports = { explain };
if (require.main === module) main(process.argv[2], process.argv[3], process.argv[4]).then(c => process.exit(c), e => { console.error('walk-vanished: ' + e.message); process.exit(1); });
