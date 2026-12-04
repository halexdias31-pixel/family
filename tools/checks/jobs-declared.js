/* @family. — tools/checks/jobs-declared.js ONE JOB SYSTEM (owner, 3 Dec): every job says when it runs and what proves it done. A one-off
   (backend/access-jobs.gs MIGRATIONS) runs when its input changes and has a `proof` (an empty answer is done; it then expires by itself,
   tools/jobs-proven.js), a `what` and a `run`, and names only backup_ tabs, and one with a backup is a `change` run by migrate_ (owner, 4 Dec: one safe change); a recurring job is a top-level *Nightly function (it runs in the
   keeper's night) whose proof is its FAILED_<id> cleared. Run in-process by tools/check.js, which first plants a job with no proof (and the admin-load jobs unhooked from every recurring time trigger: setupWork_ must be reached from one, owner 3 Dec) and fails
   unless caught. because: should.safe+should.once (every part changes in the keeper's night; each rule said in one place) */
'use strict';
let M, B;
/* RECURRING TIME TRIGGERS (owner, 3 Dec): every handler booked with timeBased().every…, and every *Nightly. The admin-load setup (setupWork_:
   MIGRATIONS and KEEP_BOOKED) must be called from one of them, so no job waits on a page load. */
function timed(text, tracked, B) {
  const names = new Set(B.$('nightlyJobs_()'));
  tracked.filter(f => /^backend\/.*\.gs$/.test(f)).forEach(f => {
    const re = /newTrigger\(([\w'"]+)\)\.timeBased\(\)\.every/g; let m;
    while ((m = re.exec(text(f)))) { const a = m[1]; try { names.add(/^['"]/.test(a) ? a.slice(1, -1) : B.$(a)); } catch (e) { /* not a name */ } }
  });
  return [...names];
}
module.exports = {
  run: (text, tracked, plant) => {
    B = B || require('../lib/backend-vm.js').load();
    M = M || B.$('MIGRATIONS');
    const out = [];
    const src = fn => { const s = B.$('String(' + fn + ')'); return plant && plant.unhook ? s.split('setupWork_(').join('x(') : s; };
    if (!timed(text, tracked, B).some(fn => /\bsetupWork_\(/.test(src(fn)))) out.push('setupWork_ (the admin-load jobs) is reached from no recurring time trigger');
    M.concat(plant ? plant.job : []).forEach(m => {
      const id = m.id || '(no id)';
      if (typeof m.proof !== 'function') out.push(id + ': no proof');
      if (typeof m.run !== 'function') out.push(id + ': no run');
      if (!m.what) out.push(id + ': no what');
      if ((m.backups || []).length && typeof m.change !== 'function') out.push(id + ': keeps a backup but is not a migrate_ change (backend/access-migrate.gs)');
      (m.backups || []).forEach(b => { if (!/^backup_/.test(b)) out.push(id + ': backup ' + b + ' is not a backup_ tab'); });
    });
    return out;
  },
  breaks: [{ what: 'a job with no proof', job: { id: 'planted', what: 'x', run: () => '' } }, { what: 'the admin-load jobs off every time trigger', unhook: true, job: [] },
    { what: 'a job with its own backup, not a migrate_ change', job: { id: 'planted', what: 'x', proof: () => '', run: () => '', backups: ['backup_x'] } }],
  fail: 'a job without its trigger and proof',
  pass: 'each one-off job with its trigger and proof'
};
