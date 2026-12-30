/* @family. — tools/checks/job-marks-out.js ONLY THE MARKS NOTHING READS MOVE OUT (30 Dec; backend/access-job-jobMarksOut30Dec.gs): on a made-up
   store, the marks of a job gone from the code move to the copy; a listed job's marks, the two jobs read by name, a session and FAILED_/RAN_
   (other jobs' words) stay; a write that changed a kept key is written back whole. Planted: a listed job's mark moved; no copy first; a
   changed key left as it is. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = () => fs.readFileSync(path.join(__dirname, '../../backend/access-job-jobMarksOut30Dec.gs'), 'utf8');
function faults(plant) {
  const store = { MIGRATED_old1: 'x', PROVEN_old1: 'x', TRIED_old2: '1', MIGRATED_live: 'x', PROVEN_live: 'x', 'MIGRATED_docket-ids-7dec': 'x', 'PROVEN_inbox-tabs-5dec': 'x',
    FAILED_nightly: 'e', RAN_nightly: 't', AUTH_S_abc: '{}' };
  const copy = {}, P = { getProperties: () => Object.assign({}, store), setProperties: (o, only) => { if (only) Object.keys(store).forEach(k => { delete store[k]; }); Object.assign(store, o); if (P.spoil) { store.AUTH_S_abc = 'spoilt'; P.spoil = false; } } };
  const ctx = { JSON, Object, Error, Date, MIGRATIONS: [{ id: 'live' }], DOCKET_IDS_JOB: 'docket-ids-7dec', INBOX_TABS_JOB: 'inbox-tabs-5dec', PropertiesService: { getUserProperties: () => P },
    withWriteLock_: f => f(), bookBackupName_: k => k, bookBackupFolder_: () => ({ createFile: (n, t) => { copy.t = t; } }) };
  vm.createContext(ctx); vm.runInContext((plant && plant.src) || SRC(), ctx);
  const out = [];
  ctx.jmoRun_();
  const left = Object.keys(store).sort().join(',');
  if (left !== 'AUTH_S_abc,FAILED_nightly,MIGRATED_docket-ids-7dec,MIGRATED_live,PROVEN_inbox-tabs-5dec,PROVEN_live,RAN_nightly') out.push('after the move the store holds ' + left);
  const c = JSON.parse(copy.t || '{}'); if (Object.keys(c).sort().join(',') !== 'MIGRATED_old1,PROVEN_old1,TRIED_old2') out.push('the Drive copy holds ' + Object.keys(c).join(','));
  if (ctx.proofJobMarksOut_()) out.push('the proof does not hold after the move');
  store.MIGRATED_old3 = 'x'; P.spoil = true; let threw = ''; try { ctx.jmoRun_(); } catch (e) { threw = e.message; }
  if (!/the store written back whole/.test(threw) || store.AUTH_S_abc !== '{}' || !store.MIGRATED_old3) out.push('a write that changed a kept key was not written back whole');
  return out;
}
module.exports = { fail: 'a mark something reads was moved, or the move was not checked', pass: 'only the marks of jobs gone from the code move, copied first and checked',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: "a listed job's mark moved", src: SRC().replace("MIGRATIONS.forEach(m => { live[m.id] = 1; });", '') },
    { what: 'no copy first', src: SRC().replace("JSON.stringify(out), 'application/json'", "'{}', 'application/json'") },
    { what: 'a changed key left as it is', src: SRC().replace('if (changed) {', 'if (false) {') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('job-marks-out: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('job-marks-out: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('job-marks-out: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
