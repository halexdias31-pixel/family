/* @family. — 30_booking.gs (4 of 8) THE BOOKING MACHINE, and everything that decides who is in a session. § */



/* ---------- THE BOOKINGS, ONE READER § */
/* A BOOKING IS A TASK (owner, 10 Dec: booking a lesson is adding a task, activity `booking`; its audience its made_by and shared_with like any
   task): every reader of bookings asks here, never the store by kind. Each table keeps its own rows, so a write goes back through the one it
   came from (booking-task-10dec moved every row once stored as kind booking). tools/checks/booking-readers.js. because: should.once */
const BOOKING_ACTIVITY = 'booking';
/* BOOKING'S OWN BOUND (owner, 14 Dec: a module's numbers named once): how far ahead an open-ended rule is walked, in weeks. */
const BOOKING_ = { horizonWeeks: 20000 };
function bookingTabs_() {
  const t = readKind_('task');
  return [Object.assign({}, t, { rows: t.rows.filter(r => S(r.activity) === BOOKING_ACTIVITY) })];
}
const bookingRows_ = () => [].concat(...bookingTabs_().map(t => t.rows));
/* A BOOKING'S DECLARED DETAILS (its venue, room and level, each held to its max). */
const bookingDetails_ = () => (TASK_KIND_DETAILS.details || {})[BOOKING_ACTIVITY] || [];

/* ---------- EVENTS § */
/* A PERSON'S NAME LIVES ON THEIR RECORD ONLY (owner, 30 Nov): a log row, a receipt or a link keeps their id, and the name is worked out when
   read. `personNameOf_`: the name for an id, or the value as it is. */
function personNameOf_(v) {
  const k = key(v), r = k ? readKind_('person').rows.find(x => key(pidOf_(x)) === k) : null;
  return r ? fmtName_(r) : S(v);
}



/** A double-tapped Submit sends the same id twice. On a Pay that's two charges. */

function eventsForJob(jobId) {
  return readKind_('booking_event').rows
    .filter(r => jobIdOf_(r) === S(jobId))
    .map(r => ({ at: fmtDate(r.at), actor: personNameOf_(r.actor), seat: S(r.role),
                 action: S(r.action), target: personNameOf_(r.target), message: S(r.message) }));
}

/* ---------- WHO IS IN A JOB § */
function participantsOf(jobId) {
  /* WHO IS ON A BOOKING IS ITS TASK'S PEOPLE (owner, 15 Dec: "everyone on the lesson task can see each other"): its maker, people and
     shared_with, never the log's Book and Cancel rows; each one's seat from their own account (teaches_: a listed tutor or the owner). */
  const jobOf_ = r => jobIdOf_(r) || String(r._row), by = buildIndex_('booking', () => { const o = {}; bookingRows_().forEach(r => { const k = jobOf_(r); if (!(k in o)) o[k] = r; }); return o; });
  const j = by ? by[S(jobId)] || null : bookingRows_().find(r => jobOf_(r) === S(jobId));
  return j ? bookingWho_(j).map(id => ({ name: id, seat: teaches_(findPerson(id)) ? 'tutor' : 'client' })) : [];
}

function clientsIn(jobId) { return participantsOf(jobId).filter(p => p.seat === 'client'); }
function tutorsIn(jobId)  { return participantsOf(jobId).filter(p => p.seat === 'tutor'); }

/** Derived. A tutor is Confirmed once a client has accepted them. */
function tutorStatusOf(jobId) {
  return tutorsIn(jobId).length ? 'Confirmed' : 'Open';
}

/** The four words in the job_status list, and only those. */
function jobStatusOf(jobId) {
  const cs = clientsIn(jobId);
  return cs.length ? 'active' : 'cancelled';   // booked at once (book-at-once); nobody left, it is over
}

/* ---------- A ROOM'S BLANK CELL IS ITS VENUE'S § */
function roomTerms_(room, venue) {
  const v = venue || {};
  return {
    rate: S(room[colName_('ratePerHour')]) === '' ? N(v[colName_('costPerHour')]) : N(room[colName_('ratePerHour')]),
    /* NOT THE VENUE'S. A concession is a second price on this one room, and a venue has no column
       for one — blank is "no concession rate", which is what it already meant. */
    concession: N(room[colName_('concessionRate')]),
    min: N(room[colName_('minCapacity')]) || N(v[colName_('minStudents')]) || 1,
    max: N(room[colName_('maxCapacity')]) || N(v[colName_('maxStudents')]),
    availability: S(room.availability) || S(v.availability),
  };
}

