/* post-booking.gs: doPost's handlers for payments, rooms, moves, requests, jobs and the waitlist (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* `saveTopics` WAS HERE. It wrote `ticks_1…3` on a person's row and nothing on the phone has ever
   called it; the columns went with the people tab's redesign (see `SCHEMA.people`). */


/* ---------- `toggleTopicTick` WAS HERE § */

/* ---------- `toggleVenueComfort` WAS HERE § */


/* THE BOOKING MOVES (Request, Accept, Decline, Withdraw, Pay) WERE HERE: a booking is booked at once (owner, 3 Dec, book-at-once). */

/* --- A LESSON (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; 28 Nov: BOOKING WITHOUT PAYMENTS) ------------------------
   A lesson is one Docket event (start, rrule, rdate, exdate, moved) with who (tutor, learner, payer), a place or an online `meet` (a Google Meet
   link, the Join button on every copy) and its price by the one formula (priceFrom, through serverPrice_). No money moves on the site: no checkout,
   no refund, no early-start tick; the owner keeps a private per-term `paid` tick (lessonPaid). Inside the tutor's availability it is confirmed
   at once and the tutor is told (their availability is their yes in advance). Lessons run every week from the start date to the end date, no holiday
   skipped (owner, 28 Nov); a single lesson can be moved. A new booking is a task (owner, 9 Dec: a time, a place, a price, shared). A guest is asked to sign in (owner, 30 Nov).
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
  return lessonPence_(P, dates.length);
}
/* THE LAST LESSON'S DAY (yyyy-mm-dd): the end date asked, else the repeat's UNTIL, else (no repeat) the first lesson's day; a repeat with no
   end ends with the school term its first lesson is in (owner, 5 Dec: no lesson goes beyond the end of the term; js/shared-terms.js tdTermEnd_),
   '' only when that term's dates are not yet published (open-ended, owner 29 Nov). */
function lessonEnd_(body, it) {
  const asked = S(body.end || body.endDate).slice(0, ISO_DAY_LEN), u = /UNTIL=(\d{4})(\d\d)(\d\d)/i.exec(S(it.rrule)); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  if (ISO_DAY_RE.test(asked)) return asked;
  if (u) return u[1] + '-' + u[2] + '-' + u[3];
  const st = S(whenRead_(it).start); return S(it.rrule) ? tdTermEnd_(st.slice(0, ISO_DAY_LEN)) : st.slice(0, ISO_DAY_LEN);
}
/* THE CLASH CHECK AND THE ONE WRITE, under the lock: the lesson into its learner's cell; `also` (in the same lock) e.g. takes the item off a Docket. */
function lessonKeep_(got, also) {
  let saved = null;
  const early = withWriteLock_(() => {
    clearCache();
    const busy = allLessons_().filter(x => S(x.ls.id) !== S(got.ls.id) && (S(x.ls.tutorId) === S(got.ls.tutorId) || S(x.ls.learnerId) === S(got.ls.learnerId))).map(x => x.ls);
    const clash = lessonClashPure_(whenRead_(got.ls).dates, got.ls.minutes, busy);
    if (clash) return jsonOut({ error: text_('msg-that-clashes-with-another-lesson-at', { v1: clash.replace('T', ' ') }), why: 'clash' });
    if (also) { const why = also(readKind_('person')); if (why) return jsonOut({ error: why }); }
    const why = lessonPut_(got.ls);
    if (why) return jsonOut({ error: why });
    saved = got.ls;
  }, { wait: 10000, busy: () => refuse_('err-busy', 'busy') });
  return early || saved;
}
/* MAKE IT A LESSON (makeLesson) WAS HERE: gone (owner, 9 Dec: booking is adding a task, the one form and the one save). */
/* A PERSON'S DOCKET ITEMS (their todo cell's one list), read; never throws. */
function docketItemsOf_(p) {
  let got = null; try { got = JSON.parse(S(p && p.todo)); } catch (e) { got = null; }
  tickCycleSet_(got);
  return got && Array.isArray(got.lists) ? [].concat(...got.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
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
    if (x.ls.varies) o.who = lessonAllWhoPure_(x.ls).map(id => { const p = findPerson('', id); return { id, name: p ? firstNameOf_(p) || fmtName_(p) : id }; });
    /* WHO EACH LEARNER CAN BE SWAPPED FOR ON ONE DATE (owner, 29 Nov): their siblings from shared parents (siblingsOf), to the payer and the owner only. */
    if (as === 'payer' || as === 'admin') { o.swaps = {};
      lessonWhoPure_(x.ls, '').forEach(id => { o.swaps[id] = siblingsOf(id).filter(c => as === 'admin' || acceptedChildren(pidOf_(me)).some(k => pidOf_(k) === pidOf_(c)))
        .map(c => ({ id: pidOf_(c), name: fmtName_(c) })); }); }
    /* ITS PLACE to everyone it is shared with (the address is how they get there), never to anyone else. */
    const pl = placeFindPure_(places, S(x.ls.placeId), '');
    if (pl) { const pre = 'L:' + S(x.ls.id) + '@', mine = {}, n = nextOf(x.ls);
      Object.keys(leads).forEach(k => { if (k.indexOf(pre) === 0) mine[k.slice(pre.length)] = leads[k]; });
      o.venue = placeNameOf_(pl);
      o.place = { name: placeNameOf_(pl), address: S(pl.address), postcode: S(pl.postcode), leads: mine, lead: n in mine ? mine[n] : (placeOnlinePure_(pl) ? 0 : ROUTE_UNKNOWN_MIN) }; }
    /* NO PAYMENT STATUS, INVOICE OR RECEIPT (owner, Mark 1): the agreement keeps its price only. */
    /* AN OPEN-ENDED LESSON (no end date) keeps going: its dates drawn afresh a year ahead of today. */
    if (!S(x.ls.end) && S(x.ls.rrule)) whenWrite_(o, Object.assign(whenRead_(o), { dates: lessonOccurPure_(x.ls, lessonHorizonPure_(now)).filter(d => d >= S(x.ls.from || '').slice(0, ISO_DAY_LEN)) }));
    out.push(o); });
  return jsonOut({ success: true, lessons: out });
}

/* --- A PLACE (owner, 28 Nov): the owner keeps each place once, privately (name, address, postcode, Online's Meet link; the minutes to get there
   are worked out, owner 29 Nov: placeLeadsPure_), as a place row of the
   things tab (store-lessons.gs); lessons point to it. Same id (or name) replaces it. */
/* --- ONE DATE'S LEARNER SWAPPED (owner, 28 Nov: a sibling instead, that date only): a RECURRENCE-ID override in `moved`
   ('<start>=<start>=<out>><in>'); the payer (a parent of both) or the owner. The price is not changed (a swap is the same lesson). */


/* A TUTOR LEFT OPEN by the asker ("no preference", "any"), said once (booking-price.gs reads it too). */
const OPEN_TUTOR_RE = /^(no preference|any)$/i;
