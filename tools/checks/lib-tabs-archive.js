/* @family. — tools/checks/lib-tabs-archive.js THE OLD LIBRARY TABS ARCHIVED, PROVEN ON A BOOK() (10 Dec): backend/access-job-libTabsArchive10Dec.gs
   on an in-memory Ledger with lib_content, lib_practicals and lib_inserts: while one of their moves to things is not proven it stops with nothing
   changed; once all are, each tab is renamed whole (every cell as it was) backup_<tab>_10dec; a re-run is "nothing to do"; the proof holds; and
   no schema line names them, so setup never makes them again. Planted: the rename skipped. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const TABS = { lib_content: 'content-things-10dec', lib_practicals: 'practicals-things-10dec', lib_inserts: 'inserts-things-9dec' };
function faults(plant) {
  const out = [], bk = V().book(), props = {};
  const P = { getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : props[k] || null), getProperties: () => Object.assign({}, props), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } };
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} }, PropertiesService: { getScriptProperties: () => P },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setName = m => { delete bk.tabs[n]; bk.tabs[m] = s; n = m; }; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [V().HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'P1' })]]);
  mk('events_log', [V().HEAD.events_log]);
  const ROWS = {};
  Object.keys(TABS).forEach((t, i) => { ROWS[t] = [['id', 'checksum', 'parts', 'content_1'], ['x' + i, 's' + i, '1', '{"a":' + i + '}']]; mk(t, ROWS[t]); });
  if (plant && plant.code) $(plant.code);
  const ids = Object.values(TABS);
  ids.slice(1).forEach(id => { props['MIGRATED_' + id] = '1'; props['PROVEN_' + id] = '1'; });
  const first = $('return libTabsArchiveRun_();');
  if (!/threw: moves not yet proven: /.test(first) || Object.keys(TABS).some(t => !bk.tabs[t])) out.push('with a move unproven it said ' + first);
  props['MIGRATED_' + ids[0]] = '1'; props['PROVEN_' + ids[0]] = '1';
  const said = $('return libTabsArchiveRun_();');
  if (/threw/.test(said)) return out.concat('the job: ' + said);
  Object.keys(TABS).forEach(t => {
    if (bk.tabs[t]) out.push(t + ' is still there');
    const b = bk.tabs['backup_' + t + '_10dec'];
    if (!b || JSON.stringify(b.v) !== JSON.stringify(ROWS[t])) out.push('the archived ' + t + ' is not the tab whole');
  });
  if ($('return libTabsArchiveRun_();') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofLibTabsArchive_();') !== '') out.push('the proof does not hold');
  if ($('return JSON.stringify(Object.keys(SCHEMA).filter(k => ' + JSON.stringify(Object.keys(TABS)) + '.indexOf(k) !== -1));') !== '[]') out.push('a schema line names an old library tab, so setup would make it again');
  return out;
}
module.exports = { fail: 'the old library tabs are not archived, or were archived too soon', pass: 'the old library tabs renamed whole as backups once their moves are proven, never before; no schema makes them again',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the rename skipped', code: 'tabRename_ = function () { return true; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('lib-tabs-archive: ' + x)); console.log('lib-tabs-archive: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
