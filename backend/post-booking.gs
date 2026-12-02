/* post-booking.gs: doPost's handlers for payments, rooms, moves, requests, jobs and the waitlist (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* `saveTopics` WAS HERE. It wrote `ticks_1…3` on a person's row and nothing on the phone has ever
   called it; the columns went with the people tab's redesign (see `SCHEMA.people`). */


/* ---------- `toggleTopicTick` WAS HERE § */

/* ---------- `toggleVenueComfort` WAS HERE § */

/* PAYMENT WAS HERE: lessons take no payment on the site (owner, 28 Nov); the Stripe checkout and its return went 30 Nov. */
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

/* THE NEW TERMS AN Edit OR Request CARRIES, written to the job's cells — never a price: only `serverPrice_` makes one (owner, 17 Nov). */
function moveEdits_(t, j, act, body) {
  if ((act === ACT.EDIT || act === ACT.REQUEST) && body.edits) {
    /* AN EDIT NAMES THE JOB'S OWN COLUMNS (the schema's words, no second name for them). because: word:derive (a second name for a column is work that helps nobody) */
    const MAY = ['subject', 'level', 'weekday', 'start_time', 'venue', 'max_students'];
    Object.keys(body.edits).forEach(k => {
      const v = body.edits[k];
      if (MAY.indexOf(k) !== -1 && v !== '' && v != null) setCell(t, j, k, k === 'start_time' ? fmtTime(v) : v);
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
   money counts only from that day (`from`) to the end date. A guest is asked to sign in (owner, 30 Nov).
   tools/lesson-book.js checks it. */
const LESSON_DMY_ = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const LESSON_DAYS_ = SHARED_SETTINGS.days.map(([, day]) => day);
/* A GOOGLE MEET LINK, or '' (nothing else is shown as a Join button). */
const lessonMeet_ = v => { const m = /^https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}$/.exec(S(v).trim()); return m ? m[0] : ''; };
/* ITS PRICE BY THE RULES (serverPrice_, the site's own priceFrom): pence in all and per lesson, the tutor's pay; null when it cannot be priced. */
function lessonPrice_(b, tutor, dates, minutes, n) {
  if (!dates.length) return null;
  const d0 = dates[0], wd = (Math.floor(lsMin_(d0) / 1440) + 3) % 7;
  let P = null;
  try {
    P = serverPrice_({ requestedTutor: personDisplayName(tutor), subject: S(b.subject), level: S(b.level), n: n || 1, location: S(b.venue) || (lessonMeet_(b.meet) ? 'Online' : ''),
      day: LESSON_DAYS_[wd], time: d0.slice(11, 16), hours: minutes / 60, slots: 'x', dates: dates.map(LESSON_DMY_).join(',') });
  } catch (e) { P = null; }
  if (!P || !(N(P.price) > 0)) return null;
  const total = Math.round(N(P.price) * 100);
  return { totalPence: total, perLessonPence: Math.round(total / dates.length), tutorPayPence: Math.round(N(P.tutorPay) * 100) };
}
/* THE LAST LESSON'S DAY (yyyy-mm-dd): the end date asked, else the repeat's UNTIL, else (no repeat) the first lesson's day; '' when a repeat has no end (open-ended, owner 29 Nov). */
function lessonEnd_(body, it) {
  const asked = S(body.end || body.endDate).slice(0, ISO_DAY_LEN), u = /UNTIL=(\d{4})(\d\d)(\d\d)/i.exec(S(it.rrule)); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  if (/^\d{4}-\d\d-\d\d$/.test(asked)) return asked;
  if (u) return u[1] + '-' + u[2] + '-' + u[3];
  return S(it.rrule) ? '' : S(it.start).slice(0, ISO_DAY_LEN);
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
  lessonNotify_(Object.assign({}, saved, { subject: S(saved.subject) || 'Lesson', day: saved.dates[0].slice(0, ISO_DAY_LEN), time: saved.dates[0].slice(ISO_DAY_LEN + 1, ISO_MIN_LEN), location: saved.meet ? 'Online' : (placeNameOf_(placeFindPure_(allPlaces_(), S(saved.placeId), '')) || saved.venue),
    dates: saved.dates.map(d => fmtDate_(d.slice(0, ISO_DAY_LEN), 'short')).join(', '), price: saved.totalPence / 100, requestedTutor: personDisplayName(tutor) }), // because: word:agree (persons agree to do things in return for something; time is limited), persons (the payer is told the figure agreed)
    personDisplayName(me), saved.id, true);
}
function postAddLesson_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  if (isChild_(me)) return jsonOut({ error: KID_ASK_PARENT, why: 'ask-a-parent' });
  /* NO PREFERENCE (owner, 28 Nov): no tutor named goes to the owner as an unpriced request, priced when a tutor takes it; a named tutor is still checked. */
  if (lessonOpenAsk_(body)) return postLessonRequest_(Object.assign({}, body, { guestName: personDisplayName(me), guestContact: S(me.email) || S(me.phone) }), action, began);
  const it = { id: newId_('L-'), start: S(body.start).slice(0, ISO_MIN_LEN), rrule: S(body.rrule).slice(0, LINE_MAX), // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    rdate: (Array.isArray(body.rdate) ? body.rdate : []).map(S).filter(lsMin_) };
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
  dkCycleSet_(got);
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
/* --- A REQUEST WITH NO TUTOR NAMED (owner, 28 Nov): a signed-in family's answers go to the owner with their name and contact; the owner makes it a lesson. */
function postLessonRequest_(body, action, began) {
  const name = S(body.guestName).slice(0, NAME_MAX), contact = S(body.guestContact).slice(0, LINE_MAX);
  if (!name || !contact) return jsonOut({ error: 'Your name and a phone number or email, so we can reply.', why: 'no-contact' });
  const owner = ownerEmail_();
  if (!owner) return jsonOut({ error: 'The request could not be sent: message us instead.' });
  const lines = [['Name', name], ['Contact', contact], ['For', S(body.learner)], ['Subject', S(body.subject)], ['Level', S(body.level)], ['Tutor', S(body.tutor)],
    ['First lesson', S(body.start).replace('T', ' ')], ['Minutes', S(body.minutes)], ['Repeats', S(body.rrule) ? 'weekly' : 'once'], ['Last lesson', S(body.end)], ['Place', S(body.venue) || (S(body.meet) ? 'Online' : '')],
    ['Note', S(body.message)]].filter(x => S(x[1])).map(x => x[0] + ': ' + S(x[1]).slice(0, NOTE_MAX)); // because: should (least work: time spent on work that helps nobody is taken from what should asks)
  notify(owner, 'Lesson request: ' + name, 'A family asked for a lesson with no preference of tutor: no tutor is named, so it is unpriced until one takes it.\n\n' + lines.join('\n') + '\n\nReply to them, then add it as a lesson.\n\n— @family.', 'bookings');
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
  const nextOf = ls => lessonOccurPure_(ls, S(ls.end) || lsIso_(Math.floor(Date.now() / 6e4) + 400 * 1440).slice(0, ISO_DAY_LEN)).map(a => S(a).slice(0, ISO_MIN_LEN)).find(a => a >= now) || ''; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const days = [];
  for (let d = 0; d < 15; d++) days.push(lsIso_(Math.floor(Date.now() / 6e4) + d * 1440).slice(0, ISO_DAY_LEN));
  allLessons_().forEach(x => { const n = x.ls.placeId ? nextOf(x.ls) : ''; if (n && days.indexOf(n.slice(0, ISO_DAY_LEN)) < 0) days.push(n.slice(0, ISO_DAY_LEN)); });
  const leads = placeLeads_(placeEventsOn_(days, []));
  allLessons_().forEach(x => { const as = lessonViewAs_(me, x.ls), o = as ? lessonForViewerPure_(x.ls, as) : null;
    if (!o) return;
    const tutor = findPerson('', S(x.ls.tutorId)), named = id => { const p = findPerson('', S(id)); return p ? fmtName_(p) : ''; };
    o.learner = (Array.isArray(x.ls.learners) && x.ls.learners.length > 1 ? x.ls.learners.map(named).filter(Boolean).join(', ') : '') || fmtName_(x.row);
    o.tutor = fmtName_(tutor || ''); o.as = as;
    /* ITS HEADING, worked out on each read, never stored: who learns, and what (an id is never what a card is called). because: persons (marks that mean things to other persons) */
    if (!S(o.title)) o.title = lessonHeading_(o.learner, x.ls.subject); // js/shared-names.js
    /* A VARYING LESSON'S LEARNERS BY NAME, for "who came" (owner, 30 Nov). */
    if (x.ls.varies) o.who = lessonAllWhoPure_(x.ls).map(id => { const p = findPerson('', id); return { id, name: p ? S(p.first_name) || fmtName_(p) : id }; });
    /* WHO EACH LEARNER CAN BE SWAPPED FOR ON ONE DATE (owner, 29 Nov): their siblings from shared parents (siblingsOf), to the payer and the owner only. */
    if (as === 'payer' || as === 'admin') { o.swaps = {};
      lessonWhoPure_(x.ls, '').forEach(id => { o.swaps[id] = siblingsOf(id).filter(c => as === 'admin' || acceptedChildren(S(me.person_id)).some(k => S(k.person_id) === S(c.person_id)))
        .map(c => ({ id: S(c.person_id), name: fmtName_(c) })); }); }
    /* ITS PLACE to everyone it is shared with (the address is how they get there), never to anyone else. */
    const pl = placeFindPure_(places, S(x.ls.placeId), '');
    if (pl) { const pre = 'L:' + S(x.ls.id) + '@', mine = {}, n = nextOf(x.ls);
      Object.keys(leads).forEach(k => { if (k.indexOf(pre) === 0) mine[k.slice(pre.length)] = leads[k]; });
      o.venue = placeNameOf_(pl);
      o.place = { name: placeNameOf_(pl), address: S(pl.address), postcode: S(pl.postcode), leads: mine, lead: n in mine ? mine[n] : (placeOnlinePure_(pl) ? 0 : ROUTE_UNKNOWN_MIN) }; }
    /* THE MONEY ITEMS, derived (the owner's Docket alone): the invoice on the first day, the tutor's pay from lessons taught. */
    /* WHAT IS OWED (task, 1 Dec; because: word:law (the law where persons are sets who looks after a child and what may be agreed)): the payer and the owner see the open invoice as `owesPence` and `dueOn`, from the one money rule;
       a lesson through another business (Young Giants, Personal: lessonOursPure_) makes none, and a child is never the payer. */
    if (as === 'admin' || as === 'payer') {
      const prior = allLessons_().map(y => y.ls).filter(y => S(y.id) !== S(x.ls.id) && lessonOursPure_(y) && S(y.payerId) === S(x.ls.payerId) && S(y.tutorId) === S(x.ls.tutorId) && S(y.end) && S(y.end) < S((x.ls.dates || [])[0] || x.ls.start).slice(0, ISO_DAY_LEN))
        .sort((a, b) => (S(a.end) < S(b.end) ? 1 : -1))[0] || null;
      const money = lessonMoneyPure_(x.ls, now, { family: named(x.ls.payerId), address: placeWherePure_(findPerson('', S(x.ls.payerId))), tutor: o.tutor }, prior),
        owe = money.find(m => m.kind === 'invoice' && !m.done);
      if (as === 'admin') o.money = money;
      if (owe) { o.owesPence = owe.pence; o.dueOn = owe.due; }
    }
    /* AN OPEN-ENDED LESSON (no end date) keeps going: its dates drawn afresh a year ahead of today. */
    if (!S(x.ls.end) && S(x.ls.rrule)) o.dates = lessonOccurPure_(x.ls, lessonHorizonPure_(now)).filter(d => d >= S(x.ls.from || '').slice(0, ISO_DAY_LEN));
    out.push(o); });
  return jsonOut({ success: true, lessons: out });
}
/* --- THE PAID TICK (owner, 28 Nov): per term, the owner's/an admin's private note that the family has paid (off the site); nobody else sees it. */
function postLessonPaid_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !rankAtLeast_(me, 'admin')) return jsonOut({ error: 'Only the owner ticks a lesson paid.', why: 'admin-only' });
  const term = S(body.term).slice(0, LINE_MAX);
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
  const name = S(body.name).trim().slice(0, NAME_MAX);
  if (!name) return jsonOut({ error: 'What is the place called?' });
  if (S(body.meet) && !lessonMeet_(body.meet)) return jsonOut({ error: 'An online place takes a Google Meet link (https://meet.google.com/...).' });
  let out = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(me.person_id));
    let c = null; try { c = JSON.parse(S(row && row.lessons)); } catch (e) { c = null; }
    const list = c && Array.isArray(c.places) ? c.places : [], was = placeFindPure_(list, S(body.id), name);
    const p = { id: was ? S(was.id) : newId_('PL-'), name, address: S(body.address).slice(0, NOTE_MAX),
      postcode: S(body.postcode).toUpperCase().slice(0, SHARED_SETTINGS.limits.postcodeMax), meet: lessonMeet_(body.meet) };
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
  const at = S(body.date).slice(0, ISO_MIN_LEN), out_ = S(body.out), in_ = S(body.in);
  let res = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => lessonsOfRow_(r).some(x => S(x.id) === S(body.lessonId)));
    if (!row) return refuse_('err-no-lesson', 'not-found');
    const list = lessonsOfRow_(row), ls = list.find(x => S(x.id) === S(body.lessonId)), as = lessonViewAs_(me, ls);
    if (as !== 'payer' && as !== 'admin') return jsonOut({ error: 'Only the family who pays, or the owner, can swap who comes.', why: 'not-yours' });
    if (lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(lsIso_(Math.floor(Date.now() / 6e4)))).indexOf(at) < 0) return jsonOut({ error: 'There is no lesson then.' });
    if (lessonWhoPure_(ls, at).indexOf(out_) < 0) return jsonOut({ error: 'They are not coming to that lesson.' });
    /* A SIBLING, DERIVED (owner, 29 Nov): someone who shares a parent with the one swapped out (family_link, siblingsOf), never typed. */
    const kid = findPerson('', in_);
    if (!kid || !siblingsOf(out_).some(c => S(c.person_id) === in_) || (as !== 'admin' && !acceptedChildren(S(me.person_id)).some(c => S(c.person_id) === in_)))
      return jsonOut({ error: 'Swap in only a brother or sister of theirs.', why: 'not-yours' });
    const same = x => { const p = S(x).split('='); return !!p[2] && (S(p[1]) || S(p[0])).slice(0, ISO_MIN_LEN) === at && p[2].split('>')[0] === out_; }; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    ls.moved = (Array.isArray(ls.moved) ? ls.moved : []).filter(x => !same(x)).concat([at + '=' + at + '=' + out_ + '>' + in_]);
    const why = lessonSave_(t, row, list);
    if (why) return jsonOut({ error: why });
    res = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || jsonOut({ success: true, lesson: lessonForViewerPure_(res, lessonViewAs_(me, res) || 'payer') });
}

