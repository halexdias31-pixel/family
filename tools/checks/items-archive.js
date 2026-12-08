/* @family. — tools/checks/items-archive.js THE ITEMS TAB ARCHIVED, PROVEN ON A BOOK() (7 Dec): backend/access-job-itemsArchive7Dec.gs on an
   in-memory Ledger with an items tab: while one things-<kind> move is not proven it stops with nothing changed; once every one is, the tab is
   renamed whole (every cell as it was) backup_items_archive_7dec; a re-run is "nothing to do"; the proof holds; things still reads as before;
   and no schema line names the items tab, so setup never makes it again. Planted: the rename skipped. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book(), props = {};
  const P = { getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : props[k] || null), getProperties: () => Object.assign({}, props), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } };
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} }, PropertiesService: { getScriptProperties: () => P },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setName = m => { delete bk.tabs[n]; bk.tabs[m] = s; n = m; }; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'P1' })]]);
  const ITEMS = [require('../lib/backend-vm.js').HEAD.items, ['X1', 'product', '{"name":"a"}'], ['X2', 'record', '{"x":1}']];
  mk('items', ITEMS); mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  const kinds = JSON.parse($('return JSON.stringify(itemsMove_());'));
  kinds.slice(1).forEach(k => { props['MIGRATED_things-' + k] = '1'; props['PROVEN_things-' + k] = '1'; });
  const first = $('return itemsArchiveRun_();');
  if (!/threw: kinds not yet moved and proven: /.test(first) || !bk.tabs.items) out.push('with a move unproven it said ' + first);
  props['MIGRATED_things-' + kinds[0]] = '1'; props['PROVEN_things-' + kinds[0]] = '1';
  const before = $('clearCache(); return JSON.stringify(read(TAB.people).rows.map(r => r.person_id));');
  const said = $('return itemsArchiveRun_();');
  if (/threw/.test(said)) return out.concat('the job: ' + said);
  if (bk.tabs.items) out.push('the items tab is still there');
  if (!bk.tabs.backup_items_archive_7dec || JSON.stringify(bk.tabs.backup_items_archive_7dec.v) !== JSON.stringify(ITEMS)) out.push('the archived tab is not the items tab whole');
  if ($('return itemsArchiveRun_();') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofItemsArchive_();') !== '') out.push('the proof does not hold');
  if ($('clearCache(); return JSON.stringify(read(TAB.people).rows.map(r => r.person_id));') !== before) out.push('things reads differently');
  if ($('return String(typeof SCHEMA === "object" && !!SCHEMA.items);') !== 'false') out.push('a schema line names the items tab, so setup would make it again');
  return out;
}
module.exports = { fail: 'the items tab is not archived, or was archived too soon', pass: 'the items tab renamed whole as a backup once every move is proven, never before; no schema makes it again',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the rename skipped', code: 'tabRename_ = function () { return true; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('items-archive: ' + x)); console.log('items-archive: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
