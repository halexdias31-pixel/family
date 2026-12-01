#!/usr/bin/env node
/* @family. — tools/because.js EVERY RULE TRACES TO THE ROOT (owner, 1 Dec). The root facts are said once, in data/settings/axioms.json; every other id there
   names the ids it follows from (`from`), and fails here unless its chain reaches a root fact (one with no `from`) without a cycle.
   Lists each rule or check with no valid `because: <axiom id>` tag: every tools/*.js (its header comment, within its first 40 lines), and every rule-bearing
   function in js/ and backend/ (its name says order, sort, rank, label, visible, show or hide, or its body sorts), tagged on its own
   line or in the comment just above. With --ci it fails when the count is above the one at the merge-base with origin/main.
   because: derived */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RULE_NAME = /(order|sort|rank|label|visib|show|hide)/i;
const DEF = /^\s*(?:async\s+)?function\s+(\w+)\s*\(|^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>)/;

function scan(list, read, ids) {
  const out = [], ok = l => { const m = l.match(/because:\s*([\w:-]+)/); return m && ids.has(m[1]); };
  for (const f of list) {
    const src = read(f); if (src == null) continue;
    if (f.startsWith('tools/')) { if (!src.split('\n').slice(0, 40).some(ok)) out.push(`${f}: header`); continue; }
    const L = src.split('\n'), defs = [];
    L.forEach((l, i) => { const m = l.match(DEF); if (m) defs.push([i, m[1] || m[2]]); });
    defs.forEach(([i, name], k) => {
      const body = L.slice(i, k + 1 < defs.length ? defs[k + 1][0] : L.length).join('\n');
      if (!RULE_NAME.test(name) && !/\.sort\(/.test(body)) return;
      if ([L[i], L[i - 1] || '', L[i - 2] || '', L[i - 3] || ''].some(ok)) return;
      out.push(`${f}:${i + 1} ${name}`);
    });
  }
  return out;
}
const files = ls => ls.filter(f => /^tools\/[^/]+\.js$|^js\/.*\.js$|^backend\/.*\.(gs|js)$/.test(f));
// rooted(A): the ids of A whose `from` chain reaches a root fact; bad lists each unknown, cyclic or unrooted id.
function rooted(A, bad = []) {
  const ids = Object.keys(A).filter(k => k[0] !== '_'), state = {}, ok = new Set();
  const walk = (id, trail) => {
    if (!(id in A) || id[0] === '_') { bad.push(`${trail.join(' <- ')}: unknown id ${id}`); return false; }
    if (state[id] === 'busy') { bad.push(`cycle: ${trail.concat(id).join(' <- ')}`); return false; }
    if (state[id]) return state[id] === 'ok';
    state[id] = 'busy';
    const from = A[id].from == null ? [] : [].concat(A[id].from);
    const good = from.every(f => walk(f, trail.concat(id)));
    state[id] = good ? 'ok' : 'bad'; if (good) ok.add(id); else bad.push(`unrooted: ${id}`);
    return good;
  };
  ids.forEach(id => walk(id, []));
  return ok;
}
const axioms = j => rooted(JSON.parse(j));
function here() {
  const list = files(execSync('git ls-files tools js backend', { cwd: ROOT }).toString().trim().split('\n'));
  return scan(list, f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } },
    axioms(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8')));
}
function at(rev) {
  const sh = c => execSync(c, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).toString();
  const list = files(sh(`git ls-tree -r --name-only ${rev} tools js backend`).trim().split('\n'));
  let ax; try { ax = axioms(sh(`git show ${rev}:data/settings/axioms.json`)); } catch (e) { ax = new Set(); }
  return scan(list, f => { try { return sh(`git show ${rev}:${f}`); } catch (e) { return null; } }, ax);
}
if (require.main === module) {
  const bad = []; rooted(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8')), bad);
  if (bad.length) { bad.forEach(l => console.error('because: ' + l)); process.exit(1); }
  const now = here();
  now.forEach(l => console.log(l));
  console.log(`because: ${now.length} rule(s) or check(s) with no valid because`);
  if (process.argv.includes('--ci')) {
    const base = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim(), was = at(base).length;
    console.log(`because: ${was} at the merge-base`);
    if (now.length > was) { console.error(`because: rose from ${was} to ${now.length}; tag each new rule with because: <axiom id> (data/settings/axioms.json)`); process.exit(1); }
  }
}
module.exports = { here, rooted };
