/* post-booking.gs: doPost's handlers for payments, rooms, moves, requests, jobs and the waitlist (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* `saveTopics` WAS HERE. It wrote `ticks_1…3` on a person's row and nothing on the phone has ever
   called it; the columns went with the people tab's redesign (see `SCHEMA.people`). */


/* ---------- `toggleTopicTick` WAS HERE § */

/* ---------- `toggleVenueComfort` WAS HERE § */

/* PAYMENT ------------------------------------------------------------------------------ Two halves, and they must stay apart. § */
function postCreateCheckout_(body, action, began) {
  /* THE SAME GUARD `move` HAS, on the action that matters most. § */
  if (body.requestId && seenRequest(body.requestId)) {
    return jsonOut({ error: 'That checkout was already started — check the tab it opened in.' });
  }

  /* NO PAYMENT FOR A LESSON ON THE SITE (owner, 28 Nov: booking without payments): the family pays off the site; the owner ticks it paid. */
  if (S(body.lessonId)) return jsonOut({ error: 'Lessons are not paid on the site.', why: 'no-lesson-payment' });
  const stripeKey = PropertiesService.getScriptProperties().getProperty('STRIPE_TEST_KEY');
  if (!stripeKey) return refuse_('err-no-stripe-key', 'no-key');

  const t = read(TAB.jobs);
  const j = t.rows.find(x => S(x.job_id) === S(body.jobId));
  if (!j) return refuse_('err-job-not-found', 'not-found');
  const me = S(body.name);
  const mine = participantsOf(S(j.job_id)).find(p2 => key(p2.name) === key(me));
  if (!mine) return refuse_('err-not-in-session', 'not-yours');
  if (mine.status !== BM.AGREED) {
    return jsonOut({ error: 'Nothing to pay for yet — the terms have to be agreed first.' });
  }

  // What the client owes. Read from the job, never from the request: a price posted by the
  // browser is a price the client chose.
  /* ---------- CHARGE WHAT THE RECEIPT SAYS, NOT WHAT THE JOB SAYS § */
  const receipt = read(TAB.receipts).rows
    .filter(r => S(r.job_id) === S(j.job_id) && N(r.total_pence) > 0)
    .sort((a, b) => (sheetDate(b.issued_on) || 0) - (sheetDate(a.issued_on) || 0))[0];
  const pence = receipt ? Math.round(N(receipt.total_pence))
                        : Math.round(N(j.price_total) * 100);
  if (!pence) return jsonOut({ error: 'This session has no price set.' });

  const ref = 'PAY-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  // The ref remembers WHO and WHICH job, so the return leg can't be pointed at someone else's
  // session by editing the URL.
  PropertiesService.getScriptProperties()
    .setProperty(ref, JSON.stringify({ jobId: S(j.job_id), payer: me }));

  const dates = sessionDatesOf(j);
  const params = {
    'mode': 'payment',
    'success_url': siteLink_('paid', '1') + '&ref=' + ref,
    'cancel_url': siteLink_('paid', '0'),
    'client_reference_id': ref,
    'line_items[0][price_data][currency]': 'gbp',
    'line_items[0][price_data][product_data][name]':
      (S(j.level) + ' ' + S(j.subject)).trim() + ' — ' + dates.length + ' sessions',
    'line_items[0][price_data][product_data][description]':
      S(j.weekday) + ' ' + fmtTime(j.start_time) + ' · ' + S(j.venue),
    'line_items[0][price_data][unit_amount]': String(pence),
    'line_items[0][quantity]': '1'
  };
  try {
    const res = UrlFetchApp.fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'post', headers: { Authorization: 'Bearer ' + stripeKey },
      payload: params, muteHttpExceptions: true
    });
    const d = JSON.parse(res.getContentText());
    if (!d.url) return jsonOut({ error: (d.error && d.error.message) || 'Stripe refused the request.' });
    PropertiesService.getScriptProperties()
      .setProperty(ref + '_session', S(d.id));
    /* Recorded so the guard above can recognise a repeat — it reads the events tab, and a checkout that leaves no trace is a checkout that can be started twice. § */
    logEvent({ jobId: S(body.jobId), actor: S(body.name), action: 'checkout',
               message: ref, requestId: S(body.requestId) });
    return jsonOut({ success: true, url: d.url });
  } catch (err) {
    return jsonOut({ error: 'Could not reach Stripe: ' + err });
  }
}

function postFinalizePayment_(body, action, began) {
  const props = PropertiesService.getScriptProperties();
  const ref = S(body.ref);
  if (!ref) return jsonOut({ error: 'That payment link has no reference, so nothing was booked.' });
  /* ONE RETURN AT A TIME (430): a refresh and the first load racing each read the ref before either deleted it, and both wrote Confirm and mailed twice. */
  return withWriteLock_(() => {
    clearCache();
    /* ALREADY HANDLED IS THE CONFIRM EVENT THIS REF WROTE, not a missing property — so a refresh answers with the job to open (430). */
    const done = read(TAB.events).rows.find(r => S(r.request_id) === ref && S(r.action) === 'Confirm');
    const raw = props.getProperty(ref);
    if (done) {
      if (raw) { props.deleteProperty(ref); props.deleteProperty(ref + '_session'); }
      return jsonOut({ success: true, alreadyDone: true, jobId: S(done.job_id) });
    }
    if (!raw) return jsonOut({ error: 'We have no payment with that reference. If you were charged, message us and we will put it right.', why: 'unknown-ref' });
    const parsed = JSON.parse(raw);
    const jobId = parsed.jobId, payer = parsed.payer;
    const sessionId = props.getProperty(ref + '_session');
    const stripeKey = props.getProperty('STRIPE_TEST_KEY');

    // ASK STRIPE. Landing on the success URL proves only that a browser visited a URL; anyone
    // could type it. This is the check that makes the payment real.
    let paid = false, intent = '';
    try {
      const res = UrlFetchApp.fetch('https://api.stripe.com/v1/checkout/sessions/' + sessionId, {
        method: 'get', headers: { Authorization: 'Bearer ' + stripeKey }, muteHttpExceptions: true
      });
      const d = JSON.parse(res.getContentText());
      paid = S(d.payment_status) === 'paid'; intent = S(d.payment_intent);
    } catch (err) {
      return jsonOut({ error: 'Could not confirm the payment with Stripe: ' + err });
    }
    if (!paid) return jsonOut({ error: 'Stripe says that session has not been paid.' });
    // Confirm is the only action that reaches Booked, and only this path writes it.
    logEvent({ jobId, actor: payer, role: 'client', action: 'Confirm',
               message: 'payment confirmed by Stripe', requestId: ref });
    clearCache();
    const t = read(TAB.jobs);
    const j = t.rows.find(x => S(x.job_id) === S(jobId));
    if (j) setCell(t, j, 'status', jobStatusOf(jobId));
    props.deleteProperty(ref);
    props.deleteProperty(ref + '_session');

    /* THE PAYER'S IS THEIR RECEIPT — `booked`, essential. THE TUTOR'S IS NEWS about somebody else's
       money on a session already theirs — `bookings`, which they may turn off. */
    notify(payer, 'Payment received — you are booked in',
      'Your place is confirmed. See you there.\n\n— @family.', 'booked');
    const tutor = (tutorsIn(jobId).find(x => x.status === BM.AGREED || x.status === BM.BOOKED) || {}).name;
    if (tutor) notify(tutor, 'Paid: a place is confirmed',
      fmtName_(findPerson(payer) || payer) + ' has paid and is confirmed in the class.\n\n— @family.', 'bookings');
    return jsonOut({ success: true, jobId: S(jobId) });
  }, { wait: 10000, busy: () => jsonOut({ error: 'Busy — open the site again in a moment to finish.', why: 'busy' }) });
}

