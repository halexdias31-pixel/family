/* @family. — tools/checks/shared-once.js EVERY RULE WRITTEN ONCE, BOTH SIDES (owner, 12 Dec): the code the site and the backend both run lives in
   the shared files backend/files.json names (js/shared*.js and the few beside it), which Apps Script loads as they are and the site loads as
   they are, never copied. So a function declared at the top level of js/ (outside them) and again in backend/*.gs is one rule written twice,
   and any top-level name a shared file declares, declared again on either side, silently replaces the shared one. Generated blocks
   (SHARED:BEGIN … SHARED:END, written from one json into both sides) are one source and are skipped. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const TOP = /^(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)\s*(=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>))?)/;
/* the shared files: backend/files.json's `../js/…` entries, globs read as they are */
function sharedOf(read, tracked) {
  const pats = JSON.parse(read('backend/files.json')).filter(p => /^\.\.\/js\//.test(p)).map(p => new RegExp('^' + p.slice(3).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$'));
  return tracked.filter(f => pats.some(re => re.test(f)));
}
/* each top-level declaration of a file: { name, fn (a function), at } */
function decls(text, file) {
  const out = []; let gen = false;
  text.split('\n').forEach((l, i) => {
    if (/\/\* SHARED:BEGIN/.test(l)) gen = true;
    if (!gen) { const m = TOP.exec(l); if (m) out.push({ name: m[1] || m[2], fn: !!(m[1] || m[3]), at: file + ':' + (i + 1) }); }
    if (/\/\* SHARED:END \*\//.test(l)) gen = false;
  });
  return out;
}
function faults(read, tracked) {
  const shared = sharedOf(read, tracked), isShared = new Set(shared);
  const site = tracked.filter(f => /^js\/[^/]+\.js$/.test(f) && !isShared.has(f)), back = tracked.filter(f => /^backend\/[^/]+\.gs$/.test(f));
  const by = files => { const m = {}; files.forEach(f => decls(read(f), f).forEach(d => (m[d.name] = m[d.name] || []).push(d))); return m; };
  const S = by(shared), J = by(site), B = by(back), out = [];
  Object.keys(S).forEach(n => { const again = [].concat(J[n] || [], B[n] || []);
    if (again.length) out.push(n + ' is a shared name (' + S[n][0].at + ') declared again at ' + again.map(d => d.at).join(', ') + ': delete the copy'); });
  Object.keys(J).filter(n => !S[n] && B[n] && J[n].some(d => d.fn) && B[n].some(d => d.fn)).forEach(n =>
    out.push(n + ' is written twice, ' + J[n].map(d => d.at).join(', ') + ' and ' + B[n].map(d => d.at).join(', ') + ': write it once in a js/shared-*.js file (both sides load it) and delete both'));
  return out;
}
module.exports = {
  run: (read, tracked, plant) => faults(plant ? f => read(f) + (f === plant.file ? '\n' + plant.add + '\n' : '') : read, tracked),
  fail: 'write each rule the site and the backend share once, in a shared file',
  pass: 'no function is written in both js/ and backend/, and no shared name is declared again',
  breaks: [
    { what: 'a twin of a site function in the backend', file: 'backend/core.gs', add: 'function sharePeople_() { return []; }' },
    { what: 'a shared function declared again in the backend', file: 'backend/core.gs', add: 'const S = v => String(v);' },
    { what: 'a shared function declared again on the site', file: 'js/view.js', add: 'function fmtName_(p) { return p; }' },
  ],
};
if (require.main === module) {
  const { execSync } = require('child_process'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
  const f = faults(read, tracked); f.forEach(x => console.error('shared-once: ' + x));
  console.log('shared-once: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0);
}
