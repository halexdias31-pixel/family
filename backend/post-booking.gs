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
  const teaches = participantsOf(S(j.job_id)).some(p2 => p2.seat === 'tutor' && key(p2.name) === key(personDisplayName(me)));
  if (!rankAtLeast_(me, 'admin') && !teaches) return jsonOut({ error: text_('msg-only-an-admin-or-the-tutor') });
  const roomNo = itemPut_('booking', j, { room: S(body.room).trim() });
  if (roomNo) return jsonOut({ error: roomNo });
  logEvent({ jobId: S(j.job_id), actor: personDisplayName(me), action: 'room', message: S(body.room).trim() });
  clearCache();
  return jsonOut({ success: true });
}

/* THE BOOKING MOVES (Request, Accept, Decline, Withdraw, Pay) WERE HERE: a booking is booked at once (owner, 3 Dec, book-at-once). */

/* --- A LESSON (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; 28 Nov: BOOKING WITHOUT PAYMENTS) ------------------------
   A lesson is one Docket event (start, rrule, rdate, exdate, moved) with who (tutor, learner, payer), a place or an online `meet` (a Google Meet
   link, the Join button on every copy) and its price by the one formula (priceFrom, through serverPrice_). No money moves on the site: no checkout,
   no refund, no early-start tick; the owner keeps a private per-term `paid` tick (lessonPaid). Inside the tutor's availability it is confirmed
   at once and the tutor is told (their availability is their yes in advance). Lessons run every week from the start date to the end date, no holiday
   skipped (owner, 28 Nov); a single lesson can be moved. "Make it a lesson" (makeLesson) turns a Docket event into one, the same item:
   it leaves the Docket cell and is kept once, a lesson thing (store-lessons.gs), which every Docket in its set reads (lessons);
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
/* THE CLASH CHECK AND THE ONE WRITE, under the lock: the lesson into its learner's cell; `also` (in the same lock) e.g. takes the item off a Docket. */
function lessonKeep_(got, also) {
  let saved = null;
  const early = withWriteLock_(() => {
    clearCache();
    const busy = allLessons_().filter(x => S(x.ls.id) !== S(got.ls.id) && (S(x.ls.tutorId) === S(got.ls.tutorId) || S(x.ls.learnerId) === S(got.ls.learnerId))).map(x => x.ls);
    const clash = lessonClashPure_(got.ls.dates, got.ls.minutes, busy);
    if (clash) return jsonOut({ error: text_('msg-that-clashes-with-another-lesson-at', { v1: clash.replace('T', ' ') }), why: 'clash' });
    if (also) { const why = also(read(TAB.people)); if (why) return jsonOut({ error: why }); }
    const why = lessonPut_(got.ls);
    if (why) return jsonOut({ error: why });
    saved = got.ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || saved;
}
function lessonTell_(saved, me, tutor) {
  /* THE TUTOR IS TOLD, NOT ASKED; the payer gets the receipt (the site's booking card; a child's carries no price). */
  lessonNotify_(Object.assign({}, saved, { subject: S(saved.subject) || 'Lesson', day: saved.dates[0].slice(0, ISO_DAY_LEN), time: saved.dates[0].slice(ISO_DAY_LEN + 1, ISO_MIN_LEN), location: saved.meet ? 'Online' : (placeNameOf_(placeFindPure_(allPlaces_(), S(saved.placeId), '')) || saved.venue),
    dates: saved.dates.map(d => fmtDate_(d.slice(0, ISO_DAY_LEN), 'short')).join(', '), price: N(lessonFlatPure_(saved).totalPence) / 100, requestedTutor: personDisplayName(tutor) }), // because: word:agree (persons agree to do things in return for something; time is limited), persons (the payer is told the figure agreed)
    personDisplayName(me), saved.id, true);
}
/* `quiet` (the booking inbox, owner 3 Dec): a booking the keeper enters through the inbox is told by the keeper himself, so nothing is sent. */
function postAddLesson_(body, action, began, quiet) {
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
  if (!quiet) lessonTell_(saved, me, got.tutor);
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
  if (!it || lsMin_(it.start) == null) return jsonOut({ error: text_('msg-only-an-event-on-your-docket'), why: 'not-an-event' });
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
  tickCycleSet_(got);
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
  if (!name || !contact) return jsonOut({ error: text_('msg-your-name-and-a-phone-number'), why: 'no-contact' });
  const owner = ownerEmail_();
  if (!owner) return jsonOut({ error: text_('msg-the-request-could-not-be-sent') });
  const lines = [['Name', name], ['Contact', contact], ['For', S(body.learner)], ['Subject', S(body.subject)], ['Level', S(body.level)], ['Tutor', S(body.tutor)],
    ['First lesson', S(body.start).replace('T', ' ')], ['Minutes', S(body.minutes)], ['Repeats', S(body.rrule) ? 'weekly' : 'once'], ['Last lesson', S(body.end)], ['Place', S(body.venue) || (S(body.meet) ? 'Online' : '')],
    ['Note', S(body.message)]].filter(x => S(x[1])).map(x => x[0] + ': ' + S(x[1]).slice(0, NOTE_MAX)); // because: should.now (each line only as long as a person needs)
  notify(owner, () => text_('mail-request-subject', { name: name }), () => text_('mail-request-body', { lines: lines.join('\n'), brand: BRAND_NAME }), 'bookings');
  return jsonOut({ success: true, requested: true });
}
/* --- THE LESSONS A PERSON MAY SEE: their own, their children's, the ones they pay for or teach, and every one for an admin; each as
   lessonForViewerPure_ sends it (a child no money; the paid tick the admin's alone). */
function postLessons_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const out = [], places = allPlaces_(), now = tickIso_(Math.floor(Date.now() / 6e4));
  /* HOW LONG TO GET THERE (owner, 29 Nov: worked out, never typed): on the day of each lesson's next one, from the place before it that day,
     else home (placeLeads_). because: should.now (show only what they need now: a fortnight's window was a span no fact gives) */
  const nextOf = ls => lessonOccurPure_(ls, S(ls.end) || tickIso_(Math.floor(Date.now() / 6e4) + 400 * 1440).slice(0, ISO_DAY_LEN)).map(a => S(a).slice(0, ISO_MIN_LEN)).find(a => a >= now) || ''; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const days = [];
  allLessons_().forEach(x => { const n = x.ls.placeId ? nextOf(x.ls) : ''; if (n && days.indexOf(n.slice(0, ISO_DAY_LEN)) < 0) days.push(n.slice(0, ISO_DAY_LEN)); });
  const leads = placeLeads_(placeEventsOn_(days, []));
  allLessons_().forEach(x => { const as = lessonViewAs_(me, x.ls), o = as ? lessonForViewerPure_(x.ls, as) : null;
    if (!o) return;
    const tutor = findPerson('', S(x.ls.tutorId)), named = id => { const p = findPerson('', S(id)); return p ? fmtName_(p) : ''; };
    o.learner = (Array.isArray(x.ls.learners) && x.ls.learners.length > 1 ? x.ls.learners.map(named).filter(Boolean).join(', ') : '') || named(x.ls.learnerId);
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
  if (!me || !rankAtLeast_(me, 'admin')) return jsonOut({ error: text_('msg-only-the-owner-ticks-a-lesson'), why: 'admin-only' });
  const term = S(body.term).slice(0, LINE_MAX);
  if (!term) return jsonOut({ error: text_('msg-which-term') });
  let out = null;
  const early = withWriteLock_(() => {
    clearCache();
    const ls = lessonFind_(body.lessonId);
    if (!ls) return refuse_('err-no-lesson', 'not-found');
    ls.paid = Object.assign({}, ls.paid && typeof ls.paid === 'object' ? ls.paid : {});
    /* THE TUTOR'S PAY TICK ('pay:<lessons taught>') marks every lesson taught so far paid; anything else is a day-stamped tick (the invoice's). */
    const pay = /^pay:(\d+)$/.exec(term);
    if (pay) { if (TRUE_(body.paid)) ls.paid.pay = Math.max(N(ls.paid.pay) || 0, +pay[1]); else delete ls.paid.pay; }
    else if (TRUE_(body.paid)) ls.paid[term] = lsDay_(new Date()); else delete ls.paid[term];
    const why = lessonPut_(ls);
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
  if (!me || !rankAtLeast_(me, 'admin')) return jsonOut({ error: text_('msg-only-the-owner-keeps-places'), why: 'admin-only' });
  const name = S(body.name).trim().slice(0, NAME_MAX);
  if (!name) return jsonOut({ error: text_('msg-what-is-the-place-called') });
  if (S(body.meet) && !lessonMeet_(body.meet)) return jsonOut({ error: text_('msg-an-online-place-takes-a-google') });
  let out = null;
  const early = withWriteLock_(() => {
    clearCache();
    const was = placeFindPure_(placesOf_(me.person_id), S(body.id), name);
    const p = { id: was ? S(was.id) : newId_('PL-'), name, address: S(body.address).slice(0, NOTE_MAX),
      postcode: S(body.postcode).toUpperCase().slice(0, SHARED_SETTINGS.limits.postcodeMax), meet: lessonMeet_(body.meet) };
    const why = placePut_(p, me.person_id);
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
    const ls = lessonFind_(body.lessonId);
    if (!ls) return refuse_('err-no-lesson', 'not-found');
    const as = lessonViewAs_(me, ls);
    if (as !== 'payer' && as !== 'admin') return jsonOut({ error: text_('msg-only-the-family-who-pays-or'), why: 'not-yours' });
    if (lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(tickIso_(Math.floor(Date.now() / 6e4)))).indexOf(at) < 0) return jsonOut({ error: text_('msg-there-is-no-lesson-then') }); // because: should.once (no lesson at that minute)
    if (lessonWhoPure_(ls, at).indexOf(out_) < 0) return jsonOut({ error: text_('msg-they-are-not-coming-to-that') });
    /* A SIBLING, DERIVED (owner, 29 Nov): someone who shares a parent with the one swapped out (family_link, siblingsOf), never typed. */
    const kid = findPerson('', in_);
    if (!kid || !siblingsOf(out_).some(c => S(c.person_id) === in_) || (as !== 'admin' && !acceptedChildren(S(me.person_id)).some(c => S(c.person_id) === in_)))
      return jsonOut({ error: text_('msg-swap-in-only-a-brother-or'), why: 'not-yours' });
    const same = x => { const p = S(x).split('='); return !!p[2] && (S(p[1]) || S(p[0])).slice(0, ISO_MIN_LEN) === at && p[2].split('>')[0] === out_; }; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    ls.moved = (Array.isArray(ls.moved) ? ls.moved : []).filter(x => !same(x)).concat([at + '=' + at + '=' + out_ + '>' + in_]);
    const why = lessonPut_(ls);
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
    const ls = lessonFind_(body.lessonId);
    if (!ls) return refuse_('err-no-lesson', 'not-found');
    const as = lessonViewAs_(me, ls);
    if (ITEM_CELL_KINDS.lessons.viewers.came.indexOf(as) < 0) return jsonOut({ error: text_('msg-only-the-family-who-pays-the'), why: 'not-yours' });
    if (!ls.varies) return jsonOut({ error: text_('msg-this-lesson-has-the-same-learners') });
    if (lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(tickIso_(Math.floor(Date.now() / 6e4)))).map(d => S(d).slice(0, ISO_MIN_LEN)).indexOf(at) < 0) return jsonOut({ error: text_('msg-there-is-no-lesson-then') }); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    const full = Math.round(N(ls.minutes) || 60), may = lessonAllWhoPure_(ls), rec = {};
    const parts = S(body.came).split(',').map(x => x.trim()).filter(Boolean);
    for (const p of parts) { const m = /^([^:]+):(\d+)$/.exec(p);
      if (!m || may.indexOf(m[1]) < 0) return jsonOut({ error: text_('msg-only-this-lesson-s-learners-can') });
      if (+m[2] > full) return jsonOut({ error: text_('msg-nobody-comes-for-longer-than-the') });
      rec[m[1]] = +m[2]; }
    ls.came = Object.assign({}, ls.came && typeof ls.came === 'object' ? ls.came : {});
    if (parts.length) ls.came[at] = rec; else delete ls.came[at];
    const why = lessonPut_(ls);
    if (why) return jsonOut({ error: why });
    res = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || jsonOut({ success: true, lesson: lessonForViewerPure_(res, lessonViewAs_(me, res) || 'payer') });
}
/* ONE RECORD OF WHAT A PERSON CHOSE ON A LESSON (owner, 4 Dec: a cancel or an end is a record its set sees): an events_log row
   { at, who, kind, what, item things:<id>, data }, one more, never in place of one. because: site.holds */
function lessonRecord_(who, kind, what, id, data) {
  const ev = storeImg_(TAB.events_log, []);
  if (!ev.sheet) return;
  const cells = { at: new Date(), who: S(who), kind, what, item: TAB.things + ':' + S(id), data: JSON.stringify(data || {}) };
  ev.sheet.appendRow(ev.headers.map(h => (cells[h] === undefined ? '' : cells[h])));
}
/* --- ONE LESSON CANCELLED, IN ONE TAP (owner, 4 Dec): the occurrence at `date` joins the lesson's `exdate`; tapping it again (its pill filled)
   takes it back. One events_log record each way; the lesson row's set (its tutor, learners, carers and the keeper) sees it, as they see
   the lesson. Who may: viewers.cancel (kinds-cells/lessons.json). because: site.holds+site.form (no more wanted: choose its filled pill again) */
function postLessonCancel_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const at = S(body.date).slice(0, ISO_MIN_LEN); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  let res = null;
  const early = withWriteLock_(() => {
    clearCache();
    const ls = lessonFind_(body.lessonId);
    if (!ls) return refuse_('err-no-lesson', 'not-found');
    const as = lessonViewAs_(me, ls);
    if (ITEM_CELL_KINDS.lessons.viewers.cancel.indexOf(as) < 0) return jsonOut({ error: text_('msg-only-the-family-who-pays-the'), why: 'not-yours' });
    const ex = (Array.isArray(ls.exdate) ? ls.exdate : []).map(d => S(d).slice(0, ISO_MIN_LEN)), back = ex.indexOf(at) >= 0; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    if (!back && lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(tickIso_(Math.floor(Date.now() / 6e4)))).map(d => S(d).slice(0, ISO_MIN_LEN)).indexOf(at) < 0) return jsonOut({ error: text_('msg-there-is-no-lesson-then') }); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    ls.exdate = back ? ex.filter(d => d !== at) : ex.concat([at]);
    const why = lessonPut_(ls);
    if (why) return jsonOut({ error: why });
    lessonRecord_(me.person_id, 'lesson', back ? 'uncancel' : 'cancel', ls.id, { at });
    res = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') }); // because: world:standards (the lock wait of every lesson door, in milliseconds)
  return early || jsonOut({ success: true, lesson: lessonForViewerPure_(res, lessonViewAs_(me, res) || 'payer') });
}
/* --- A LESSON SERIES, AND SO ITS AGREEMENT, ENDS ON A DAY (owner, 4 Dec): `end` (yyyy-mm-dd) is the last day of the lesson's time; its
   agreement has no end of its own (it is the lesson's: said once). A blank `end` makes it open again. One events_log record. Who may:
   viewers.end. because: site.holds (when a thing ends, its pill is filled at all times after) */
function postLessonEnd_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-sign-in-first', 'not-signed-in');
  const end = S(body.end).slice(0, ISO_DAY_LEN); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  if (end && !/^\d{4}-\d\d-\d\d$/.test(end)) return jsonOut({ error: text_('msg-pick-a-day'), why: 'end' });
  let res = null;
  const early = withWriteLock_(() => {
    clearCache();
    const ls = lessonFind_(body.lessonId);
    if (!ls) return refuse_('err-no-lesson', 'not-found');
    const as = lessonViewAs_(me, ls);
    if (ITEM_CELL_KINDS.lessons.viewers.end.indexOf(as) < 0) return jsonOut({ error: text_('msg-only-the-family-who-pays-the'), why: 'not-yours' });
    if (end && end < S(ls.start).slice(0, ISO_DAY_LEN)) return jsonOut({ error: text_('msg-pick-a-day'), why: 'end' }); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
    ls.end = end;
    const why = lessonPut_(ls);
    if (why) return jsonOut({ error: why });
    lessonRecord_(me.person_id, 'lesson', 'end', ls.id, { end });
    res = ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') }); // because: world:standards (the lock wait of every lesson door, in milliseconds)
  return early || jsonOut({ success: true, lesson: lessonForViewerPure_(res, lessonViewAs_(me, res) || 'payer') });
}
/* THE PAYER'S RECEIPT AND THE TUTOR'S NOTE for a new lesson (addLesson): the tutor is told, never asked (owner, 27 Nov). */
function lessonNotify_(body, me, jobId, named) {
  /* THE CLIENT'S RECEIPT — `booked`, essential: it carries the total they asked to pay. THE ONE CARD MAKER (`renderCard`, copied
     js/cards-render.js, run as it stands) with the email's `inline: 'text'`, never lines of our own; read as its reader, so a child's carries no price. */
  /* ITS PARTS ARE THE SITE CARD'S (kinds.json booking `card.record`, said by `card.letter.words`), their fields picked from the body by `cardLetterRow_`. */
  const card = cardLetterRow_('booking', body);
  const mine = findPerson(me);
  notify(me, () => text_('mail-booked-subject'),
    () => text_('mail-booked-body', { subject: S(body.subject), brand: BRAND_NAME, card: renderCard({ kind: 'booking', inline: 'text', row: card, see: { kid: isChild_(mine) } }) }), 'booked');
  /* ---------- AND THE NAMED TUTOR'S — `booked` TOO, WHICH THE SURVEY OF 9 OCT HAD AS OPTIONAL § */
  if (named) {
    /* THE BOOKER BY `fmtName_`: a child's surname never leaves the server. The tutor's card has no price — the family's money is theirs. */
    const who = fmtName_(mine || me);
    alert_(S(body.requestedTutor), 'booked', { push: () => ({ title: text_('mail-booked-tutor-title', { subject: S(body.subject) }), // one call, the person's one channel. because: persons
      body: who + ' · ' + fmtDate_(body.day, 'day') + ' ' + fmtDate_(body.time, 'time'), link: 'lesson:' + jobId }),
      email: () => ({ subject: text_('mail-booked-tutor-subject', { subject: S(body.subject), who: who }), lines: emailLines_( // because: persons (a person told once)
      text_('mail-booked-tutor-body', { who: who, brand: BRAND_NAME, card: renderCard({ kind: 'booking', inline: 'text', row: Object.assign({}, card, { dates: '' }), see: { prices: false } }),
        message: S(body.message) ? text_('mail-booked-tutor-message', { message: S(body.message) }) : '' })) }) }); // because: persons (a person told once)
  }
}