/* MARKING A SESSION PAID, BY HAND ------------------------------------------------------- PEOPLE PAY IN CASH. § */
/* THE ROOM IN THE VENUE, written by staff after booking; the family never picks it. */
function postSetRoom_(body, action, began) {
  const me = findPerson(S(body.name), S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');
  const t = read(TAB.jobs);
  const j = t.rows.find(x => S(x.job_id) === S(body.jobId) || String(x._row) === S(body.jobId));
  if (!j) return refuse_('err-no-session', 'not-found');
  /* A PERSON ROW HAS NO `name` CELL: who they are is `personDisplayName`, as the roster spells the tutor. */
  const teaches = participantsOf(S(j.job_id)).some(p2 => p2.role === 'tutor' && key(p2.name) === key(personDisplayName(me)));
  if (!rankAtLeast_(me, 'admin') && !teaches) return jsonOut({ error: 'Only an admin or the tutor can set the room.' });
  const roomNo = itemPut_('booking', j, { room: S(body.room).trim() });
  if (roomNo) return jsonOut({ error: roomNo });
  logEvent({ jobId: S(j.job_id), actor: personDisplayName(me), action: 'room', message: S(body.room).trim() });
  clearCache();
  return jsonOut({ success: true });
}

/* --- THE booking move ------------------------------------------------------------------- */
/* WHO A MOVE IS ABOUT: `them` named, `target` named or the one candidate. */
function moveTarget_(body, act, asAdmin, before, others) {
  // Who this move is about. Named explicitly, or the only person on the other side.
  const wanted = S(body.counterpart);
  // Only an EXPLICIT counterpart names someone. Inferring "the only other person" broke the
  // lobby: a tutor pressing ✓ to mark themselves ready was recorded as "I accept <the client>",
  // which readied her too — so one person could ready the whole room. Readying up is about
  // yourself; choosing someone is about them, and the difference is whether you said a name.
  /* AND BY THE NAME THE PHONE WAS SHOWN. § */
  const shownAs = wanted ? others.filter(p2 => key(kidNamesOff_(S(p2.name))) === key(wanted)) : [];
  const them = wanted ? (others.find(p2 => key(p2.name) === key(wanted))
                         || (shownAs.length === 1 ? shownAs[0] : null)) : null;
  // Declining still needs a target, and with exactly one candidate there's no ambiguity.
  /* AN ADMIN'S TARGET IS EVERYBODY WHO IS WAITING. § */
  const target = them || ((act === ACT.DECLINE && others.length === 1) ? others[0] : null)
    || (asAdmin && before.length === 1 ? before[0] : null);
  return { them: them, target: target };
}

/* THE MOVE'S OWN REFUSALS: no target, a named tutor still asked, the lobby rules. The words, or null. */
function moveRefusal_(j, act, role, mine, asAdmin, target, others, before) {
  if (!target && act === ACT.DECLINE) {
    return others.length ? 'Say which person you mean.'
                         : 'No one on the other side to respond to.';
  }

  /* A NAMED TUTOR ANSWERS FOR THEMSELVES (488): a family cannot accept them on their behalf while they are still asked. */
  if (!asAdmin && role === 'client' && act === ACT.ACCEPT && target && target.role === 'tutor'
      && target.status === BM.WAITING && !TRUE_(j.stealable)) {
    return text_('waiting-for') + target.name + ' to accept or decline.';
  }
  // Permission is judged against whoever is on the other side of the lobby, named or not —
  // that's what decides whether the client may pay. Only the WRITE is targeted.
  const facing = target || others[0] || before[0] || null;
  /* THE LOBBY RULES ARE ABOUT THE TWO SIDES, and an admin is not one of them. § */
  if (!asAdmin) {
    const res = bmApply(role, mine ? S(mine.status) : '', facing ? S(facing.status) : '', act);
    if (!res.ok) return res.error;
  }
  return null;
}

/* THE JOB'S STATUS FROM WHO IS LEFT, written with what it freezes or cancels; returned. */
function moveStatus_(t, j, jobId, act) {
  const status = jobStatusOf(jobId);
  setCell(t, j, 'status', status);
  /* THE MOVE THAT SETTLES THE LAST SEAT FREEZES WHAT THE BOOKING EARNS (docs/history/353) — card fees
     from today's config, the net, `priced_at`. Once stamped, `jobMoneyFreeze_` answers null for ever. */
  if (act === ACT.ACCEPT && jobAgreed_(jobId)) {
    const frozen = jobMoneyFreeze_(j, config(), new Date());
    if (frozen) Object.keys(frozen).forEach(f => setCell(t, j, f, frozen[f]));
  }
  if (status === 'cancelled') {
    setCell(t, j, 'stealable', 'FALSE');
    // Tell any tutor still attached: a cancelled job is invisible, so they'd otherwise hold a
    // place on something they can neither see nor act on.
    tutorsIn(jobId).forEach(tu => notify(tu.name, 'Cancelled: ' + S(j.subject),
      'The family has withdrawn, so ' + S(j.subject) + ' is not going ahead.\n\n— @family.', 'booked'));
  }
  return status;
}

function postMove_(body, action, began) {
  const t = read(TAB.jobs);
  const j = t.rows.find(x => S(x.job_id) === S(body.jobId) || String(x._row) === S(body.jobId));
  if (!j) return refuse_('err-job-not-found', 'not-found');
  const jobId = S(j.job_id) || String(j._row);
  if (body.requestId && seenRequest(body.requestId)) {
    return jsonOut({ success: true, duplicate: true });   // a double tap, already handled
  }

  const role = norm(body.role) === 'tutor' ? 'tutor' : 'client';
  const me = S(body.name), act = S(body.move), text = S(body.text);
  if (!me) return jsonOut({ error: 'No name given.' });
  /* NO ACCEPT/DECLINE (owner, 27 Nov): nobody answers a booking; a lesson is confirmed at once inside the tutor's availability (addLesson). */
  if (act === ACT.ACCEPT || act === ACT.DECLINE) return jsonOut({ error: 'Bookings are confirmed at once now: nothing to accept or decline.', why: 'no-answer' });

  const before = participantsOf(jobId);
  const mine = before.find(p2 => key(p2.name) === key(me));
  const others = before.filter(p2 => p2.role !== role);

  /* ---------- THE ADMIN MAY ANSWER ANY REQUEST § */
  const iAmAdmin = isAdminPerson(S(body.adminName) || me);
  /* AN ADMIN WHO BOOKED IT THEMSELVES still answers as the business when the Accept tile says so (`asAdmin`), or their own booking could never be accepted. */
  const asAdmin = (!mine || TRUE_(body.asAdmin)) && iAmAdmin && (act === ACT.ACCEPT || act === ACT.DECLINE);

  // Joining is a Request from someone not yet involved. Everything else needs you in already.
  if (!mine && !asAdmin && act !== ACT.REQUEST) {
    return refuse_('err-not-in-session', 'not-yours');
  }
  if (!mine && !asAdmin) {
    const joinNo = moveJoinRefusal_(j, jobId, role, me, before, body);
    if (joinNo) return jsonOut({ error: joinNo });
  }

  const aim = moveTarget_(body, act, asAdmin, before, others);
  const them = aim.them, target = aim.target;
  // Only moves ABOUT someone need one. Request opens a negotiation and Withdraw ends your own
  // part in it — a "No preference" job with no applicants must still be leaveable.
  const moveNo = moveRefusal_(j, act, role, mine, asAdmin, target, others, before);
  if (moveNo !== null) return jsonOut({ error: moveNo });

  // THE write. One append — no slot to find, no status cells to keep in step, nothing to
  // clear on the way out. The participant list is recomputed from this on the next read.
  /* WHO DECIDED, IN THEIR OWN NAME. § */
  /* AN ADMIN'S ACCEPT IS NOT LOGGED IN THEIR OWN NAME, and this is the one thing that has to be right about it. § */
  if (!asAdmin) {
    logEvent({ jobId, actor: me, role, action: act, target: target ? target.name : '',
               message: text, requestId: body.requestId });
  }

  moveAdminSettle_(before, act, asAdmin, me, body, jobId);

  // Edit carries the new terms. They're job-level — one weekday, one venue, one price — so
  // they're the one thing still written to a cell rather than derived.
  moveEdits_(t, j, act, body);

  // Accepting a tutor settles who teaches: the rest are declined by the same act, because two
  // tutors can't both teach it and a second step would leave a window where one thinks they
  // have it and another thinks it's open.
  if (act === ACT.ACCEPT && role === 'client' && them) moveTutorChosen_(t, j, jobId, me, role, others, target);

  // The job's status, from who is left. Written for readability in the sheet; nothing reads it.
  const status = moveStatus_(t, j, jobId, act);

  // Tell whoever didn't move. Keying this off "whose turn is next" is what previously meant
  // declines, withdrawals and payments notified nobody — those moves end the turn-taking.
  moveTell_(j, act, me, text, target, others);

  const after = participantsOf(jobId);
  const mineAfter = after.find(p2 => key(p2.name) === key(me));
  return jsonOut({ success: true, jobStatus: status,
                   mine: mineAfter ? mineAfter.status : '',
                   participants: after });
}

/* JOINING A SESSION YOU ARE NOT IN: a family needs a seat and consent, a tutor needs to be one. The words, or "". */
function moveJoinRefusal_(j, jobId, role, me, before, body) {
  if (role === 'client') {
    /* THE SAME CAP AS BOOKING (owner, 7 Nov): place and tutor via `seatCapFor_`, so a tutor holding 1 seat is not joined past it. */
    const teacher = tutorsIn(jobId).find(p2 => p2.status !== BM.NONE) || null;
    const caps = [seatCapFor_(j.venue, teacher ? teacher.name : ''), N(j.max_students)].filter(x => x > 0);
    const cap = caps.length ? Math.min.apply(null, caps) : 4;
    if (before.filter(p2 => p2.role === 'client').length >= cap) {
      return 'This session is full.';
    }
    /* AND THE FAMILY WHOSE BOOKING IT IS HAS TO HAVE SAID YES. § */
    if (!TRUE_(j.open_to_others)) {
      return 'That session is not open to other families.';
    }
  } else {
    /* TAKING A SESSION AS ITS TUTOR NEEDS A TUTOR. § */
    const meRow = findPerson(me, S(body.personId));
    if (!meRow || !(whoMay_(meRow, 'admin') || (hasRole(meRow, 'tutor') && !tutorPending_(meRow)))) {
      return (meRow && tutorPending_(meRow)
        ? 'You can take sessions once @family. has approved you as a tutor.'
        : 'Only a tutor can take a session.');
    }
    // "No preference" IS the client's consent to being matched with someone they didn't
    // pick. Without it, no.
    if (!TRUE_(j.stealable)) return 'This job is not open to other tutors.';
    if (tutorStatusOf(jobId) === 'Confirmed') return 'This job already has its tutor.';
  }
  return '';
}

/* AN ADMIN ANSWERS FOR THE WHOLE ROOM: everybody accepted, or everybody declined. */
function moveAdminSettle_(before, act, asAdmin, me, body, jobId) {
  /* AN ADMIN'S ACCEPT SETTLES THE WHOLE ROOM. § */
  if (asAdmin && act === ACT.ACCEPT) {
    before.forEach(pp => logEvent({
      jobId, actor: pp.name, role: pp.role, action: ACT.ACCEPT,
      message: 'accepted by ' + me,
      requestId: S(body.requestId) ? S(body.requestId) + '-' + key(pp.name) : '',
    }));
  }
  /* AND A DECLINE CLEARS IT. One Decline names one person; the business turning a booking down
     is turning it down for everybody in it. */
  if (asAdmin && act === ACT.DECLINE) {
    before.forEach(pp => logEvent({
      jobId, actor: me, role: 'admin', action: ACT.DECLINE, target: pp.name,
      message: 'declined by ' + me,
      requestId: S(body.requestId) ? S(body.requestId) + '-d-' + key(pp.name) : '',
    }));
  }
}

/* THE NEW TERMS AN Edit OR Request CARRIES, written to the job's cells — never a price: only `serverPrice_` makes one (owner, 17 Nov). */
function moveEdits_(t, j, act, body) {
  if ((act === ACT.EDIT || act === ACT.REQUEST) && body.edits) {
    const MAP = { subject:'subject', level:'level', day:'weekday', time:'start_time',
                  venue:'venue', students:'max_students' };
    Object.keys(body.edits).forEach(k => {
      const f = MAP[k], v = body.edits[k];
      if (f && v !== '' && v != null) setCell(t, j, f, k === 'time' ? fmtTime(v) : v);
    });
  }
}

/* A FAMILY ACCEPTED A TUTOR: the job closes to others and the rest are declined and told. */
function moveTutorChosen_(t, j, jobId, me, role, others, target) {
  setCell(t, j, 'stealable', 'FALSE');
  others.filter(p2 => key(p2.name) !== key(target.name)).forEach(o => {
    logEvent({ jobId, actor: me, role, action: ACT.DECLINE, target: o.name,
               message: 'another tutor was chosen' });
    /* `booked` both — the decision on an application, which a tutor must not learn by noticing. */
    notify(o.name, 'Not taken forward: ' + S(j.subject),
      'The family chose another tutor this time.\n\n— @family.', 'booked');
  });
  notify(target.name, "You're teaching " + S(j.subject),
    'You were picked for ' + S(j.subject) + '.\n\nLog in to @family. to agree the terms.\n\n— @family.', 'booked');
}

/* TELL WHOEVER DID NOT MOVE, with a heading by the act. */
function moveTell_(j, act, me, text, target, others) {
  const HEAD = { Edit: me + ' changed the terms for ' + S(j.subject) +
                       ' — everyone needs to agree again',
                 Say:  me + ' left a note about ' + S(j.subject),
                 Request: me + ' sent terms for ' + S(j.subject),
                 Accept: 'Accepted: ' + S(j.subject),
                 Decline: 'Not going ahead: ' + S(j.subject),
                 Withdraw: me + ' withdrew from ' + S(j.subject),
                 Pay: 'Paid: ' + S(j.subject) };
  /* ---------- WHICH OF THESE SOMEBODY MAY TURN OFF, BY THE ACT § */
  const tellThese = target ? [target.name] : others.map(p2 => p2.name);
  tellThese.forEach(n => notify(n, HEAD[act] || ('Update on ' + S(j.subject)),
    me + ' ' + act.toLowerCase() + 'ed on ' + S(j.subject) + '.' +
    (text ? '\n\nTheir message:\n"' + text + '"' : '') +
    '\n\nLog in to @family. to respond.\n\n— @family.',
    (act === ACT.ACCEPT || act === ACT.DECLINE || act === ACT.WITHDRAW) ? 'booked' : 'bookings'));
}

/* --- A LESSON (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; 28 Nov: BOOKING WITHOUT PAYMENTS) ------------------------
   A lesson is one Docket event (start, rrule, rdate, exdate, moved) with who (tutor, learner, payer), a place or an online `meet` (a Google Meet
   link, the Join button on every copy) and its price by the one formula (priceFrom, through serverPrice_). No money moves on the site: no checkout,
   no refund, no early-start tick; the owner keeps a private per-term `paid` tick (lessonPaid). Inside the tutor's availability it is confirmed
   at once and the tutor is told (their availability is their yes in advance). Lessons run every week from the start date to the end date, no holiday
   skipped (owner, 28 Nov); a single lesson can be moved. "Make it a lesson" (makeLesson) turns a Docket event into one, the same item:
   it leaves the Docket cell and is kept once, in the learner's `lessons` cell (booking.gs), which every Docket it is shared with reads (lessons);
   money counts only from that day (`from`) to the end date. A guest's booking is a request to the owner (lessonRequest), no sign-in.
   tools/lesson-book.js checks it. */
const LESSON_DMY_ = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const LESSON_DAYS_ = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/* A GOOGLE MEET LINK, or '' (nothing else is shown as a Join button). */
const lessonMeet_ = v => { const m = /^https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}$/.exec(S(v).trim()); return m ? m[0] : ''; };
/* ITS PRICE BY THE RULES (serverPrice_, the site's own priceFrom): pence in all and per lesson, the tutor's pay; null when it cannot be priced. */
function lessonPrice_(b, tutor, dates, minutes) {
  if (!dates.length) return null;
  const d0 = dates[0], wd = (Math.floor(lsMin_(d0) / 1440) + 3) % 7;
  let P = null;
  try {
    P = serverPrice_({ requestedTutor: personDisplayName(tutor), subject: S(b.subject), level: S(b.level), n: 1, location: S(b.venue) || (lessonMeet_(b.meet) ? 'Online' : ''),
      day: LESSON_DAYS_[wd], time: d0.slice(11, 16), hours: minutes / 60, slots: 'x', dates: dates.map(LESSON_DMY_).join(',') });
  } catch (e) { P = null; }
  if (!P || !(N(P.price) > 0)) return null;
  const total = Math.round(N(P.price) * 100);
  return { totalPence: total, perLessonPence: Math.round(total / dates.length), tutorPayPence: Math.round(N(P.tutorPay) * 100) };
}
/* THE LAST LESSON'S DAY (yyyy-mm-dd): the end date asked, else the repeat's UNTIL, else (no repeat) the first lesson's day; '' when a repeat has no end (open-ended, owner 29 Nov). */
function lessonEnd_(body, it) {
  const asked = S(body.end || body.endDate).slice(0, 10), u = /UNTIL=(\d{4})(\d\d)(\d\d)/i.exec(S(it.rrule));
  if (/^\d{4}-\d\d-\d\d$/.test(asked)) return asked;
  if (u) return u[1] + '-' + u[2] + '-' + u[3];
  return S(it.rrule) ? '' : S(it.start).slice(0, 10);
}
function lessonSave_(t, row, list, places, routes) {
  let had = null; try { had = JSON.parse(S(row && row.lessons)); } catch (e) { had = null; }
  /* A PLACE'S OLD TYPED `lead` IS DROPPED (owner, 29 Nov: worked out, never typed); the cached route minutes (`routes`) are kept. */
  const keep = (places || (had && Array.isArray(had.places) ? had.places : [])).map(p => { const o = Object.assign({}, p); delete o.lead; return o; });
  const way = routes || (had && had.routes && typeof had.routes === 'object' ? had.routes : null);
  const cell = JSON.stringify(Object.assign({ v: 1, lessons: list }, keep.length ? { places: keep } : {}, way && Object.keys(way).length ? { routes: way } : {}));
  if (cell.length > LESSONS_CELL_MAX) return 'That would be more lessons than one account holds.';
  /* THE STORING PART is the one store step (items.gs itemPut_, kinds.json cells.lessons). */
  return itemPut_('lessons', row, { lessons: cell });
}
/* WHO, WHEN, WHERE AND WHAT IT COSTS, checked once for a new lesson and for an event made a lesson. `it` is the event (start, rrule, rdate,
   exdate, moved); the result is { error } or { ls, tutor, learner } — the lesson not yet saved. */
