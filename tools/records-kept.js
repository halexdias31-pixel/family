/* EVERY RECORD IS KEPT (because: site.holds; "the site has every record of what a person chose, said or made for all time, but when the law
   says it must not"). In backend/*.gs: a row leaves a sheet only through delRow, whose events_log row keeps the deleted row's cells
   (recordWrite_ 'delete'), or through the two jobs that keep it first (storeDropKinds_, its backup and record; storeTrim_, the site's own
   `health` rows only); only the law's erasure (adminPersonDelete_) passes `erase`; no file a person made is put in Drive's bin; no
   sheet is deleted but an expired migration backup, whose rows are already records. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIRECT_OK = { 'core.gs': ['delRow', 'storeTrim_'], 'access-job-storeDropKinds.gs': ['storeDropKinds_'] };
const fnAt = (s, i) => { const m = [...s.slice(0, i).matchAll(/function (\w+)\s*\(/g)].pop(); return m ? m[1] : ''; };
const code = s => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => m.replace(/[^\n]/g, ' '));
function faults(files) {
  const out = [];
  Object.entries(files).forEach(([f, raw]) => {
    if (/-gen[-.]/.test(f)) return;
    const s = code(raw);
    for (const m of s.matchAll(/\.deleteRows?\(|\.clearContent\(\)/g)) { const fn = fnAt(s, m.index);
      if (!(DIRECT_OK[f] || []).includes(fn) && !(f === 'library.gs' && m[0] === '.clearContent()')) out.push(f + ' ' + fn + ' deletes rows without keeping them'); }
    for (const m of s.matchAll(/setTrashed\(true\)/g)) { const fn = fnAt(s, m.index);
      if (!/^(ledgerBackup_|setup\w*|\w*[Pp]robe\w*)$/.test(fn) && f !== 'setup.gs') out.push(f + ' ' + fn + ' bins a file'); }
    for (const m of s.matchAll(/delRow\([^)]*,\s*true\)/g)) { const fn = fnAt(s, m.index); if (fn !== 'adminPersonDelete_') out.push(f + ' ' + fn + ' erases outside the law\'s erasure'); }
    for (const m of s.matchAll(/deleteSheet\(/g)) { const fn = fnAt(s, m.index); if (fn !== 'backupsExpire_') out.push(f + ' ' + fn + ' deletes a sheet'); }
  });
  const core = code(files['core.gs'] || '');
  if (!/kept \? \{ fields: fields \|\| \[\], row: recordCells_\(r\) \}/.test(core)) out.push('core.gs recordWrite_ no longer keeps a deleted row\'s cells');
  if (!/recordWrite_\(t, row, erase \? 'erase' : 'delete'/.test(core)) out.push('core.gs delRow no longer records what it deletes');
  if ((/STORE_TRIM_KINDS = \[([^\]]*)\]/.exec(core) || [, ''])[1].replace(/\s/g, '') !== "'health'") out.push('core.gs storeTrim_ trims more than the site\'s own health rows');
  if (!/recordWrite_\(/.test(code(files['access-job-storeDropKinds.gs'] || ''))) out.push('storeDropKinds_ deletes without a record');
  return out;
}
function prove() {
  const real = {}; fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).forEach(f => { real[f] = fs.readFileSync(path.join(ROOT, 'backend', f), 'utf8'); });
  if (faults(real).length) throw new Error('records-kept --prove: the real backend was flagged: ' + faults(real).join('; '));
  const bad = (f, s, what) => { if (!faults(Object.assign({}, real, { [f]: s })).length) throw new Error('records-kept --prove: ' + what + ' was not caught'); };
  bad('x.gs', 'function postX_() { t.sheet.deleteRow(4); }', 'a direct row delete');
  bad('x.gs', 'function postX_() { DriveApp.getFileById(i).setTrashed(true); }', 'a binned file');
  bad('x.gs', 'function postX_() { delRow(t, r, true); }', 'an erase outside the law');
  bad('core.gs', real['core.gs'].replace("const STORE_TRIM_KINDS = ['health']", "const STORE_TRIM_KINDS = ['health', 'lens']"), 'a trimmed person record');
  bad('core.gs', real['core.gs'].replace('row: recordCells_(r)', 'n: 0'), 'a delete that keeps no cells');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const files = {}; fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).forEach(f => { files[f] = fs.readFileSync(path.join(ROOT, 'backend', f), 'utf8'); });
  const f = faults(files);
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('records-kept: no record is deleted but by the law\'s erasure');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
