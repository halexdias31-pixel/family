/* @family. — tools/checks/papers-short.js SIX 1MA1 PAPERS READ SHORT, RETIRED, PROVEN ON A BOOK() FIRST (7 Dec): backend/access-job-papersShort7Dec.gs
   through migrate_ on an in-memory Ledger: backup first, exactly the 20 ids set inactive (kept, not deleted), every other library row as it
   was, a re-run "nothing to do", and the proof holds after. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const IDS = ['D-P-1MA1-2411-3H', 'Q-1MA1-2411-3H-1a', 'Q-1MA1-2405-1H-1b'];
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
  const others = ['Q-1MA1-2411-3H-2', 'D-P-1MA1-2306-1H'];
  mk(tab, [require('../lib/made-up.js').SATS_HEAD].concat(IDS.concat(others).map(row)));
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.to) $('papersShortTo_ = ' + plant.to + ';');
  const before = JSON.stringify(bk.tabs[tab].v.filter(r => others.includes(String(r[0]).slice(1))));
  const run = () => $('return migrate_(Object.assign({ id: "papers-short-7dec", backup: "backup_papers_short_7dec" }, papersShortJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const active = id => { const r = JSON.parse($('return JSON.stringify(papersShortRead_().rows.map(r => [r.id, r._c.active]));')); return (r.find(x => x[0] === id) || [])[1]; };
  IDS.forEach(id => { if (active(id) !== 'False') out.push(id + ' is not inactive (' + active(id) + ')'); });
  if (bk.tabs[tab].v.length !== 1 + IDS.length + others.length) out.push('a library row was deleted');
  if (JSON.stringify(bk.tabs[tab].v.filter(r => others.includes(String(r[0]).slice(1)))) !== before) out.push('another library row changed');
  if (!bk.tabs.backup_papers_short_7dec || bk.tabs.backup_papers_short_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofPapersShort_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), fail: 'the six short 1MA1 papers must be set inactive, backup first, nothing else touched',
  pass: 'the six short 1MA1 papers set inactive on a book(), backup first, re-run nothing to do', breaks: [{ what: 'nothing set inactive', to: '() => ({})' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('papers-short: ' + x)); console.log('papers-short: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