function lessonShape_(me, body, it) {
  const admin = rankAtLeast_(me, 'admin');
  /* WHO IT IS FOR: an id, else a child of theirs by name (the booking form's), else themselves. */
  const byName = S(body.learner) ? acceptedChildren(S(me.person_id)).find(c => key(personDisplayName(c)) === key(body.learner) || key(c.first_name) === key(body.learner)) : null;
  const learner = S(body.learnerId) ? findPerson('', S(body.learnerId)) : (byName || me);
  if (!learner) return { error: 'Who is the lesson for?' };
  const yours = p => S(p.person_id) === S(me.person_id) || acceptedChildren(S(me.person_id)).some(c => S(c.person_id) === S(p.person_id));
  /* SIBLINGS (owner, 28 Nov): one lesson, its learners; the first is where it is kept. */
  const more = (Array.isArray(body.learnerIds) ? body.learnerIds : S(body.learnerIds).split(',')).map(x => S(x).trim()).filter(Boolean).map(x => findPerson('', x));
  if (more.some(x => !x)) return { error: 'Who is the lesson for?' };
  const group = [learner].concat(more).filter((x, i, a) => a.findIndex(y => S(y.person_id) === S(x.person_id)) === i);
  const mine = group.every(yours);
  if (!mine && !admin) return { error: 'You can book only for yourself or your own children.', why: 'not-yours' };
  /* THROUGH WHOM (owner, 28 Nov): @family, or another company's name; only an @family lesson is priced. */
  const through = S(body.through || it.through).trim().slice(0, 60) || LESSON_US, ours = lessonOursPure_({ through });
  /* ITS PLACE, one private record (placeId, else a place's name); Online carries the Meet link. */
  const place = placeFindPure_(allPlaces_(), S(body.placeId || it.placeId), S(body.place || body.venue));
  if (S(body.placeId) && !place) return { error: 'That place is not one of yours: add it first.' };
  /* THE PAYER: the booker, or (an admin making it) the one named, else a parent of the learner, else the learner. */
  const named = admin && S(body.payerId) ? findPerson('', S(body.payerId)) : null;
  const payer = named || (admin && !mine ? (acceptedParents(S(learner.person_id))[0] || learner) : me);
  const tutor = findPerson(S(body.tutor), S(body.tutorId));
  if (!tutor || !(hasRole(tutor, 'tutor') || rankAtLeast_(tutor, 'admin'))) return { error: 'Choose a tutor.' };
  if (S(tutor.person_id) === S(learner.person_id)) return { error: 'A tutor cannot book a lesson with themselves.' };
  const minutes = Math.round(N(body.minutes || it.minutes) || 60);
  if (minutes < 15 || minutes > LESSON_MINUTES_MAX) return { error: 'A lesson is 15 minutes to ' + (LESSON_MINUTES_MAX / 60) + ' hours.' };
  if (lsMin_(it.start) == null) return { error: 'When is the first lesson?' };
  if (it.rrule && !/^(RRULE:)?FREQ=(WEEKLY|DAILY)(;[A-Z]+=[A-Z0-9,]+)*$/i.test(it.rrule)) return { error: 'That repeat is not one the calendar reads.' };
  const meet = (place && lessonMeet_(place.meet)) || lessonMeet_(body.meet);
  if (S(body.meet) && !lessonMeet_(body.meet)) return { error: 'An online lesson takes a Google Meet link (https://meet.google.com/…).' };
  /* FROM TODAY (or the first one) TO THE END DATE, EVERY WEEK, NO HOLIDAY SKIPPED: money counts forward only (owner, 28 Nov). */
  /* NO END DATE (owner, 29 Nov): open-ended, every week until stopped; its dates are drawn a year ahead (lessonHorizonPure_), end ''. */
  const end = lessonEnd_(body, it);
  const now = lsIso_(Math.floor(Date.now() / 6e4)), from = now.slice(0, 10);
  const plan = lessonPlanPure_(Object.assign({}, it, { start: lessonFirstFromPure_(it, now) || it.start }), end || lessonHorizonPure_(now));
  if (!end && plan.term) plan.term.name = 'from ' + LESSON_DMY_(plan.term.from);
  const dates = plan.dates.filter(d => d > now);
  if (!plan.term || !dates.length) return { error: 'No lesson falls between the start date and the end date.' };
  /* THE TUTOR'S YES IN ADVANCE, and nobody booked twice. */
  /* WHO CAN TAKE IT (canTakePure_): what they teach, nothing else on those actual dates (tutorBusy_), and time to get there (tutorLead_). */
  const cant = canTakePure_(qualsList_(tutor), body.subject || it.subject, body.level || it.level, dates, minutes, tutorBusy_(tutor, dates[dates.length - 1]), tutorLead_(tutor, place, dates[0]));
  if (cant === 'subject') return { error: personDisplayName(tutor) + ' does not teach that subject at that level.', why: 'not-theirs' };
  if (cant) return { error: personDisplayName(tutor) + ' is not free then (with time to get there): choose a time in a gap in their Docket.', why: 'not-free' };
  /* THE VENUE AND ROOM HELD TO THEIR DECLARATION (kinds.json booking fields), refused when too long, never cut. */
  const lsVenue = place ? S(place.name) : S(body.venue).trim(), lsRoom = S(body.room).trim();
  const lsBad = itemKind_('booking').fields.filter(F => F.f === 'venue' || F.f === 'room').map(F => itemField_(F, F.f === 'venue' ? lsVenue : lsRoom).bad).filter(Boolean);
  if (lsBad.length) return { error: lsBad.join(' '), why: 'fields' };
  const price = ours ? lessonPrice_(Object.assign({}, body, { venue: place ? S(place.name) : S(body.venue), meet }), tutor, dates, minutes) : {};
  if (!price) return { error: 'That lesson could not be priced.' };
  const ex = (Array.isArray(it.exdate) ? it.exdate : []).filter((d, i, a) => a.indexOf(d) === i);
  const ls = Object.assign({}, it, { kind: 'lesson', start: it.start, minutes, rrule: S(it.rrule), rdate: Array.isArray(it.rdate) ? it.rdate : [],
    exdate: ex, moved: Array.isArray(it.moved) ? it.moved : [], dates, term: S(plan.term.name), from, end,
    tutorId: S(tutor.person_id), learnerId: S(learner.person_id), learners: group.map(x => S(x.person_id)), payerId: S(payer.person_id), through, placeId: place ? S(place.id) : '',
    subject: S(body.subject || it.subject).slice(0, 60), level: S(body.level || it.level).slice(0, 40),
    venue: lsVenue, room: lsRoom, meet,
    paid: {}, bookedAt: now }, ours ? { totalPence: price.totalPence, perLessonPence: price.perLessonPence, tutorPayPence: price.tutorPayPence } : {});
  if (!S(ls.title)) ls.title = ('Lesson ' + S(ls.subject)).trim().slice(0, 120);
  return { ls, tutor, learner };
}
/* THE CLASH CHECK AND THE ONE WRITE, under the lock: the lesson into its learner's cell; `also` (in the same lock) e.g. takes the item off a Docket. */
function lessonKeep_(got, also) {
  let saved = null;
  const early = withWriteLock_(() => {
    clearCache();
    const busy = allLessons_().filter(x => S(x.ls.id) !== S(got.ls.id) && (S(x.ls.tutorId) === S(got.ls.tutorId) || S(x.ls.learnerId) === S(got.ls.learnerId))).map(x => x.ls);
    const clash = lessonClashPure_(got.ls.dates, got.ls.minutes, busy);
    if (clash) return jsonOut({ error: 'That clashes with another lesson at ' + clash.replace('T', ' ') + '.', why: 'clash' });
    const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(got.learner.person_id));
    if (also) { const why = also(t); if (why) return jsonOut({ error: why }); }
    const why = lessonSave_(t, row, lessonsOfRow_(row).filter(x => S(x.id) !== S(got.ls.id)).concat([got.ls]));
    if (why) return jsonOut({ error: why });
    saved = got.ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || saved;
}
function lessonTell_(saved, me, tutor) {
  /* THE TUTOR IS TOLD, NOT ASKED; the payer gets the receipt (the site's booking card; a child's carries no price). */
  lessonNotify_(Object.assign({}, saved, { subject: S(saved.subject) || 'Lesson', day: saved.dates[0].slice(0, 10), time: saved.dates[0].slice(11, 16), location: saved.meet ? 'Online' : saved.venue,
    dates: saved.dates.map(d => fmtDate_(d.slice(0, 10), 'short')).join(', '), price: saved.totalPence / 100, requestedTutor: personDisplayName(tutor) }),
    personDisplayName(me), saved.id, true);
}
function postAddLesson_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return postLessonRequest_(body, action, began);
  if (isChild_(me)) return jsonOut({ error: KID_ASK_PARENT, why: 'ask-a-parent' });
  /* NO PREFERENCE (owner, 28 Nov): no tutor named goes to the owner as an unpriced request, priced when a tutor takes it; a named tutor is still checked. */
  if (lessonOpenAsk_(body)) return postLessonRequest_(Object.assign({}, body, { guestName: personDisplayName(me), guestContact: S(me.email) || S(me.phone), member: true }), action, began);
  const it = { id: newId_('L-'), start: S(body.start).slice(0, 16), rrule: S(body.rrule).slice(0, 120),
    rdate: (Array.isArray(body.rdate) ? body.rdate : []).map(S).filter(lsMin_).slice(0, 20) };
  const got = lessonShape_(me, body, it);
  if (got.error) return jsonOut(got);
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) return saved;
  lessonTell_(saved, me, got.tutor);
  return jsonOut({ success: true, lesson: lessonForViewerPure_(saved, lessonViewAs_(me, saved) || 'payer') });
}
/* --- MAKE IT A LESSON (owner, 28 Nov): a Docket event of the asker's becomes a lesson, the same item (its id, title, times and repeats kept); it
   leaves the asker's Docket cell and is kept once, shared to the learner's and the payer's Dockets from today. */
