/* @family. — tools/checks/store-locked.js EVERY STORE WRITE IS UNDER THE WRITE LOCK (29 Dec; core.gs storeUnlocked_/storeLocked_): on a book()
   with a counted script lock, every write that reaches the tasks tab (a cell put, a row appended, rows cut, a task's details saved through them) happens
   while a hold is open, whether its caller took one or not; a write already inside a hold takes no second one; a write to another tab is left
   as it was. Planted: the door's guard gone. because: should.safe */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), out = [], seen = [];
  let locks = 0;
  const lock = { tryLock: () => true, waitLock: () => {}, releaseLock: () => {}, hasLock: () => true };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss }, LockService: { getScriptLock: () => (locks++, lock) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, setProperties() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const tasks = $('return TAB.tasks;');
  const mk = (n, rows) => { const s = bk.sheet(n, rows); s.getName = () => n; bk.tabs[n] = s;
    const gr = s.getRange.bind(s); s.getRange = (...a) => { const g = gr(...a); ['setValues', 'setValue'].forEach(f => { const w = g[f]; g[f] = (...x) => { seen.push([n, $('return WRITE_LOCK_DEPTH_;')]); return w(...x); }; }); return g; };
    ['appendRow', 'deleteRows'].forEach(f => { const w = s[f]; s[f] = (...x) => { seen.push([n, $('return WRITE_LOCK_DEPTH_;')]); return w(...x); }; }); return s; };
  const EX = V.HEAD.tasks.indexOf('extras') + 1, row = (id, ex) => V.HEAD.tasks.map(h => (h === 'id' ? id : h === 'kind' ? 'note' : h === 'extras' ? ex : '')); mk(tasks, [V.HEAD.tasks, row('a', '{}'), row('b', '{}')]); mk('other_tab', [['x'], ['1']]);
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const sh = n => '(SpreadsheetApp.openById("BOOK").getSheetByName(' + JSON.stringify(n) + '))';
  const tries = { 'a cell put': 'tabPut_(' + sh(tasks) + ', 2, ' + EX + ', [["{}"]]);', 'a row appended': 'tabAppend_(' + sh(tasks) + ', [' + JSON.stringify(row('c', '{}')) + ']);', 'rows cut': 'tabCut_(' + sh(tasks) + ', [3]);' };
  Object.keys(tries).forEach(w => { seen.length = 0; $('clearCache(); ' + tries[w]);
    const bad = seen.filter(x => x[0] === tasks && !(x[1] > 0)); if (!seen.length) out.push(w + ': nothing was written'); else if (bad.length) out.push(w + ' to the store was made outside the write lock'); });
  seen.length = 0; locks = 0; $('clearCache(); withWriteLock_(() => { tabPut_(' + sh(tasks) + ', 2, ' + EX + ', [["{}"]]); }, { block: true });');
  if (locks !== 1) out.push('a store write inside a hold took ' + (locks - 1) + ' more hold(s) (none)');
  seen.length = 0; $('clearCache(); tabPut_(' + sh('other_tab') + ', 2, 1, [["2"]]);');
  if (seen.some(x => x[0] === 'other_tab' && x[1] > 0)) out.push('a write to another tab took the lock (only the store\'s do)');
  return out;
}
module.exports = { fail: 'a write reaches the store tab outside the write lock', pass: 'every store write is made under the write lock, one hold, other tabs as they were',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: "the door's guard gone", code: 'storeUnlocked_ = () => false;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('store-locked: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('store-locked: a planted break was not caught: ' + b.what));
  console.log('store-locked: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
