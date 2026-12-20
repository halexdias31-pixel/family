/* @family. — tools/checks/deleted.js DELETING IS RECOVERABLE FOR 30 DAYS (owner.json decision, Tasks; every kind alike), proven in the backend
   VM: a delete (items.gs taskDeleteOf_) sets the `deleted` detail and cuts no row; a save of a deleted item clears it (restore, the one save);
   the keepWarm purge (deletedPurge_) backs up, then cuts, only what was deleted more than safety.deletedDays ago, from a kind's rows and from a
   Docket cell alike, and never cuts what the backup does not hold. The front end never shows a deleted thing (owner, 13 Dec; tools/checks/never-deleted.js) (js/shell.js
   kept_) and its Delete becomes Restore (js/view.js taskDelete_). Planted: a hard delete, a purge without backup, a purge before 30 days, a
   restore lost. because: owner (backups before any Ledger deletion) */
'use strict';
const fs = require('fs'), path = require('path');
const V = () => require('../lib/backend-vm.js');
const ROOT = path.join(__dirname, '..', '..');
function faults(plant) {
  const out = [], DAY = 864e5, now = V().AT, iso = d => new Date(now - d * DAY).toISOString();
  const B = V().load({ at: true });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  /* the store in memory: one tab `x` of three rows, one person with a Docket cell, the backup sheet; every cut and write recorded */
  const setup = 'globalThis.__log = []; globalThis.__bk = [];'
    + 'const rows = [{ _row: 2, task_id: "A", person_id: "P1", title: "a", deleted: ' + JSON.stringify(iso(31)) + ' }, { _row: 3, task_id: "B", person_id: "P1", title: "b", deleted: ' + JSON.stringify(iso(29)) + ' }, { _row: 4, task_id: "C", person_id: "P1", title: "c", deleted: "" }];'
    + 'const todo = JSON.stringify({ lists: [{ name: "Docket", tasks: [{ id: "d1", title: "old", deleted: ' + JSON.stringify(iso(40)) + ' }, { id: "d2", title: "new", deleted: ' + JSON.stringify(iso(1)) + ' }, { id: "d3", title: "kept" }] }] });'
    + 'globalThis.__t = { sheet: {}, headers: ["task_id", "person_id", "title", "deleted"], rows }; globalThis.__p = { sheet: {}, headers: ["person_id", "todo"], rows: [{ _row: 2, person_id: "P1", todo }] };'
    + 'Object.keys(TASK_STORE_KINDS.kinds).forEach(k => { delete TASK_STORE_KINDS.kinds[k]; }); TASK_STORE_KINDS.kinds.zz = { sheet: { tab: "x", id: "task_id", owner: ["person_id"] } };'
    + 'read = n => (n === "x" ? __t : __p); readKind_ = k => (k === "zz" ? __t : __p); clearCache = () => {}; taskMayWrite_ = () => true; taskHidden_ = () => () => false;'
    + 'taskRows_ = k => __t.rows.map(r => ({ id: r.task_id, kind: k, data: Object.assign({}, r), _row: r }));'
    + 'delRow = (t, r) => { __log.push("cut " + (r.task_id || r.person_id) + " backed " + __bk.map(l => l[2]).join("|")); t.rows.splice(t.rows.indexOf(r), 1); return true; };'
    + 'setCells = (t, r, v) => { __log.push("set " + r.task_id + " " + JSON.stringify(v)); Object.assign(r, v); return Object.keys(v); };'
    + 'setCell = (t, r, f, v) => { __log.push("cell " + r.person_id + " backed " + __bk.map(l => l[2]).join("|")); r[f] = v; return true; };'
    + 'deletedBackup_ = ls => { __bk.push(...ls); };'
    + 'PropertiesService = { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) };';
  const up = $(setup); if (/threw/.test(String(up))) return ['the setup: ' + up];
  if (plant && plant.code) $(plant.code);
  /* 1. a delete is a detail, never a cut */
  const del = $('return JSON.stringify(taskDeleteOf_("zz", { id: "C" }, { admin: true, id: "P1", row: {} }));');
  const log1 = (JSON.parse($('return JSON.stringify(__log);') || '[]')).join('\n');
  if (/cut C/.test(log1) || !/set C \{"deleted":"20/.test(log1)) out.push('a delete cut the row or set no deleted time: ' + del + ' ' + log1);
  /* 2. a save of a deleted item restores it */
  $('__t.rows[2].deleted = "' + iso(2) + '"; __log.length = 0;');
  const saved = $('return JSON.stringify(taskWrite_({ kind: "zz", item: { task_id: "C", title: "c2" } }, { admin: true, id: "P1", row: {} }));');
  if (!/"deleted":""/.test((JSON.parse($('return JSON.stringify(__log);') || '[]')).join('\n'))) out.push('a save of a deleted item did not restore it: ' + saved + ' ' + $('return JSON.stringify(__log);'));
  /* 3. the purge: only past 30 days, backed up first */
  $('__log.length = 0; __t.rows[2].deleted = "";');
  const said = $('return JSON.stringify(deletedPurge_(true));');
  const log = JSON.parse($('return JSON.stringify(__log);') || '[]'), bk = JSON.parse($('return JSON.stringify(__bk);') || '[]');
  if (/threw/.test(said)) return out.concat('the purge threw: ' + said);
  const left = JSON.parse($('return JSON.stringify(__t.rows.map(r => r.task_id));')), items = JSON.parse($('return __p.rows[0].todo;')).lists[0].items.map(i => i.id);
  if (left.indexOf('B') < 0 || items.indexOf('d2') < 0) out.push('the purge cut something deleted under 30 days ago: rows ' + left + ', docket ' + items);
  if (left.indexOf('A') >= 0 || items.indexOf('d1') >= 0) out.push('the purge left something deleted over 30 days ago: rows ' + left + ', docket ' + items);
  if (left.indexOf('C') < 0 || items.indexOf('d3') < 0) out.push('the purge cut something not deleted');
  const cutA = log.find(l => /^cut A/.test(l)), cellP = log.find(l => /^cell P1/.test(l));
  if (cutA && !/backed .*A/.test(cutA)) out.push('row A was cut before its backup');
  if (cellP && !/backed .*P1:d1/.test(cellP)) out.push('the Docket item was cut before its backup');
  if (!bk.some(l => l[2] === 'A' && /"title":"a"/.test(l[3]))) out.push('the backup does not hold row A whole');
  /* 4. the front end: a deleted thing kept by no path; Delete marks it, never cuts it, and there is no restore (owner, 13 Dec) */
  const shell = fs.readFileSync(path.join(ROOT, 'js', 'shell.js'), 'utf8'), view = fs.readFileSync(path.join(ROOT, 'js', 'view.js'), 'utf8');
  if (!/!isDeleted_\(x\) &&/.test(shell)) out.push('js/shell.js kept_ no longer hides deleted things');
  if (!/\[DELETED_F_\]: new Date\(\)\.toISOString\(\)/.test(view) || /its\.filter\(it => !same\(it\)\)/.test(view)) out.push('js/view.js Delete no longer marks the item (or cuts it)');
  return out;
}
module.exports = { fail: 'a delete is not recoverable for 30 days, or the purge is unsafe', pass: 'a delete sets `deleted`, a save restores it, the purge backs up then cuts only past 30 days',
  run: (t, tr, p) => faults(p), breaks: [
    { what: 'a hard delete', code: 'deletedMark_ = (t, r) => delRow(t, r);' },
    { what: 'a purge without backup', code: 'deletedBackup_ = () => {};' },
    { what: 'a purge before 30 days', code: 'deletedOld_ = w => !!S(w);' },
    { what: 'a restore lost', code: 'deletedRestore_ = (h, g) => g;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('deleted: ' + x)); console.log('deleted: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('deleted: the break "' + b.what + '" was not caught'); process.exitCode = 1; } }); process.exit(f.length ? 1 : process.exitCode || 0); }