function postMakeLesson_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  if (isChild_(me)) return jsonOut({ error: KID_ASK_PARENT, why: 'ask-a-parent' });
  const items = docketItemsOf_(me), at = items.findIndex(x => x && (S(body.itemId) ? S(x.id) === S(body.itemId) : S(x.title) === S(body.title) && S(x.start) === S(body.start)));
  const it = at >= 0 ? items[at] : null;
  if (!it || lsMin_(it.start) == null) return jsonOut({ error: 'Only an event on your Docket (one with a time) can be made a lesson.', why: 'not-an-event' });
  const ev = JSON.parse(JSON.stringify(it));
  if (!S(ev.id)) ev.id = newId_('L-');
  delete ev.done; delete ev.doneOn;
  const got = lessonShape_(me, body, ev);
  if (got.error) return jsonOut(got);
  const saved = lessonKeep_(got, t => docketTake_(t, me, at, it));
  if (!saved || !saved.id) return saved;
  lessonTell_(saved, me, got.tutor);
  return jsonOut({ success: true, lesson: lessonForViewerPure_(saved, lessonViewAs_(me, saved) || 'payer') });
}
/* A PERSON'S DOCKET ITEMS (their todo cell's one list), read; never throws. */
function docketItemsOf_(p) {
  let got = null; try { got = JSON.parse(S(p && p.todo)); } catch (e) { got = null; }
  return got && Array.isArray(got.lists) ? [].concat(...got.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
}
/* THE ITEM OFF THE DOCKET (it is now the lesson, kept once): '' or why not. */
function docketTake_(t, me, at, it) {
  const row = t.rows.find(r => S(r.person_id) === S(me.person_id));
  let got = null; try { got = JSON.parse(S(row && row.todo)); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return 'Your Docket could not be read.';
  let n = 0, gone = false;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; L.items = L.items.filter(x => { const hit = n++ === at && JSON.stringify(x) === JSON.stringify(it); if (hit) gone = true; return !hit; }); });
  if (!gone) return 'Your Docket changed: open it again and try once more.';
  return setCell(t, row, 'todo', JSON.stringify(got)) ? '' : 'The people tab has no todo column.';
}
/* A BOOKING WITH NO TUTOR NAMED ("No preference", "any" or blank). */
const lessonOpenAsk_ = body => !S(body.tutorId) && (!S(body.tutor) || /^(no preference|any)$/i.test(S(body.tutor)));
/* --- A GUEST'S BOOKING (owner, 28 Nov: "let the booking go through... as uniform as possible"): no sign-in asked; the same form's answers go to
   the owner as a request with the guest's name and contact, and the owner makes it a lesson. Nothing is kept on the site. */
