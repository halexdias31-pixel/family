/* @family. — tools/checks/store-parts.js A READ OF TASKS NEVER LOADS THE LIBRARY'S ROWS (11 Dec, after the insert fold): the library's private
   halves are task rows in things, each file a part of its own (core.gs storeParts_, keyed by the id's prefix). On a book() with the Docket as
   rows, a person's task and 300 made-up inserts (each about 1 KB) laid between them, the Docket read and the one read of tasks are measured
   cell by cell: neither may read a single cell of a library row past its id and kind (the index). libContent_ still serves an insert, reading
   only its own part. Planted: the index blind to parts (a task read loads library rows). because: should.private+should.fast */
'use strict';
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }, { title: 'Read' }] }] }), $ = x.$;
  { const f = L.on($); if (f) return [f]; }
  if (plant && plant.code) $(plant.code);
  const sh = x.bk.tabs.things, H = sh.v[0], words = 'Made-up insert words. '.repeat(50);
  const lib = n => { const content = { source_text: words + n }, fields = JSON.stringify({ activity: 'insert', sum: 's' + n, content });
    return H.map(h => (h === 'id' ? 'in:INS-' + n : h === 'kind' ? 'task' : h === 'fields' ? fields : '')); };
  /* library rows above, between and below the Docket's own rows */
  const mine = sh.v.slice(1);
  sh.v.length = 1;
  for (let i = 0; i < 150; i++) sh.v.push(lib(i));
  mine.forEach(r => sh.v.push(r));
  for (let i = 150; i < 300; i++) sh.v.push(lib(i));
  /* AND THE QUESTIONS' OWN TAB (library.activities.question store: tab): the store's index is the things tab's alone, never a lib_ tab's. */
  x.mk('lib_questions', [['id', 'checksum', 'parts', 'content_1', 'content_2', 'content_3', 'content_4', 'content_5', 'content_6']].concat(Array.from({ length: 500 }, (_, i) => ['Q' + i, 'sum', 1, 'x'.repeat(200)])));
  let qcells = 0; const qs = x.bk.tabs.lib_questions, qget = qs.getRange;
  qs.getRange = (r, c, nr, nc) => { qcells += nr * nc; return qget(r, c, nr, nc); };
  const ic = H.indexOf('id') + 1, kc = H.indexOf('kind') + 1, get = sh.getRange;
  let rows = 0, bytes = 0, cells = 0;
  sh.getRange = (r, c, nr, nc) => { const g = get(r, c, nr, nc), gv = g.getValues;
    g.getValues = () => { const v = gv();
      for (let i = 0; i < nr; i++) { const row = sh.v[r - 1 + i] || [];
        if (!/^in:/.test(String(row[ic - 1]))) continue;
        let hit = false;
        for (let j = 0; j < nc; j++) { const col = c + j; if (col === ic || col === kc) continue; hit = true; cells++; bytes += String(row[col - 1] ?? '').length; }
        if (hit) rows++; }
      return v; };
    return g; };
  const measure = (what, code) => { rows = 0; bytes = 0; cells = 0; qcells = 0; const r = $('clearCache(); ' + code);
    if (rows) out.push(what + ' read ' + rows + ' library row(s), ' + bytes + ' bytes in ' + cells + ' cell(s)');
    if (qcells) out.push(what + ' read ' + qcells + ' cell(s) of the questions\' own tab'); return r; };
  const dk = measure('the Docket read', 'const p = read(TAB.people).rows.find(x => x.person_id === "POWN"); return p.todo;');
  if (!/Walk/.test(String(dk))) out.push('the Docket does not read back: ' + String(dk).slice(0, 200));
  const tasks = measure('the read of tasks', 'return JSON.stringify(storeRead_("tasks", ["task"]).rows.map(r => r._item.id));');
  if (/INS-/.test(String(tasks))) out.push('the read of tasks carries library rows');
  rows = 0; bytes = 0;
  const served = $('clearCache(); return JSON.stringify(libThings_(LIB_FILES.inserts)["INS-7"] ? "yes" : Object.keys(libThings_(LIB_FILES.inserts)).length);');
  if (served !== '"yes"') out.push('the library does not find its own rows in its part: ' + served);
  if (!out.length && rows !== 300) out.push('the library read ' + rows + ' of its 300 rows');
  return out;
}
module.exports = { fail: 'a read of tasks (the Docket) must not load the library\'s rows: each library file is a part of the store, read only by its own reader',
  pass: 'the Docket and the read of tasks read no library row past the index and no cell of the questions\' tab; the library reads its own part, 300 rows',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a task read loads library rows (the index blind to parts)', code: 'storeKeyPure_ = (parts, kind) => kind;' },
    { what: 'the store\'s index reading the questions\' tab too', code: 'const __t = tabRows_; tabRows_ = (sh, r, n, w, c) => { const q = sh && sh.getParent && sh.getParent().getSheetByName("lib_questions"); if (q && q !== sh && q.getLastRow() > 1) __t(q, 2, q.getLastRow() - 1, 1, 1); return __t(sh, r, n, w, c); };' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('store-parts: ' + y)); console.log('store-parts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
