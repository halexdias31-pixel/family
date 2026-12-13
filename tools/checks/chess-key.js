/* @family. — tools/checks/chess-key.js CHESS KEYED AS EVERY TASK, PROVEN ON A BOOK() FIRST (docs/schema-plan.md step 5): backend/access-job-
   chessKey13Dec.gs through migrate_ on an in-memory Ledger: a child's chess records under chess:chess (the key alone and with an occurrence)
   move to task:chess; another record (chess:chessboard, a question) is left; backup first; a re-run "nothing to do"; the proof holds.
   Planted: nothing moved. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 13, 20, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [V().HEAD.things]); mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]); mk('submissions', [V().HEAD.submissions]);
  let n = 0; const rec = (pid, k) => $('return JSON.stringify(submissionsAppend_("' + pid + '", [{ id: "schk' + (++n) + 'abcdefgh", key: ' + JSON.stringify(k) + ', answer: "e4", verdict: "said", at: Date.UTC(2026, 11, 13, 9, 0), label: "x" }], Date.UTC(2026, 11, 13, 9, 0)));');
  rec('PKID', 'chess:chess'); rec('PKID', 'chess:chess@once'); rec('PKID', 'chess:chessboard'); rec('POTHER', 'habit:task:walk@n0');
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "chess-key-13dec", backup: "backup_chess_key_13dec" }, chessKeyJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const keys = JSON.parse($('clearCache(); return JSON.stringify(readCols_(TAB.submissions, ["person_id", "key"]).rows.map(r => S(r.person_id) + " " + S(r.key)).sort());') || '[]');
  const want = ['PKID chess:chessboard', 'PKID task:chess', 'PKID task:chess@once', 'POTHER habit:task:walk@n0'];
  if (JSON.stringify(keys) !== JSON.stringify(want)) out.push('the records after the job: ' + JSON.stringify(keys));
  if (!bk.tabs.backup_chess_key_13dec || bk.tabs.backup_chess_key_13dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('return proofChessKey_();'); if (pr !== '') out.push('the proof does not hold: ' + pr); }
  return out;
}
module.exports = { fail: 'a chess record is left under its old key by chess-key-13dec', pass: 'chess records moved from chess:chess to task:chess on a book(), others unchanged, backup first, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'nothing moved', code: 'chessKeyPure_ = k => null;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('chess-key: ' + x)); console.log('chess-key: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
