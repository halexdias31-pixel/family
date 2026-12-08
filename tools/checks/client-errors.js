/* @family. — tools/checks/client-errors.js OLD CLIENT ERRORS INTO THE EVENTS LOG, PROVEN ON A BOOK() (7 Dec): backend/access-job-clientErrors7Dec.gs
   through migrate_ on an in-memory Ledger whose things hold two client_error rows beside a person: each is in events_log once (kind
   client_error, at its last time, what and where kept, its count in data), both are cut, the person is as it was, backup first, a re-run
   "nothing to do", the proof holds. Planted: rows cut with no event written. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const err = (id, m, w, last) => [id, 'client_error', '', '', '', '', JSON.stringify({ error_id: id, first_at: last - 5000, last_at: last, count: 3, devices: 2, message: m, where: w, version: 'v9', screen: 'home' })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'P1' })],
    err('E1', 'load: x is undefined', 'learn.js:12', 1764000000000), err('E2', 'tap failed', 'view.js:40', 1764100000000)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  if (plant && plant.code) $(plant.code);
  if ($('return String(read(TAB.client_errors).rows.length);') !== '2') return ['the book\'s client errors do not read (setup): ' + $('return String(read(TAB.client_errors).rows.length);')];
  const run = () => $('return migrate_(Object.assign({ id: "client-errors-7dec", backup: "backup_client_errors_7dec" }, clientErrorsJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const ev = bk.tabs.events_log.v.slice(1).filter(r => r[2] === 'client_error');
  if (ev.length !== 2) out.push(ev.length + ' client_error events, not 2');
  const e1 = ev.find(r => r[3] === 'load: x is undefined');
  if (!e1 || e1[4] !== 'learn.js:12' || JSON.parse(e1[5]).count !== 3 || new Date(e1[0]).getTime() !== 1764000000000) out.push('the first error\'s event: ' + JSON.stringify(e1));
  if (bk.tabs.things.v.slice(1).some(r => r[1] === 'client_error')) out.push('client_error rows left in things');
  if (bk.tabs.things.v.slice(1).filter(r => r[1] === 'person').length !== 1) out.push('the person row changed');
  if (!bk.tabs.backup_client_errors_7dec || bk.tabs.backup_client_errors_7dec.v.length < 3) out.push('no backup of each row');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofClientErrors_();') !== '') out.push('the proof does not hold');
  return out;
}
module.exports = { fail: 'old client errors are not in the events log', pass: 'each old client error written to the events log at its time, then cut, backup first, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'cut with no event', code: 'clientErrorEvent_ = function () { return {}; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('client-errors: ' + x)); console.log('client-errors: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
