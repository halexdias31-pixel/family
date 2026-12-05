
/* `tutorHoursRefusal_` WAS HERE (488): a tutor's week is a guide now, never a refusal — the tutor accepts or declines (`answerRequest`). */




/* ---------- WHEN THE PEOPLE ON A WAITING LIST CAN COME § */
/* because: word:time (things are in a place at a time, and change takes time), persons (a waiting-list person can come only when a lesson of that job happens: its events' times) */
function waitlistWhen(jobId) {
  const evs = eventsForJob(jobId) || [];
  const per = {};                       /* who said what, so nobody is counted twice */
  evs.forEach(e => {
    if (norm(e.action) !== norm(EV_BOOK)) return;
    const m = /can come:\s*(.+)$/i.exec(S(e.message));
    if (!m) return;
    per[key(e.actor)] = m[1].split(',').map(x => S(x)).filter(Boolean);
  });

  const count = {}, who = {};
  Object.keys(per).forEach(k => {
    /* ONE PERSON'S DUPLICATE ANSWERS COUNT ONCE. Somebody who ticked "Weekday evenings" twice by
       rejoining should not outvote a family who ticked it once. */
    const seen = {};
    per[k].forEach(slot => {
      const s = S(slot);
      if (seen[norm(s)]) return;
      seen[norm(s)] = 1;
      count[s] = (count[s] || 0) + 1;
      (who[s] = who[s] || []).push(k);
    });
  });

  const people = Object.keys(per).length;
  return {
    people,
    slots: Object.keys(count)
      .map(s => ({ slot: s, n: count[s], all: count[s] === people && people > 0 }))
      /* MOST POPULAR FIRST, and alphabetically within a tie so the order does not wander between
         loads for no reason. */
      .sort((a, b) => b.n - a.n || (a.slot < b.slot ? -1 : 1)),
  };
}

/* ---------- THE SERVER'S OWN PRICE (owner, 17 Nov): the phone's figures are never kept ----------
   The site's `priceFrom` (js/core-price.js, run here as it stands through `priceCore_`) over the sheet's own rows,
   in the shape the site's payload gives them (`tutorOut_`, `getFamilyVenues_`, `getPayloadSite_`), so an honest phone and this agree to the penny. */
function priceData_() {
  const cfg = config(), sur = surcharges(), rooms = read(TAB.rooms).rows, venueRows = read(TAB.venues).rows;
  return {
    tutors: read(TAB.people).rows.filter(r => personDisplayName(r) && (hasRole(r, 'tutor') || whoMay_(r, 'admin')))
      .map(r => ({ title: personDisplayName(r), personId: S(r.person_id), role: ROLE_LABEL[mainRole(r)] || ROLE_LABEL.tutor, keeper: whoMay_(r, 'admin'),
                   rate: N(r.rate_per_hour), extraSeat: N(r.extra_seat_rate), manager: S(r.manager), minStudents: N(r.min_students) || 1, maxStudents: N(r.max_students),
                   subjectMult: S(r.subject_mult), levelMult: S(r.level_mult), dayMult: S(r.day_mult), timeMult: S(r.time_mult),
                   /* WHO COULD TAKE A NO-PREFERENCE BOOKING (`openTutors_`): what they teach, when they are free, where. */
                   teaches: teachesOf_(r).all, avail: availGridOut(tutorAvail_(r)), lengths: lessonLengthsPure_(tutorAvail_(r)), busy: busyHours(personDisplayName(r)), venues: venuesFor_(r, venueRows) })),
    venues: read(TAB.venues).rows.filter(r => S(r.name)).map(r => ({
      title: S(r.name), link: S(r.link), postcode: S(r.postcode), bestRate: N(r.cost_per_hour), takesAllSeats: TRUE_(r.takes_all_seats),
      minCapacity: N(r.min_students) || 1, maxCapacity: N(r.max_students),
      rooms: rooms.filter(x => key(x.venue) === key(r.name) && ON_(x.active)).map(x => {
        const t = roomTerms_(x, r);
        return { name: S(x.name), rate: t.rate, concession: t.concession, min: t.min, max: t.max };
      }) })),
    multipliers: { levels: sur.level, subjects: sur.subject, subjectsEta: sur.subject, days: sur.day, times: sur.time },
    constants: { vars: configPublic_(cfg) },
    promotions: [],
  };
}
/* THE ONE PRICE, NOT A COPY (unification 2): js/core-price.js and its readers (js/shared.js) run here as they stand, over `DATA`, the global
   the site's price reads; it is set to the sheet's rows before each sum (one request at a time, so nothing else reads it meanwhile). */
