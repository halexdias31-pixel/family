/* @family. — tools/checks/owner-words.js THE OWNER'S WORD, PROVEN ON book() OF THE LIVE SHAPE (owner, 6 Dec: "keeper" becomes "owner"; a Ledger
   change only as a backed-up job; the first version failed live with "no owner found" because this check had stood in its own isOwner_): the
   owner is found as the Ledger finds him, his role cell "keeper", his address the config tab's owner_email; another admin's cell "teacher,
   keeper". Before the job he is the owner with the admin rank and the site's day parts are the owner setting's; the job (backend/access-job-ownerWords6Dec.gs) runs through migrate_ (a backup tab first), its proof holds, a re-run has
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
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'POWN', email: 'own@example.test', role: 'keeper', todo: JSON.stringify({ v: 1, cycle: 'keeper', lists }) })],
    ['B', 'person', '', '', '', '', JSON.stringify({ id: 'B', first_name: 'Other', person_id: 'PADM', email: 'adm@example.test', role: 'teacher, keeper' })],
    ['C', 'person', '', '', '', '', JSON.stringify({ id: 'C', first_name: 'Kid', person_id: 'PKID', role: 'child' })]]);
  mk('config', [['key', 'value'], ['owner_email', 'own@example.test']]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  { const _f = require('../lib/docket-rows.js').on($); if (_f) return [_f]; } /* ONE STORE (9 Dec): the Docket is rows; each planted cell becomes its person's rows first */
  if (plant && plant.code) $(plant.code);
  const cell = () => JSON.parse($('clearCache(); return read(TAB.people).rows.find(r => isOwner_(r)).todo;'));
  const parts = () => $('const c = JSON.parse(read(TAB.people).rows.find(r => isOwner_(r)).todo); tickCycleSet_(c); return TICK_CYCLE.join(" ");');
  const who = () => $('clearCache(); const rs = read(TAB.people).rows; return JSON.stringify({ owner: (rs.find(r => isOwner_(r)) || {}).person_id || "", ranks: rs.map(r => r.person_id + ":" + rankOf(r)).join(" "), roles: rs.map(r => r.role || "").join("|") });');
  const before = JSON.parse(who());
  if (before.owner !== 'POWN') out.push('before the job the owner is not found as the Ledger finds him: ' + JSON.stringify(before));
  const was = parts();
  if (was !== $('return SHARED_SETTINGS.ownerDay.bounds.join(" ");')) out.push('before the job the old id did not read as the owner setting: ' + was);
  if ($('return proofOwnerWords_();') === '') out.push('the proof holds before the job ran');
  const run = () => $('return migrate_(Object.assign({ id: "owner-words-6dec", backup: "backup_owner_words_6dec" }, ownerWordsJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') out.push('the job: ' + said);
  if (!bk.tabs.backup_owner_words_6dec || bk.tabs.backup_owner_words_6dec.v.length < 2) out.push('no backup written first');
  const c = cell();
  if (c.cycle !== 'owner') out.push('the cycle is ' + JSON.stringify(c.cycle) + ', not "owner"');
  const srt = v => (Array.isArray(v) ? v.map(srt) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = srt(v[k]), o), {}) : v); /* key order aside: the Docket is rows */
  if (JSON.stringify(srt(c.lists)) !== JSON.stringify(srt(lists))) out.push('the job changed the lists: ' + JSON.stringify(c.lists));
  if ($('return proofOwnerWords_();') !== '') out.push('the proof does not hold after: ' + $('return proofOwnerWords_();'));
  if (run() !== 'nothing to do') out.push('a re-run had something to do');
  if (parts() !== was) out.push('the day parts moved: ' + was + ' then ' + parts());
  const after = JSON.parse(who());
  if (after.owner !== 'POWN' || after.ranks !== before.ranks) out.push('the job changed who is the owner or a rank: ' + JSON.stringify(before) + ' then ' + JSON.stringify(after));
  if (after.roles !== 'owner|teacher, owner|child') out.push('the role cells are ' + JSON.stringify(after.roles));
  if ($('return proofOwnerDay_();') !== '') out.push('the keeper-day-3dec proof broke: ' + $('return proofOwnerDay_();'));
  return out;
}
module.exports = {
  fail: 'the owner\'s word job is not safe', pass: 'on a book() of the live shape the owner is found before and after; role cells and his cycle id rewritten, backup first, proof holds, a re-run a no-op, the day parts the same',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the old role word unread (live, 6 Dec)', code: 'ROLE_FACT_WAS_.keeper = "";' }, { what: 'no backup', code: 'const __m = migrate_; migrate_ = j => __m(Object.assign({}, j, { backup: "" }));' }, { what: 'the lists dropped', code: 'const __m2 = migrate_; migrate_ = j => __m2(Object.assign({}, j, { to: r => { const o = j.to(r); if (o.todo) o.todo = JSON.stringify(Object.assign(JSON.parse(o.todo), { lists: [] })); return o; } }));' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('owner-words: ' + x)); console.log('owner-words: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
