/* @family. — tools/checks/owner-prayers.js THE OWNER'S OPENING PRAYERS, PROVEN ON A BOOK() FIRST (owner, 7 Dec): the Opening Trisagion is four
   texts of the work Prayers (its opening part, The Trisagion Hymn, Prayer to the All-Holy Trinity, The Lord's Prayer), and
   backend/access-job-ownerPrayers7Dec.gs run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's
   cell changed, the three added straight after the Opening Trisagion (every 8 hours, 5 min, home, each read back with its text), the Creed
   and every other item as they were, a re-run "nothing to do". On rows: a one-off row past the header's ~n (shown at the end of the last list)
   kept once, and the header's ~n then the task-row count. because: should.safe */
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
  const T = JSON.parse($('return JSON.stringify(docketTexts_());')), full = id => T[id].say + '\n' + T[id].text, P = { every: 1, minutes: 5, place: 'home' };
  const want3 = ['prayers/trisagion-hymn', 'prayers/all-holy-trinity', 'prayers/lords-prayer'];
  if (want3.concat(['prayers/opening-trisagion']).some(id => !T[id])) return ['the work Prayers lacks one of the four opening texts: ' + Object.keys(T).join(', ')];
  if (/Holy God, Holy Mighty|Our Father/.test(T['prayers/opening-trisagion'].text)) out.push('the Opening Trisagion still holds the prayers after it');
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  const start = [{ title: 'Book dentist' }, Object.assign({ title: full('prayers/opening-trisagion') }, P), Object.assign({ title: full('prayers/creed') }, P), { title: 'Walk', every: 1 }];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: start }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  let extra = [];
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; }
    /* A ONE-OFF APPENDED STRAIGHT TO THE ROWS (7 Dec), its order past the header's ~n: shown at the end of the last list. */
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 4 }))]); clearCache(); return "";');
    if (r) { out.push('the overflow row was not added: ' + r); return out; }
    extra = [{ title: 'One-off today', date: '2026-12-07' }]; }
  if (plant && plant.pure) $('ownerPrayersPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-prayers-7dec", backup: "backup_owner_prayers_7dec" }, ownerPrayersJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = start.slice(0, 2).concat(want3.map(id => Object.assign({ title: full(id) }, P)), start.slice(2), extra);
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => String(x.title).split('\n')[0])));
  if (plant && plant.rows) {
    const rows = bk.tabs.things.v.slice(1).map(r => { let f = {}; try { f = JSON.parse(r[6] || '{}'); } catch (e) { f = {}; } return { id: String(r[0]), kind: r[1], f }; })
      .filter(r => (r.kind === 'docket' && r.id === 'POWN') || (r.kind === 'task' && r.id.indexOf('docket-POWN-') === 0));
    const head = rows.find(r => r.kind === 'docket'), tasks = rows.filter(r => r.kind === 'task').length;
    const hi = head && head.f.cell && head.f.cell.lists && head.f.cell.lists[0].items, n = Array.isArray(hi) && !hi.length ? tasks : hi && hi['~n']; /* refactor 3f: a one-list header holds no count, its rows are its items */
    if (n !== want.length || tasks !== want.length) out.push('the docket header ~n (' + n + ') and task rows (' + tasks + ') are not ' + want.length);
    if (bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && JSON.stringify(r).indexOf('One-off today') >= 0).length !== 1) out.push('the one-off past ~n was dropped or doubled');
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_prayers_7dec || bk.tabs.backup_owner_prayers_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerPrayers_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'the owner\'s opening prayers are not four texts on his Docket', pass: 'four opening texts; three added after the Opening Trisagion on a book(), backup first, ~n kept with a row past it, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing added', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-prayers: ' + x));
  console.log('owner-prayers: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
