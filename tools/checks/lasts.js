/* @family. — tools/checks/lasts.js `runs` NAMED `lasts`, PROVEN ON A BOOK() FIRST (refactor 3c, 7 Dec): backend/access-job-lasts7Dec.gs through
   migrate_ on an in-memory Ledger holding the anonymised owner Docket (tools/fixtures/owner-docket.js: Laundry stays and runs 90 minutes, and an
   out item): backup first; no item holds `runs`, Laundry `lasts` 90; what the Docket says (tickSay_ of tickNowNextOf_) and its order are the
   same before and after at several times; as cell and as rows (a row past ~n kept once); a re-run "nothing to do"; the proof holds. Planted:
   the number dropped, and a plan blind to `lasts`. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const NOWS = ['2026-12-07 07:30', '2026-12-07 15:00', '2026-12-08 23:30', '2026-12-14 09:00'];
function faults(plant) {
  const out = [], bk = V().book(), F = require('../fixtures/owner-docket.js');
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const cell = F.CELL(); delete cell.plans;
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify(cell) })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) return [f];
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 99 }))]); clearCache(); return "";');
    if (r) return ['the overflow row was not added: ' + r]; }
  if (plant && plant.pure) $('lastsPure_ = ' + plant.pure + ';');
  const cellNow = () => JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "POWN") || {});')).todo || 'null');
  const look = g => $('const g = ' + JSON.stringify(g) + '; tickCycleSet_(g); const it = g.lists[0].items; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => [tickSay_(tickNowNextOf_(it, now, [])), tickSort_(it, now).open]));');
  const before = look(cellNow());
  if (plant && plant.code) $(plant.code);
  const said = $('return migrate_(Object.assign({ id: "lasts-7dec", backup: "backup_lasts_7dec" }, lastsJob_()));');
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const g = cellNow(), it = g.lists[0].items, laundry = it.find(x => x.title === 'Laundry') || {};
  if ('runs' in laundry || String(laundry.lasts) !== '90') out.push('Laundry after the job: ' + JSON.stringify(laundry));
  if (look(g) !== before) out.push('the Docket differs after the job: ' + look(g).slice(0, 200) + ' / ' + before.slice(0, 200));
  if (plant && plant.rows) { const n = bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && JSON.stringify(r).indexOf('One-off today') >= 0).length; if (n !== 1) out.push('the row past ~n was dropped or doubled (' + n + ')'); }
  if (!bk.tabs.backup_lasts_7dec || bk.tabs.backup_lasts_7dec.v.length < 2) out.push('no backup written');
  if ($('return migrate_(Object.assign({ id: "lasts-7dec", backup: "backup_lasts_7dec" }, lastsJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofLasts_();') !== '') out.push('the proof does not hold');
  return out;
}
module.exports = { fail: '`runs` is not yet `lasts`, or the plan moved', pass: '`runs` named `lasts` on a book(), the Docket the same before and after, ~n kept, re-run nothing to do',
  run: (t, tr, p) => faults(p).concat(faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the number dropped', pure: 'got => { got.lists[0].items.forEach(it => { delete it.runs; }); return got; }' },
    { what: 'a plan blind to lasts', code: 'tickSort_ = (function (f) { return function (items, now) { return f(items.map(x => { const y = Object.assign({}, x); delete y.lasts; return y; }), now); }; })(tickSort_);' }] };
if (require.main === module) { const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('lasts: ' + x)); console.log('lasts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
