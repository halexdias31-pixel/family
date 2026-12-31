#!/usr/bin/env node
/* @family. — tools/deploy-yield.js OUR OWN BACKGROUND JOBS YIELD TO A DEPLOY (31 Dec: the public-words refetch, 8 calls at once, and the paper
   walk's parts kept the backend busy while a deploy's live check opened papers; their Mark schemes took 11-49 s and the deploy failed red, and
   students waited 8-24 s a get). Before each part of their work, public-words.yml and paper-walk.yml run this: while a Pages run is in
   progress it waits, `--every S` seconds a look, at most `--max S` in all, then goes on (a deploy stuck for hours never stops them for good).
   tools/checks/deploy-yield.js */
'use strict';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; };
async function deploying(get) { const j = await get('actions/workflows/pages.yml/runs?status=in_progress&per_page=1'); return !!(j && j.total_count); }
/* ONE LOOK: a deploy running and time left, wait; running past --max, go on (given up); none running, go on */
const decide = (busy, spent, max) => !busy ? 'go' : spent >= max ? 'give-up' : 'wait';
async function yieldTo(get, o) { const t0 = o.now(); let waited = false;
  for (;;) { const d = decide(await deploying(get).catch(() => false), (o.now() - t0) / 1000, o.max);
    if (d === 'give-up') { o.log('deploy-yield: a deploy still runs after ' + o.max + ' s; going on'); return d; }
    if (d === 'go') { if (waited) o.log('deploy-yield: the deploy is done; going on'); return waited ? 'waited' : 'clear'; }
    if (!waited) o.log('deploy-yield: a deploy is running; waiting'); waited = true; await o.sleep(o.every * 1000); } }
module.exports = { yieldTo, deploying, decide };
if (require.main === module) {
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN, api = process.env.GITHUB_API_URL; /* Actions names its own API */
  if (!repo || !token || !api) { console.log('deploy-yield: no repository or token; going on'); process.exit(0); }
  const get = p => fetch(api + '/repos/' + repo + '/' + p, { headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json' } }).then(r => r.json());
  yieldTo(get, { max: arg('--max', 0), every: arg('--every', 1), now: Date.now, sleep: ms => new Promise(r => setTimeout(r, ms)), log: console.log }).then(() => process.exit(0), () => process.exit(0));
}
