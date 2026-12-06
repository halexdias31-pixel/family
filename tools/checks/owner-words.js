/* @family. — tools/checks/owner-words.js THE OWNER'S WORD, PROVEN ON book() (owner, 6 Dec: "keeper" becomes "owner"; a Ledger change only as a
   backed-up job): a made-up copy of the owner's row whose todo cell's cycle is the old id 'keeper'; before the job, the site's day parts are
   the owner setting's; the job (backend/access-job-ownerWords6Dec.gs) runs through migrate_ (a backup tab first), its proof holds, a re-run has
   nothing to do, the cell's lists are untouched and the day parts read the same after. because: should.safe+persons */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), out = [];
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const lists = [{ name: 'Docket', items: [{ title: 'Read', every: 1 }, { title: 'Book dentist' }] }];
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify({ v: 1, cycle: 'keeper', lists }) })]]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.code) $(plant.code);
  const cell = () => JSON.parse($('clearCache(); return read(TAB.people).rows.find(r => isOwner_(r)).todo;'));
  const parts = () => $('const c = JSON.parse(read(TAB.people).rows.find(r => isOwner_(r)).todo); tickCycleSet_(c); return TICK_CYCLE.join(" ");');
  const was = parts();
  if (was !== $('return SHARED_SETTINGS.ownerDay.bounds.join(" ");')) out.push('before the job the old id did not read as the owner setting: ' + was);
  if ($('return proofOwnerWords_();') === '') out.push('the proof holds before the job ran');
  const run = () => $('return migrate_(Object.assign({ id: "owner-words-6dec", backup: "backup_owner_words_6dec" }, ownerWordsJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') out.push('the job: ' + said);
  if (!bk.tabs.backup_owner_words_6dec || bk.tabs.backup_owner_words_6dec.v.length < 2) out.push('no backup written first');
  const c = cell();
  if (c.cycle !== 'owner') out.push('the cycle is ' + JSON.stringify(c.cycle) + ', not "owner"');
  if (JSON.stringify(c.lists) !== JSON.stringify(lists)) out.push('the job changed the lists: ' + JSON.stringify(c.lists));
  if ($('return proofOwnerWords_();') !== '') out.push('the proof does not hold after: ' + $('return proofOwnerWords_();'));
  if (run() !== 'nothing to do') out.push('a re-run had something to do');
  if (parts() !== was) out.push('the day parts moved: ' + was + ' then ' + parts());
  if ($('return proofOwnerDay_();') !== '') out.push('the keeper-day-3dec proof broke: ' + $('return proofOwnerDay_();'));
  return out;
}
module.exports = {
  fail: 'the owner\'s word job is not safe', pass: 'the owner\'s cycle id rewritten on book(): backup first, proof holds, a re-run a no-op, the day parts the same',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no backup', code: 'const __m = migrate_; migrate_ = j => __m(Object.assign({}, j, { backup: "" }));' }, { what: 'the lists dropped', code: 'const __t = ownerTodoJob_; ownerTodoJob_ = (edit, tidy) => __t(got => { const o = edit(got); return o ? Object.assign(o, { lists: [] }) : o; }, tidy);' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('owner-words: ' + x)); console.log('owner-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
