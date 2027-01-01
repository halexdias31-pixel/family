#!/usr/bin/env node
/* @family. — tools/sweep-accounts.js FRESH MADE-UP ACCOUNTS FOR THE SIGNED-IN WALK (owner, 25 Dec: no stored secrets; anyone can make an account):
   each run signs up a made-up adult and a made-up child naming that adult, through the site's own sign-up (backend post-signin.gs
   postSignUp_, the same call js/sign.js sends for `new <name> <PIN> [birthday] [@parent]`), and the adult accepts the link (postParentAccept_,
   `accept @child`). Both say `test: 1`, so the backend expires them by itself the next night (backend/people-sweep.gs); nothing waits on a
   person to tidy. Their "handle PIN" go to $GITHUB_ENV as SWEEP_ADULT and SWEEP_CHILD (masked), read by tools/sweep.js --as adult,child.
   Names and PINs are made up here each run; nothing is kept in the repository. */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const API = require('./lib/backend-url.js')();
const letters = n => Array.from(crypto.randomBytes(n), b => 'abcdefghijklmnopqrstuvwxyz'[b % 26]).join('');
const weak = p => /^(\d+)\1+$/.test(p) || ((d, s) => Math.abs(s) === 1 && d.every((x, i) => !i || x - d[i - 1] === s))(p.split('').map(Number), +p[1] - +p[0]);
const pin = () => { let p; do p = String(crypto.randomInt(10000)).padStart(4, '0'); while (weak(p)); return p; };
async function call(body) {
  const r = await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
  const t = await r.text(); try { return JSON.parse(t); } catch (e) { throw new Error('the backend answered no JSON (' + r.status + '): ' + t.slice(0, 200)); }
}
async function signUp(first, dob, parents) {
  const p = pin(), d = await call({ action: 'signUp', firstName: first, pin: p, dob, parents: JSON.stringify(parents || []), test: '1' });
  if (!d || d.success === false || !d.handle) throw new Error('sign-up refused: ' + JSON.stringify(d && { why: d.why, error: d.error }));
  return { handle: d.handle, pin: p, personId: d.personId, token: d.token };
}
(async () => {
  if (!API) throw new Error('no backend address in js/store.js');
  const W = require('./lib/one-settings.js').values().walkNames; /* the names the backend knows a walk's account by (settings.json walkNames) */
  const tag = letters(W.tag), y = new Date().getFullYear();
  const adult = await signUp(W.adult + tag, (y - 40) + '-01-15', []);
  const child = await signUp(W.child + tag, (y - 11) + '-01-15', ['@' + adult.handle]);
  const acc = await call({ action: 'task', door: 'save', what: 'parent', personId: adult.personId, child: '@' + child.handle, token: adult.token });
  if (!acc || acc.success === false) throw new Error('the adult could not accept the child: ' + JSON.stringify(acc && { why: acc.why, error: acc.error }));
  const out = { SWEEP_ADULT: adult.handle + ' ' + adult.pin, SWEEP_CHILD: child.handle + ' ' + child.pin };
  if (process.env.GITHUB_ENV) {
    Object.values(out).forEach(v => console.log('::add-mask::' + v.split(' ')[1]));
    fs.appendFileSync(process.env.GITHUB_ENV, Object.entries(out).map(([k, v]) => k + '=' + v + '\n').join(''));
  } else console.log(JSON.stringify(out));
  console.log('sweep-accounts: made @' + adult.handle + ' and @' + child.handle + ' (linked, accepted; they expire by themselves)');
})().catch(e => { console.error('sweep-accounts: ' + e.message); process.exit(1); });
