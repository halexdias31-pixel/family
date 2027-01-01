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
  if (plant === 'handle') lib = lib.replace("backupFile_('machine-rows', out)", "tabSheet_(LIB_MACHINE_ROWS_BACKUP, ['id']).appendRow(out)");
  const live = (/live = \[([^\]]*)\]/.exec(setup) || [])[1] || '';
  const tabs = [...lib.matchAll(/const (LIB_MACHINE_(?:ROWS_)?BACKUP) = '/g)].map(m => m[1]);
  if (!tabs.length) out.push('the machine door names no backup tab (backend/library-machine.gs)');
  tabs.forEach(t => { if (live.split(/[\s,]+/).indexOf(t) < 0) out.push('the backup pruner may delete ' + t + ' as a tab no job names (backend/setup.gs live list)'); });
  /* 23 Dec: kept as Ledger rows, the backups grew the Ledger 40 MB in a day; each is a Drive file now (backend/book-room.gs backupFile_) */
  ['machine-rows', 'machine-answers'].forEach(k => { if (lib.indexOf("backupFile_('" + k + "'") < 0) out.push('the ' + k + ' backup is not a Drive file (backupFile_): kept in a book it grows the book without end'); });
  if (/tabSheet_\(LIB_MACHINE_(ROWS_)?BACKUP/.test(lib)) out.push('a machine-door backup is written into the Ledger');
  const room = fs.readFileSync(path.join(B, 'book-room.gs'), 'utf8');
  if (plant === 'grow') lib = lib.replace('const full = bookRoom_(books); if (full) return { error: full };', '');
  if (!/const full = bookRoom_\(books\); if \(full\) return \{ error: full \};/.test(lib)) out.push('a papers pack is written without measuring the books first (bookRoom_): a book can grow past Google\'s limit and lock');
  /* (a held import said before the costly steps, with how long it has left, and the sender waiting that once: 30 Dec) */
  if (plant === 'hold') lib = lib.replace("return Object.assign(errOf_('err-busy', 'busy'), { retryMs:", "return ({ retryMs:");
  if (!/return Object\.assign\(errOf_\('err-busy', 'busy'\), \{ retryMs: h\.until - [^\n]*[\s\S]*libMachineHeld_\(rows\)/.test(lib)) out.push('a held import is found only after the never-worse read and the backup, each try');
  if (!/backupKeepDays \* DAY_MS_/.test(room) || !/setTrashed\(true\)/.test(room)) out.push('the backup files never expire');
  /* and no one call or sample holds the papers queue (22 Dec: the next run waited 40 minutes behind a review pack): each import call is bounded,
     and the review pack too */
  /* (the sender is tools/send-packs.js, which papers.yml runs; its postJson gives up at the call's time: tools/checks/send-call-time.js) */
  let wf = fs.readFileSync(path.join(__dirname, '..', 'send-packs.js'), 'utf8'); if (plant === 'queue') wf = wf.replace('}), CALL);', '}), 0);');
  if (!/postJson\(api, JSON\.stringify\(\{ action: 'libImportMachine'[^\n]*\}\), CALL\)/.test(wf) || !/SEND_CALL_MS=\d+ /.test(fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'papers.yml'), 'utf8'))) out.push('an import call to the Ledger has no time limit: one stuck call holds the papers chain');
  const rp = /name: The review pack[\s\S]*?timeout-minutes: (\d+)/.exec(fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'papers.yml'), 'utf8')); if (!rp || +rp[1] > 15) out.push('the review pack may hold the papers queue more than 15 minutes');
  return out;
}
module.exports = { fail: 'a machine-door backup tab can be pruned mid-import or written on a stale handle', pass: 'the machine door\'s backups are live and written by name',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a pack written with no size check', p: 'grow' }, { what: 'an import call with no time limit', p: 'queue' }, { what: 'a backup out of the live list', p: 'live' }, { what: 'a backup written on a handle', p: 'handle' }, { what: 'the hold read last', p: 'hold' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('machine-backups: ' + x)); console.log('machine-backups: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
