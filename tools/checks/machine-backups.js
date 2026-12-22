/* @family. — tools/checks/machine-backups.js THE MACHINE DOOR'S BACKUP TABS ARE NEVER PRUNED AS NOBODY'S, AND ARE WRITTEN BY NAME (22 Dec: the
   backup pruner, backend/setup.gs, deleted backup_machine_rows as a tab no job names while a papers run was importing; the pack's held handle
   pointed at nothing, "Sheet 1654258354 not found", and two packs were refused). Each backup the machine door writes is in the pruner's live
   list, and each is written through libMachineTab_, which finds the tab again by its name from a fresh open when the first one is gone.
   Planted: a backup out of the live list; a backup written on a handle. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const B = path.join(__dirname, '..', '..', 'backend');
  let setup = fs.readFileSync(path.join(B, 'setup.gs'), 'utf8'), lib = fs.readFileSync(path.join(B, 'library-machine.gs'), 'utf8');
  const core = fs.readFileSync(path.join(B, 'core.gs'), 'utf8'), out = [];
  if (plant === 'live') setup = setup.replace(', LIB_MACHINE_ROWS_BACKUP]', ']');
  if (plant === 'handle') lib = lib.replace("libMachineTab_(LIB_MACHINE_ROWS_BACKUP, LIB_MACHINE_.rowHeads, bk => {", 'bk = tabSheet_(LIB_MACHINE_ROWS_BACKUP, LIB_MACHINE_.rowHeads); (bk => {');
  const live = (/live = \[([^\]]*)\]/.exec(setup) || [])[1] || '';
  const tabs = [...lib.matchAll(/const (LIB_MACHINE_(?:ROWS_)?BACKUP) = '/g)].map(m => m[1]);
  if (!tabs.length) out.push('the machine door names no backup tab (backend/library-machine.gs)');
  tabs.forEach(t => { if (live.split(/[\s,]+/).indexOf(t) < 0) out.push('the backup pruner may delete ' + t + ' as a tab no job names (backend/setup.gs live list)');
    if (!new RegExp('libMachineTab_\\(' + t + '\\b').test(lib)) out.push(t + ' is written on a held handle, not found again by its name (libMachineTab_)'); });
  if (!/function tabSheetFresh_\(name, head\) \{ delete _open\[ledgerId_\(\)\]/.test(core)) out.push('no fresh by-name lookup of a tab (backend/core.gs tabSheetFresh_)');
  if (plant === 'grow') lib = lib.replace('write(libMachineTrim_(tabSheet_(name, head)))', 'write(tabSheet_(name, head))');
  if (!/write\(libMachineTrim_\(tabSheet_\(name, head\)\)\)/.test(lib) || !/backupKeepDays \* DAY_MS_/.test(lib)) out.push('the machine door\'s backups are never trimmed: kept live, they grow the Ledger without end');
  /* and no one call or sample holds the papers queue (22 Dec: the next run waited 40 minutes behind a review pack): each import call is bounded,
     and the review pack too */
  let wf = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'papers.yml'), 'utf8'); if (plant === 'queue') wf = wf.replace('signal:AbortSignal.timeout(', 'x:(');
  if (!/action:"libImportMachine"[^\n]*signal:AbortSignal\.timeout\(\d+\)/.test(wf)) out.push('an import call to the Ledger has no time limit: one stuck call holds the papers chain');
  const rp = /name: The review pack[\s\S]*?timeout-minutes: (\d+)/.exec(wf); if (!rp || +rp[1] > 15) out.push('the review pack may hold the papers queue more than 15 minutes');
  return out;
}
module.exports = { fail: 'a machine-door backup tab can be pruned mid-import or written on a stale handle', pass: 'the machine door\'s backups are live and written by name',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'backups never trimmed', p: 'grow' }, { what: 'an import call with no time limit', p: 'queue' }, { what: 'a backup out of the live list', p: 'live' }, { what: 'a backup written on a handle', p: 'handle' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('machine-backups: ' + x)); console.log('machine-backups: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