/* "Colliers Wood Library — Small room 1" → the venue's row, the room's row, and the room's terms. § */
function spaceOf_(label) {
  const parts = S(label).split('—').map(x => x.trim());
  const at = parts[0], roomName = parts.slice(1).join('—').trim();
  const venue = placesTab_().rows.find(x => key(x.name) === key(at)) || null;
  const room = roomName
    ? (readKind_('room').rows.find(x => key(x.venue) === key(at) && key(x.name) === key(roomName)) || null)
    : null;
  return { venue, room, terms: room ? roomTerms_(room, venue) : null };
}

/** The seat cap for a job: the lowest of the tutor's, the venue's and the job's own. */
function capacityFor(kind, name) {
  if (!name) return 0;
  return (Object.prototype.hasOwnProperty.call(CAPACITY_BY_, kind) ? CAPACITY_BY_[kind] : capacityOfPerson_)(name);
}
/* EACH KIND'S SEAT CAP BY ITS OWN READER (a place's rooms and building; anybody else a person's own `max_students`). */
const CAPACITY_BY_ = { venue: name => capacityOfPlace_(name) };
function capacityOfPlace_(name) {
  // "Richmond Library — Small room 1" narrows to that room's own capacity; a bare venue name, or a
  // room with no capacity typed, falls back to the building's — `roomTerms_` does the falling back.
  const sp = spaceOf_(name);
  if (sp.terms && sp.terms.max) return sp.terms.max;
  return sp.venue ? N(sp.venue[colName_('maxStudents')]) : 0;
}
function capacityOfPerson_(name) {
  const p = findPerson(name);
  return p ? N(p[colName_('maxStudents')]) : 0;
}

/* A VENUE WHOSE ROW SAYS `takes_all_seats` (owner, 8 Nov: the client's house) — a detail, not a name; same as `takesAllSeats_` on the phone. */
function takesAllSeats_(loc) {
  const v = S(loc) ? spaceOf_(loc).venue : null;
  return !!v && TRUE_(v[colName_('takesAllSeats')]);
}

/* THE SEAT CAP A NEW BOOKING MEETS (owner, 7 Nov): the smaller of the tutor's and the place's — every venue row, Home and Online too. Same rule as `seatLimits` on the phone. */


/* REFUNDS WERE HERE: no money moves on the site (book-at-once), so the site owes nobody money back. */


/* ========== A LESSON IS AN EVENT ON THE ONE LIST (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; MONEY) ==========
   A lesson is a Docket event (kinds.json docket list: start, rrule, rdate, exdate, moved; the .ics standard) plus who (tutor, learner, payer),
   place/room or an online Meet link, and its price (no payment on the site, owner 28 Nov; the owner's private per-term paid tick). It lives
   once, as its own lesson row of the tasks tab (store-places.gs, the only truth: no person keeps a copy), never written by a Docket
   save, so nobody edits their own price; the learner's, payer's and tutor's Dockets read it (lessons). The tutor's availability (settings, m09 to su20) is their yes
   in advance: a lesson inside it is confirmed at once and the tutor is told, never asked. A lesson runs every week from its start date to
   its end date, no holiday skipped (owner, 28 Nov: no terms); a single lesson can be moved; money is counted from the day it became a lesson to the end date; nobody cancels and nothing is paid or refunded through the site (owner, 28 Nov). Pure parts first (tools/lesson-book.js runs them in the backend vm). */
const lsMin_ = s => { const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(S(s)); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 6e4 : null; };
const lsDay_ = d => (d instanceof Date ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, ISO_DAY_LEN) : S(d).slice(0, ISO_DAY_LEN));
/* EVERY OCCURRENCE from `start` to the day `untilDay` (yyyy-mm-dd), as .ics reads it: DTSTART, a weekly/daily RRULE (INTERVAL, BYDAY, COUNT, UNTIL),
   RDATE (a different first one: Sat 14:30 once, then Wed 18:00 weekly), EXDATE, and `moved` ('old=new', one occurrence moved). Pure.
   A LESSON IS A DOCKET TASK (owner, 6 Dec): one path for its dates, the Docket's expander (js/shared-time.js tickOccur_), its removed, moved
   and added dates too, in its `span: 'rule'` way (the window bounds the rule's own dates, a one-off is kept, an RDATE up to the bound); what
   is a lesson's own is only how its rule is read: UNTIL is its whole last day, any other FREQ a one-off, a daily or weekly rule with no day,
   UNTIL or COUNT none at all. Byte-identical to the old expander: tools/checks/lesson-dates.js and tools/checks/price-one.js. */
