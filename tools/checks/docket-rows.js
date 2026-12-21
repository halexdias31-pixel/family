/* @family. — tools/checks/docket-rows.js THE DOCKET AS ROWS, PROVEN ON A BOOK() (refactor S3, backend/store-docket.gs): made-up people only.
   The move job docket-rows-5dec runs through migrate_ (backup first; each cell kept), its proof holds, and a re-run is "nothing to do"; with
   the rows on, every person's todo reads back the same (as JSON, and as the same text a write stores), Find › Tasks reads the same task rows
   as before, and writes (reorder, change, add, remove, two items of one title, clear) read back exactly, each item one row, in order (its place in the tab: no `order`, no `keys`, key order aside).
   Planted: a task nobody deleted dropped, the order lost, and two items of one title merged. because: should.safe+site.holds */
'use strict';
const L = () => require('../lib/docket-rows.js');
const OWN = { v: 1, plans: [{ id: 'bible-year', from: '2026-12-04' }], slots: [{ name: 'Morning', options: ['a'] }], lists: [{ name: 'Docket', tasks: [
  { id: 'dk1', title: 'Laundry', every: 1, start: '2026-12-01T00:00' }, { title: 'Read\nsecond line', length: 5, due: '2026-12-09', notes: 'x' },
  { title: 'Same' }, { title: 'Same', link: require('../lib/made-up.js').DEAD_LINK }, { title: 'Odd fields', list: 'mine', order: 7, person_id: 'nope', keys: [1], '~t': true },
  { z: 1, title: 'Keys out of order', a: [1, { b: null }] }] }] };