function postLessonRequest_(body, action, began) {
  const name = S(body.guestName).slice(0, 80), contact = S(body.guestContact).slice(0, 120);
  if (!name || !contact) return jsonOut({ error: 'Your name and a phone number or email, so we can reply.', why: 'no-contact' });
  const owner = ownerEmail_();
  if (!owner) return jsonOut({ error: 'The request could not be sent: message us instead.' });
  const lines = [['Name', name], ['Contact', contact], ['For', S(body.learner)], ['Subject', S(body.subject)], ['Level', S(body.level)], ['Tutor', S(body.tutor)],
    ['First lesson', S(body.start).replace('T', ' ')], ['Minutes', S(body.minutes)], ['Repeats', S(body.rrule) ? 'weekly' : 'once'], ['Last lesson', S(body.end)], ['Place', S(body.venue) || (S(body.meet) ? 'Online' : '')],
    ['Note', S(body.message)]].filter(x => S(x[1])).map(x => x[0] + ': ' + S(x[1]).slice(0, 300));
  notify(owner, 'Lesson request: ' + name, (body.member ? 'A family asked for a lesson with no preference of tutor: no tutor is named, so it is unpriced until one takes it.\n\n' : 'A visitor asked for a lesson (not signed in).\n\n') + lines.join('\n') + '\n\nReply to them, then add it as a lesson.\n\n— @family.', 'bookings');
  return jsonOut({ success: true, requested: true });
}
/* --- THE LESSONS A PERSON MAY SEE: their own, their children's, the ones they pay for or teach, and every one for an admin; each as
   lessonForViewerPure_ sends it (a child no money; the paid tick the admin's alone). */
