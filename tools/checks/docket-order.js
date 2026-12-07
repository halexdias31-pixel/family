/* @family. — tools/checks/docket-order.js NO ORDER, NO KEYS, NO COUNT, PROVEN ON A BOOK() FIRST (refactor 3f, 7 Dec): the anonymised owner
   Docket (tools/fixtures/owner-docket.js) as rows in their old form (each row an `order` and `keys`, the header a `~n` one short, so the last
   row is past the count, as the owner's orders 110-113 are; two rows standing out of order in the tab), then backend/access-job-docketOrder7Dec.gs
   through migrate_: backup first; the Docket reads the same (key order aside) with the row past the count in it once; no row holds `order` or
   `keys` and the header no count; the rows stand in the tab in the Docket's order; a write after (an item moved) reads back in order; a re-run
   "nothing to do"; the proof holds. Planted: the rows written in their old tab order. because: should.safe */
'use strict';
const L = () => require('../lib/docket-rows.js'), { canon } = require('../lib/canon.js');
function faults(plant) {
  const out = [], F = require('../fixtures/owner-docket.js'), cell = F.CELL(), x = L().book(cell), $ = x.$, bk = x.bk;
  const f = L().on($); if (f) return [f];
  /* THE OLD FORM, as the store wrote it before 3f. */
  const V = bk.tabs.things.v, task = V.filter(r => r[1] === 'task' && String(r[0]).indexOf('docket-POWN-') === 0), head = V.find(r => r[1] === 'docket');
  task.forEach((r, i) => { const d = JSON.parse(r[6] || '{}'); d.order = i; d.keys = Object.keys(cell.lists[0].items[i]); r[6] = JSON.stringify(d); });
  const hd = JSON.parse(head[6]); hd.cell.lists[0].items = { '~n': task.length - 1 }; head[6] = JSON.stringify(hd);
  const a = V.indexOf(task[1]), b = V.indexOf(task[2]); V[a] = task[2]; V[b] = task[1];
  if (plant && plant.code) $(plant.code);
  const read = () => $('clearCache(); return read(TAB.people).rows.find(r => r.person_id === "POWN").todo;');
  const before = read();
  if (canon(before) !== canon(cell)) return ['the old form does not read as the cell (the check\'s setup): ' + before.slice(0, 200)];
  const run = () => $('return migrate_(Object.assign({ id: "docket-order-7dec", backup: "backup_docket_order_7dec" }, docketOrderJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  if (canon(read()) !== canon(before)) out.push('the Docket reads differently after the job: ' + read().slice(0, 300));
  const rows = bk.tabs.things.v.filter(r => r[1] === 'task' && String(r[0]).indexOf('docket-POWN-') === 0).map(r => JSON.parse(r[6] || '{}'));
  if (rows.some(d => 'order' in d || 'keys' in d)) out.push('a row still holds an order or keys');
  const h = JSON.parse(bk.tabs.things.v.find(r => r[1] === 'docket')[6]); if (!Array.isArray(h.cell.lists[0].items)) out.push('the header still holds a count: ' + JSON.stringify(h.cell.lists[0].items));
  const titles = bk.tabs.things.v.filter(r => r[1] === 'task' && String(r[0]).indexOf('docket-POWN-') === 0).map(r => String(JSON.parse(r[2] || '""')).split('\n')[0]);
  const want = cell.lists[0].items.map(i => String(i.title).split('\n')[0]);
  if (JSON.stringify(titles) !== JSON.stringify(want)) out.push('the rows stand in the tab as ' + JSON.stringify(titles.slice(0, 5)) + ', not ' + JSON.stringify(want.slice(0, 5)));
  const last = want[want.length - 1]; if (titles.filter(t => t === last).length !== 1) out.push('the row past the old count is not there once');
  const moved = JSON.parse(JSON.stringify(cell)); moved.lists[0].items.unshift(moved.lists[0].items.pop());
  const got = $('const t = read(TAB.people), r = t.rows.find(x => x.person_id === "POWN"); setCell(t, r, "todo", ' + JSON.stringify(JSON.stringify(moved)) + '); clearCache(); return read(TAB.people).rows.find(x => x.person_id === "POWN").todo;');
  if (canon(got) !== canon(moved)) out.push('a move after the job read back as ' + String(got).slice(0, 200));
  if (!bk.tabs.backup_docket_order_7dec || bk.tabs.backup_docket_order_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofDocketOrder_();') !== '') out.push('the proof does not hold: ' + $('return proofDocketOrder_();'));
  return out;
}
module.exports = { fail: 'the Docket rows still need an order, keys or a count, or a Docket moved', pass: 'every Docket in order with no order, keys or count on a book(), reading the same, the row past the count kept once, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the rows written in their old tab order', code: 'docketOrdered_ = function (rows) { return rows.sort((a, b) => Number(a.r._row) - Number(b.r._row)); };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-order: ' + x)); console.log('docket-order: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
