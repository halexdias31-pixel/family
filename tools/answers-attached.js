#!/usr/bin/env node
/* @family. — tools/answers-attached.js EVERY SAVED ANSWER STILL POINTS AT A QUESTION (owner, 30 Nov: a kept check, after PR 850 changed the
   generated ids and Maths showed "Coming soon"). A child's answer is saved under its question's id, so:
     1. every question id main had where this branch left it (git merge-base HEAD origin/main, so a branch merely behind main is never
        failed for ids main added since) is still a row here, active or kept inactive: an id never goes;
     2. every active question new here (not on main) has its words on this machine (data-private/questions.json, when it is here), to go
        to the Ledger with it: a row the library has no words for is "Coming soon" on the site.
     3. no active question is new here unless its words are already in the Ledger (`--imported`, said once the library import landed):
        the site reads the words from the Ledger, so a new id goes live as "Coming soon" until then (PR 850).
   Run whenever questions change. Exit 1 names what would detach. because: word:child+word:become (should asks that a child taught grows as much as possible) */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const now = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'));
let main = [];
try { const base = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim();
  main = JSON.parse(execSync('git show ' + base + ':data/questions.json', { cwd: ROOT, maxBuffer: 1 << 30 }).toString()); }
catch (e) { console.log('answers-attached: no origin/main to compare with (git fetch origin main)'); }
const have = new Set(now.map(r => r.row_id)), old = new Set(main.map(r => r.row_id)), bad = [];
const gone = main.filter(r => r.kind === 'question' && !have.has(r.row_id)).map(r => r.row_id);
if (gone.length) bad.push(gone.length + ' question id(s) on main are gone here: ' + gone.slice(0, 8).join(', ') + (gone.length > 8 ? ' …' : ''));
const priv = path.join(ROOT, 'data-private/questions.json');
if (fs.existsSync(priv)) {
  const words = Object.assign(require('./lib/site-data.js').genWords(), JSON.parse(fs.readFileSync(priv, 'utf8')));   /* a generated question's words are made from its template (S2) */
  const bare = now.filter(r => r.kind === 'question' && !old.has(r.row_id) && !/^false$/i.test(String(r.active)) && !words[r.row_id]).map(r => r.row_id);
  if (bare.length) bad.push(bare.length + ' active question(s) with no words (Coming soon): ' + bare.slice(0, 8).join(', ') + (bare.length > 8 ? ' …' : ''));
}
/* a generated question's words are made, never imported (S2): new ones need only their set file */
const genHas = require('./lib/site-data.js').genWords();
const fresh = now.filter(r => r.kind === 'question' && !/^false$/i.test(String(r.active)) && !old.has(r.row_id) && !genHas[r.row_id]);
if (fresh.length && main.length && !process.argv.includes('--imported')) bad.push(fresh.length + ' active question(s) new here: ship them once their words are in the Ledger (--imported)');
console.log('answers-attached: ' + main.length + ' rows on main, ' + now.length + ' here; ' + (bad.length ? bad.join('; ') : 'every id kept, every new question has its words'));
process.exit(bad.length ? 1 : 0);
// @check (tools/check.js runs it in CI)