function lessonOccurPure_(it, untilDay) {
  const s = lsMin_(whenRead_(it).start), r = repeatRule_(it), list = v => (Array.isArray(v) ? v : S(v) ? S(v).split(',') : []);
  if (s == null) return [];
  const last = untilDay ? lsMin_(S(untilDay).slice(0, ISO_DAY_LEN) + 'T23:59') : null;
  const um = /^(\d{4})(\d\d)(\d\d)/.exec(r.UNTIL || ''), until = um ? Date.UTC(+um[1], +um[2] - 1, +um[3]) / 6e4 + TICK_DAY_MIN - 1 /* the day's last minute */ : null;
  const bound = [last, until].filter(x => x != null), to = bound.length ? Math.min(...bound) : null;
  const rep = r.FREQ === 'DAILY' || r.FREQ === 'WEEKLY', none = rep && to == null && !(Math.floor(+r.COUNT) > 0); /* a rule with no bound and no COUNT has no last: none drawn */
  const at = v => { const m = lsMin_(v); return m == null ? '' : tickIso_(m); };
  const t = { when: tickIso_(s), rrule: rep ? rruleOf_(it).replace(/(^|;)UNTIL=[^;]*/i, '') : '', exdate: list(it.exdate).map(at).filter(Boolean), rdate: list(it.rdate).map(at).filter(Boolean),
    moved: list(it.moved).map(x => S(x).split('=')).filter(p => at(p[0]) && at(p[1])).map(p => at(p[0]) + '=' + at(p[1])) };
  return tickOccur_(t, s, to != null ? Math.max(to, s) : s + BOOKING_.horizonWeeks * 7 * TICK_DAY_MIN, { span: 'rule', ruleTo: none ? s - 1 : to != null ? to : Infinity, rdateTo: to != null ? to : Infinity }).map(tickIso_); // because: world:standards (a week is 10080 minutes)
}
/* WHAT A BOOKING PAYS FOR (owner, 28 Nov: every week from the start date to the end date, no holiday skipped): every occurrence from the
   first to `endDay` (yyyy-mm-dd); `term` is the span's name ("dd/mm/yyyy – dd/mm/yyyy"), the paid tick's key. Pure. */
function lessonPlanPure_(it, endDay) {
  const to = S(endDay).slice(0, ISO_DAY_LEN), dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  if (!ISO_DAY_RE.test(to) || lsMin_(whenRead_(it).start) == null) return { term: null, dates: [], skipped: [] };
  const dates = lessonOccurPure_(it, to);
  return { term: dates.length ? { name: dmy(dates[0]) + ' \u2013 ' + dmy(to), from: dates[0].slice(0, ISO_DAY_LEN), to } : null, dates, skipped: [] };
}
/* THE TUTOR'S YES IN ADVANCE: every hour each occurrence touches is ticked in their availability (`availSet` codes, m09 to su20). Pure. */
/* THE WEEKLY GRID FAMILIES SEE (a 7-day summary only; booking checks the actual dates, canTakePure_): the gaps in their Docket (owner, 29 Nov: no separate grid): every hour of the week's grid (AVAIL_DAYS x
   AVAIL_HOURS) not touched, in the seven days from `nowIso`, by a timed Docket event (its `minutes`, else an hour; a bare day blocks the day)
   or a lesson they teach. `items` the Docket's tasks, `lessons` [{ dates, minutes }]. The codes, comma-separated (availSet reads them). Pure. */
function availFromGapsPure_(tasks, lessons, nowIso) {
  const pre = AVAIL_DAYS.map(([code]) => code), d0 = S(nowIso).slice(0, ISO_DAY_LEN), lo = lsMin_(d0 + 'T00:00');
  if (lo == null) return '';
  const hi = lo + AVAIL_DAYS.length * TICK_DAY_MIN, to = tickIso_(hi).slice(0, ISO_DAY_LEN), busy = {}; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const block = (s, mins) => { for (let m = s; m < s + mins && m < hi; m = (Math.floor(m / 60) + 1) * 60) if (m >= lo) {
    const d = Math.floor(m / TICK_DAY_MIN); busy[availCode_(pre[(d + 3) % 7], Math.floor((m % TICK_DAY_MIN) / 60))] = true; } };
  (tasks || []).forEach(it => { const st = S(whenRead_(it).start); if (!it || !st) return;
    const allDay = !/T\d\d:\d\d/.test(st), x = allDay ? whenWrite_(Object.assign({}, it), Object.assign(whenRead_(it), { start: st.slice(0, ISO_DAY_LEN) + 'T00:00' })) : it;
    lessonOccurPure_(x, to).forEach(o => block(lsMin_(o), allDay ? TICK_DAY_MIN : Math.max(1, N(taskLen_(it)) || 60))); });
  (lessons || []).forEach(l => whenRead_(l).dates.forEach(o => { const m = lsMin_(o); if (m != null) block(m, Math.max(1, N(taskLen_(l)) || 60)); }));
  const out = [];
  AVAIL_DAYS.forEach(([p]) => AVAIL_HOURS.forEach(h => { const c = availCode_(p, h); if (!busy[c]) out.push(c); }));
  return out.join(',');
}
/* THE LESSON LENGTHS ON OFFER (owner, 29 Nov): from the free blocks, every half hour from 30 minutes to the longest run of free hours in a
   day (no cap: owner, 2 Dec, because: owner (a teacher can be given any money; no cap)). `codes` as availFromGapsPure_ gives. Pure. */
