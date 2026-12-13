/* @family. — tools/checks/lists-real.js EVERY LIST DETAIL A REAL LIST, PROVEN ON A BOOK() FIRST (owner, 13 Dec: Science › KS2 offered "KS1,
   Animals, including humans"): backend/access-job-listsReal13Dec.gs run through migrate_ on an in-memory Ledger: a person's shared_with in
   its `set` and a task's tags and people in its `fields`, held as comma strings, become arrays in the same cells; a row already holding
   arrays, and every other value, unchanged; backup first; a re-run "nothing to do"; the proof holds. because: should.safe */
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
  const person = ['PA', 'person', '"Made"', 'own', JSON.stringify(['PA', 'PB, PC']), '', JSON.stringify({ made_by: 'PB' })];
  const task = ['T-1', 'task', '"Made-up task"', 'again', JSON.stringify(['PA']), '', JSON.stringify({ tags: 'Animals, including humans', people: 'PA,PB', notes: 'a, b' })];
  const kept = ['T-2', 'task', '"Already"', 'again', JSON.stringify(['PA']), '', JSON.stringify({ tags: ['one, two'], shared_with: ['PB'] })];
  mk('things', [V().HEAD.things, person, task, kept]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.pure) $('listsRealPure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "lists-real-13dec", backup: "backup_lists_real_13dec" }, listsRealJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const row = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const J = v => { try { return JSON.parse(v); } catch (e) { return null; } };
  if (JSON.stringify(J(row('PA')[4])) !== JSON.stringify(['PA', ['PB', 'PC']])) out.push('the person\'s shared_with after the job: ' + row('PA')[4]);
  const f = J(row('T-1')[6]) || {};
  if (JSON.stringify(f.people) !== JSON.stringify(['PA', 'PB'])) out.push('the task\'s people after the job: ' + JSON.stringify(f.people));
  if (!Array.isArray(f.tags)) out.push('the task\'s tags are still no list: ' + JSON.stringify(f.tags));
  if (f.notes !== 'a, b') out.push('a detail that is no list changed: ' + JSON.stringify(f.notes));
  if (JSON.stringify(row('T-2')) !== JSON.stringify(kept)) out.push('a row already holding lists changed: ' + JSON.stringify(row('T-2')));
  if (!bk.tabs.backup_lists_real_13dec || bk.tabs.backup_lists_real_13dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofListsReal_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  return out;
}
module.exports = { fail: 'a list detail is left a comma string by lists-real-13dec', pass: 'shared_with, people and tags made arrays on a book() (set and fields cells), others unchanged, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing changed', pure: 'd => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('lists-real: ' + x));
  console.log('lists-real: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