const TWO = { v: 1, lists: [{ name: 'Every 8 hours', tasks: [{ title: 'Walk' }] }, { name: 'Other', note: 'kept', tasks: [{ title: 'Walk' }, { title: 'Run' }] }] };
function faults(plant) {
  const out = [], x = L().book(OWN), $ = x.$, s = $;
  x.bk.tabs.tasks.v.push(x.person('B', 'PTWO', TWO).slice(), x.person('C', 'PRAW', 'not json').slice(), x.person('D', 'PNONE').slice(),
    ['T1', 'task', '"Pay the window cleaner"', 'again', '["PTWO"]', '"2026-12-20"', JSON.stringify({ task_id: 'T1', list: 'Home' })]);
  if (plant && plant.code) s(plant.code);
  const tasks = () => s('clearCache(); return JSON.stringify(read(TAB.tasks).rows.map(r => Object.assign({}, r)));');
  const tasksBefore = tasks();
  const cells = () => JSON.parse(s('clearCache(); return JSON.stringify(read(TAB.people).rows.map(r => [r.person_id, r.todo === undefined ? null : r.todo]));'));
  /* ONE STORE (9 Dec): before the move, a person with no rows reads no Docket (the old cell is read only by a move job) */
  if (cells().some(([, v]) => v !== '' && v !== null)) out.push('a Docket was read from the old cell: ' + JSON.stringify(cells()).slice(0, 120));
  const before = JSON.parse(s('return JSON.stringify(docketRawPeople_().map(p => [p.pid, p.todo === undefined ? "" : p.todo]));'));
  const f = L().on($);
  if (f) { out.push(f); return out; }
  if (s('return migrate_(Object.assign({ id: DOCKET_JOB, backup: "backup_docket_rows_5dec" }, docketRowsJob_()));') !== 'nothing to do') out.push('a re-run of the move was not "nothing to do"');
  if (!x.bk.tabs.backup_docket_rows_5dec || x.bk.tabs.backup_docket_rows_5dec.v.length < 4) out.push('no backup of each cell');
  /* KEY ORDER ASIDE (refactor 3f: no `keys` kept; an item reads back in its shape's field order). */
  const srt = v => (Array.isArray(v) ? v.map(srt) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = srt(v[k]), o), {}) : v);
  const after = cells(), canon = v => { try { return JSON.stringify(srt(JSON.parse(v))); } catch (e) { return v; } };
  before.forEach(([p, v], i) => { if (canon(v) !== canon((after[i] || [])[1]) && v !== (after[i] || [])[1]) out.push(p + "'s Docket reads differently from rows: " + (after[i] || [])[1]); });
  if (tasks() !== tasksBefore) out.push('Find › Tasks reads differently: ' + tasks());
  const cellA = () => { const r = x.bk.tabs.tasks.v.find(r => r[0] === 'A' && r[1] === 'person'); try { return JSON.parse(r[6]).todo; } catch (e) { return null; } };
  if (cellA() !== JSON.stringify(OWN)) out.push("the owner's cell was not kept as it was");
  /* writes: each a whole cell, read back exactly. */
  const write = (pid, o) => s('const t = read(TAB.people), r = t.rows.find(x => x.person_id === "' + pid + '"); setCell(t, r, "todo", ' + JSON.stringify(typeof o === 'string' ? o : JSON.stringify(o)) + '); clearCache(); return read(TAB.people).rows.find(x => x.person_id === "' + pid + '").todo;');
  const rows = pid => x.bk.tabs.tasks.v.filter(r => r[1] === 'task' && String(r[0]).indexOf('docket-' + pid + '-') === 0).length;
  const steps = [];
  const o1 = JSON.parse(JSON.stringify(OWN)); o1.lists[0].tasks.reverse(); steps.push(['reversed', o1]);
  const o2 = JSON.parse(JSON.stringify(o1)); o2.lists[0].tasks[1].title = 'Changed'; o2.lists[0].tasks.splice(3, 1); o2.lists[0].tasks.push({ title: 'Same' }, { title: 'New', every: 2 }); steps.push(['changed, removed, added', o2]);
  var o3 = JSON.parse(JSON.stringify(o2)); o3.plans[0].from = '2026-12-05'; o3.lists[0].tasks.unshift(o3.lists[0].tasks.pop()); steps.push(['a plan and a move', o3]);
  steps.forEach(([what, o]) => { const got = write('POWN', o); if (canon(got) !== canon(JSON.stringify(o))) out.push(what + ': read back ' + got);
    if (rows('POWN') !== o.lists[0].tasks.length) out.push(what + ': ' + rows('POWN') + ' rows for ' + o.lists[0].tasks.length + ' items'); });
  const items = s('return JSON.stringify(docketTasksOf_(read(TAB.people).rows.find(x => x.person_id === "POWN")));');
  if (canon(items) !== canon(s('return JSON.stringify(docketTasksOf_({ todo: ' + JSON.stringify(JSON.stringify(o3)) + ' }));'))) out.push('docketTasksOf_ reads the rows differently');
  if (canon(write('PNONE', { v: 1, lists: [{ name: 'Docket', tasks: [{ title: 'First' }] }] })) !== '{"lists":[{"name":"Docket","tasks":[{"title":"First"}]}],"v":1}') out.push('a first Docket did not become rows');
  /* NO TASK LOST UNASKED (21 Dec): a write that drops a task nobody deleted or named is refused, the rows kept; named, or deleted, it goes. */
  const n3 = rows('POWN'), o4 = JSON.parse(JSON.stringify(o3)); o4.lists[0].tasks = o4.lists[0].tasks.filter(t => t.title !== 'Laundry');
  let back = null; try { back = write('POWN', o4); } catch (e) { back = null; }
  if ((back !== null && canon(back) === canon(JSON.stringify(o4))) || rows('POWN') !== n3) out.push('a write that dropped a task nobody deleted was not refused (' + rows('POWN') + ' rows for ' + n3 + ')');
  s('DOCKET_DROPS_ = ["Laundry"]; return "";'); const got4 = write('POWN', o4); s('DOCKET_DROPS_ = null; return "";');
  if (canon(got4) !== canon(JSON.stringify(o4))) out.push('a task named for deletion did not go: ' + got4);
  s('DOCKET_DROPS_ = "*"; return "";'); const cleared = write('POWN', ''); s('DOCKET_DROPS_ = null; return "";');
  if (cleared !== '' || rows('POWN')) out.push('a cleared Docket kept its rows');
  if (tasks() !== tasksBefore) out.push('Find › Tasks changed after the writes');
  if (cellA() !== JSON.stringify(OWN)) out.push("a write after the move changed the cell");
  /* THE HEADER ROW AS kinds.json DECLARES IT (docket.header): its fields, and no thing shape. */
  const HD = ((require('../lib/kinds-src.js').kindsJson().kinds.task || {}).list || {}).header || {}, F = HD.details || [];
  const heads = JSON.parse(s('return JSON.stringify([docketHeadOf_("P", ' + JSON.stringify(JSON.stringify(OWN)) + ').head, docketHeadOf_("P", "x").head, storeTaskShape_(DOCKET_KIND)]);') || '[{},{},{}]');
  heads.slice(0, 2).forEach(h => Object.keys(h).forEach(k => { if (F.indexOf(k) < 0) out.push('the Docket header row has a field kinds.json docket.header does not declare: ' + k); }));
  if (HD.in !== 'things' || HD.id !== 'person_id') out.push('kinds.json docket.header is not a things row by person_id');
  if (JSON.stringify(heads[2]) !== JSON.stringify({ words: '', goal: '', set: [], time: '' })) out.push('the Docket header row gained a thing shape: ' + JSON.stringify(heads[2]));
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a task nobody deleted dropped by a write', code: 'docketLossOf_ = () => [];' }, { what: 'the order lost', code: 'docketOrdered_ = rows => rows.reverse();' },
    { what: 'two items of one title merged', code: 'const _w = docketWrite_; docketWrite_ = (p, v, a) => { let o = null; try { o = JSON.parse(v); } catch (e) { return _w(p, v, a); } if (o && o.lists) o.lists.forEach(L => { const seen = {}; L.tasks = (L.tasks || []).filter(i => { const k = i && i.title; if (seen[k]) return false; seen[k] = 1; return true; }); }); return _w(p, JSON.stringify(o), a); };' }],
  fail: 'the Docket as rows does not hold', pass: 'the Docket as rows rebuilds every cell, writes back exactly, and leaves Find › Tasks as it was'
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('docket-rows: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0);
  if (!caught) console.error('docket-rows: a planted break was not caught');
  process.exit(f.length || !caught ? 1 : 0);
}
