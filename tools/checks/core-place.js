/* @family. — tools/checks/core-place.js A TASK'S PLACE UNDER ITS ONE NAME, PROVEN ON A BOOK() FIRST (owner, 11 Dec: place is a core detail, a
   venue's person card): backend/access-job-corePlace14Dec.gs through migrate_ on an in-memory Ledger: a task holding only place_id gets it as
   place, and place_id goes; one whose place already says the same loses only place_id; one whose place says another is left whole; a person
   row unchanged; backup first; a re-run "nothing to do"; the proof holds. And nothing reads placeId again. Planted: nothing moved. because: should.safe */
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
  const person = ['PA', 'person', '"Made"', 'own', JSON.stringify(['PA']), '', JSON.stringify({ made_by: 'PB', person_id: 'PA', place_id: 'X' })];
  const task = ['T-1', 'task', '"Made-up task"', 'again', JSON.stringify([['PA']]), '', JSON.stringify({ place_id: 'PL1', notes: 'n' })];
  const both = ['T-2', 'task', '"Both"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ place_id: 'PL2', place: 'PL2' })];
  const kept = ['T-3', 'task', '"Already"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ place_id: 'PL3', place: 'home' })];
  mk('things', [V().HEAD.things, person, task, both, kept]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.pure) $('corePlacePure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "core-place-14dec", backup: "backup_core_place_14dec" }, corePlaceJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const row = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const J = v => { try { return JSON.parse(v); } catch (e) { return null; } };
  if (JSON.stringify(row('PA')) !== JSON.stringify(person)) out.push('a person row changed: ' + JSON.stringify(row('PA')));
  const d = id => $('clearCache(); const T = storeTaskShape_("task"); const r = migrateTasksImg_().rows.find(x => x.id === ' + JSON.stringify(id) + '); return r ? JSON.stringify(taskDetails_(T, r)) : "";');
  const t1 = J(d('T-1')) || {}, t2 = J(d('T-2')) || {}, t3 = J(d('T-3')) || {};
  if (t1.place !== 'PL1' || t1.place_id != null || t1.notes !== 'n') out.push('a task with place_id alone after the job: ' + JSON.stringify(t1));
  if (t2.place !== 'PL2' || t2.place_id != null) out.push('a task whose place said the same after the job: ' + JSON.stringify(t2));
  if (t3.place !== 'home' || t3.place_id !== 'PL3') out.push('a task whose place says another was changed: ' + JSON.stringify(t3));
  if (!bk.tabs.backup_core_place_14dec || bk.tabs.backup_core_place_14dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofCorePlace_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'); ['js/learn.js', 'backend/booking-places.gs'].forEach(f => { if (/\.placeId\b/.test(fs.readFileSync(path.join(R, f), 'utf8'))) out.push(f + ' reads placeId again'); }); }
  return out;
}
module.exports = { fail: 'a task keeps its place_id after core-place-14dec', pass: 'a task\'s place_id written as its place on a book(), a person row and other details unchanged, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing changed', pure: 'd => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('core-place: ' + x));
  console.log('core-place: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
