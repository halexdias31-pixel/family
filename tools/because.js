#!/usr/bin/env node
/* @family. — tools/because.js EVERY RULE NAMES ITS BRUTE FACTS (owner, 2 Dec). A tag is `because: <id>[+<id>...]`; each id is valid only if it is a brute
   fact in data/settings/axioms.json (the four roots and the owner's stated facts), a word there as word:<word> (base, or defined inside a fact, which it then cites; word:look-after for a
   phrase), or a world:<source> in data/settings/settings.json sources. No `from` chains: a fact entry there with `from` fails.
   Lists each rule or check with no valid `because: <axiom id>` tag: every tools/*.js (its header comment, within its first 40 lines), and every rule-bearing
   function in js/ and backend/ (its name says order, sort, rank, label, visible, show or hide, or its body sorts), tagged on its own
   line or in the comment just above. With --ci it fails when the count is above the one at the merge-base with origin/main.
   A fact with `parts` (should) is cited only as <fact>.<part>; a bare `should` fails.
   because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RULE_NAME = /(order|sort|rank|label|visib|show|hide)/i;
const DEF = /^\s*(?:async\s+)?function\s+(\w+)\s*\(|^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>)/;

function scan(list, read, ids) {
  const out = [], ok = l => { const m = l.match(/because:\s*([\w:-]+(?:\.[\w-]+)?(?:\+[\w:-]+(?:\.[\w-]+)?)*)/); return m && m[1].split('+').every(id => ids.has(id)); };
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
// brute(A, S): the valid ids: A's brute facts, its words as word:<w>, and S's world sources; bad lists each entry of A that carries `from` (a derived entry).
function brute(A, S = {}, bad = []) {
  const ok = new Set();
  /* word:<w> is a base word, or resolves to the fact that defines w inside its says (tools/base-words.js defines). */
  [].concat(A.base || [], Object.keys(require('./base-words.js').defines(A))).forEach(w => ok.add('word:' + w.replace(/ /g, '-')));
  /* a fact with `parts` is cited by its part (should.once), never whole; each part's words are found once in its says. because: should.word (one name, one sense) */
  Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'senses').forEach(k => { if (A[k].from != null) bad.push(`derived entry in axioms.json: ${k}`); else if (!A[k].parts) ok.add(k);
    else Object.entries(A[k].parts).forEach(([p, at]) => { if (String(A[k].says).split(at).length !== 2) bad.push(`${k}.${p}: "${at}" is not found once in its says`); ok.add(k + '.' + p); }); });
  Object.keys(S).filter(k => k.startsWith('world:')).forEach(k => ok.add(k));
  return ok;
}
const readJ = (f, read) => { try { return JSON.parse(read(f)); } catch (e) { return {}; } };
const axioms = read => brute(readJ('data/settings/axioms.json', read), require('./lib/one-settings.js').sources(read));
const disk = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function here() {
  const list = files(execSync('git ls-files tools js backend', { cwd: ROOT }).toString().trim().split('\n'));
  return scan(list, f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } },
    axioms(disk));
}
function at(rev) {
  const sh = c => execSync(c, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).toString();
  const list = files(sh(`git ls-tree -r --name-only ${rev} tools js backend`).trim().split('\n'));
  const ax = axioms(f => sh(`git show ${rev}:${f}`));
  return scan(list, f => { try { return sh(`git show ${rev}:${f}`); } catch (e) { return null; } }, ax);
}
if (require.main === module) {
  const bad = []; brute(readJ('data/settings/axioms.json', disk), {}, bad);
  if (bad.length) { bad.forEach(l => console.error('because: ' + l)); process.exit(1); }
  /* A WHOLE FACT CITED WHERE IT HAS PARTS: every tag in tools/, js/, css/, backend/ naming it bare fails. because: should.word */
  const A = readJ('data/settings/axioms.json', disk), parted = Object.keys(A).filter(k => A[k] && A[k].parts);
  const whole = execSync('git ls-files tools js css backend', { cwd: ROOT }).toString().trim().split('\n').filter(f => /\.(js|gs|css|html)$/.test(f))
    .flatMap(f => disk(f).split('\n').flatMap((l, i) => [...l.matchAll(/because:\s*([\w:-]+(?:\.[\w-]+)?(?:\+[\w:-]+(?:\.[\w-]+)?)*)/g)].filter(m => m[1].split('+').some(id => parted.includes(id))).map(m => `${f}:${i + 1} because: ${m[1]}`)));
  if (whole.length) { whole.forEach(l => console.error('because: whole fact, name its part: ' + l)); process.exit(1); }
  const now = here();
  now.forEach(l => console.log(l));
  console.log(`because: ${now.length} rule(s) or check(s) with no valid because`);
  if (process.argv.includes('--ci')) {
    const base = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim(), was = at(base).length;
    console.log(`because: ${was} at the merge-base`);
    if (now.length > was) { console.error(`because: rose from ${was} to ${now.length}; tag each new rule with because: <brute fact id> (data/settings/axioms.json) or world:<source> (data/settings/settings.json sources)`); process.exit(1); }
  }
}
module.exports = { here, brute };
