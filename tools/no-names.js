#!/usr/bin/env node
/* @family. — tools/no-names.js NO REAL NAME IN THE PUBLIC REPO (owner, 30 Nov: children's first names had reached comments and fixtures).
   Asks the backend (`?nameHashes=`, backend/get-start.gs nameHashes_) with the NAMES_TOKEN secret for the hashes of every person's first and
   last name, hashes each word of every tracked source file the same way, and fails on a match, printing only file:line (CI logs are public).
   A word used 20 times or more in the repo is an ordinary word (Rose, Will), not taken as a name. data/ is outside text (books, hymns, boxers).
   No token (a fork's PR) is a skip, said aloud. CI runs it. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const URL_ = (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8')) || [])[0];
const hash = w => crypto.createHash('sha256').update(w, 'utf8').digest('base64');
(async () => {
  const tok = process.env.NAMES_TOKEN;
  if (!tok) { console.log('no-names: NAMES_TOKEN not set, skipped'); return; }
  const res = await fetch(URL_ + '?nameHashes=' + encodeURIComponent(tok), { redirect: 'follow' });
  let j = {}; try { j = JSON.parse(await res.text()); } catch (e) { /* not JSON */ }
  if (j.ok === undefined) { console.log('::warning::no-names: the live backend has no nameHashes route yet, skipped'); return; }
  if (!j.ok) { console.error('no-names: the backend refused the token'); process.exit(1); }
  const names = new Set(j.hashes);
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter(f => f && !/^(data|attic|node_modules)\//.test(f) && /\.(js|gs|md|html|css|json|yml|txt)$/.test(f));
  const hits = [], count = {};
  files.forEach(f => {
    let t; try { t = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return; }
    t.split('\n').forEach((l, i) => (l.toLowerCase().match(/[a-zÀ-ɏ]{3,}/g) || []).forEach(w => {
      count[w] = (count[w] || 0) + 1;
      if (names.has(hash(w))) hits.push([w, f + ':' + (i + 1)]);
    }));
  });
  const bad = hits.filter(([w]) => count[w] < 20).map(h => h[1]);
  console.log('no-names: ' + files.length + ' files, ' + names.size + ' name hashes');
  if (bad.length) { bad.forEach(b => console.error('no-names: a real name at ' + b)); process.exit(1); }
})().catch(e => { console.error('no-names: ' + e.message); process.exit(1); });
