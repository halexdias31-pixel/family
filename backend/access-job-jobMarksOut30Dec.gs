/* @family. — backend/access-job-jobMarksOut30Dec.gs THE OLD JOBS' MARKS PUT BACK (30 Dec). Its job, job-marks-out-30dec, moved the MIGRATED_/
   PROVEN_/VERIFIED_/TRIED_ marks of every job it did not find in MIGRATIONS to a private Drive file. But the deploy strips each proven job
   from the live MIGRATIONS (tools/jobs-proven.js, which reads those PROVEN_ marks), so the live backend saw the marks of all the proven jobs
   as unread: they went, and the next deploy put those jobs back unmarked. Retired; what is left puts the marks back. tools/checks/job-marks-back.js */
const JMO_ = { id: 'job-marks-out-30dec', backKey: 'MARKS_BACK_30DEC', notDone: ['claude-notes-15dec'], newDay: /30dec$/ };
/* THE MARKS PUT BACK, ONCE (30 Dec: live, after this job ran, eight jobs still in MIGRATIONS had lost their marks; spirit-21dec re-ran,
   wrote nothing, and failed its proof; seven stood pending): every job in MIGRATIONS that was done before (all but JMO_.notDone, failed
   then, and the 30 Dec jobs) gets MIGRATED_ back, and PROVEN_ where it has a proof, its FAILED_/TRIED_ dropped; then JMO_.backKey is put,
   so a job added later runs as usual. Until then setup runs none of them (setup.gs pending). tools/checks/job-marks-back.js */
const jmoHit_ = seen => !!seen['MIGRATED_' + JMO_.id] && !seen[JMO_.backKey]; /* this job ran, the marks not back yet */
const jmoHeld_ = (m, seen) => jmoHit_(seen) && jmoWasDone_(m);
const jmoWasDone_ = m => JMO_.notDone.indexOf(m.id) === -1 && !JMO_.newDay.test(m.id);
function jmoMarksBack_(props, seen) {
  if (!jmoHit_(seen)) return 0;
  const at = new Date().toISOString(), put = {}; let n = 0;
  MIGRATIONS.filter(jmoWasDone_).forEach(m => {
    if (!seen['MIGRATED_' + m.id]) { put['MIGRATED_' + m.id] = at; n++; }
    if (m.proof && !seen['PROVEN_' + m.id]) put['PROVEN_' + m.id] = at;
    ['FAILED_', 'TRIED_'].forEach(p => { if (seen[p + m.id]) { props.deleteProperty(p + m.id); delete seen[p + m.id]; } });
  });
  put[JMO_.backKey] = at;
  props.setProperties(put); Object.assign(seen, put);
  return n;
}