function postLessons_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const out = [], places = allPlaces_(), now = lsIso_(Math.floor(Date.now() / 6e4));
  /* HOW LONG TO GET THERE (owner, 29 Nov: worked out, never typed): each lesson's occurrences in the next fortnight and its next one, each from
     the place before it that day, else home (placeLeads_). */
  const nextOf = ls => lessonOccurPure_(ls, S(ls.end) || lsIso_(Math.floor(Date.now() / 6e4) + 400 * 1440).slice(0, 10)).map(a => S(a).slice(0, 16)).find(a => a >= now) || '';
  const days = [];
  for (let d = 0; d < 15; d++) days.push(lsIso_(Math.floor(Date.now() / 6e4) + d * 1440).slice(0, 10));
  allLessons_().forEach(x => { const n = x.ls.placeId ? nextOf(x.ls) : ''; if (n && days.indexOf(n.slice(0, 10)) < 0) days.push(n.slice(0, 10)); });
  const leads = placeLeads_(placeEventsOn_(days, []));
  allLessons_().forEach(x => { const as = lessonViewAs_(me, x.ls), o = as ? lessonForViewerPure_(x.ls, as) : null;
    if (!o) return;
    const tutor = findPerson('', S(x.ls.tutorId)), named = id => { const p = findPerson('', S(id)); return p ? fmtName_(p) : ''; };
    o.learner = (Array.isArray(x.ls.learners) && x.ls.learners.length > 1 ? x.ls.learners.map(named).filter(Boolean).join(', ') : '') || fmtName_(x.row);
    o.tutor = fmtName_(tutor || ''); o.as = as;
    /* WHO EACH LEARNER CAN BE SWAPPED FOR ON ONE DATE (owner, 29 Nov): their siblings from shared parents (siblingsOf), to the payer and the owner only. */
    if (as === 'payer' || as === 'admin') { o.swaps = {};
      lessonWhoPure_(x.ls, '').forEach(id => { o.swaps[id] = siblingsOf(id).filter(c => as === 'admin' || acceptedChildren(S(me.person_id)).some(k => S(k.person_id) === S(c.person_id)))
        .map(c => ({ id: S(c.person_id), name: fmtName_(c) })); }); }
    /* ITS PLACE to everyone it is shared with (the address is how they get there), never to anyone else. */
    const pl = placeFindPure_(places, S(x.ls.placeId), '');
    if (pl) { const pre = 'L:' + S(x.ls.id) + '@', mine = {}, n = nextOf(x.ls);
      Object.keys(leads).forEach(k => { if (k.indexOf(pre) === 0) mine[k.slice(pre.length)] = leads[k]; });
      o.place = { name: S(pl.name), address: S(pl.address), postcode: S(pl.postcode), leads: mine, lead: n in mine ? mine[n] : (placeOnlinePure_(pl) ? 0 : ROUTE_UNKNOWN_MIN) }; }
    /* THE MONEY ITEMS, derived (the owner's Docket alone): the invoice on the first day, the tutor's pay from lessons taught. */
    if (as === 'admin') {
      const prior = allLessons_().map(y => y.ls).filter(y => S(y.id) !== S(x.ls.id) && lessonOursPure_(y) && S(y.payerId) === S(x.ls.payerId) && S(y.tutorId) === S(x.ls.tutorId) && S(y.end) && S(y.end) < S((x.ls.dates || [])[0] || x.ls.start).slice(0, 10))
        .sort((a, b) => (S(a.end) < S(b.end) ? 1 : -1))[0] || null;
      o.money = lessonMoneyPure_(x.ls, now, { family: named(x.ls.payerId), address: placeWherePure_(findPerson('', S(x.ls.payerId))), tutor: o.tutor }, prior);
    }
    /* AN OPEN-ENDED LESSON (no end date) keeps going: its dates drawn afresh a year ahead of today. */
    if (!S(x.ls.end) && S(x.ls.rrule)) o.dates = lessonOccurPure_(x.ls, lessonHorizonPure_(now)).filter(d => d >= S(x.ls.from || '').slice(0, 10));
    out.push(o); });
  return jsonOut({ success: true, lessons: out });
}
/* --- THE PAID TICK (owner, 28 Nov): per term, the owner's/an admin's private note that the family has paid (off the site); nobody else sees it. */
function postLessonPaid_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !rankAtLeast_(me, 'admin')) return jsonOut({ error: 'Only the owner ticks a lesson paid.', why: 'admin-only' });
  const term = S(body.term).slice(0, 60);
  if (!term) return jsonOut({ error: 'Which term?' });
  let out = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => lessonsOfRow_(r).some(x => S(x.id) === S(body.lessonId)));
    if (!row) return refuse_('err-no-lesson', 'not-found');
    const list = lessonsOfRow_(row), ls = list.find(x => S(x.id) === S(body.lessonId));
    ls.paid = Object.assign({}, ls.paid && typeof ls.paid === 'object' ? ls.paid : {});
    /* THE TUTOR'S PAY TICK ('pay:<lessons taught>') marks every lesson taught so far paid; anything else is a day-stamped tick (the invoice's). */
    const pay = /^pay:(\d+)$/.exec(term);
    if (pay) { if (TRUE_(body.paid)) ls.paid.pay = Math.max(N(ls.paid.pay) || 0, +pay[1]); else delete ls.paid.pay; }
    else if (TRUE_(body.paid)) ls.paid[term] = lsDay_(new Date()); else delete ls.paid[term];
    const why = lessonSave_(t, row, list);
    if (why) return jsonOut({ error: why });
    out = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  if (early) return early;
  return jsonOut({ success: true, lesson: lessonForViewerPure_(out, 'admin') });
}

