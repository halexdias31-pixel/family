/* @family. — tools/checks/person-list.js A TASK'S PEOPLE A REAL LIST, PROVEN ON A BOOK() FIRST (13 Dec, after lists-real-13dec):
   backend/access-job-personList13Dec.gs run through migrate_ on an in-memory Ledger: a task's person_id held in its `set` as a comma string
   becomes the array of its ids in the same cell; a person row, a task already holding an array, and every other value unchanged; backup
   first; a re-run "nothing to do"; the proof holds. because: should.safe */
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
  const person = ['PA', 'person', '"Made"', 'own', JSON.stringify(['PA']), '', JSON.stringify({ made_by: 'PB', person_id: 'PA' })];
  const task = ['T-1', 'task', '"Made-up task"', 'again', JSON.stringify(['PA, PB']), '', JSON.stringify({ notes: 'a, b' })];
  const kept = ['T-2', 'task', '"Already"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ tags: ['one, two'] })];
  mk('things', [V().HEAD.things, person, task, kept]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.pure) $('personListPure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "person-list-13dec", backup: "backup_person_list_13dec" }, personListJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const row = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const J = v => { try { return JSON.parse(v); } catch (e) { return null; } };
  if (JSON.stringify(row('PA')) !== JSON.stringify(person)) out.push('a person row changed: ' + JSON.stringify(row('PA')));
  if (row('T-1')[4] !== JSON.stringify([['PA', 'PB']])) out.push('the task\'s person_id after the job: ' + row('T-1')[4]);
  const f = J(row('T-1')[6]) || {};
  if (f.notes !== 'a, b') out.push('a detail that is no list changed: ' + JSON.stringify(f.notes));
  if (JSON.stringify(row('T-2')) !== JSON.stringify(kept)) out.push('a row already holding lists changed: ' + JSON.stringify(row('T-2')));
  if (!bk.tabs.backup_person_list_13dec || bk.tabs.backup_person_list_13dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofPersonList_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  return out;
}
module.exports = { fail: 'a task\'s person_id is left a comma string by person-list-13dec', pass: 'a task\'s person_id made an array on a book(), a person row and other details unchanged, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing changed', pure: 'd => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('person-list: ' + x));
  console.log('person-list: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
