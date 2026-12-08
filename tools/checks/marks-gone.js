/* @family. — tools/checks/marks-gone.js THE TAB MOVE FINISHED, PROVEN ON A BOOK() FIRST (owner, 5 Dec, refactor round 1 A): backend/access-job-marksGone5Dec.gs
   run through migrate_ on an in-memory Ledger: a marker whose columns the tab keeps without it goes, one naming a column nothing else
   keeps stays; every read (headers and rows) the same before and after; the right sheet rows deleted; backup first; a re-run "nothing to do". because: should.safe */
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
  const people = JSON.parse($('return JSON.stringify(SCHEMA.people);'));
  const row = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    row('~moved', 'person', { _headers: people }),
    row('P1', 'person', { person_id: 'P1', first_name: 'Made', pin: '1' }),
    row('~moved', 'room', { _headers: ['room_id', 'name', 'only_on_the_marker'] }),
    row('R1', 'room', { room_id: 'R1', name: 'Hall' }),
    row('P2', 'person', { person_id: 'P2', first_name: 'Up' })]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  if (plant && plant.pure) $('marksGonePure_ = ' + plant.pure + ';');
  const view = () => $('clearCache(); return JSON.stringify(["people", "rooms"].map(n => { const t = read(n); return [t.headers.slice().sort(), t.rows.map(r => Object.assign({}, r))]; }));');
  const before = view();
  const said = $('return migrate_(Object.assign({ id: "marks-gone-5dec", backup: "backup_marks_gone_5dec" }, marksGoneJob_()));');
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const ids = bk.tabs.things.v.slice(1).map(r => r[0] + ':' + r[1]).join(' ');
  if (ids !== 'P1:person ~moved:room R1:room P2:person') out.push('things after the job: ' + ids);
  if (view() !== before) out.push('a read changed: ' + before + ' -> ' + view());
  if (!bk.tabs.backup_marks_gone_5dec || bk.tabs.backup_marks_gone_5dec.v.length !== 2) out.push('the backup does not hold the one marker deleted');
  if ($('return migrate_(Object.assign({ id: "marks-gone-5dec", backup: "backup_marks_gone_5dec" }, marksGoneJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofMarksGone_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'every marker deleted', pure: '(rows) => rows.filter(r => String(r.id) === "~moved")' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('marks-gone: ' + x));
  console.log('marks-gone: ' + (f.length ? 'FAIL' : 'a marker goes only where its columns are kept; every read the same; backup first; re-run a no-op'));
  process.exit(f.length ? 1 : 0);
}
