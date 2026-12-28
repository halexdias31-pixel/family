/* @family. — tools/checks/payload-writes.js EVERY WRITE TO A TAB A PAYLOAD READS BUMPS THE PAYLOAD COUNTER (owner, 28 Dec: rebuild only for a
   change a payload reads; the kept payload's key is that counter alone, core.gs payloadGenRead_). Two halves:
   1. no backend file writes cells but through core.gs tabPut_, tabAppend_ or tabCut_ (which bump it), except the files here that write only
      tabs or books no payload reads, each with its reason;
   2. on the backend in its vm: a row written to the tasks tab under the write lock moves the counter; one to the log, or under keepPayload,
      does not; one outside the lock moves it at once.
   Planted: a raw setValues on the tasks tab (backend/store-tasks.gs); tabPut_ no longer saying its write. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const RAW = /\.(setValues|setValue|appendRow|deleteRows?|clearContent|setFormula)\(/;
const FREE = { /* file: why its own raw writes touch nothing a payload reads */
  'core.gs': 'the three write helpers themselves, and a new tab\'s header row',
  'library.gs': 'the library tabs (lib_*)', 'library-drive.gs': 'the library tabs (lib_*)', 'question-books.gs': 'the questions books',
  'library-figs.gs': 'the Figures book', 'ledger-move.gs': 'the new book of a Ledger move, never the live one',
  'access-job-docketInbox.gs': 'the docket inbox\'s result marks and its backup tab', 'access-job-bookingInbox.gs': 'the booking inbox\'s result marks and its backup tab',
  '00-gen-settings.gs': 'generated settings, no code that writes' };
function statics(plant) {
  const dir = path.join(ROOT, 'backend'), out = [];
  fs.readdirSync(dir).filter(f => f.endsWith('.gs')).forEach(f => { let t = fs.readFileSync(path.join(dir, f), 'utf8');
    if (plant === 'raw' && f === 'store-tasks.gs') t += "\nfunction plantedRaw_(sh) { sh.getRange(2, 1, 1, 1).setValues([['x']]); }\n";
    if (FREE[f]) return; t.split('\n').forEach((l, i) => { if (RAW.test(l) && !['/*', '*', '//'].some(c => l.trim().startsWith(c))) out.push('backend/' + f + ':' + (i + 1) + ' writes cells itself, not through tabPut_/tabAppend_/tabCut_ (the payload counter would not move)'); }); });
  return out;
}
function behaves(plant) {
  const props = {}, P = { getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); return P; }, setProperties: o => { Object.assign(props, o); return P; },
    getProperties: () => Object.assign({}, props), deleteProperty: k => { delete props[k]; return P; }, getKeys: () => Object.keys(props) };
  const C = { get: () => null, getAll: () => ({}), put: () => {}, putAll: () => {}, remove: () => {} };
  const google = { PropertiesService: { getScriptProperties: () => P, getUserProperties: () => P }, CacheService: { getScriptCache: () => C, getUserCache: () => C },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }) } };
  const B = require('../lib/backend-vm.js').load({ at: true, google, console: { log() {}, error() {}, warn() {} } });
  if (plant === 'quiet') B.$('tabPut_ = function (sh, r, c, rows) { sh.getRange(r, c, rows.length, rows[0].length).setValues(rows); };');
  const sheet = n => ({ getName: () => n, getLastRow: () => 1, getRange: () => ({ setValues: () => {}, setNumberFormat() { return this; } }), appendRow: () => {}, deleteRows: () => {} });
  B.$('this.__sheet = ' + sheet.toString() + ';');
  const gen = () => B.$('scriptProps_().getProperty("PAYLOAD_GEN") || "0"'), out = [];
  const step = (what, code, moves) => { const g0 = gen(); try { B.$(code); } catch (e) { out.push(what + ' threw: ' + e.message); return; } const g1 = gen();
    if (moves && g1 === g0) out.push(what + ': the payload counter did not move (a kept payload would be served stale)');
    if (!moves && g1 !== g0) out.push(what + ': the payload counter moved (every kept payload thrown away for nothing)'); };
  step('a task row written under the lock', 'requestFresh_(); withWriteLock_(() => tabPut_(__sheet(TAB.tasks || "tasks"), 2, 1, [["x"]]));', true);
  step('a log row written under the lock', 'requestFresh_(); withWriteLock_(() => tabAppend_(__sheet(TAB.events_log), [["x"]]));', false);
  step('a task row written under keepPayload', 'requestFresh_(); withWriteLock_(() => tabPut_(__sheet(TAB.tasks || "tasks"), 2, 1, [["x"]]), { keepPayload: true });', false);
  step('a task row written outside the lock', 'requestFresh_(); tabCut_(__sheet(TAB.tasks || "tasks"), [2]);', true);
  return out;
}
function faults(plant) { return statics(plant).concat(behaves(plant)); }
module.exports = { run: (t, tr, b) => faults(b && b.plant), fail: 'a write to a tab a payload reads leaves the payload counter where it was (a stale kept payload)',
  pass: 'every write goes through the three helpers, and each one to a tab a payload reads moves the payload counter',
  breaks: [{ what: 'a raw setValues on the tasks tab', plant: 'raw' }, { what: 'tabPut_ no longer saying its write', plant: 'quiet' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('payload-writes: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b.plant).length) { console.error('payload-writes: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('payload-writes: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