/* --- A PLACE (owner, 28 Nov): the owner keeps each place once, privately (name, address, postcode, Online's Meet link; the minutes to get there
   are worked out, owner 29 Nov: placeLeadsPure_), in their own
   lessons cell's `places`; lessons point to it. Same id (or name) replaces it. */
function postPlaceSave_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !rankAtLeast_(me, 'admin')) return jsonOut({ error: 'Only the owner keeps places.', why: 'admin-only' });
  const name = S(body.name).trim().slice(0, 80);
  if (!name) return jsonOut({ error: 'What is the place called?' });
  if (S(body.meet) && !lessonMeet_(body.meet)) return jsonOut({ error: 'An online place takes a Google Meet link (https://meet.google.com/...).' });
  let out = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(me.person_id));
    let c = null; try { c = JSON.parse(S(row && row.lessons)); } catch (e) { c = null; }
    const list = c && Array.isArray(c.places) ? c.places : [], was = placeFindPure_(list, S(body.id), name);
    const p = { id: was ? S(was.id) : newId_('PL-'), name, address: S(body.address).slice(0, 160),
      postcode: S(body.postcode).toUpperCase().slice(0, 10), meet: lessonMeet_(body.meet) };
    const why = lessonSave_(t, row, lessonsOfRow_(row), list.filter(x => x !== was).concat([p]));
    if (why) return jsonOut({ error: why });
    out = p;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || jsonOut({ success: true, place: out });
}
/* --- ONE DATE'S LEARNER SWAPPED (owner, 28 Nov: a sibling instead, that date only): a RECURRENCE-ID override in `moved`
   ('<start>=<start>=<out>><in>'); the payer (a parent of both) or the owner. The price is not changed (a swap is the same lesson). */
