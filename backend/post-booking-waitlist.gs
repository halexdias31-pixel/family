
/* AN ADMIN ANSWERS FOR THE WHOLE ROOM: everybody accepted, or everybody declined. */
function moveAdminSettle_(before, act, asAdmin, me, body, jobId) {
  /* AN ADMIN'S ACCEPT SETTLES THE WHOLE ROOM. § */
  if (asAdmin && act === ACT.ACCEPT) {
    before.forEach(pp => logEvent({
      jobId, actor: pp.name, role: pp.role, action: ACT.ACCEPT,
      message: 'accepted by the business',
      requestId: S(body.requestId) ? S(body.requestId) + '-' + key(pp.name) : '',
    }));
  }
  /* AND A DECLINE CLEARS IT. One Decline names one person; the business turning a booking down
     is turning it down for everybody in it. */
  if (asAdmin && act === ACT.DECLINE) {
    before.forEach(pp => logEvent({
      jobId, actor: me, role: 'admin', action: ACT.DECLINE, target: pp.name,
      message: 'declined by the business',
      requestId: S(body.requestId) ? S(body.requestId) + '-d-' + key(pp.name) : '',
    }));
  }
}

/* A WAITING LIST RUNS FROM A START DATE TO AN END DATE (owner, 28 Nov: no terms): "start – end" on the row, shutting three weeks before the start. */
function waitSpan_(body) {
  const a = dateOf_(S(body.startDate)), b = dateOf_(S(body.endDate));
  if (!a || !b || b < a) return null;
  const shut = new Date(a.getTime() - WAIT.SHUTS_DAYS_BEFORE * 864e5); shut.setHours(0, 0, 0, 0);
  return { say: fmtDate(a) + ' \u2013 ' + fmtDate(b), shuts: shut };
}

