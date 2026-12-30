/* @family. — backend/access-job-jobMarksOut30Dec.gs THE MARKS OF JOBS NO LONGER IN THE CODE MOVED OUT OF USER PROPERTIES (30 Dec: ~470
   MIGRATED_/PROVEN_ keys, the largest share left; 33 jobs remain in MIGRATIONS). A mark (MIGRATED_, PROVEN_, VERIFIED_, TRIED_) is read only
   for a job in MIGRATIONS (setup.gs) and for the two jobs read by name (DOCKET_IDS_JOB, INBOX_TABS_JOB); every other one is read by nothing.
   Those are kept whole in a private Drive file in the row backups' folder (where they now live), then left out of the store in one write
   under the write lock; after the write every other key must still be there, else the store is written back from the copy. Counts only.
   tools/checks/job-marks-out.js */
const JMO_ = { marks: ['MIGRATED_', 'PROVEN_', 'VERIFIED_', 'TRIED_'], id: 'job-marks-out-30dec', backKey: 'MARKS_BACK_30DEC', notDone: ['claude-notes-15dec'], newDay: /30dec$/ };
/* THE MARKS NOTHING READS: of a job not in MIGRATIONS nor read by name */
function jmoOrphans_(all) { const live = {}; MIGRATIONS.forEach(m => { live[m.id] = 1; }); live[DOCKET_IDS_JOB] = 1; live[INBOX_TABS_JOB] = 1;
  return Object.keys(all).filter(k => JMO_.marks.some(p => k.indexOf(p) === 0 && !live[k.slice(p.length)])); }
function jmoRun_() { return withWriteLock_(() => { const P = PropertiesService.getUserProperties(), all = P.getProperties(), gone = {};
  jmoOrphans_(all).forEach(k => { gone[k] = 1; });
  const n = Object.keys(gone).length; if (!n) return '0 mark(s) moved';
  const out = {}, keep = {}; Object.keys(all).forEach(k => { if (gone[k]) out[k] = all[k]; else keep[k] = all[k]; });
  bookBackupFolder_().createFile(bookBackupName_('job-marks', new Date().toISOString()), JSON.stringify(out), 'application/json');
  P.setProperties(keep, true);
  /* (a key's value may change meanwhile, by a write outside the lock: only a kept key gone is a fault) */
  const now = P.getProperties(), changed = Object.keys(keep).filter(k => !(k in now)).length;
  if (changed) { P.setProperties(Object.assign({}, all, now), true); throw new Error(changed + ' kept key(s) gone after the write: the store written back whole'); }
  return n + ' mark(s) of jobs no longer in the code moved to a Drive file; ' + Object.keys(keep).length + ' key(s) checked kept'; }, { block: true }); }
function proofJobMarksOut_() { const n = jmoOrphans_(PropertiesService.getUserProperties().getProperties()).length; return n ? n + ' mark(s) of jobs no longer in the code still kept' : ''; }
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
