#!/usr/bin/env node
/* @family. — tools/jobs-proven.js A ONE-OFF JOB EXPIRES BY ITSELF (owner, 30 Nov: no hand deletion). Reads the backend's `?jobs=proven`
   (backend/setup.gs jobsProven_: ran, its proof held, its backup tabs gone) and strips those entries from backend/access-jobs.gs MIGRATIONS
   in the deploy's copy only (apps-script.yml, before clasp push; never committed). No answer, nothing stripped. Never fails. because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), FILE = path.join(ROOT, 'backend/access-jobs.gs');
const URL_ = (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[0];
/* ONE ENTRY'S TEXT: its one comment line just above, then `{ id: '<id>'` to its matching close brace and comma. */
function strip(src, id) {
  const at = src.indexOf("{ id: '" + id + "'");
  if (at < 0) return src;
  let depth = 0, i = at, q = '';
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
  }
  let end = i + 1; if (src[end] === ',') end++; if (src[end] === '\n') end++;
  let start = src.lastIndexOf('\n', at) + 1;
  const prev = src.lastIndexOf('\n', start - 2) + 1; if (/^\s*\/\*.*\*\/\s*$/.test(src.slice(prev, start - 1))) start = prev;
  return src.slice(0, start) + src.slice(end);
}
/* A PROVEN JOB'S FILES (Mark 2, item 36): the backend/access-job-*.gs files that define a name its entry calls, and whose every top-level name
   is said nowhere else (no other backend or site file, no entry still pending). Only those may go; a file anything else still uses stays. */
const DECL = /^(?:async\s+)?function\s+(\w+)|^(?:const|let|var)\s+(\w+)/gm;
function jobFiles(ids, read, list) {
  const jobs = read('backend/access-jobs.gs'), entry = id => { const kept = strip(jobs, id); return kept === jobs ? '' : jobs.slice(jobs.indexOf("{ id: '" + id + "'"), jobs.indexOf("{ id: '" + id + "'") + jobs.length - kept.length); };
  const said = ids.map(entry).filter(Boolean), rest = ids.reduce((s, id) => strip(s, String(id)), jobs);
  const code = list.filter(f => /^(backend\/.*\.gs|js\/.*\.js)$/.test(f) && f !== 'backend/access-jobs.gs');
  const cands = code.filter(f => /^backend\/access-job-[\w-]+\.gs$/.test(f)), out = [];
  const names = f => { const t = read(f), n = []; let m; DECL.lastIndex = 0; while ((m = DECL.exec(t))) n.push(m[1] || m[2]); return n; };
  cands.forEach(f => { const ns = names(f); if (!ns.length) return;
    const word = n => new RegExp('\\b' + n.replace(/\$/g, '\\$') + '\\b');
    if (!ns.some(n => said.some(e => word(n).test(e)))) return;
    const others = code.filter(g => g !== f).map(read).concat([rest]);
    if (ns.every(n => !others.some(t => word(n).test(t)))) out.push(f); });
  return out;
}
module.exports = { strip, jobFiles };
if (require.main === module && process.argv[2] === '--files') (async () => {
  /* THE REPOSITORY'S SIDE (pages.yml `expire`): the proven entries taken out of access-jobs.gs and their own files deleted, in this checkout;
     prints each path changed, one a line. Nothing proven, or no answer: nothing changed, nothing printed. */
  let ids = [];
  try { ids = (JSON.parse(await (await fetch(URL_ + '?jobs=proven', { redirect: 'follow' })).text()).proven || []).map(String); } catch (err) { return; }
  const list = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const files = jobFiles(ids, read, list);
  let src = read('backend/access-jobs.gs'); const was = src; ids.forEach(id => { src = strip(src, id); });
  if (src !== was) { fs.writeFileSync(FILE, src); console.log('backend/access-jobs.gs'); }
  files.forEach(f => { fs.unlinkSync(path.join(ROOT, f)); console.log(f); });
})();
else if (require.main === module) (async () => {
  let ids = [];
  try { ids = JSON.parse(await (await fetch(URL_ + '?jobs=proven', { redirect: 'follow' })).text()).proven || []; }
  catch (err) { console.log('jobs-proven: no answer from the backend (' + err.message + '); nothing stripped'); return; }
  let src = fs.readFileSync(FILE, 'utf8');
  const gone = ids.filter(id => { const was = src; src = strip(src, String(id)); return src !== was; });
  fs.writeFileSync(FILE, src);
  console.log('jobs-proven: ' + (gone.length ? 'expired ' + gone.join(', ') : 'none proven yet'));
})();
