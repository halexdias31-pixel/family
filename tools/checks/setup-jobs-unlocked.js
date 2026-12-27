/* @family. — tools/checks/setup-jobs-unlocked.js A LONG ONE-OFF JOB DOES NOT HOLD THE WRITE LOCK (instant feel, 27 Dec: live, every task add waited
   the full 30 s while the five-minute keep-warm's setup ran svg-out-26dec, its reads of the whole Questions book, its backup and its proof all
   inside the setup's one hold). Run as the backend runs (tools/lib/backend-vm.js): setup (setup.gs autoMigrate_) runs a job marked `outsideHold`
   with the write lock let go (migrate_ takes it for the write alone), any other job under the hold as before, and a second setup while the first
   holds the jobs' claim runs neither. Planted: every job inside the hold again. because: should.now */
'use strict';
function faults(plant) {
  const props = {}, out = [];
  const B = require('../lib/backend-vm.js').load({ at: true, google: { PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => props, deleteProperty: k => { delete props[k]; } }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  props.SCHEMA_VERSION = $('return BACKEND_VERSION;');
  $('globalThis.__depth = {}; MIGRATIONS.splice(0, MIGRATIONS.length,'
    + ' { id: "x-held", what: "held", run: () => { __depth.held = WRITE_LOCK_DEPTH_; return "ok"; } },'
    + ' { id: "x-out", what: "out", outsideHold: true, retry: true, run: () => { __depth.out = WRITE_LOCK_DEPTH_; __depth.claim = PropertiesService.getScriptProperties().getProperty(SETUP_JOBS_HELD); return "ok"; } });');
  if (plant && plant.code) $(plant.code);
  let r; try { r = $('autoMigrate_(); return JSON.stringify(__depth);'); } catch (e) { return ['setup did not run: ' + e.message]; }
  const d = JSON.parse(r || '{}');
  if (d.held === undefined || d.held < 1) out.push('a job not marked outsideHold ran without the setup\'s hold (' + d.held + ')');
  if (d.out === undefined) out.push('the outsideHold job did not run');
  else if (d.out > 0) out.push('a job marked outsideHold ran inside the write lock (depth ' + d.out + '): every person\'s save waits on it');
  if (d.out !== undefined && !d.claim) out.push('the outsideHold job ran without the one-setup-at-a-time claim');
  if (props.SETUP_JOBS_HELD) out.push('the jobs\' claim was not let go after the run');
  /* a second setup while the claim is held runs neither */
  delete props['MIGRATED_x-out']; props['TRIED_x-out'] = ''; props.SETUP_JOBS_HELD = '9999999999999'; /* held far ahead */
  $('__depth = {};'); $('autoMigrate_();');
  if ($('return __depth.out;') !== undefined) out.push('a second setup ran the outsideHold job while another held the claim');
  return out;
}
module.exports = {
  fail: 'a long one-off job holds the write lock', pass: 'a job marked outsideHold runs with the write lock let go, one setup at a time',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'every job inside the hold', code: 'MIGRATIONS.forEach(m => { delete m.outsideHold; });' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('setup-jobs-unlocked: ' + x)); console.log('setup-jobs-unlocked: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
