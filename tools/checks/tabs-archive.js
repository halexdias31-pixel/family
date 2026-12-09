/* @family. — tools/checks/tabs-archive.js LEFTOVER TABS ARCHIVED, OLD BACKUPS EXPIRE, PROVEN ON A BOOK() (7 Dec): backend/access-job-tabsArchive7Dec.gs
   on an in-memory Ledger holding docket_inbox, booking_inbox and docket_seed_28nov beside claude_notes: every row of the three is in the
   backup (read back as written), the three are gone, claude_notes stays, a re-run is "nothing to do", the proof holds; and a backup_ tab no
   job names is first seen and kept, then, once seen safety.backupKeepDays ago, deleted (setup.gs backupsExpire_). Planted: a tab deleted
   without its rows copied. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book(), props = {};
  const P = { getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : props[k] || null), getProperties: () => Object.assign({}, props), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } };
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} }, PropertiesService: { getScriptProperties: () => P },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  bk.ss.deleteSheet = sh => { delete bk.tabs[sh.getName()]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'P1' })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const LEFT = { docket_inbox: [['title', 'replaces'], ['Walk', ''], ['Call back', 'x']], booking_inbox: [['learner', 'when'], ['L', '2026-12-01']], docket_seed_28nov: [['a'], ['b'], ['c']] };
  Object.keys(LEFT).forEach(n => mk(n, LEFT[n])); mk('claude_notes', [['note'], ['keep me']]); mk('backup_old_retired_job', [require('../lib/backend-vm.js').HEAD.backup, ['x', '1', 'f', 'v']]);
  if (plant && plant.code) $(plant.code);
  const said = $('return tabsArchiveRun_();');
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  Object.keys(LEFT).forEach(n => { if (bk.tabs[n]) out.push(n + ' is still there'); });
  if (!bk.tabs.claude_notes) out.push('claude_notes was archived, but it is still used');
  const got = (bk.tabs.backup_tabs_archive_7dec ? bk.tabs.backup_tabs_archive_7dec.v.slice(1) : []);
  Object.keys(LEFT).forEach(n => { const rows = got.filter(r => r[0] === n).map(r => JSON.parse(r[2])); if (JSON.stringify(rows) !== JSON.stringify(LEFT[n])) out.push('the backup of ' + n + ' holds ' + JSON.stringify(rows)); });
  if ($('return tabsArchiveRun_();') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofTabsArchive_();') !== '') out.push('the proof does not hold');
  $('backupsExpire_();');
  if (!bk.tabs.backup_old_retired_job) out.push('an unnamed backup went the first time it was seen');
  if (!props.SEEN_backup_old_retired_job) out.push('an unnamed backup was not marked as seen');
  props.SEEN_backup_old_retired_job = new Date(Date.now() - 40 * 864e5).toISOString();
  $('backupsExpire_();');
  if (bk.tabs.backup_old_retired_job) out.push('an unnamed backup seen long ago was kept for ever');
  return out;
}
module.exports = { fail: 'the leftover tabs are not archived, or old backups never expire', pass: 'three leftover tabs copied whole into a backup and deleted, claude_notes kept, an unnamed backup expires once seen long enough ago',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'deleted without its rows copied', code: 'tabPut_ = function () {};' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('tabs-archive: ' + x)); console.log('tabs-archive: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
