/* post-booking.gs: doPost's handlers for payments, rooms, moves, requests, jobs and the waitlist (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* `saveTopics` WAS HERE. It wrote `ticks_1…3` on a person's row and nothing on the phone has ever
   called it; the columns went with the people tab's redesign (see `SCHEMA.people`). */


/* ---------- `toggleTopicTick` WAS HERE § */

/* ---------- `toggleVenueComfort` WAS HERE § */


/* THE BOOKING MOVES (Request, Accept, Decline, Withdraw, Pay) WERE HERE: a booking is booked at once (owner, 3 Dec, book-at-once). */

/* --- A LESSON (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; 28 Nov: BOOKING WITHOUT PAYMENTS) ------------------------
   A lesson is one Docket event (start, rrule, rdate, exdate, moved) with who (tutor, learner, payer), a place or an online `link` (a Google Meet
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
  const d0 = dates[0], wd = (Math.floor(lsMin_(d0) / TICK_DAY_MIN) + 3) % 7;
  let P = null;
  try {
    P = serverPrice_({ requestedTutor: personDisplayName(tutor), subject: listOf_(b.subject), level: S(b.level), n: n || 1, location: S(b.venue) || (lessonMeet_(b.link) ? 'Online' : ''),
      day: LESSON_DAYS_[wd], time: d0.slice(ISO_DAY_LEN + 1, ISO_MIN_LEN), hours: minutes / 60, slots: ['x'], dates: dates.map(LESSON_DMY_) });
  } catch (e) { P = null; }
  if (!P || !(N(P.price) > 0)) return null;
  return lessonPence_(P, dates.length);
}
/* THE LAST LESSON'S DAY (yyyy-mm-dd): the end date asked, else the repeat's UNTIL, else (no repeat) the first lesson's day; a repeat with no
   end ends with the school term its first lesson is in (owner, 5 Dec: no lesson goes beyond the end of the term; js/shared-terms.js tdTermEnd_),
   '' only when that term's dates are not yet published (open-ended, owner 29 Nov). */
/* MAKE IT A LESSON (makeLesson) WAS HERE: gone (owner, 9 Dec: booking is adding a task, the one form and the one save). */
/* A PERSON'S DOCKET TASKS (their todo cell's one list), read; never throws. */
function docketTasksOf_(p) {
  let got = null; try { got = JSON.parse(S(p && p.todo)); } catch (e) { got = null; }
  return got && Array.isArray(got.lists) ? [].concat(...got.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
}

/* --- A PLACE (owner, 28 Nov): the owner keeps each place once, privately (name, address, postcode, Online's Meet link; the minutes to get there
   are worked out, owner 29 Nov: placeLeadsPure_), as a place row of the
   things tab (store-places.gs); lessons point to it. Same id (or name) replaces it. */
/* --- ONE DATE'S LEARNER SWAPPED (owner, 28 Nov: a sibling instead, that date only): a RECURRENCE-ID override in `moved`
   ('<start>=<start>=<out>><in>'); the payer (a parent of both) or the owner. The price is not changed (a swap is the same lesson). */


/* A TUTOR LEFT OPEN by the asker ("no preference", "any"), said once (booking-price.gs reads it too). */
const OPEN_TUTOR_RE = /^(no preference|any)$/i;