function postLessonSwap_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const at = S(body.date).slice(0, 16), out_ = S(body.out), in_ = S(body.in);
  let res = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => lessonsOfRow_(r).some(x => S(x.id) === S(body.lessonId)));
    if (!row) return refuse_('err-no-lesson', 'not-found');
    const list = lessonsOfRow_(row), ls = list.find(x => S(x.id) === S(body.lessonId)), as = lessonViewAs_(me, ls);
    if (as !== 'payer' && as !== 'admin') return jsonOut({ error: 'Only the family who pays, or the owner, can swap who comes.', why: 'not-yours' });
    if (lessonOccurPure_(ls, S(ls.end)).indexOf(at) < 0) return jsonOut({ error: 'There is no lesson then.' });
    if (lessonWhoPure_(ls, at).indexOf(out_) < 0) return jsonOut({ error: 'They are not coming to that lesson.' });
    /* A SIBLING, DERIVED (owner, 29 Nov): someone who shares a parent with the one swapped out (family_link, siblingsOf), never typed. */
    const kid = findPerson('', in_);
    if (!kid || !siblingsOf(out_).some(c => S(c.person_id) === in_) || (as !== 'admin' && !acceptedChildren(S(me.person_id)).some(c => S(c.person_id) === in_)))
      return jsonOut({ error: 'Swap in only a brother or sister of theirs.', why: 'not-yours' });
    const same = x => { const p = S(x).split('='); return !!p[2] && (S(p[1]) || S(p[0])).slice(0, 16) === at && p[2].split('>')[0] === out_; };
    ls.moved = (Array.isArray(ls.moved) ? ls.moved : []).filter(x => !same(x)).concat([at + '=' + at + '=' + out_ + '>' + in_]);
    const why = lessonSave_(t, row, list);
    if (why) return jsonOut({ error: why });
    res = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || jsonOut({ success: true, lesson: lessonForViewerPure_(res, lessonViewAs_(me, res) || 'payer') });
}

/* THE PAYER'S RECEIPT AND THE TUTOR'S NOTE for a new lesson (addLesson): the tutor is told, never asked (owner, 27 Nov). */
function lessonNotify_(body, me, jobId, named) {
  /* THE CLIENT'S RECEIPT — `booked`, essential: it carries the total they asked to pay. THE ONE CARD MAKER (`renderCard`, copied
     js/cards-render.js, run as it stands) with the email's `inline: 'text'`, never lines of our own; read as its reader, so a child's carries no price. */
  /* ITS PARTS ARE THE SITE CARD'S (kinds.json booking `card.record`, said by `card.letter.words`), their fields picked from the body by `cardLetterRow_`. */
  const card = cardLetterRow_('booking', body);
  const mine = findPerson(me);
  notify(me, 'Booked 🎉',
    'Thanks for booking ' + S(body.subject) + ' with @family.\n\n' +
    renderCard({ kind: 'booking', inline: 'text', row: card, see: { kid: isChild_(mine) } }) + '\n\n— @family.', 'booked');
  /* ---------- AND THE NAMED TUTOR'S — `booked` TOO, WHICH THE SURVEY OF 9 OCT HAD AS OPTIONAL § */
  if (named) {
    /* THE BOOKER BY `fmtName_`: a child's surname never leaves the server. The tutor's card has no price — the family's money is theirs. */
    const who = fmtName_(mine || me);
    deliver_(S(body.requestedTutor), 'bookings', { push: { title: 'New lesson: ' + S(body.subject),
      body: who + ' · ' + fmtDate_(body.day, 'day') + ' ' + fmtDate_(body.time, 'time'), link: 'lesson:' + jobId } });
    notify(S(body.requestedTutor),
      'New lesson: ' + S(body.subject) + ' — ' + who,
      who + ' has booked a lesson with you.\n\n' + renderCard({ kind: 'booking', inline: 'text', row: Object.assign({}, card, { dates: '' }), see: { prices: false } }) + '\n' +
      (S(body.message) ? '\nTheir message:\n"' + S(body.message) + '"\n' : '') +
      '\nIt is inside your availability, so it is booked: nothing to answer.\n\n— @family.', 'booked');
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
    personId: S(me.person_id), personName: personDisplayName(me),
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
    message: 'session ended by ' + by,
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