/* --- WHO CAME TO ONE SESSION, AND FOR HOW LONG (owner, 30 Nov: a varying lesson): `came` 'P1:60,P2:0' (minutes each; blank puts back the
   default, everyone for the whole lesson), only its possible learners; the payer, the tutor or the owner. Price and pay follow (lessonSessionPure_). */
function postLessonCame_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const at = S(body.date).slice(0, ISO_MIN_LEN);
  let res = null;
  const early = withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people), row = t.rows.find(r => lessonsOfRow_(r).some(x => S(x.id) === S(body.lessonId)));
    if (!row) return refuse_('err-no-lesson', 'not-found');
    const list = lessonsOfRow_(row), ls = list.find(x => S(x.id) === S(body.lessonId)), as = lessonViewAs_(me, ls);
    if (ITEM_CELL_KINDS.lessons.viewers.came.indexOf(as) < 0) return jsonOut({ error: 'Only the family who pays, the tutor or the owner can say who came.', why: 'not-yours' });
    if (!ls.varies) return jsonOut({ error: 'This lesson has the same learners every week.' });
    if (lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(lsIso_(Math.floor(Date.now() / 6e4)))).map(d => S(d).slice(0, ISO_MIN_LEN)).indexOf(at) < 0) return jsonOut({ error: 'There is no lesson then.' }); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    const full = Math.round(N(ls.minutes) || 60), may = lessonAllWhoPure_(ls), rec = {};
    const parts = S(body.came).split(',').map(x => x.trim()).filter(Boolean);
    for (const p of parts) { const m = /^([^:]+):(\d+)$/.exec(p);
      if (!m || may.indexOf(m[1]) < 0) return jsonOut({ error: 'Only this lesson\'s learners can be marked.' });
      if (+m[2] > full) return jsonOut({ error: 'Nobody comes for longer than the lesson.' });
      rec[m[1]] = +m[2]; }
    ls.came = Object.assign({}, ls.came && typeof ls.came === 'object' ? ls.came : {});
    if (parts.length) ls.came[at] = rec; else delete ls.came[at];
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
