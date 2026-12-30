/* @family. — tools/checks/job-marks-back.js EVERY OLD JOB DONE AGAIN, NONE RUN MEANWHILE (30 Dec; access-job-jobMarksOut30Dec.gs
   jmoMarksBack_, setup.gs autoMigrate_): on a made-up store where old jobs lost their marks (one with a FAILED_ from a re-run), the
   setup puts back MIGRATED_ (and PROVEN_ for a job with a proof) for each, drops its FAILED_, leaves the one failed before and a 30 Dec job
   as they were, and runs no old job; a later setup with a new job still runs it. Planted: an old job left without its mark; the hold
   gone (an old job run before its mark is back). because: should.safe+owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const JOB = () => fs.readFileSync(path.join(ROOT, 'backend/access-job-jobMarksOut30Dec.gs'), 'utf8');
function faults(plant) {
  const src = (plant && plant.job) || JOB(), set = (plant && plant.setup) || fs.readFileSync(path.join(ROOT, 'backend/setup.gs'), 'utf8');
  const hold = /jmoHeld_\(m, seen\)\) return false;/.test(set), call = /jmoMarksBack_\(props, seen\)/.test(set);
  const out = []; if (!call) out.push('setup.gs autoMigrate_ does not put the marks back'); if (!hold) out.push('setup.gs runs an old job before its mark is back');
  const store = { 'MIGRATED_job-marks-out-30dec': 'x', 'MIGRATED_old-a': 'x', 'FAILED_old-b': 'not proven', 'FAILED_claude-notes-15dec': 'e' }, ran = [];
  const props = { getProperties: () => Object.assign({}, store), setProperties: o => Object.assign(store, o), deleteProperty: k => { delete store[k]; } };
  const MIG = [{ id: 'job-marks-out-30dec' }, { id: 'old-a', proof: 1 }, { id: 'old-b', proof: 1 }, { id: 'old-c' }, { id: 'claude-notes-15dec' }, { id: 'new-job-30dec' }];
  const ctx = { JSON, Object, Date, MIGRATIONS: MIG, DOCKET_IDS_JOB: 'x', INBOX_TABS_JOB: 'y', PropertiesService: {}, withWriteLock_: f => f() };
  vm.createContext(ctx); vm.runInContext(src + '\nglobalThis.JMO_ = JMO_; globalThis.jmoWasDone_ = jmoWasDone_; globalThis.jmoHeld_ = jmoHeld_;', ctx);
  const seen = props.getProperties(); ctx.jmoMarksBack_(props, seen);
  /* the pending rule, as setup.gs has it */
  const pending = s => MIG.filter(m => !s['MIGRATED_' + m.id] && !(hold && ctx.jmoHeld_(m, s))).map(m => m.id);
  const want = ['MIGRATED_old-a', 'MIGRATED_old-b', 'MIGRATED_old-c', 'PROVEN_old-a', 'PROVEN_old-b'];
  want.forEach(k => { if (!store[k]) out.push('an old job lacks ' + k + ' after the setup'); });
  if (store['FAILED_old-b']) out.push("an old job's re-run failure was kept");
  if (store['MIGRATED_claude-notes-15dec'] || !store['FAILED_claude-notes-15dec']) out.push('the job failed before was marked done');
  if (store['MIGRATED_new-job-30dec']) out.push('a 30 Dec job was marked done without running');
  const p = pending(props.getProperties()); if (p.join() !== 'claude-notes-15dec,new-job-30dec') out.push('after the marks, pending is ' + p.join());
  const before = pending({ 'MIGRATED_job-marks-out-30dec': 'x' }); if (before.some(x => /^old-/.test(x))) out.push('with no marks back yet, setup would run ' + before.join());
  return out;
}
module.exports = { fail: 'an old job lost its done mark, or could run before it is back', pass: 'every old job done again; none runs meanwhile; new jobs still run',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'an old job left without its mark', job: JOB().replace("if (!seen['MIGRATED_' + m.id]) { put['MIGRATED_' + m.id] = at; n++; }", '') },
    { what: 'the hold gone', setup: fs.readFileSync(path.join(ROOT, 'backend/setup.gs'), 'utf8').replace("if (typeof jmoHeld_ === 'function' && jmoHeld_(m, seen)) return false;", '') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('job-marks-back: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('job-marks-back: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('job-marks-back: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
