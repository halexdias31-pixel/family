#!/usr/bin/env node
/* @step fast — data/q/w/index.json, empty, where the deploy has not fetched the public words yet (so no read of it ever fails) */
/* @family. — tools/public-words.js THE PUBLIC WORDS, FETCHED ONCE AT DEPLOY (owner, 23 Dec "How the site moves"; Sweep, 24 Dec: Info cards and
   Synonyms taps never settled while each waited 4.5–15 s on Apps Script): run by pages.yml after the build (`--fetch`). Every row tools/lib/public-words.js
   finds public (an info card or a question's shown parts, nothing that answers or marks) is asked of the backend's guest door, as any guest's phone asks it, a batch at a
   time, and its words written to data/q/w/<group>.json with data/q/w/index.json naming the files; js/learn.js reads them before it asks the
   backend. Only the fields the row's own `lib_has` names are kept, and a file holding any answer field is never written. A deploy that cannot
   reach the backend writes none, and the site asks as before. Never run by the checks (they never wait on the outside world). because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), P = require('./lib/public-words.js');
const ROOT = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const API = (/^const API = '([^']+)'/m.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[1]; /* the backend's one address (js/store.js) */
const S = J('data/settings/schema.json'), R = P.rule(S), PER = J('data/settings/settings.json').storeLimits.value.libPerCall, WIDE = 16, BUDGET_S = 300; /* a deploy's share of the fetch: five minutes */
/* WHAT TO ASK: per activity, its public rows by wire id, each with its group and the fields it holds. */
function wanted() {
  const out = [];
  Object.keys(S.activities || {}).forEach(act => { const A = S.activities[act]; if (!A || !A.library || !A.prefix || !A.file || !fs.existsSync(path.join(ROOT, A.file))) return;
    let rows = J(A.file); rows = Array.isArray(rows) ? rows : (rows.rows || []);
    const papers = {}; rows.forEach(r => { if (r && r.kind === 'document') papers[r.paper_id] = r; });
    rows.forEach(r => { if (r && r.active !== 'False' && R.qualifies(r, papers[r.paper_id])) out.push({ act, wire: P.wire(r, A), group: A.prefix + '|' + P.group(r, A), keep: R.keep(r) }); }); });
  return out;
}
const post = body => fetch(API, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) })
  .then(r => r.json()).catch(e => ({ error: String(e && e.message || e) }));
async function main() {
  if (!API) { console.log('public-words: no backend address'); return; }
  const want = wanted(), byAct = {};
  want.forEach(w => { (byAct[w.act] = byAct[w.act] || []).push(w); });
  /* A FETCH IN PARTS (24 Dec: the first fetch of every question's words ran past the deploy's 30 minutes): the words a deploy before this one
     already fetched (pages.yml restores its partial files) are kept, only the rest asked, for at most BUDGET_S; what is left is the next deploy's. */
  const dir = path.join(ROOT, P.DIR), files = {}, wantBy = new Map(want.map(w => [w.wire, w]));
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter(n => n.endsWith('.json') && n !== 'index.json').forEach(n => { let o = {}; try { o = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (e) { o = {}; }
    Object.keys(o || {}).forEach(t => { const w = wantBy.get(t); if (w) (files[w.group] = files[w.group] || {})[t] = o[t]; }); });
  const held = new Set([].concat(...Object.values(files).map(Object.keys)));
  const jobs = []; Object.keys(byAct).forEach(act => { const ws = byAct[act].filter(w => !held.has(w.wire)); for (let i = 0; i < ws.length; i += PER) jobs.push({ act, ws: ws.slice(i, i + PER) }); });
  const t0 = Date.now(); let failed = 0, next = 0;
  const worker = async () => { while (next < jobs.length && Date.now() - t0 < BUDGET_S * 1000) { const j = jobs[next++];
    let d = await post({ action: 'task', door: 'get', activity: j.act, ids: j.ws.map(w => w.wire), device: 'deploy' });
    if (!d || !d.tasks) d = await post({ action: 'task', door: 'get', activity: j.act, ids: j.ws.map(w => w.wire), device: 'deploy' });
    if (!d || !d.tasks) { failed++; continue; }
    j.ws.forEach(w => { const got = d.tasks[w.wire]; if (!got || typeof got !== 'object') return;
      const o = {}; w.keep.forEach(f => { if (got[f] != null && got[f] !== '' && !R.answers.has(f)) o[f] = got[f]; });
      if (Object.keys(o).length) (files[w.group] = files[w.group] || {})[w.wire] = o; }); } };
  await Promise.all(Array.from({ length: WIDE }, worker));
  const left = jobs.length - next; fs.mkdirSync(dir, { recursive: true });
  const index = {}; let bad = 0, n = 0;
  Object.keys(files).sort().forEach(g => { const leak = P.answersIn(files[g], R.answers, g); if (leak.length) { bad++; console.error('public-words: refused ' + g + ': ' + leak.slice(0, 3).join(', ')); return; }
    const f = P.DIR + '/' + P.slug(g) + '.json'; fs.writeFileSync(path.join(ROOT, f), JSON.stringify(files[g])); index[g] = f; n += Object.keys(files[g]).length; });
  fs.writeFileSync(path.join(ROOT, P.DIR, 'index.json'), JSON.stringify(index));
  console.log('public-words: ' + n + ' of ' + want.length + ' public rows in ' + Object.keys(index).length + ' files (' + held.size + ' kept), ' + next + ' calls (' + failed + ' failed, ' + left + ' left for the next deploy), ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (bad) process.exit(1);
  if (!failed && !left && process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'fresh=true\n'); /* only a whole fetch is kept for the next deploy (pages.yml) */
}
/* THE BUILD'S STEP: an empty index where none was fetched, so js/learn.js always finds one (an empty one sends every card to the backend). */
function run() { const f = path.join(ROOT, P.DIR, 'index.json'); if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '{}'); } }
/* THE LIBRARY'S GENERATION (the guest door's `gen`), printed for pages.yml's cache key: the words are fetched again only when the library or this
   rule changed (1,100 calls for every question's words is minutes of the backend's time; most deploys change neither). */
async function gen() { const w = wanted()[0]; if (!API || !w) { console.log('none'); return; }
  const d = await post({ action: 'task', door: 'get', activity: w.act, ids: [w.wire], device: 'deploy' }); console.log(d && d.gen != null ? String(d.gen).replace(/[^\w.-]/g, '') || 'none' : 'none'); }
if (require.main === module) { if (process.argv.includes('--fetch')) main(); else if (process.argv.includes('--gen')) gen(); else run(); }
module.exports = { wanted, run, io: { reads: ['data/q/index.json'], writes: ['data/q/w/index.json'] } };
