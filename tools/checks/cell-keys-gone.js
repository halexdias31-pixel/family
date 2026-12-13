/* @family. — tools/checks/cell-keys-gone.js THE READING PLANS' LAST KEYS GONE, PROVEN ON A BOOK() FIRST (owner, 11 Dec: reading stops cycling):
   backend/access-job-cellKeysGone13Dec.gs run through migrate_ on an in-memory Ledger with a made-up todo cell holding `plans` and `tracks`:
   backup first, only the owner's cell changed, those keys gone (on rows from the docket header row too) and every list and item as it was;
   a re-run "nothing to do"; the proof holds. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, plans: [{ id: 'bible-year', from: '2026-12-04' }], lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  const items = [{ title: 'Book dentist' }, { title: 'Walk', every: 1, minutes: 20 }];
  mk('things', [V().HEAD.things, person('A', 'POWN', { v: 1, plans: [{ id: 'bible-year', from: '2026-12-04', cuts: 1 }], tracks: [{ id: 't1' }], lists: [{ name: 'Docket', items }] }), person('B', 'POTHER', other)]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('cellKeysGonePure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "cell-keys-gone-13dec", backup: "backup_cell_keys_gone_13dec" }, cellKeysGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const got = cellOf('POWN') || {};
  ['plans', 'tracks'].forEach(k => { if (k in got) out.push('the cell still holds ' + k); });
  const titles = (((got.lists || [])[0] || {}).items || []).map(x => x.title);
  if (JSON.stringify(titles) !== JSON.stringify(items.map(x => x.title))) out.push('the items after the job: ' + JSON.stringify(titles));
  {
    const head = bk.tabs.things.v.slice(1).find(r => r[1] === 'docket' && String(r[0]) === 'POWN');
    if (head && /"(plans|tracks)"/.test(String(head[6]))) out.push('the docket header row still holds plans or tracks');
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_cell_keys_gone_13dec || bk.tabs.backup_cell_keys_gone_13dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofCellKeysGone_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  return out;
}
module.exports = { fail: 'the owner\'s todo cell keeps the reading plans\' keys', pass: 'plans and tracks removed on a book() (cell and docket header row), backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing removed', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('cell-keys-gone: ' + x));
  console.log('cell-keys-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