function postOpenWaitlist_(body, action, began) {
  const me = findPerson(S(body.name), S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');
  if (!isAdminPerson(personDisplayName(me))) {
    return jsonOut({ error: 'Only an admin can open a waiting list.' });
  }
  const venue = S(body.venue);
  if (!venue) return refuse_('err-which-venue', 'no-venue');
  const span = waitSpan_(body);
  if (!span) return jsonOut({ error: 'Pick the start and end dates. Nothing was opened.' });

  const t = read(TAB.jobs);
  /* ONE PER VENUE AND LEVEL. Two open lists for the same class split the families between them
     and neither ever fills — the whole mechanism depends on everybody landing in one place. */
  const already = t.rows.find(r => norm(r.kind) === 'waitlist'
    && TRUE_(r.open_to_others)
    && key(r.venue) === key(venue)
    && key(r.level) === key(S(body.level)));
  if (already) {
    return jsonOut({ error: 'A waiting list for ' + venue + ' is already open.' });
  }

  /* `waitlistPrice_` WAS A FUNCTION I INVENTED. The real one is `waitlistPrice(venue)` and it
     takes the venue alone — the level does not change what a seat costs on a shared class. */
  const price = waitlistPrice(venue);
  if (!price) {
    return refuse_('err-venue-no-price', 'no-price');
  }
  const jobId = newId_('W-');
  const wlNo = itemPut_('booking', null, {
    job_id: jobId,
    status: 'unconfirmed',
    kind: 'waitlist',
    subject: 'Maths, English Language',
    level: S(body.level),
    service: 'Group',
    venue: venue,
    weekday: '', start_time: '',
    hours_per_session: price.hours,
    price_total: price.perSeatSession,
    max_students: price.seats,
    open_to_others: 'TRUE',
    /* ---------- THE COLUMN NAMES THE SHEET ACTUALLY USES § */
    term_name: span.say, closes_on: span.shuts,
    booked_by: '',
  });
  if (wlNo) return jsonOut({ error: wlNo });
  /* AN EVENT SAYING IT WAS OPENED, and deliberately not a REQUEST — `participantsOf` folds
     REQUEST into a seat, so using it here would put the admin on the list, which is the whole
     thing this exists to avoid. */
  /* `ACT.SAY`, NOT A NAME I MADE UP. § */
  logEvent({ jobId, actor: personDisplayName(me), role: 'admin', action: ACT.SAY,
             message: 'opened the waiting list', requestId: S(body.requestId) });
  clearCache();
  return jsonOut({ ok: true, jobId: jobId });
}

function postJoinWaitlist_(body, action, began) {
  const me = findPerson(S(body.name), S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');

  const venue = S(body.venue);
  if (!venue) return refuse_('err-which-venue', 'no-venue');

  const price = waitlistPrice(venue);
  /* NOT PRICED IS NOT FREE. A venue with no rate, or an open tutor rate nobody has set, means
     the seat cannot be costed — and putting somebody on a list at £0.00 is a promise. */
  if (!price) {
    return refuse_('err-venue-no-price', 'no-price');
  }

  const t = read(TAB.jobs);
  let j = openWaitlistAt(venue);

  if (j) {
    const jobId = S(j.job_id) || String(j._row);
    const on = clientsIn(jobId);
    /* ALREADY ON IT. Said plainly rather than adding a second row for the same family, which
       would take two of the four seats and be invisible until somebody counted. */
    if (on.some(c => key(c.name) === key(personDisplayName(me)))) {
      return jsonOut({ error: 'You are already on that list.' });
    }
    /* ---------- FULL IS THE ROOM, AND SHUT IS THE CALENDAR § */
    const st = waitStage_(j);
    if (st.left <= 0) {
      return jsonOut({ error: 'That list is full — it will run once three of them have paid.' });
    }
  } else {
    /* THE FIRST FAMILY, so the session comes into existence around them, for the dates they picked. */
    const span = waitSpan_(body);
    if (!span) return jsonOut({ error: 'Pick the start and end dates. Nothing was booked.' });
    const jobId = newId_('W-');
    addRow(t, {
      job_id: jobId,
      status: 'unconfirmed',
      kind: 'waitlist',
      /* BOTH SUBJECTS, and they are not a choice. One tutor teaching Maths and English to four
         children is what this session IS, so it is written here rather than asked. */
      subject: 'Maths, English Language',
      level: S(body.level),
      service: 'Group',
      venue: venue,
      /* NO DAY AND NO TIME YET. They are settled when the list fills and you make it a session;
         a time written now would be a promise to four families about a room nobody has booked. */
      weekday: '', start_time: '',
      hours_per_session: price.hours,
      /* WHAT ONE SEAT COSTS, which is what every family on this list is charged. § */
      price_total: price.perSeatSession,
      max_students: price.seats,
      /* ONE CHILD EACH. The seats are the point of the price, and a family taking two would be
         buying half the session at a quarter of the cost. */
      for_children: '',
      /* OPEN BY DEFINITION. A waitlist is strangers agreeing to share, which is the whole
         product — there is nothing to ask. */
      open_to_others: 'TRUE',
      /* NOBODY IS PICKED. A tutor is assigned when it runs, and the rate it is priced at is the
         one for a tutor nobody chose. */
      stealable: 'TRUE',
      /* ---------- WHEN IT SHUTS, WORKED OUT RATHER THAN SENT § */
      term_name: span.say, closes_on: span.shuts,
      created_at: new Date(),
    });
    j = t.rows[t.rows.length - 1];
  }

  const jobId = S(j.job_id) || String(j._row);
  /* WHEN THEY COULD COME, ON THEIR OWN JOINING EVENT. § */
  const when = S(body.availability);
  logEvent({ jobId, actor: personDisplayName(me), role: 'client', action: ACT.REQUEST,
             message: 'joined the waitlist' + (when ? ' — can come: ' + when : ''),
             requestId: S(body.requestId) });
  clearCache();

  /* THEIR OWN RECEIPT, at their own seat price, written now for the same reason every other one is: § */
  const receipt = writeReceipt_({
    kind: 'waitlist', jobId: jobId,
    personId: S(me.person_id), personName: '',
    total: price.perSeatSession, currency: 'GBP',
    lines: [
      { k: 'Venue', v: venue },
      { k: 'Subjects', v: 'Maths, English Language' },
      { k: 'Seat', v: '1 of ' + price.seats },
      { k: 'Per hour, whole session', v: price.hourlyWhole },
      { k: 'Per hour, your seat', v: price.perSeatHour },
    ],
    note: 'Waitlist seat — nothing is charged until the list is full.',
  });

  const now = clientsIn(jobId);
  return jsonOut({ success: true, jobId: jobId,
    /* WHERE IT HAS GOT TO, so the card can say "3 of 4" rather than "you are on a list". */
    joined: now.length, seats: price.seats,
    full: now.length >= price.seats,
    perSeat: price.perSeatSession,
    receiptId: receipt.receiptId || '', receiptError: receipt.error || '' });
}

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
    jobId, actor: pp.name, role: pp.role, action: ACT.WITHDRAW,
    message: 'session ended' + (by ? ' by the business' : ''),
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
  before.forEach(pp => notify(pp.name, 'Cancelled: ' + S(j.subject),
    renderCard({ kind: 'booking', inline: 'text', use: 'cancelled', row: cardLetterRow_('booking', j, 'cancelled'), see: { prices: false } })
    + '\n\nThis is not going ahead.\n\nIf that is a surprise, reply to this message.\n\n— @family.', 'booked'));

  return jsonOut({ success: true, ended: before.length,
                   who: before.map(x => x.name) });
}
