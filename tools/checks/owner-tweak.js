/* @family. — tools/checks/owner-tweak.js THE OWNER'S DOCKET TWEAK, PROVEN ON A BOOK() FIRST (owner, 5 Dec): backend/access-job-ownerTweak5Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up Docket (made-up words), as a cell and as rows (tools/lib/docket-rows.js): backup
   first, the "Tell T." one-off gone, Shopping titled just "Shopping", every other item and field exactly as it was, another person untouched,
   a re-run "nothing to do"; and a Docket with two "Tell T." items, or none with Shopping still long, stops the job with nothing changed. because: should.safe */
'use strict';
const TYRES_DONE = "Tell T. I've pumped up the car tyres";
const V = () => require('../lib/backend-vm.js');
const ITEMS = () => [
  { title: 'Minoxidil', every: 1 }, { title: 'Laundry', every: 1, minutes: 5 },
  { title: 'Shopping\nOnly what is needed next\n\nbreakfast first', every: 1, minutes: 20 },
  { title: TYRES_DONE }, { title: 'Tell them about the lamp\nnot the T. one' },
  { title: 'Shopping list ideas' }, { title: 'Pay rent', start: '2026-12-31T00:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1' },
  { title: 'Uni assignment', date: '2027-01-07', time: '23:59' }];
const CELL = items => ({ v: 1, plans: [{ id: 'bible-year', from: '2026-12-04' }], lists: [{ name: 'Docket', items }] });
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = CELL([{ title: TYRES_DONE }, { title: 'Shopping\nmilk' }]);
  const mine = (plant && plant.cell) || CELL(ITEMS());
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', mine), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerTweakPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-tweak-5dec", backup: "backup_owner_tweak_5dec" }, ownerTweakJob_()));');
  const before = JSON.stringify(cellOf('POWN'));
  const said = run();
  /* a Docket that does not match: the job stops, nothing changed. */
  if (plant && plant.stops) { if (!/threw/.test(String(said))) out.push('a Docket that does not match did not stop the job: ' + said);
    if (JSON.stringify(cellOf('POWN')) !== before) out.push('a stopped job changed the Docket'); return out; }
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const want = CELL(ITEMS()); want.lists[0].items.splice(3, 1); want.lists[0].items[2].title = 'Shopping';
  const g = cellOf('POWN');
  if (require('../lib/canon.js').canon(g) !== require('../lib/canon.js').canon(want)) out.push('the Docket after the job: ' + JSON.stringify(g));
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s Docket changed');
  if (!bk.tabs.backup_owner_tweak_5dec || bk.tabs.backup_owner_tweak_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTweak_();') !== '') out.push('the proof does not hold after the job');
  if (!plant) {
    const two = ITEMS(); two.push({ title: 'Tell T. again' });
    const none = ITEMS().filter(x => !/^Tell T\./.test(x.title));
    [['two "Tell T." items', two], ['no "Tell T." item, Shopping still long', none]].forEach(([w, items]) => {
      faults({ cell: CELL(items), stops: true }).concat(faults({ cell: CELL(items), stops: true, rows: true })).forEach(x => out.push(w + ': ' + x)); });
  }
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the tweak skipped', pure: 'got => null' },
    { what: 'every Shopping subline kept', pure: 'got => { const L = got.lists[0]; const i = L.items.findIndex(x => /^Tell T\\./.test(x.title)); if (i === -1) return null; L.items.splice(i, 1); return got; }' }],
};
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-tweak: ' + x));
  console.log('owner-tweak: ' + (f.length ? 'FAIL' : 'the job proven on a book(), cell and rows: tyres message gone, Shopping alone, nothing else, backup first, a mismatch stops it'));
  process.exit(f.length ? 1 : 0);
}
