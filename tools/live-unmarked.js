#!/usr/bin/env node
/* @family. — tools/live-unmarked.js WHY THE LIVE SITE CAN NOT MARK A KEYED QUESTION, COUNTED (1 Jan: tools/question-health.json's `key-lost-glyph`
   was measured by a walk kept outside the repository; this is that walk, so the ratchet can be measured again). Every active question of
   data/questions.json (build it first: node tools/build.js --fast) whose words name a key (lib_has "answer") is asked for through the guest
   words door (door 'get', the API js/store.js names), a dozen at a time, 4 at once; each the server says it can not mark (asks.unmarked, js/shared-mark-one.js:
   'key lost' | 'no key' | 'key judges nothing') is counted by its reason. `key lost` is `key-lost-glyph`'s live count. Usage:
   node tools/live-unmarked.js [out.json] [--limit N]. Writes {asked, got, fail, reasons: {reason: n}, ids: {reason: [row ids]}, papers: {reason: {paper: n}}}. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const API = require('./lib/backend-url.js')();
/* (a dozen ids a call: small enough to stay well under the door's time, and each failed call tried again after a second, then two) */
const BATCH = 12, WAIT = 1000;
const args = process.argv.slice(2), li = args.indexOf('--limit'), limit = li >= 0 ? +args[li + 1] : Infinity;
const out = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--limit');
function keyed() {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), R = Array.isArray(all) ? all : all.rows || Object.values(all);
  return R.filter(x => x && x.kind === 'question' && String(x.active) === 'True' && /\banswer\b/.test(x.lib_has || ''));
}
async function ask(ids) {
  for (let t = 0; t < 3; t++) {
    try { const r = await fetch(API, { method: 'POST', body: JSON.stringify({ action: 'task', door: 'get', ids, kind: 'question', guest: 'unmarked-count' }) });
      const j = await r.json(); if (j && j.tasks) return j.tasks; } catch (e) { /* tried again below */ }
    await new Promise(r => setTimeout(r, WAIT * (t + 1)));
  }
  return null;
}
async function walk() {
  if (!API) throw new Error('no API in js/store.js');
  const rows = keyed().slice(0, limit), paper = new Map(rows.map(x => ['q:' + x.row_id, x.paper_id || '']));
  const B = []; for (let i = 0; i < rows.length; i += BATCH) B.push(rows.slice(i, i + BATCH).map(x => 'q:' + x.row_id));
  const res = { at: new Date().toISOString(), asked: 0, got: 0, fail: 0, reasons: {}, ids: {}, papers: {} }; let k = 0;
  const save = () => out && fs.writeFileSync(out, JSON.stringify(res));
  const worker = async () => { while (k < B.length) { const b = B[k++], tasks = await ask(b); res.asked += b.length;
    if (!tasks) { res.fail += b.length; continue; }
    for (const [id, x] of Object.entries(tasks)) { res.got++; const why = x && x.asks && x.asks.unmarked; if (!why) continue;
      const r = why === true ? 'unmarked' : String(why), p = paper.get(id) || '';
      res.reasons[r] = (res.reasons[r] || 0) + 1; (res.ids[r] = res.ids[r] || []).push(id.replace(/^q:/, ''));
      (res.papers[r] = res.papers[r] || {})[p] = (res.papers[r][p] || 0) + 1; }
    save(); } };
  await Promise.all([worker(), worker(), worker(), worker()]); save();
  return res;
}
module.exports = { walk, keyed };
if (require.main === module) walk().then(r => { console.log('live-unmarked: asked ' + r.asked + ', got ' + r.got + ', failed ' + r.fail);
  Object.keys(r.reasons).sort().forEach(w => console.log(String(r.reasons[w]).padStart(7) + '  ' + w)); process.exit(r.fail ? 1 : 0); })
  .catch(e => { console.error('live-unmarked: ' + e.message); process.exit(1); });
