/* @family. — tools/checks/jobs-declared.js ONE JOB SYSTEM (owner, 3 Dec): every job says when it runs and what proves it done. A one-off
   (backend/access-jobs.gs MIGRATIONS) runs when its input changes and has a `proof` (an empty answer is done; it then expires by itself,
   tools/jobs-proven.js), a `what` and a `run`, and names only backup_ tabs; a recurring job is a top-level *Nightly function (it runs in the
   keeper's night) whose proof is its FAILED_<id> cleared. Run in-process by tools/check.js, which first plants a job with no proof and fails
   unless caught. because: should.safe+should.once (every part changes in the keeper's night; each rule said in one place) */
'use strict';
let M;
module.exports = {
  run: (text, tracked, plant) => {
    M = M || require('../lib/backend-vm.js').load().$('MIGRATIONS');
    const out = [];
    M.concat(plant ? plant.job : []).forEach(m => {
      const id = m.id || '(no id)';
      if (typeof m.proof !== 'function') out.push(id + ': no proof');
      if (typeof m.run !== 'function') out.push(id + ': no run');
      if (!m.what) out.push(id + ': no what');
      (m.backups || []).forEach(b => { if (!/^backup_/.test(b)) out.push(id + ': backup ' + b + ' is not a backup_ tab'); });
    });
    return out;
  },
  breaks: [{ what: 'a job with no proof', job: { id: 'planted', what: 'x', run: () => '' } }],
  fail: 'a job without its trigger and proof',
  pass: 'each one-off job with its trigger and proof'
};