function lessonLengthsPure_(codes) {
  const have = availSet(codes);
  let best = 0;
  AVAIL_DAYS.forEach(([p]) => { let run = 0; AVAIL_HOURS.forEach(h => { run = have[availCode_(p, h)] ? run + 1 : 0; best = Math.max(best, run); }); });
  const out = [];
  const half = Math.round(60 / 2); /* a half hour */
  for (let m = half; m <= best * 60; m += half) out.push(m);
  return out;
}
/* A PLACE (owner, 28 Nov): one private record { id, name, address, postcode, link (Online's Google Meet link) }; the minutes to get there are
   worked out (placeLeadsPure_, owner 29 Nov), never typed;
   kept as a place row of the tasks tab (store-places.gs), never on the public venues list; a lesson points to it by its `place`. By id, else
   by name (any case). Pure. */
/* A PLACE'S NAME AS SHOWN: an online place kept for one learner (`learnerId`) is "Online (<their name>)", worked out when shown. */
function placeNameOf_(p) {
  if (!p) return '';
  return S(p.learnerId) ? S(p.name || 'Online') + ' (' + personNameOf_(p.learnerId) + ')' : S(p.name);
}
function placeFindPure_(places, id, name) {
  const L = Array.isArray(places) ? places : [], k = v => S(v).trim().toLowerCase();
  return L.find(p => S(id) && S(p.id) === S(id)) || L.find(p => k(name) && k(p.name) === k(name)) || null;
}
/** Refuse anything this person may not do — once, before any handler runs. */
function accessDenied(action, body) {
  /* THE ONE TABLE (86a): PERMISSIONS, its level by levelOf_. */
  const need = permNeed_(action);
  // An action nobody has classified is refused. A new handler should be unreachable until
  // somebody has decided who it is for, rather than open until somebody notices.
  if (!need) return text_('msg-action-unknown');
  return gateDenied_(need, body);
}

/* THE GATE AT ONE LEVEL (anyone, self; the site's own doors ask holdsSite_ in their handler): '' lets them through; the one door asks it at `self`. */
function gateDenied_(need, body) {
  if (need === 'anyone') return '';
  /* THE OLD ADMIN CHECK READ A NAME OFF THE REQUEST and is left to the token branch below, which
     resolves the person before asking whether they are an admin. */
  /* `clientName` counts as being signed in. § */
  /* ---------- BEING SIGNED IN IS A TOKEN, NOT A NAME § */
  if (need === 'self') {
    const who = authWhoIs_(body.token);
    if (!who) return text_('err-sign-in-again');
    body.name = personDisplayName(who);
    body.personId = pidOf_(who);
    /* NAMING SOMEBODY ELSE AS THE ADMIN IS OVER. Anything reading `adminName` gets the signed-in
       person, so the two can no longer disagree. */
    if (S(body.adminName)) body.adminName = body.name;
  }
  return '';
}


/* ---------- INVITATIONS § */

/* WHO IS ACTUALLY TEACHING A SESSION, by name, or '' if nobody has been settled on yet. § */
function confirmedTutorOf_(jobId) {
  const t = tutorsIn(jobId)[0];
  return t ? t.name : '';
}

