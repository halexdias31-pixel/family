#!/usr/bin/env node
/* @family. — tools/jobs-wait.js THE DEPLOY WAITS FOR THE ONE-OFF JOBS (owner, 8 Dec: a job that deletes Ledger rows showed only on the NEXT
   deploy, because pages.yml read the minted cards before the jobs booked by `?ping=setup` had run). The live backend's `?jobs=done` names the
   jobs not run yet (`pending`: neither migrated nor failed; backend/setup.gs jobsDone_, from the live, already-stripped list); polled every 15 s
   until none is left, up to 5 minutes. No answer, or time up: a ::warning:: and carry on. Never fails the deploy. No job named here. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
/* STILL TO RUN: the answer's `pending`, less any it also says done or failed. No answer: null (asked again); an older backend with no
   `pending`: nothing to wait for. */
const pending = answer => { if (!answer || typeof answer !== 'object') return null;
  const seen = new Set([].concat(answer.done || [], answer.failed || []).map(String));
  return [].concat(answer.pending || []).map(String).filter(n => !seen.has(n)); };
module.exports = { pending };
if (require.main === module) (async () => {
  const url = process.env.JOBS_URL || (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[0];
  const every = +(process.env.JOBS_EVERY_MS || 15000), until = Date.now() + +(process.env.JOBS_MAX_MS || 300000);
  let left = null;
  for (;;) {
    let answer = null;
    try { answer = JSON.parse(await (await fetch(url + '?jobs=done', { redirect: 'follow' })).text()); } catch (e) { answer = null; }
    left = pending(answer);
    if (left && !left.length) { console.log('jobs-wait: no one-off job left to run'); return; }
    if (Date.now() + every > until) break;
    console.log('jobs-wait: waiting for ' + (left ? left.join(', ') : 'an answer'));
    await new Promise(r => setTimeout(r, every));
  }
  console.log('::warning::the one-off jobs had not all run before the cards were read (' + (left ? left.join(', ') : 'no answer') + '); they will show on the next deploy');
})().catch(e => console.log('::warning::jobs-wait: ' + e.message));
