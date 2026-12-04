/* THE SEPARATE BOOKING FLOW (waiting lists, receipts) is gone (owner, Mark 1): booking is making a task. An admin still ends a session. */
/* AN ADMIN ENDS A SESSION --------------------------------------------------------------- DELETING A JOB IS WITHDRAWING EVERYONE FROM IT. § */
function postDeleteJob_(body, action, began) {
  const t = read(TAB.jobs);
  const j = t.rows.find(x => S(x.job_id) === S(body.jobId)
                          || String(x._row) === S(body.jobId));
  if (!j) return refuse_('err-no-session', 'not-found');
  const jobId = S(j.job_id) || String(j._row);
  const by = S(body.adminName) || S(body.name);

  const before = participantsOf(jobId);
  if (!before.length) {
    /* Already empty — the job is invisible and there is nobody to withdraw. Reported as done
       rather than as an error: pressing delete on something already deleted should not read as
       a failure. */
    setCell(t, j, 'status', 'cancelled');
    clearCache();
    return jsonOut({ success: true, alreadyEmpty: true });
  }

  /* ONE WITHDRAW EACH, in their own name, so the log says who left rather than that an admin
     did something unnamed to the roster. `message` is what makes it readable a year later. */
  before.forEach(pp => logEvent({
    jobId, actor: pp.name, role: pp.seat, action: EV_CANCEL,
    message: text_('msg-session-ended', { v1: (by ? ' by the business' : '') }),
    requestId: S(body.requestId) ? S(body.requestId) + '-' + key(pp.name) : '',
  }));
  clearCache();

  setCell(t, j, 'status', jobStatusOf(jobId));
  /* Nobody may pick it up afterwards — an open job with no clients is a job a tutor could
     apply to and never hear about again. */
  setCell(t, j, 'stealable', 'FALSE');
  clearCache();

  /* TELL THEM. A session vanishing from somebody's screen with no word is the worst version of
     this: they turn up, or they do not turn up and never know why. */
  before.forEach(pp => notify(pp.name, () => text_('mail-cancelled-subject', { subject: S(j.subject) }),
    () => text_('mail-cancelled-body', { brand: BRAND_NAME, card: renderCard({ kind: 'booking', inline: 'text', use: 'cancelled', row: cardLetterRow_('booking', j, 'cancelled'), see: { prices: false } }) }), 'booked'));

  return jsonOut({ success: true, ended: before.length,
                   who: before.map(x => x.name) });
}
