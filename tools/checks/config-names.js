/* @family. — tools/checks/config-names.js ONE-LETTER SETTINGS NAMED, PROVEN ON A BOOK() FIRST (7 Dec): backend/access-job-configNames7Dec.gs
   through migrate_ on an in-memory Ledger whose config holds M, s, h and P (and P's new name already seeded at its default, as a deploy's
   seed would): after it no old key is left, each new key holds the old value exactly (P's, not the seed's), the other rows are as they were;
   the price reads the same (the site's businessShare_ and cv read the new name, else the old); backup first; a re-run "nothing to do". because: should.safe */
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
  const row = (k, v, n) => [k, 'setting', '', '', '', '', JSON.stringify({ key: k, value: v, what_it_does: n })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, row('M', '31', 'm'), row('s', '0.15', 'x'), row('travel_fee', '5', 'y'), row('h', '1.5', 'z'), row('P', '0.4', 'p'),
    row('business_seat_share', '0.5', 'seeded')]);
  mk('items', [require('../lib/backend-vm.js').HEAD.items]); mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.names) $('CONFIG_NAMES_.P = "P";');
  const run = () => $('return migrate_(Object.assign({ id: "config-names-7dec", backup: "backup_config_names_7dec" }, configNamesJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const c = JSON.parse($('clearCache(); return JSON.stringify(config());'));
  const want = { open_rate_per_hour: '31', extra_subject_share: '0.15', hours_per_session: '1.5', business_seat_share: '0.4', travel_fee: '5' };
  Object.keys(want).forEach(k => { if (String(c[k]) !== want[k]) out.push(k + ' reads ' + c[k] + ', not ' + want[k]); });
  ['M', 's', 'h', 'P'].forEach(k => { if (k in c) out.push('the old key ' + k + ' is still there'); });
  const share = $('globalThis.DATA = { constants: { vars: ' + JSON.stringify(c) + ' } }; return String(businessShare_());');
  if (share !== '0.4') out.push('the site reads the business share as ' + share);
  const old = $('globalThis.DATA = { constants: { vars: { P: "0.3", business_seat_share: "0.5" } } }; return String(businessShare_());');
  if (old !== '0.3') out.push('before the job, with the new name seeded at its default, the site reads the share as ' + old + ', not P');
  if (!bk.tabs.backup_config_names_7dec || bk.tabs.backup_config_names_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofConfigNames_();') !== '') out.push('the proof does not hold: ' + $('return proofConfigNames_();'));
  return out;
}
module.exports = { fail: 'the one-letter settings are not named, or a value moved', pass: 'M, s, h, P named for what they do on a book(), values kept, backup first, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'P not renamed', names: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('config-names: ' + x)); console.log('config-names: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
