/* @family. — tools/checks/owner-reading-id.js THE OWNER'S READING TASK GETS AN ID, PROVEN ON A BOOK() FIRST (owner, 7 Dec):
   backend/access-job-ownerReadingId7Dec.gs run through migrate_ on an in-memory Ledger with a made-up cell (a reading task with no id, its
   tracks over three plans) and made-up ticks: backup first, the task's id `reading`, every other item as it was, its plan cards' ticks
   moved from the title key to the id key (the same count per plan, so his place is unchanged), the task's own tick and another person's
   rows untouched; on rows too; a re-run "nothing to do". because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const TR = ['00:00', '08:00', '16:00'].map(h => ['bible-year', 'wisdom', 'fathers'].map(p => '9@' + h + '=' + p)).flat();
const TITLE = 'Read 5 minutes: Bible, wisdom and Church Fathers';
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 7, 20, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const start = [{ title: 'Walk', every: 1 }, { title: TITLE, every: 1, minutes: 5, place: 'home', tracks: TR }, { id: 'x1', title: 'Book dentist' }];
  const cell = { v: 1, plans: [{ id: 'bible-year', read: 2, parts: [['texts/bible/web/01-genesis', 1, 50]] }, { id: 'wisdom', read: 1, parts: [['texts/bible/web/18-job', 1, 42]] }, { id: 'fathers', read: 9, parts: [['texts/fathers-en/didache', 1, 16]] }], lists: [{ name: 'Docket', items: start }] };
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], person('A', 'POWN', cell), person('B', 'POTHER', { v: 1, lists: [{ name: 'Docket', items: [] }] })]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('submissions', [['person_id', 'key', 'label', 'words', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'photos', 'feedback']]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  const old = 'habit:docket:' + 'read-5-minutes-bible-wisdom-and-church-fathers-';
  const tick = (pid, key, n) => $('return JSON.stringify(submissionsAppend_("' + pid + '", [{ id: "sreadid' + n + 'abcdef", key: ' + JSON.stringify(key) + ', answer: "Done", verdict: "sent", at: Date.UTC(2026, 11, 7, 9, 0), label: "x" }], Date.now()));');
  tick('POWN', old + 'bible-year@2026-12-07/1', 1); tick('POWN', old + 'bible-year@2026-12-07/2', 2); tick('POWN', old + 'fathers@2026-12-07/2', 3);
  tick('POWN', 'habit:docket:' + TITLE + '@2026-12-07/1', 4); tick('POTHER', old + 'bible-year@2026-12-07/1', 5);
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerReadingIdPure_ = ' + plant.pure + ';');
  if (plant && plant.keys) $('ownerReadingNew_ = () => ' + JSON.stringify(old) + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const keys = () => JSON.parse($('clearCache(); return JSON.stringify(readCols_(TAB.submissions, ["person_id", "key"]).rows.map(r => S(r.person_id) + " " + S(r.key)).sort());') || '[]');
  const run = () => $('return migrate_(Object.assign({ id: "owner-reading-id-7dec", backup: "backup_owner_reading_id_7dec" }, ownerReadingIdJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = [start[0], Object.assign({}, start[1], { id: 'reading' }), start[2]];
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => [x.id, String(x.title).slice(0, 20)])));
  const wantKeys = ['POTHER ' + old + 'bible-year@2026-12-07/1', 'POWN habit:docket:' + TITLE + '@2026-12-07/1', 'POWN habit:docket:reading-bible-year@2026-12-07/1', 'POWN habit:docket:reading-bible-year@2026-12-07/2', 'POWN habit:docket:reading-fathers@2026-12-07/2'].sort();
  if (JSON.stringify(keys()) !== JSON.stringify(wantKeys)) out.push('the ticks after the job: ' + JSON.stringify(keys()));
  if (!bk.tabs.backup_owner_reading_id_7dec || bk.tabs.backup_owner_reading_id_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerReadingId_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'the owner\'s reading task has no stable id, or its ticks were not moved to it', pass: 'the reading task given the id reading on a book(), its plan ticks moved, others untouched, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'no id given', pure: 'got => null' }, { what: 'ticks left on the old key', keys: true }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-reading-id: ' + x));
  console.log('owner-reading-id: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
