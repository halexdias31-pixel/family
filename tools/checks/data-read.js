/* @family. — tools/checks/data-read.js EVERY DATA SET IS READ (owner rule, data/settings/owner.json: a record exists only because a topic or
   screen needs it). Each data/*.json and data/<folder>/ must be named by the code that builds or runs the site — js/, backend/, tools/ (a
   check alone is no reader: checks guard what is used, they do not use it), the pages and the workflows. A set nothing reads is retired by
   removing it (git keeps it); the boxing bouts, boxers, cheatsheet, history database, works, mechanics models and the Library archive went so
   (25 Dec). because: owner */
'use strict';
const path = require('path');
const CODE = f => /^(js|backend|tools)\//.test(f) && !f.startsWith('tools/checks/') && /\.(js|gs|py|json|sh)$/.test(f) && !/^tools\/(data|fixtures)\//.test(f)
  || /^[^/]+\.html$/.test(f) || /^\.github\/workflows\//.test(f);
function faults(read, tracked, plant) {
  const files = tracked.filter(f => /^data\//.test(f));
  const sets = new Set(files.map(f => { const p = f.split('/'); return p.length > 2 ? p[1] + '/' : (/\.json$/.test(p[1]) ? p[1] : null); }).filter(Boolean));
  if (plant) sets.add('planted-orphan.json');
  const text = tracked.filter(CODE).map(f => { try { return read(f); } catch (e) { return ''; } }).join('\n');
  const out = [];
  sets.forEach(s => {
    const name = s.replace(/\/$/, '').replace(/\.json$/, ''), esc = name.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
    if (!new RegExp('data/' + esc + '\\b|[\'"`]' + esc + '(\\.json)?[\'"`]').test(text)) out.push('data/' + s + ' is read by no code: retire it (remove it and anything that writes it)');
  });
  return out;
}
module.exports = { fail: 'a data set no code reads (no topic or screen needs it)',
  pass: 'every data set is read by the code that builds or runs the site',
  run: (read, tracked, b) => faults(read, tracked, b && b.p),
  breaks: [{ what: 'a data set nothing reads', p: 'orphan' }] };
if (require.main === module) { const fs = require('fs'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
  const o = faults(read, tracked); o.forEach(x => console.error('data-read: ' + x));
  const caught = faults(read, tracked, 'orphan').length > o.length;
  console.log('data-read: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
