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
module.exports = { strip };
if (require.main === module) (async () => {
  let ids = [];
  try { ids = JSON.parse(await (await fetch(URL_ + '?jobs=proven', { redirect: 'follow' })).text()).proven || []; }
  catch (err) { console.log('jobs-proven: no answer from the backend (' + err.message + '); nothing stripped'); return; }
  let src = fs.readFileSync(FILE, 'utf8');
  const gone = ids.filter(id => { const was = src; src = strip(src, String(id)); return src !== was; });
  fs.writeFileSync(FILE, src);
  console.log('jobs-proven: ' + (gone.length ? 'expired ' + gone.join(', ') : 'none proven yet'));
})();
