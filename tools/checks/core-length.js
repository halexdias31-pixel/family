/* @family. — tools/checks/core-length.js A TASK'S LENGTH UNDER ITS ONE NAME, PROVEN ON A BOOK() FIRST (owner, 11 Dec: length is a core detail):
   backend/access-job-coreLength14Dec.gs run through migrate_ on an in-memory Ledger: a task holding only `minutes` gets them as `length`, and
   `minutes` goes; one holding both keeps its length; a person row and every other value unchanged; backup first; a re-run "nothing to do";
   the proof holds. And nothing writes `minutes` again (the booking inbox writes `length`). Planted: nothing moved. because: should.safe */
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
  const person = ['PA', 'person', '"Made"', 'own', JSON.stringify(['PA']), '', JSON.stringify({ made_by: 'PB', person_id: 'PA', minutes: 5 })];
  const task = ['T-1', 'task', '"Made-up task"', 'again', JSON.stringify([['PA']]), '', JSON.stringify({ minutes: 45, notes: 'n' })];
  const both = ['T-2', 'task', '"Both"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ minutes: 30, length: 60 })];
  const kept = ['T-3', 'task', '"Already"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ length: 20 })];
  mk('things', [V().HEAD.things, person, task, both, kept]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.pure) $('coreLengthPure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "core-length-14dec", backup: "backup_core_length_14dec" }, coreLengthJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const row = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const J = v => { try { return JSON.parse(v); } catch (e) { return null; } };
  if (JSON.stringify(row('PA')) !== JSON.stringify(person)) out.push('a person row changed: ' + JSON.stringify(row('PA')));
  const d = id => $('clearCache(); const T = storeTaskShape_("task"); const r = migrateTasksImg_().rows.find(x => x.id === ' + JSON.stringify(id) + '); return r ? JSON.stringify(taskDetails_(T, r)) : "";');
  const t1 = J(d('T-1')) || {}, t2 = J(d('T-2')) || {}, t3 = J(d('T-3')) || {};
  if (String(t1.length) !== '45' || t1.minutes != null || t1.notes !== 'n') out.push('a task with minutes alone after the job: ' + JSON.stringify(t1));
  if (String(t2.length) !== '60' || t2.minutes != null) out.push('a task with both after the job: ' + JSON.stringify(t2));
  if (String(t3.length) !== '20') out.push('a task already with its length changed: ' + JSON.stringify(t3));
  if (!bk.tabs.backup_core_length_14dec || bk.tabs.backup_core_length_14dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofCoreLength_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  if (/\b\w+\.minutes\s*=/.test(require('fs').readFileSync(require('path').join(__dirname, '../../backend/access-job-bookingInbox.gs'), 'utf8'))) out.push('the booking inbox writes minutes again');
  return out;
}
module.exports = { fail: 'a task keeps its old minutes after core-length-14dec', pass: 'a task\'s minutes written as its length on a book(), a person row and other details unchanged, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing changed', pure: 'd => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('core-length: ' + x));
  console.log('core-length: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
