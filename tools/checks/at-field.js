/* @family. — tools/checks/at-field.js `time` NAMED `at`, PROVEN ON A BOOK() FIRST (refactor 3d, 7 Dec): backend/access-job-at7Dec.gs through
   migrate_ on an in-memory Ledger holding the anonymised owner Docket with a timed repeat, a dated and timed one-off and a timed undated one:
   backup first; no item holds `time`, each `at` its old value, `date` kept; what the Docket says, its plan and its timed order (tickOrder_) are the same before and after at
   six times; as cell and as rows (a timed row past ~n kept once); a re-run "nothing to do"; the proof holds. Planted: the value dropped, and a
   plan blind to `at`. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const NOWS = ['2026-12-07 07:30', '2026-12-07 10:45', '2026-12-07 15:00', '2026-12-09 15:30', '2026-12-08 23:30', '2026-12-14 09:00'];
function faults(plant) {
  const out = [], bk = V().book(), F = require('../fixtures/owner-docket.js');
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const cell = F.CELL(); delete cell.plans; cell.lists[0].items.push({ title: 'Stretch', every: 3, time: '09:30', minutes: 10 }, { title: 'Post the form', date: '2026-12-09', time: '16:00' }, { title: 'Call back', time: '11:00' });
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify(cell) })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) return [f];
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 99 }))]); clearCache(); return "";');
    if (r) return ['the overflow row was not added: ' + r]; }
  if (plant && plant.pure) $('atPure_ = ' + plant.pure + ';');
  const cellNow = () => JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "POWN") || {});')).todo || 'null');
  const look = g => $('const g = ' + JSON.stringify(g) + '; tickCycleSet_(g); const it = g.lists[0].items; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => [tickSay_(tickNowNextOf_(it, now, [])), tickSort_(it, now).open, tickOrder_(it, it.map((x, i) => i), now)]));');
  const before = look(cellNow());
  if (plant && plant.code) $(plant.code);
  const said = $('return migrate_(Object.assign({ id: "at-7dec", backup: "backup_at_7dec" }, atJob_()));');
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const g = cellNow(), it = g.lists[0].items, st = it.find(x => x.title === 'Stretch') || {}, po = it.find(x => x.title === 'Post the form') || {};
  if ('time' in st || st.at !== '09:30' || po.at !== '16:00' || po.date !== '2026-12-09') out.push('after the job: ' + JSON.stringify([st, po]));
  if (look(g) !== before) out.push('the Docket differs after the job: ' + look(g).slice(0, 200) + ' / ' + before.slice(0, 200));
  if (plant && plant.rows) { const n = bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && String(r[0]) === 'docket-POWN-overflow1').length; if (n !== 1) out.push('the row past ~n was dropped or doubled (' + n + ')'); }
  if (!bk.tabs.backup_at_7dec || bk.tabs.backup_at_7dec.v.length < 2) out.push('no backup written');
  if ($('return migrate_(Object.assign({ id: "at-7dec", backup: "backup_at_7dec" }, atJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofAt_();') !== '') out.push('the proof does not hold');
  return out;
}
module.exports = { fail: '`time` is not yet `at`, or the plan moved', pass: '`time` named `at` on a book(), the Docket the same before and after, ~n kept, re-run nothing to do',
  run: (t, tr, p) => faults(p).concat(faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the number dropped', pure: 'got => { got.lists[0].items.forEach(it => { delete it.time; }); return got; }' },
    { what: 'a plan blind to at', code: 'tickSort_ = (function (f) { return function (items, now, l) { return f(items.map(x => { const y = Object.assign({}, x); delete y.at; return y; }), now, l); }; })(tickSort_); tickNowNextOf_ = (function (f) { return function (items, now, l) { return f(items.map(x => { const y = Object.assign({}, x); delete y.at; return y; }), now, l); }; })(tickNowNextOf_); tickOrder_ = (function (f) { return function (items, sh, now) { return f(items.map(x => { const y = Object.assign({}, x); delete y.at; return y; }), sh, now); }; })(tickOrder_);' }] };
if (require.main === module) { const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('at-field: ' + x)); console.log('at-field: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