var DATA = {};
function priceCore_(data) {
  DATA = data;
  return { priceFrom, bookMoney_, bookShares_, parseDMY };
}
/* A BOOKING AS createJob CARRIES IT, PRICED: the figures the phone sends (`bookMoneySend_`, `bookShares_`), worked out here; null when nothing can be priced. */
function serverPrice_(body, data) {
  const P = priceCore_(data || priceData_());
  const tutor = S(body.requestedTutor);
  const dates = S(body.dates).split(',').map(x => P.parseDMY(x.trim())).filter(Boolean);
  const disc = S(body.discountType) ? { type: S(body.discountType), value: N(body.discountValue), code: S(body.discountCode) } : null;
  const L = P.priceFrom({
    subjects: S(body.subject).split(',').map(x => x.trim()).filter(Boolean), level: S(body.level),
    n: N(body.n) || 1, loc: S(body.location), hosting: takesAllSeats_(body.location) || TRUE_(body.hosting), splitOthers: 0,
    day: S(body.day), time: S(body.time), hours: N(body.hours),
    hoursPerWeek: S(body.slots).split(',').filter(x => x.trim()).length,
    sessionDates: dates, tutor: /^(no preference|any)$/i.test(tutor) ? '' : tutor, discount: disc,
    slotCodes: S(body.slots).split(',').map(x => x.trim()).filter(Boolean),
  });
  /* NEVER MORE CHILDREN THAN THE TUTOR'S MAX (seatsCharged_): such a booking has no price. */
  if (L.seats && L.seats.over) return null;
  const SH = P.bookShares_(L), e = L.earn;
  if (!SH || !e) return null;
  const p2 = x => String(money_(x));
  return { price: String(SH.pays), profit: String(SH.admin), tutorPay: String(SH.tutor),
           gross: p2(e.charged), tutorPayout: p2(e.tutorPayout), travel: p2(e.travel), venueCost: p2(e.venue), cardFees: p2(e.cardFees), netProfit: p2(e.net),
           /* the seats charged, for the booking flow's adult-only line ("Home books all 4 seats") */ seats: L.seats ? L.seats.n : 1, seatsHome: !!(L.seats && L.seats.home) };
}

/* ---------- WHAT A WAITLIST SEAT COSTS § */
function waitlistPrice(venueName) {
  /* A ROOM'S LIST IS PRICED AS THAT ROOM. § */
  const sp = spaceOf_(venueName);
  const v = sp.venue;
  if (!v) return null;

  const cfg = config();
  /* ---------- HOW MANY SEATS, AND WHERE THAT NUMBER COMES FROM § */
  const room_cap = capacityFor('venue', venueName);
  const want = N(cfg.waitlist_seats) || 4;
  const seats = room_cap > 0 ? Math.min(room_cap, want) : want;
  if (seats < 1) return null;

  const room = sp.terms ? sp.terms.rate : N(v.cost_per_hour);
  /* THE ONE PRICE (owner, 21 Nov): the sum is `priceFrom`'s, asked for a waitlist seat at the cheapest tutor happy there (28 Nov). */
  return priceCore_(priceData_()).priceFrom({ waitlist: true, room: room, seats: seats, loc: S(v.name) });
}
