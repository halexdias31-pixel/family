#!/usr/bin/env node
/* @family. — tools/worker-cloud.js THE CLOUDFLARE WORKFLOW'S STEPS (owner, 8 Dec: phase 2 of docs/cloudflare-plan.md; .github/workflows/cloudflare.yml).
   Run only there, by hand (workflow_dispatch). It prints counts, times and yes/no only: never the token, an id, a name or a cell.
     node tools/worker-cloud.js token                 the API token works, and reaches the account (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID)
     node tools/worker-cloud.js d1 <name>             the D1 database, made if missing; its id masked and put in $GITHUB_ENV as D1_DATABASE_ID
   Parked by the owner (8 Dec: stay on Apps Script for now): the Ledger export, the copy, the deploy and the smoke test are not built yet.
   Each writes a few lines to $GITHUB_STEP_SUMMARY when it is set. */
'use strict';
const fs = require('fs');
const CF = 'https://api.cloudflare.com/client/v4';
const env = process.env, say = s => console.log(s);
const summary = s => { if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, s + '\n'); };
const die = s => { console.log('::error::' + s); summary('**Stopped:** ' + s); process.exit(1); };

async function cf(method, p, body) {
  const r = await fetch(CF + p, { method, headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) { j = {}; }
  return { status: r.status, ok: r.ok && j.success !== false, result: j.result, errors: (j.errors || []).map(e => e.code + ' ' + e.message) };
}

async function token() {
  if (!env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID) die('CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is not saved in the repository secrets');
  const acct = '/accounts/' + env.CLOUDFLARE_ACCOUNT_ID;
  /* a user token verifies at /user, an account-owned one at the account */
  let v = await cf('GET', '/user/tokens/verify');
  if (!v.ok) v = await cf('GET', acct + '/tokens/verify');
  if (!v.ok) die((v.status === 401 || v.status === 403 ? 'token auth failed — owner should roll token' : 'token check answered ' + v.status) + ' (' + v.errors.join('; ') + ')');
  say('token: valid, status ' + (v.result && v.result.status));
  const a = await cf('GET', acct);
  if (!a.ok) die('the token cannot read the account (' + a.status + ': ' + a.errors.join('; ') + '): token auth failed — owner should roll token, with Account Settings: Read');
  say('account: reachable');
  const w = await cf('GET', acct + '/workers/subdomain');
  say('workers.dev subdomain: ' + (w.ok && w.result && w.result.subdomain ? 'set' : 'not set (' + w.status + ')'));
  summary('- Token: valid; account reachable; workers.dev subdomain ' + (w.ok && w.result && w.result.subdomain ? 'set' : '**not set**'));
}

async function d1(name) {
  const acct = '/accounts/' + env.CLOUDFLARE_ACCOUNT_ID;
  const l = await cf('GET', acct + '/d1/database?name=' + encodeURIComponent(name));
  if (!l.ok) die('cannot list D1 databases (' + l.status + ': ' + l.errors.join('; ') + '): the token needs Account › D1: Edit');
  let db = (l.result || []).find(d => d.name === name), made = false;
  if (!db) {
    const c = await cf('POST', acct + '/d1/database', { name });
    if (!c.ok) die('cannot make the D1 database (' + c.status + ': ' + c.errors.join('; ') + ')');
    db = c.result; made = true;
  }
  const id = db.uuid || db.id;
  say('::add-mask::' + id);
  if (env.GITHUB_ENV) fs.appendFileSync(env.GITHUB_ENV, 'D1_DATABASE_ID=' + id + '\n');
  say('D1 ' + name + ': ' + (made ? 'made' : 'already there'));
  summary('- D1 `' + name + '`: ' + (made ? 'made' : 'already there'));
}

const [cmd, a] = process.argv.slice(2);
({ token, d1: () => d1(a)}[cmd] || (() => die('usage: worker-cloud.js token | d1 <name>')))()
  .catch(e => die(String(e && e.message || e)));
