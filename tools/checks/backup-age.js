/* @family. — tools/checks/backup-age.js A BACKUP LASTS AT LEAST A WEEK (refactor round 1, 5 Dec: docket-texts-5dec's backup went minutes after
   its job was proven). backend/setup.gs backupsExpire_ run on a book(): a proven job's backup ran 1 day ago is kept, one ran 8 days ago
   goes, an unproven job's old backup is kept, and a backup no job names (its age unknown) is kept. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const DAY = 864e5, NOW = Date.UTC(2026, 11, 5, 10, 0, 0);
function faults(plant) {
  const out = [], bk = V().book(), props = { MIGRATED_new: '1', PROVEN_new: '1', MIGRATED_old: '1', PROVEN_old: '1', MIGRATED_open: '1' };
  const B = V().load({ at: NOW, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : props[k] || null), getProperties: () => Object.assign({}, props), setProperty(k, v) { props[k] = v; }, deleteProperty(k) { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  bk.ss.deleteSheet = sh => { Object.keys(bk.tabs).forEach(n => { if (bk.tabs[n] === sh) delete bk.tabs[n]; }); };
  const get = bk.ss.getSheetByName; bk.ss.getSheetByName = n => (bk.tabs[n] ? get.call(bk.ss, n) : null);
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); bk.tabs[n].getName = () => n; };
  const ran = (id, days) => [new Date(NOW - days * DAY).toISOString(), 'job', 'migrate', 'migrated', id, '{}'];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['POWN', 'person', '"Owner"', '', '[]', '{}', '{}']]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log, ran('new', 1), ran('old', 8), ran('open', 30)]);
  ['backup_new', 'backup_old', 'backup_open', 'backup_nobody'].forEach(n => mk(n, [require('../lib/backend-vm.js').HEAD.backup, ['things', 'x', 'f', 'v']]));
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('MIGRATIONS.length = 0; [["new", true], ["old", true], ["open", true]].forEach(([id, p]) => MIGRATIONS.push({ id: id, backups: ["backup_" + id], proof: () => "", run: () => "nothing to do" }));');
  if (plant && plant.code) $(plant.code);
  const said = $('return JSON.stringify(backupsExpire_());');
  if (/threw/.test(String(said))) return ['backupsExpire_ stopped: ' + said];
  const left = Object.keys(bk.tabs).filter(n => /^backup_/.test(n)).sort().join(' ');
  if (left !== 'backup_new backup_nobody backup_open') out.push('backups left after expiry: ' + left + ' (want backup_new backup_nobody backup_open)');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'age not read', code: 'SHARED_SETTINGS.safety.backupKeepDays = 0;' },
    { what: 'every backup kept', code: 'backupJobRanAt_ = () => ({});' }],
  fail: 'a backup expires before its job is proven and 7 days old',
  pass: 'a backup expires only once its job is proven and it is at least 7 days old'
};