/* ---------- THE HOURS SOMEBODY IS ALREADY TEACHING § */
/* ---------- AND ONLY WHILE THE SESSION IS RUNNING § */
/* because: word:time (a tutor is taken by a lesson at a time) */
function busyHours(tutorName, from, to) {
  const out = {};
  if (!S(tutorName)) return out;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lo = from || today, hi = to || lo;
  bookingRows_().forEach(j => {
    const id = jobIdOf_(j) || String(j._row);
    if (!id) return;
    /* A JOB NOBODY IS IN IS NOT BUSY TIME. `jobStatusOf` reads a cancelled session from the roster,
       so an hour is released the moment the last person leaves — no cleanup, no second path. */
    if (jobStatusOf(id) === 'cancelled') return;
    /* And only where THIS tutor is actually the one teaching it. Somebody who applied and was not
       chosen is not busy. */
    if (key(confirmedTutorOf_(id)) !== key(tutorName)) return;

    /* ---------- A SESSION MAY RUN ON MORE THAN ONE DAY, AND THIS MISSED ALL OF THEM § */
    const when = bookingDatesOf_(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (when.length && (when[when.length - 1] < lo || when[0] > hi)) return;

    /* EVERY BOOKED HOUR, off `slot_codes` (434) — the old weekday + start + length read Mon 10–12 + Fri 16–18 as Fri 10–12. */
    jobCodes_(j).forEach(c => { out[c] = S(j.subject) || 'Booked'; });
  });
  return out;
}

/* ---------- THE HOURS A BOOKING ASKS FOR, AS THE GRID'S OWN CODES § */

/* ---------- THE CODES A REQUEST SENDS, READ STRICTLY § */
function slotCodes_(v) {
  const seen = {};
  return S(v).split(',').map(x => norm(x)).filter(x => {
    if (!/^(m|tu|w|th|f|sa|su)\d{2}$/.test(x) || Number(x.slice(-2)) >= TICK_DAY_MIN / 60 || seen[x]) return false; // because: word:day
    seen[x] = 1;
    return true;
  });
}

/* ---------- A JOB'S BOOKED HOURS, AS CODES (434) ---------- */
/* its `slot_codes` (no booked row is left on weekday + start alone, ?shapes=old 13 Dec). */
function jobCodes_(j) {
  return slotCodes_(j && j[colName_('slotCodes')]);
}

/* ---------- THE HOURS A ROOM IS ALREADY TAKEN (434) ---------- */
/* Derived from `jobs`, never stored (time-design 1). Only a real room row counts: a bare venue, a home or Online is not one space. */
/* because: word:place+word:time (a room is taken by a lesson at a time and place) */
function spaceBusy(label, from, to) {
  const out = {};
  const sp = spaceOf_(label);
  if (!sp.room) return out;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lo = from || today, hi = to || lo;
  bookingRows_().forEach(j => {
    if (key(bookingPlace_(j)) !== key(label)) return;
    const id = jobIdOf_(j) || String(j._row);
    if (!id || jobStatusOf(id) === 'cancelled') return;
    const when = bookingDatesOf_(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (when.length && (when[when.length - 1] < lo || when[0] > hi)) return;
    jobCodes_(j).forEach(c => { out[c] = S(j.subject) || 'Booked'; });
  });
  return out;
}


/* ---------- THE BACKFILL: EVERY OLD JOB GETS ITS slot_codes (434) ---------- */




/* THE DAYS NOBODY IS TAUGHT, INSIDE A TERM. § */
/* BANK HOLIDAYS BY THE ONE FORMULA (owner, 28 Nov: formula only, no list): js/shared.js tdBankHolidays_, as local dates. */


/* ---------- daily trigger § */
/* because: should.once (the site derives all that follows from the facts: a booking whose last time is past is finished) */
function closeFinishedJobs() {
  requestFresh_();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  bookingTabs_().forEach(t => t.rows.forEach(j => {
    const dates = bookingDatesOf_(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (!dates.length) return;
    if (dates[dates.length - 1] < today && norm(j.status) !== 'ended') {
      setCell(t, j, 'status', 'ended');
    }
  }));
}
/* SIGNING IN: HASHING, SESSIONS, AND NOT LETTING SOMEBODY GUESS THREE TASKS WERE WRONG AND THEY ARE THE THREE TASKS EVERY LOGIN GETS WRONG. § */
/* ---------- THE SIMPLE VERSION: ONE `pin` CELL, AND NOTHING ELSE ON THE ROW § */
/* THE NUMBERS ARE DATA: data/settings/settings.json `signIn`, as AUTH in constants.gs (loaded first). */

function authProps_() { return scriptProps_(); }

function authDigest_(s) {
  return Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8));
}

/* CONSTANT TIME, which costs three lines. */
function authSame_(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/* ---------- A PIN CELL THE SHEET HAS TURNED INTO A NUMBER § */
function authPinLost_(r, given) {
  const have = r ? r.pin : '';
  return typeof have === 'number' && /^\d{4,8}$/.test(given) && Number(given) === have;
}

/* ---------- ONE RULE FOR A PIN NOBODY SHOULD HAVE § */
function pinWeak_(pin) {
  /* GUESSED FIRST, BY ITS SHAPE (no hand list): one block said again (0000, 123123, 1212), or a run up or down one at a time (1234, 654321). */
  const p = S(pin), d = p.split('').map(Number), step = d[1] - d[0];
  return /^(\d+)\1+$/.test(p) || (Math.abs(step) === 1 && d.every((x, i) => !i || x - d[i - 1] === step));
}

/* ---------- A PIN THIS BACKEND MAKES UP § */
function authFreshPin_() {
  const low = Math.pow(10, SIGN_PIN_LEN - 1); // because: world:geometry (a PIN of SIGN_PIN_LEN decimal digits, its first not 0)
  let made;
  do { made = String(low + Math.floor(Math.random() * 9 * low)); } while (pinWeak_(made)); // because: world:geometry (a PIN of SIGN_PIN_LEN decimal digits, its first not 0)
  return made;
}

/* ---------- THE THROTTLE, KEPT OFF THE SHEET § */
function authThrottleKey_(r) { return 'AUTH_TRIES_' + S(r[colName_('personId')] || personDisplayName(r)); }

/* READ ONCE A REQUEST (cold sign-in, 30 Dec: the PIN check read it, then the sign-in deleted it unread, ~0.45 s a delete live): kept in the
   request's own cache, so a sign-in with no wrong tries before it deletes nothing. tools/checks/throttle-clear.js */
const authTriesMemo_ = r => '~tries:' + authThrottleKey_(r);
function authThrottle_(r) {
  const m = authTriesMemo_(r); if (_cache[m] !== undefined) return _cache[m];
  let v = {}; try { v = JSON.parse(authProps_().getProperty(authThrottleKey_(r)) || '{}') || {}; } catch (err) { return { unread: 1 }; /* not kept: a blip is read again, and a clear deletes */ }
  return (_cache[m] = v);
}

function authWaitMins_(r) {
  const until = N(authThrottle_(r).until);
  const left = until - Date.now();
  return left > 0 ? Math.ceil(left / 6e4) : 0;
}


function authWrong_(t, r) {
  const was = authThrottle_(r);
  /* ---------- A QUIET DAY WIPES THE SLATE § */
  const quiet = N(was.at) > 0 && Date.now() - N(was.at) > AUTH.QUIET_HOURS * 36e5;
  const n = (quiet ? 0 : N(was.n)) + 1;
  let until = 0, step = -1;
  if (n > AUTH.FREE_TRIES) {
    step = Math.min(n - AUTH.FREE_TRIES - 1, AUTH.WAITS.length - 1);
    until = Date.now() + AUTH.WAITS[step] * 6e4;
  }
  try {
    authProps_().setProperty(authThrottleKey_(r), JSON.stringify({ n: n, until: until, at: Date.now() })); delete _cache[authTriesMemo_(r)];
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  /* Told on the FIRST rung only — an email per guess is a mailbox nobody reads. */
  if (step !== 0) return;
  const said = text_('mail-attempts-said', { brand: BRAND_NAME, who: S(r.handle) ? '@' + S(r.handle) : fmtName_(r), n: n });
  try { notify(personDisplayName(r), () => text_('mail-attempts-subject'), () => said + text_('mail-attempts-own-tail'), 'security'); }
  catch (err) { /* a failed warning must not block the sign-in throttle */ }
  /* ---------- AND A CHILD WITH NO ADDRESS HAS A GROWN-UP WHO IS TOLD § */
  if (S(r.email)) return;
  /* CONFIRMED GROWN-UPS ONLY — the rule `notify` keeps (`addressPending_`), read in `authGrownUps_`. § */
  const tos = authGrownUps_(r);
  if (!tos.length) return;
  try {
    alertOrThrow_(null, 'security', { to: tos.join(','), email: () => ({ subject: text_('mail-attempts-subject'),
      lines: emailLines_(text_('mail-attempts-kid-body', { said: said, first: firstNameOf_(r) || 'them' })) }) });
  } catch (err) { /* a failed courtesy note must not undo the work already done */ }
}

/* ---------- WHO IS WRITTEN TO FOR A CHILD WITH NO ADDRESS OF THEIR OWN § */
function authGrownUps_(r) {
  const tos = profileSharers_(r)
    .filter(p => !addressPending_(p)).map(p => S(p.email)).filter(Boolean);
  const typed = S(r && r[colName_('parentEmail')]);
  if (typed && !addressPending_(r) && tos.map(norm).indexOf(norm(typed)) === -1) tos.push(typed);
  return tos;
}

/* A successful sign-in and a PIN change both clear it: § */
function authClearThrottle_(t, r) {
  try { if (!Object.keys(authThrottle_(r)).length) return; authProps_().deleteProperty(authThrottleKey_(r)); delete _cache[authTriesMemo_(r)]; } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* ---------- SESSIONS, KEPT OFF THE SHEET AND OFF THE SETTINGS PAGE § */
function authSessionKey_(token) { return 'AUTH_S_' + authDigest_(token); }
/* THE SESSIONS' OWN STORE (owner, 28 Dec: more than 50 Script Properties, mostly AUTH_S_*, made Project Settings read-only): the deploying
   account's User Properties. The web app and every trigger run as that account (appsscript.json executeAs USER_DEPLOYING), so it is one
   store, as fast as Script Properties (one getProperty per look-up), the key the same hash of the token, and never shown on the settings
   page. Script Properties hold no session (tools/checks/sessions-store.js; access-job-sessionsOut28Dec.gs moved the old ones). */
function authSessions_() { return svcTimed_(PropertiesService.getUserProperties(), 'sessions'); } /* (timed under `?debugTiming` only) */

/* A WALK'S MADE-UP ACCOUNT KEEPS ITS SESSION IN THE SCRIPT CACHE, NEVER A PROPERTY (31 Dec: live, the User Properties store at ~400 keys and
   growing every walk run, each sign-up's session left behind until a nightly prune that never runs (no clock jobs); every property write on
   it slower): a session of a row came_from SWEEP_CAME (people-sweep.gs) lives CORE_.cacheS (six hours, a walk's whole run) and then is gone
   by itself; the account itself goes the next day. tools/checks/sessions-walk.js. because: should.now+should.once */
function authWalkRow_(r) { return !!r && typeof SWEEP_CAME !== 'undefined' && typeof colName_ === 'function' && S(r[colName_('cameFrom')]) === SWEEP_CAME; }
function authWalkKey_(token) { return 'AUTH_C_' + authDigest_(token); }
function authWalkCache_() { return CacheService.getScriptCache(); }
function authNewSession_(t, r) {
  const token = secretKey_();
  const props = authSessions_();
  /* EVERY DEVICE STAYS SIGNED IN (owner, 11 Dec: any number of devices at once, until Sign out; 13 Dec: his iPhone's home-screen app asked
     for the PIN on every open, because each sign-in elsewhere ended his oldest session under the 8 Dec cap of three). Only unreadable sessions
     go; no sign-in ends another device's. tools/checks/sessions-kept.js. */
  /* (no sweep here: 28 Dec, live, every sign-in read all ~2,000 sessions to find none to drop; the unreadable and those of accounts gone go
     with the accounts' own expiry, authSessionsPrune_) */
  authWhoForget_();
  /* (no write lock: one new key, never read and rewritten, so no two writers can lose each other's; a hold costs the sign-in five service
     calls, tools/checks/signed-in-cost.js. The move of the old sessions holds the lock.) */
  const sess = {}; sess[authSessionKey_(token)] = JSON.stringify({ id: pidOf_(r), made: Date.now() }); /* NO TIMEOUT (owner, 9 Dec): a session lasts until Sign out */
  /* (with the sign-in's queued event row, in one write: constants.gs SIGN_IN_WRITES_; both live in User Properties, props.gs) */
  const also = typeof SIGN_IN_WRITES_ !== 'undefined' ? SIGN_IN_WRITES_ : null; if (also) SIGN_IN_WRITES_ = null;
  if (authWalkRow_(r)) { authWalkCache_().put(authWalkKey_(token), sess[Object.keys(sess)[0]], CORE_.cacheS); if (also && Object.keys(also).length) props.setProperties(also); authClearThrottle_(t, r); return token; }
  if (also && Object.keys(also).length) { try { props.setProperties(Object.assign({}, also, sess)); } catch (e) { props.setProperty(Object.keys(sess)[0], sess[Object.keys(sess)[0]]); try { scriptProps_().setProperties(also); } catch (e2) { /* the row is extra */ } } }
  else props.setProperty(Object.keys(sess)[0], sess[Object.keys(sess)[0]]);
  authClearThrottle_(t, r);
  return token;
}

/* THE SESSIONS PRUNED, AS PART OF THE ACCOUNTS' EXPIRY (owner, 28 Dec: sign-in slowed by ~2,000 sessions, most of them walk accounts
   expired since): each session unreadable, or of an account not live on the people tab (deleted, or no row), dropped; the rest kept, every
   device of a live account included (no cap, no age). One read and one write of the store, under the write lock. people-sweep.gs, nightly
   with the walk accounts' expiry. Answers the number dropped. */
function authSessionsPrune_(rows) {
  const live = {}; (rows || []).forEach(r => { if (!S(r[DELETED_F]) && pidOf_(r)) live[pidOf_(r)] = 1; });
  return withWriteLock_(() => {
    const P = authSessions_(), all = P.getProperties(), gone = {};
    authSessionsDoomed_(all, Date.now(), Infinity).forEach(k => { gone[k] = 1; });
    Object.keys(all).forEach(k => { if (k.indexOf('AUTH_S_') !== 0) return; let v = null; try { v = JSON.parse(all[k]); } catch (err) { v = null; } if (!v || !live[S(v.id)]) gone[k] = 1; });
    const n = Object.keys(gone).length;
    if (!n) return 0;
    const keep = {}; Object.keys(all).forEach(k => { if (!gone[k]) keep[k] = all[k]; });
    P.setProperties(keep, true);
    authWhoForget_();
    return n;
  }, { block: true });
}

/* THE SESSIONS (AUTH_S_*) THAT GO, from all the script properties: unreadable ones, and each account's beyond its newest `keep` (newest by
   `made`, or an older session's `until`). No session ends by time (owner, 9 Dec: signed in until Sign out). With `resets`, every
   AUTH_RESET_* left from the retired forgotten-PIN feature too. Pure. because: should.once */
function authSessionsDoomed_(all, now, keep, resets) {
  const out = [], byId = {};
  Object.keys(all || {}).forEach(k => {
    const isS = k.indexOf('AUTH_S_') === 0;
    if (resets && k.indexOf('AUTH_RESET_') === 0) { out.push(k); return; }
    if (!isS) return;
    let v = null;
    try { v = JSON.parse(all[k]); } catch (err) { v = null; }
    if (!v || !S(v.id)) { out.push(k); return; }
    (byId[S(v.id)] = byId[S(v.id)] || []).push([k, N(v.made || v.until)]);
  });
  Object.keys(byId).forEach(id => byId[id].sort((a, b) => b[1] - a[1]).slice(Math.max(0, keep)).forEach(x => out.push(x[0])));
  return out;
}

/* EVERY TOKEN LOOKED UP THIS REQUEST, forgotten: a session made or ended is read again. */
function authWhoForget_() { Object.keys(_cache).forEach(k => { if (k.indexOf('~who:') === 0) delete _cache[k]; }); }
/* WHO IS CALLING, decided by the token and by nothing else. */
function authWhoIs_(token) {
  const given = S(token);
  if (!given) return null;
  let s = null;
  /* ONCE A REQUEST (sign-in profile, 10 Dec: the sign-in's payload and its three asks each looked the same token up, seven property reads):
     kept in the request's own cache, which clearCache empties; a session made or ended here drops it too. because: should.now */
  const memo = '~who:' + given;
  if (_cache[memo] !== undefined) s = _cache[memo];
  else {
    /* A READ THAT FAILED IS "COULDN'T CHECK", NEVER "NOBODY" (owner, 13 Dec: a Google blip answered as to a guest ended a good session):
       it throws, so the request answers an error the phone retries; only a stored value that is unreadable counts as absent. tools/checks/sessions-kept.js */
    let raw = null;
    try { raw = authSessions_().getProperty(authSessionKey_(given)); } catch (err) { throw new Error('session-unchecked: ' + err); }
    if (raw == null) { try { raw = authWalkCache_().get(authWalkKey_(given)); } catch (err) { raw = null; } } /* (a walk account's, in the cache) */
    try { s = JSON.parse(raw || 'null'); } catch (err) { s = null; /* a malformed stored value counts as absent */ }
    _cache[memo] = s;
  }
  if (!s || !s.id) return null; /* no timeout (owner, 9 Dec) */
  const row = readKind_('person').rows.find(x => pidOf_(x) === S(s.id)) || null;
  /* A ROLE THAT NEVER SIGNS IN (settings.json roles `signIn: false`, a contact): no token is ever theirs. */
  return row && relationsOf_(row).signsIn === false ? null : row;
}


/* A PIN CHANGED: § */
function authEndSession_(t, r) {
  authWhoForget_();
  const id = pidOf_(r);
  if (!id) return;
  try {
    const props = authSessions_(), all = props.getProperties();
    Object.keys(all).forEach(k => {
      if (k.indexOf('AUTH_S_') !== 0) return;
      try { if (S(JSON.parse(all[k]).id) === id) props.deleteProperty(k); } catch (err) { /* a malformed stored value counts as absent */ }
    });
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* A NEW EMAIL ADDRESS WAITS BESIDE THE OLD ONE UNTIL IT IS PROVED — BY THE ACCOUNT, SIGNED IN FOUND BY ROUND THREE OF THE PR #130 REVIEW, AND OLDER THAN IT: § */
function authMoveKey_(r) { return 'AUTH_MOVE_' + S(r && (r[colName_('personId')] || personDisplayName(r))); }

function authMoveGet_(r) {
  let m = null;
  try { m = JSON.parse(authProps_().getProperty(authMoveKey_(r)) || 'null'); } catch (err) { /* a malformed stored value counts as absent */ }
  if (!m || !S(m.to) || !S(m.key) || N(m.until) < Date.now()) return null;
  return m;
}

function authMovePut_(r, m) {
  try { authProps_().setProperty(authMoveKey_(r), JSON.stringify(m)); return true; }
  catch (err) { return false; }
}

function authMoveDrop_(r) {
  try { authProps_().deleteProperty(authMoveKey_(r)); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}


/* THE LINK TO THE NEW ADDRESS. It names nobody: the reader may be a stranger whose address was typed by
   mistake, and the account's name and handle are not theirs to be told. Throws as `MailApp` does. */
function moveMail_(to, key) {
  accessMail_(S(to), 'mail-move', { link: siteLink_('verify', key), days: AUTH.MOVE_DAYS });
}

