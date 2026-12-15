/* @family. — tools/fixtures/task-store.js A MADE-UP TASKS TAB IN THE BACKEND VM, SHARED BY THE CHECKS THAT RUN THE ONE SAVE (15 Dec: they
   demanded lines of backend/items.gs by their text). `load(src)` gives the backend (tools/lib/backend-vm.js, `src` a file's planted text) with
   one tasks tab in memory, T1 on P1 and P2 made by P1, and every write kept on it; `$(code)` runs code in it and answers JSON. Made-up ids only. */
'use strict';
const STORE = 'globalThis.__T = { sheet: {}, headers: ["task_id", "person_id", "title", "when", "length", "made_by", "notes"], rows: [{ _row: 2, task_id: "T1", person_id: ["P1", "P2"], title: "Mend", made_by: "P1" }] };'
  + 'read = () => __T; readKind_ = () => __T; clearCache = () => {}; taskRows_ = k => __T.rows.map(x => ({ id: x.task_id, kind: k, data: Object.assign({}, x), _row: x }));'
  + 'setCells = (t, x, o) => { Object.assign(x, o); return Object.keys(o); }; addRow = (t, o) => { __T.rows.push(Object.assign({ _row: __T.rows.length + 2 }, o)); return true; };'
  + 'findPerson = a => ({ P1: { person_id: "P1" }, P2: { person_id: "P2" }, P3: { person_id: "P3" } })[a] || null;'
  + 'localIso_ = () => "2026-11-20T10:00";'
  + 'globalThis.__as = id => ({ id, row: { person_id: id } }); globalThis.__row = id => __T.rows.find(x => x.task_id === id) || null;';
function load(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} });
  B.$(STORE);
  return { $: code => { try { return JSON.parse(B.$('JSON.stringify((() => { ' + code + ' })())')); } catch (e) { return { threw: e.message }; } } };
}
module.exports = { load };
