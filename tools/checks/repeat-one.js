/* @family. — tools/checks/repeat-one.js ONE REPEAT FORMAT, PROVEN ON A BOOK() FIRST (refactor 3c, 7 Dec): backend/access-job-repeatOne7Dec.gs
   through migrate_ on an in-memory Ledger holding the anonymised owner Docket (tools/fixtures/owner-docket.js) with an end-dated rule and an
   hourly one added: backup first; every `every: N` keeps a unit, the rent's monthly rule is unit month on 1 (no rrule left), the end-dated rule
   is left as it was; and what the Docket says (tickSay_ of tickNowNextOf_) and each item's next occurrences are the same before and after at
   several times over three weeks. As cell and as rows (an overflow row past ~n kept once); a re-run "nothing to do"; the proof holds.
   Planted: a converter that turns a month into cycles with the identity check fooled, and a rule reader blind to the new fields. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const NOWS = ['2026-12-07 07:30', '2026-12-07 15:00', '2026-12-08 23:30', '2026-12-14 09:00', '2026-12-28 13:00', '2027-01-01 07:00'];
function faults(plant) {
  const out = [], bk = V().book(), F = require('../fixtures/owner-docket.js');
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const cell = F.CELL(); delete cell.plans; cell.lists[0].items.push({ title: 'Course', start: '2026-12-02T10:00', rrule: 'FREQ=WEEKLY;BYDAY=WE;UNTIL=20270301' }, { title: 'Hourly thing', start: '2026-12-01T06:00', rrule: 'FREQ=HOURLY' });
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify(cell) })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('holdsSite_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) return [f];
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 99 }))]); clearCache(); return "";');
    if (r) return ['the overflow row was not added: ' + r]; }
  if (plant && plant.code) $(plant.code);
  const items = () => { const r = JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "POWN") || {});')); const g = JSON.parse(r.todo || 'null'); return g; };
  const look = g => JSON.parse($('const g = ' + JSON.stringify(g) + '; const it = g.lists[0].items; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => ({ say: tickSay_(tickNowNextOf_(it, now, [])),'
    + ' occ: it.map(x => tickOccur_(x, tickMin_(now.replace(" ", "T")), tickMin_(now.replace(" ", "T")) + 40 * TICK_DAY_MIN).slice(0, 5)), n: it.map(x => [every_(x), tickCount_(x, now)]) })));'));
  const before = look(items());
  const said = $('return migrate_(Object.assign({ id: "repeat-one-7dec", backup: "backup_repeat_one_7dec" }, repeatOneJob_()));');
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const g = items(), it = g.lists[0].items, by = t => it.find(x => x.title === t) || {};
  const after = look(g);
  NOWS.forEach((now, k) => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) out.push('at ' + now + ' the Docket differs after the job: ' + JSON.stringify(before[k]).slice(0, 160) + ' / ' + JSON.stringify(after[k]).slice(0, 160)); });
  if (by('Rent').unit !== 'month' || JSON.stringify(by('Rent').on) !== '["1"]' || by('Rent').rrule) out.push('Rent is ' + JSON.stringify(by('Rent')));
  /* the fixture is in hours now (no parts of the day, 9 Dec: day-parts-gone-9dec): every N keeps its unit */
  if (by('Throw trash away').unit !== 'hour' || by('Weekly service').unit !== 'week') out.push('every N lost its unit: ' + JSON.stringify([by('Throw trash away'), by('Weekly service')]));
  if (by('Course').rrule !== 'FREQ=WEEKLY;BYDAY=WE;UNTIL=20270301' || by('Course').unit) out.push('an end-dated rule was changed: ' + JSON.stringify(by('Course')));
  if (plant && plant.rows) { const n = bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && JSON.stringify(r).indexOf('One-off today') >= 0).length; if (n !== 1) out.push('the row past ~n was dropped or doubled (' + n + ')'); }
  if (!bk.tabs.backup_repeat_one_7dec || bk.tabs.backup_repeat_one_7dec.v.length < 2) out.push('no backup written');
  if ($('return migrate_(Object.assign({ id: "repeat-one-7dec", backup: "backup_repeat_one_7dec" }, repeatOneJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofRepeatOne_();') !== '') out.push('the proof does not hold');
  return out;
}
module.exports = { fail: 'the one repeat format changed when something is due', pass: 'the owner\'s repeats in one format on a book(), the Docket identical before and after at six times, rent on real dates, an end-dated rule left, ~n kept',
  run: (t, tr, p) => faults(p).concat(faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'a month turned into cycles, identity fooled', code: 'const __n = repeatNew_; repeatNew_ = it => { const x = __n(it); if (x && x.unit === "month") { x.unit = "cycle"; delete x.on; } return x; }; repeatSame_ = () => true;' },
    { what: 'the rule reader blind to unit and on', code: 'rruleOf_ = function (i) { return String((i && i.rrule) || ""); }; repeatSame_ = () => true;' }] };
if (require.main === module) { const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('repeat-one: ' + x)); console.log('repeat-one: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
