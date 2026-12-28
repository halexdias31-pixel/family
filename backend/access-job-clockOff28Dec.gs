/* @family. — backend/access-job-clockOff28Dec.gs NO JOB ON A CLOCK (owner, 28 Dec: yes to removing every job that runs on a clock, one at a
   time, each replaced by its on-demand or on-write path): the installed triggers of a handler named here are deleted, and the job's proof is
   that none is left. Each one's replacement is said where its work now runs. tools/checks/clock-off.js. because: owner */
/* warmPayload: a trigger no code installs any more (a left-over), its work done elsewhere: a hand edit rebuilds through onSheetChange ->
   warmAfterEdit (a one-shot), the guest payload is built when first asked, the queued sign-in rows are written by the next write (core.gs). */
/* alarmFlush: an hourly trigger; its work (the queued rows, the quota pace, the inboxes, the alarm mail) is the setup run's, booked by a write
   or an alarm (setup.gs setupRun, setupSoon_). */
const CLOCK_OFF_ = ['warmPayload', 'alarmFlush'];
function clockOffLeft_(names) { return ScriptApp.getProjectTriggers().filter(t => names.indexOf(t.getHandlerFunction()) !== -1 && String(t.getEventType()) === 'CLOCK'); }
function clockOff_() { const gone = clockOffLeft_(CLOCK_OFF_); gone.forEach(t => ScriptApp.deleteTrigger(t)); return 'clock triggers removed: ' + gone.length; }
function proofClockOff_() { const n = clockOffLeft_(CLOCK_OFF_).length; return n ? n + ' clock trigger(s) still installed' : ''; }
