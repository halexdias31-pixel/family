/* @family. — tools/checks/broken-sats.js TWO BROKEN STA PAPERS DELETED, PROVEN ON A BOOK() FIRST (8 Dec): backend/access-job-brokenSats8Dec.gs
   through migrate_ on an in-memory Ledger: backup first (each row whole), exactly the two papers' cards and question rows deleted, every other
   library row as it was (a near id, KS2 2005 P2 and Q-STA-KS2-2005-P10-1, kept), a re-run "nothing to do", and the proof holds after. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const IDS = ['D-P-STA-KS2-2005-P1', 'Q-STA-KS2-2005-P1-1', 'Q-STA-KS2-2005-P1-2', 'D-P-STA-KS1-2016-P2', 'Q-STA-KS1-2016-P2-1'];
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  /* a new tab (the backup) coerces as Sheets does: "True" is a tick, "12" a number (7 Dec: the live backup never read back so) */
  const coerce = x => (typeof x === 'string' && require('../lib/site-re.js')('js/shared-levels.js', 'BOOL_WORD_RE').test(x) ? /^true$/i.test(x) : typeof x === 'string' && require('../lib/site-re.js')('js/shared-levels.js', 'NUMBER_TEXT_RE').test(x) ? Number(x) : x);
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); const s = bk.tabs[n], g = s.getRange;
    s.getRange = (r, c, nr, nc) => { const x = g(r, c, nr, nc), sv = x.setValues; x.setValues = rows => sv(rows.map(row => row.map(coerce))); x.setNumberFormat = () => x; return x; }; return s; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const tab = $('return LIB_FILES.questions.tab;');
  const row = id => JSON.parse($('const c = { row_id: ' + JSON.stringify(id) + ', paper_id: "P-x", active: "True" }, j = JSON.stringify({ html: "<p>w</p>", card: JSON.stringify(c) }); return JSON.stringify(libRowOut_({ id: ' + JSON.stringify(id) + ', json: j, sum: libSum_(j) }));'));
  const others = ['D-P-STA-KS2-2005-P2', 'Q-STA-KS2-2005-P2-1', 'Q-STA-KS2-2005-P10-1', 'Q-1MA1-2411-3H-2'];
  mk(tab, [require('../lib/made-up.js').SATS_HEAD].concat(IDS.concat(others).map(row)));
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.from) $('brokenSat_ = ' + plant.from + ';');
  const kept = () => JSON.stringify(bk.tabs[tab].v.filter(r => others.includes(String(r[0]).replace(/^'/, ''))));
  const before = kept();
  const run = () => $('return migrate_(Object.assign({ id: "broken-sats-8dec", backup: "backup_broken_sats_8dec" }, brokenSatsJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const ids = bk.tabs[tab].v.slice(1).map(r => String(r[0]).replace(/^'/, ''));
  IDS.forEach(id => { if (ids.includes(id)) out.push(id + ' is still held'); });
  if (ids.length !== others.length) out.push('the library holds ' + ids.length + ' rows, not ' + others.length);
  if (kept() !== before) out.push('another library row changed');
  const bkp = bk.tabs.backup_broken_sats_8dec;
  if (!bkp || bkp.v.length !== 1 + IDS.length) out.push('the backup does not hold each deleted row');
  else if (!bkp.v.slice(1).every(r => String(r[3]).includes('<p>w</p>'))) out.push('a backup line is not the whole row');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofBrokenSats_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), fail: 'the two broken STA papers must be deleted, backup first, nothing else touched',
  pass: 'the two broken STA papers deleted on a book(), backup first, re-run nothing to do', breaks: [{ what: 'a near id deleted too', from: "id => /STA-KS2-2005-P1|STA-KS1-2016-P2/.test(id)" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('broken-sats: ' + x)); console.log('broken-sats: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
