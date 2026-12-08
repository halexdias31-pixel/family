/* @family. — tools/checks/one-home.js ONE HOME PER SETTING, PROVEN ON A BOOK() FIRST (refactor round 1 b, 6 Dec): backend/access-job-oneHome6Dec.gs
   run through migrate_ on an in-memory Ledger: the holiday_starts and exam_*_start config rows go, every other row stays as it was (prices'
   rows included); config() reads the same for every kept key; backup first; a re-run "nothing to do"; the seed never writes them again. because: should.safe */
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
  /* the config tab is stored as `setting` things rows (kinds.json stored.setting) */
  const row = (k, v, n) => [k, 'setting', '', '', '', '', JSON.stringify({ key: k, value: v, what_it_does: n })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, row('s', '0.15', 'x'), row('holiday_starts', '10-20 October half-term', 'old'),
    row('travel_fee', '5', 'y'), row('exam_gcse_start', '05-07', 'old'), row('h', '2', 'z'), row('P', '0.5', 'p')]);
  mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.gone) $('oneHomeGone_ = ' + plant.gone + ';');
  const kept = () => $('clearCache(); const c = config(); return JSON.stringify(["s", "travel_fee", "h", "P"].map(k => [k, c[k]]));');
  const before = kept();
  const run = () => $('return migrate_(Object.assign({ id: "one-home-6dec", backup: "backup_one_home_6dec" }, oneHomeJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const keys = bk.tabs.things.v.slice(1).map(r => r[0]).join(' ');
  if (keys !== 's travel_fee h P') out.push('config after the job: ' + keys);
  if (kept() !== before) out.push('a kept setting read differently: ' + before + ' -> ' + kept());
  if (!bk.tabs.backup_one_home_6dec || bk.tabs.backup_one_home_6dec.v.length !== 3) out.push('the backup does not hold the two rows removed');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOneHome_();') !== '') out.push('the proof does not hold after the job');
  if ($('return CONFIG_DEFAULTS.filter(d => oneHomeGone_(d[0])).length;') !== 0) out.push('the seed would write a removed row again');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'every config row removed', gone: '() => true' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('one-home: ' + x));
  console.log('one-home: ' + (f.length ? 'FAIL' : 'the calendar overrides go; every kept setting reads the same; backup first; re-run a no-op'));
  process.exit(f.length ? 1 : 0);
}
