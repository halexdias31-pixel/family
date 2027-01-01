#!/usr/bin/env node
/* @family. — tools/live-unmarked.js WHY THE LIVE SITE CAN NOT MARK A KEYED QUESTION, COUNTED (1 Jan: tools/question-health.json's `key-lost-glyph`
   was measured by a walk kept outside the repository; this is that walk, so the ratchet can be measured again). Every active question of
   data/questions.json (build it first: node tools/build.js --fast) whose words name a key (lib_has "answer") is asked for through the guest
   words door (door 'get', the API js/store.js names), a dozen at a time, 8 at once; each the server says it can not mark (asks.unmarked, js/shared-mark-one.js:
   'key lost' | 'no key' | 'key judges nothing') is counted by its reason. `key lost` is `key-lost-glyph`'s live count. Usage:
   Asked as `device: 'deploy'`, as public-words.yml reads, so its pictures come through DriveApp and the walk spends none of the day's UrlFetch
   (backend/post-learning.gs postReadTasks_). node tools/live-unmarked.js [out.json] [--limit N]. Writes, after every call, {asked, got, fail, done (the batches answered, so a second run goes on from them), reasons: {reason: n}, ids: {reason: [row ids]}, papers: {reason: {paper: n}}}. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const API = require('./lib/backend-url.js')();
/* (a dozen ids a call: small enough to stay well under the door's time, and each failed call tried again after a second, then two) */
const BATCH = 12, WAIT = 1000, LANES = 8;
const args = process.argv.slice(2), li = args.indexOf('--limit'), limit = li >= 0 ? +args[li + 1] : Infinity;
const out = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--limit');
function keyed() {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), R = Array.isArray(all) ? all : all.rows || Object.values(all);
  return R.filter(x => x && x.kind === 'question' && String(x.active) === 'True' && /\banswer\b/.test(x.lib_has || ''));
}
async function ask(ids) {
  for (let t = 0; t < 3; t++) {
    try { const r = await fetch(API, { method: 'POST', body: JSON.stringify({ action: 'task', door: 'get', ids, kind: 'question', guest: 'unmarked-count', device: 'deploy' }) });
      const j = await r.json(); if (j && j.tasks) return j.tasks; } catch (e) { /* tried again below */ }
    await new Promise(r => setTimeout(r, WAIT * (t + 1)));
  }
  return null;
}
async function walk() {
  if (!API) throw new Error('no API in js/store.js');
  const rows = keyed().slice(0, limit), paper = new Map(rows.map(x => ['q:' + x.row_id, x.paper_id || '']));
  const B = []; for (let i = 0; i < rows.length; i += BATCH) B.push(rows.slice(i, i + BATCH).map(x => 'q:' + x.row_id));
  /* A WALK CUT OFF (a restart) GOES ON FROM WHAT IT WROTE: each call's batch is kept as done, in the same order every run */
  let res = { at: new Date().toISOString(), asked: 0, got: 0, fail: 0, reasons: {}, ids: {}, papers: {}, done: [] }; let k = 0;
  try { const was = out && JSON.parse(fs.readFileSync(out, 'utf8')); if (was && Array.isArray(was.done) && was.batches === B.length) res = was; } catch (e) { /* a fresh walk */ }
  res.batches = B.length; const done = new Set(res.done);
  const save = () => out && fs.writeFileSync(out, JSON.stringify(res));
  const worker = async () => { while (k < B.length) { const at = k++; if (done.has(at)) continue; const b = B[at], tasks = await ask(b); res.asked += b.length;
    if (!tasks) { res.fail += b.length; continue; }
    res.done.push(at); done.add(at);
    for (const [id, x] of Object.entries(tasks)) { res.got++; const why = x && x.asks && x.asks.unmarked; if (!why) continue;
      const r = why === true ? 'unmarked' : String(why), p = paper.get(id) || '';
      res.reasons[r] = (res.reasons[r] || 0) + 1; (res.ids[r] = res.ids[r] || []).push(id.replace(/^q:/, ''));
      (res.papers[r] = res.papers[r] || {})[p] = (res.papers[r][p] || 0) + 1; }
    save(); } };
  await Promise.all(Array.from({ length: LANES }, worker)); save();
  return res;
}
module.exports = { walk, keyed };
if (require.main === module) walk().then(r => { console.log('live-unmarked: asked ' + r.asked + ', got ' + r.got + ', failed ' + r.fail);
  Object.keys(r.reasons).sort().forEach(w => console.log(String(r.reasons[w]).padStart(7) + '  ' + w)); process.exit(r.fail ? 1 : 0); })
  .catch(e => { console.error('live-unmarked: ' + e.message); process.exit(1); });
