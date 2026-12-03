#!/usr/bin/env node
/* @family. — tools/jobs-declared.js ONE JOB SYSTEM (owner, 3 Dec): every job says when it runs and what proves it done. A one-off
   (backend/access-jobs.gs MIGRATIONS) runs when its input changes and has a `proof` (an empty answer is done; it then expires by itself,
   tools/jobs-proven.js), a `what` and a `run`, and names only backup_ tabs; a recurring job is a top-level *Nightly function (it runs
   in the keeper's night) whose proof is its FAILED_<id> cleared. `--prove` plants a job with no proof and fails unless caught.
   Run in CI (checks.yml). because: update-rule+one-home */
'use strict';
const BV = require('./lib/backend-vm.js');
const ctx = BV.load();
function bad(jobs) {
  const out = [];
  jobs.forEach(m => {
    const id = m.id || '(no id)';
    if (typeof m.proof !== 'function') out.push(id + ': no proof');
    if (typeof m.run !== 'function') out.push(id + ': no run');
    if (!m.what) out.push(id + ': no what');
    (m.backups || []).forEach(b => { if (!/^backup_/.test(b)) out.push(id + ': backup ' + b + ' is not a backup_ tab'); });
  });
  return out;
}
const M = ctx.$('MIGRATIONS');
if (process.argv.indexOf('--prove') !== -1) {
  if (!bad(M.concat({ id: 'planted', what: 'x', run: () => '' })).length) { console.error('jobs-declared --prove: a job with no proof was missed'); process.exit(1); }
  console.log('jobs-declared --prove: the planted job was caught');
}
const found = bad(M);
if (found.length) { console.error('jobs-declared: ' + found.join('\n  ')); process.exit(1); }
console.log('jobs-declared: ' + M.length + ' one-off job(s) and ' + ctx.$('nightlyJobs_()').length + ' nightly job(s), each with its trigger and proof');
// @check --prove (tools/check.js runs it in CI)
