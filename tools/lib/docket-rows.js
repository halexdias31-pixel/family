/* @family. — tools/lib/docket-rows.js THE DOCKET AS ROWS IN A CHECK (refactor S3, backend/store-docket.gs): `on($)` ($ runs a function body in the check's backend) runs the move job
   docket-rows-5dec through migrate_ on the check's own book() and turns the rows on, so what the check does next reads and writes rows;
   '' or what went wrong. `trip(item)` sends one made-up Docket item through a person's rows on a book() of its own (written, read back)
   and hands back what the rows give, for the checks that need no book. because: should.safe */
'use strict';
const V = () => require('./backend-vm.js');
const ON = 'const said = migrate_(Object.assign({ id: DOCKET_JOB, backup: "backup_docket_rows_5dec" }, docketRowsJob_()));'
  + ' const why = proofDocketRows_(); if (why) return "the rows do not rebuild the cells: " + why; DOCKET_ON_ = true; clearCache(); return "";';
function on($) { const r = $(ON); return r ? 'the Docket as rows: ' + r : ''; }
/* a made-up book with one person, POWN. */
function book(todo) {
  const bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, t) => [id, 'person', '', '', '', '', JSON.stringify(Object.assign({ id, first_name: 'Made', person_id: pid }, t === undefined ? {} : { todo: typeof t === 'string' ? t : JSON.stringify(t) }))];
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], person('A', 'POWN', todo)]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  return { bk, B, $, mk, person };
}
let TRIP = null;
function trip(item) {
  if (!TRIP) { TRIP = book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Start' }] }] }); const f = on(TRIP.$); if (f) throw new Error(f); }
  const cell = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Before' }, item, { title: 'After' }] }] });
  const got = TRIP.$('const t = read(TAB.people), r = t.rows.find(x => x.person_id === "POWN"); setCell(t, r, "todo", ' + JSON.stringify(cell) + '); clearCache();'
    + ' return read(TAB.people).rows.find(x => x.person_id === "POWN").todo;');
  const g = JSON.parse(got).lists[0].items;
  if (g.length !== 3) throw new Error('the rows gave ' + g.length + ' items, not 3');
  return g[1];
}
module.exports = { on, book, trip };
