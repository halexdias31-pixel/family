/* @family. — doGet's payload: people, family, venues, campaigns and highlights (the colour rules text is painted with). Called from doGet in doget.gs (1140). */
/* How much each highlight counts when two could colour the same word. § */
const PEOPLE_ = { weight: { hash: 30, at: 30, subjects: 20, levels: 20, wearables: 15, venues: 20, tutors: 20, clients: 10 } };

/* People into tutors and students. */
/* ONE TUTOR CARD, AS SENT. */
function tutorOut_(r, i, name, qp, placesTab) {
  const av = tutorAvail_(r);
  return {
    id: i, type: 'tutor', role: ROLE_LABEL,
    /* ---------- WHO THEY ARE, NOT WHAT THEY ARE CALLED § */
    personId: pidOf_(r),
    /* WHICH ONES ASKED TO TEACH — a Tutor box ticked in Settings (`LISTED_PENDING`). § */
    pending: tutorPending_(r),
    /* THE HANDLE OR NOTHING — never the first name in its place. § */
    title: name, handle: S(r.handle),
    subtitle: S(r.city) || 'London',
    dbs: TRUE_(r[colName_('dbsChecked')]),
    /* SAFETY, AS THE FACTS (owner, 30 Nov: the profile from first principles): when the DBS was checked (the date, never the number), and how
       many references their application named. EXPERIENCE, NEVER TYPED: the earliest year stored, a qualification's or their first lesson here (owner, 1 Dec), and which it is. */
    dbsOn: fmtDate(r[colName_('dbsCheckedOn')]), since: tutorSince_(r, qp).year, sinceFrom: tutorSince_(r, qp).from,
    travelKm: N(r[colName_('travelKm')]),
    /* When they last confirmed their details are current. § */
    detailsConfirmed: fmtDate(r[colName_('detailsConfirmed')]),
    /* AND THE BUSINESS'S CUT OF THAT SEAT, THIS TUTOR'S OWN (docs/history/345) — '' for a blank cell, which is the config tab's `B`, and nought for nought, which is § */
    /* A TUTOR'S OWN CUT IS IGNORED SINCE 8 NOV: config B is the one share, so none is sent. */
    /* WHO MANAGES THEM, a person id ('' is the admin) — the site's `chainShares_` walks it to split the extra-seat money. */
    manager: S(r.manager),
    /* THE VENUES THEY ARE HAPPY AT, off `venues.tutors_happy_here` — `placesFor_` is the one
       reader, and the Settings page is the one writer. Names, in the tab's order. */
    venues: placesFor_(r, placesTab),
    focus: focusOf_(r.focus),
    /* THE GAPS IN THEIR DOCKET (owner, 29 Nov: booking.gs tutorAvail_), and the lesson lengths those free blocks allow. */
    avail: availGridOut(tutorHoursSaid_(r, av)), lengths: lessonLengthsPure_(av), /* (their gaps worked out once: av) */
    /* WHAT THEY ARE ALREADY TEACHING, as the same `m16` codes — so the booking grid can show an hour as taken WITHOUT the tutor's own availability having been edited. § */
    busy: busyHours(personDisplayName(r)),
    /* ---------- THE SAME SUBJECT TWICE IS ONE SUBJECT § */
    /* WHAT THEY TEACH, THE SPECIALISM FIRST — derived from the two ticks on their rows of the `qualifications` tab by `teachesOf_`, which dedupes, so a sheet typed § */
    teaches: teachesOf_(r).all,
    teachesMain: teachesOf_(r).first,
    teachesSpec: teachesOf_(r).main,
    /* THE SUBJECTS THEY TEACH AS LINKS (owner, 4 Dec): each the key of its subject task (core.gs subjectLinkPure_), never a copied list. because: site.holds */
    subjects: teachesOf_(r).links,
    /* EVERY ONE, OFF THEIR ROWS OF THE `qualifications` TAB — `qualsList_` in core.gs. § */
    quals: qp.map(qualSentence_),
    qualsParts: qp,
    /* words alone, no mark before them. because: site.form */
    actionText: text_('watch-intro'),
    /* THE ROW'S OWN DETAILS, by the one mapping the site also reads a saved row by (`tutorCardOf_`, js/shared.js). */
    ...tutorCardOf_(r)
  };
}

/* ONE PERSON'S PUBLIC CARD (owner, 25 Dec: everybody is listed): who they are, their name as anyone may have it, their handle; nothing
   else, since no other fact of theirs is public. Shared with the guest account (schema.json sees.guest), as any public row is, so the site
   draws it for anyone (js/access.js guestShared_). */
/* THE NAME ON A CARD (owner, 26 Dec): the whole name only for one known to be an adult (a date of birth at or over the age where they live),
   else the first name alone: an age not known is never taken as grown up. */
function publicName_(r) { return relationsOf_(r).adultAge ? (personDisplayName(r) || fmtName_(r)) : kidFirst_(r); }
function personPublic_(r, guest) { /* A GUEST IS TOLD A FIRST NAME ONLY (owner, 26 Dec): nothing on a guest's page, a hidden key included, carries more than the card shows. tools/checks/guest-no-hidden.js */
  return { personId: pidOf_(r), title: guest ? kidFirst_(r) : publicName_(r), handle: S(r.handle), role: ROLE_LABEL, shared_with: [S(TASK_STORE_KINDS.guest)] };
}

/* THE EARLIEST YEAR STORED: any qualification's year received or their first lesson on the site (the earliest date of a job they were
   confirmed on), the earlier winning; '' when neither is known. The jobs are read once a request. */
let FIRST_LESSONS_ = null;
function tutorSince_(r, qp) {
  if (!FIRST_LESSONS_) {
    FIRST_LESSONS_ = {};
    /* EACH BOOKING ONCE, ITS PEOPLE LOOKED UP BY ID ONCE (coordinator, 30 Dec: [get people] 210 ms warm live): confirmedTutorOf_ per booking
       found the booking again (every booking) and each of its people (every person), and named the tutor by id while the lookup below asked
       by display name, so no lesson year was ever found. The same tutor confirmedTutorOf_ names: the first of its people who teaches_.
       tools/checks/tutor-since-once.js */
    const byId = {}; readKind_('person').rows.forEach(x => { const k = key(pidOf_(x)); if (k && !byId[k]) byId[k] = x; });
    bookingRows_().forEach(j => {
      const t = jobIdOf_(j) ? bookingWho_(j).find(id => teaches_(byId[key(id)] || null)) : '', who = t ? key(t) : '';
      if (!who) return;
      bookingDatesOf_(j).map(sheetDate).filter(Boolean).forEach(d => { if (!FIRST_LESSONS_[who] || d < FIRST_LESSONS_[who]) FIRST_LESSONS_[who] = d; });
    });
  }
  const first = FIRST_LESSONS_[key(pidOf_(r))], q = (qp || []).map(x => Number((/\b(19|20)\d\d\b/.exec(x.received) || [])[0])).filter(Boolean);
  const qy = q.length ? Math.min.apply(null, q) : 0, ly = first ? first.getFullYear() : 0;
  if (!qy && !ly) return { year: '', from: '' };
  return qy && (!ly || qy <= ly) ? { year: String(qy), from: 'qualification' } : { year: String(ly), from: 'lesson' };
}
function peopleClient_(r, viewerIsAdmin, payload) {
  if (viewerIsAdmin) {
    /* AND THEIR CHILDREN, so the booking form can ask WHICH of them once a client is chosen.
       Names only — the same rule as the list itself, and for the same reason. */
    payload.clients.push({
      name: nameFor_(r),
      /* ITS ID, so the booking names the payer and the server finds the learner among their children (owner, 30 Nov: admin books a client in). Admin only. */
      id: pidOf_(r),
      /* BY FIRST NAME — the owner, 10 Oct: *"dont show children's last name"* (`nameFor_`, people.gs).
         The ticklist these fill is what goes into `for_children`, so the booking keeps the name
         the admin saw. */
    });
  }
}

function peopleEveryone_(r, viewerIsAdmin, payload) {
  if (viewerIsAdmin && !teaches_(r)) {
    payload.everyone.push({
      /* THE HANDLE OR NOTHING, as on `tutors` — and an admin's card says "no handle yet" for a
         blank one, so a hand-typed child is seen to need one ("New PIN" gives it them). */
      /* A CHILD BY FIRST NAME (`nameFor_`) — the admin included, who reads the surname in the sheet.
         The card prints the handle, so two children called Sam are told apart by it. */
      personId: pidOf_(r), title: nameFor_(r, true), handle: S(r.handle),
      role: ROLE_LABEL, image: S(r.photo),
    });
  }
}

function getPeople_(meAsked, viewerIsAdmin, vis, people, placesTab, payload) {
  return tasksWithAll_(() => getPeopleIn_(meAsked, viewerIsAdmin, vis, people, placesTab, payload)); /* (every tutor's timed tasks from one pass: booking-tutors.gs) */
}
function getPeopleIn_(meAsked, viewerIsAdmin, vis, people, placesTab, payload) {
  // --- people -> tutors + students ---------------------------------------------------------
  let placeIds = {}; try { placeRows_(placeImg_()).forEach(p => { placeIds[S(p.id)] = true; }); } catch (e) { placeIds = {}; } /* the place rows' ids: a people-tab row of the same id is that place */
  people.forEach((r, i) => {
    const name = personDisplayName(r);
    if (!name) return;
    /* A PLACE IS NOT A PERSON CARD (owner, 26 Dec): a person row whose goal is `place`, or a people-tab row with a place row's id (store-places.gs PLACE_GOAL_: a venue, a home) goes out
       as a place (payload `venues`), a home to nobody but its keepers; never on the Person step, never its name cut to a "first name". */
    if (S(r.goal) === PLACE_GOAL_ || placeIds[pidOf_(r)]) return;
    /* EVERYBODY IS LISTED (owner, 25 Dec): every person's card goes to every viewer, signed out and children included; no per-person
       switch hides one. The card says only what its person made public: a tutor's profile (they made it public by teaching), else the
       name alone (nameFor_: an under-18 by first name only) and the handle. tools/checks/everybody-listed.js. because: owner */
    /* A WALK'S MADE-UP ACCOUNT IS NOT A PERSON (coordinator, 26 Dec: ~40 Walkadult/Walkchild cards in People before the night's expiry,
       backend/people-sweep.gs): a test sign-up (came_from SWEEP_CAME) is on nobody's Person step but its own. tools/checks/test-accounts-hidden.js */
    if (S(r[colName_('cameFrom')]) === SWEEP_CAME && !(meAsked && pidOf_(meAsked) === pidOf_(r))) return;
    /* A CHILD IS TOLD ONLY THEIR OWN TUTORS (owner, 26 Dec: the People box suggests only linked people): a tutor not in an under-18 viewer's
       set (seesWhom_: a shared profile, a lesson together; the site's own account always) never reaches their payload, name included.
       tools/checks/no-person-toggles.js */
    if (meAsked && vis && teaches_(r) && minorName_(meAsked) && !seesPerson_(vis, r)) return;
    if (!meAsked) (payload.everybody = payload.everybody || []).push(personPublic_(r, true)); /* signed out: the public card alone, a tutor's too (no fact of theirs is marked public) */
    else if (teaches_(r)) {
      /* READ ONCE, SENT TWICE — `quals` and `qualsParts` below are one list in two spellings. */
      const qp = qualsParts_(r);
      /* LINKED OR NOT (owner, 27 Dec: an adult's People box suggested every tutor): `linked` marks a tutor in the viewer's set (seesPerson_),
         the only tutors js/learn.js sharePeople_ offers. tools/checks/linked-both-ways.js */
      payload.tutors.push(Object.assign(tutorOut_(r, i, publicName_(r), qp, placesTab), { linked: seesPerson_(vis, r) }));
    } else (payload.everybody = payload.everybody || []).push(personPublic_(r));
    /* NO LIST OF CHILDREN BY ROLE (owner, 9 Dec: every account is the same; a profile is seen only by those it is shared with). */
    const meRow = meAsked;
    payload.clients = payload.clients || [];

    /* ---------- WHO AN ADMIN MAY BOOK ON BEHALF OF § */
    peopleClient_(r, viewerIsAdmin, payload);

    /* ---------- EVERYONE, FOR AN ADMIN'S PEOPLE COLUMN § */
    peopleEveryone_(r, viewerIsAdmin, payload);

  });
}

/* Your family, the venues, the health report, the campaigns and the highlights. */
/* because: word:look-after (your own family and nobody else's) */
function getFamilyPlaces_(p, meAsked, viewerIsAdmin, placesTab, payload) {
  /* ---------- YOUR OWN FAMILY, AND NOBODY ELSE'S § */
  /* BUILT BY `familyOf_` BELOW, so the sign-in entry (`loginEntryFor_`) sends exactly this list in
     exactly this shape — two copies of who counts as your family would be the `childrenOf` fault. */
  try {
    const fam = familyOf_(meAsked);
    payload.familyFor = fam.familyFor;
    payload.family = fam.family;
    payload.parentAsks = parentAsks_(meAsked);
  } catch (err) { payload.familyFor = meAsked ? pidOf_(meAsked) : ''; payload.family = []; payload.parentAsks = []; } /* a slip building the family never says "not yours" (js/store.js payloadNotMine_ would end the session) */

  // --- venues -------------------------------------------------------------------------------
  placesTab.forEach((r, i) => {
    const title = S(r.name);
    if (!title) return;
    const rate = N(r[colName_('costPerHour')]);
    payload.venues.push({
      /* ITS OWN ID (the place's PL-..., kept as `venue_id`), so a place is known by the same id wherever it is read (owner, 10 Dec: a place is a person row). */
      id: S(r[colName_('venueId')]) || i, type: 'venue', title,
      borough: S(r.borough), city: S(r.city),
      /* WHERE IT IS, as two numbers. § */
      postcode: S(r.postcode), lat: N(r.lat) || 0, lng: N(r.lng) || 0,
      focus: focusOf_(r.focus),
      subtitle: S(r.borough) || S(r.city) || 'London',
      image: meAsked ? S(r.photo) : '' /* PRIVATE UNLESS SHARED (owner, 26 Dec): a guest gets no photo; a Drive photo would only send them to a Google sign-in */, link: meAsked ? S(r.link) : '' /* a place's link (an online meeting room) is for those it is shared with, never a guest */, description: S(r.description),
      bestRate: rate, actionText: text_('act-book-session'),
      tags: [S(r.town), rate > 0 ? '+£' + rate + '/h' : ''].filter(Boolean),
      /* One is the floor everywhere. A blank minimum used to mean zero, so a venue nobody had
         filled in offered "0 students" and a tutor with no limits offered a session of no hours
         — neither is a task you can book. */
      maxCapacity: N(r[colName_('maxStudents')]), minCapacity: N(r[colName_('minStudents')]) || 1,
      takesAllSeats: TRUE_(r[colName_('takesAllSeats')]),
      minHours: N(r[colName_('minHours')]) || 1, maxHours: N(r[colName_('maxHours')]),
      minNoticeDays: N(r[colName_('noticeDays')]),
      comfort: S(r[colName_('tutorsHappyHere')]).split(/[,\n]/).map(x => x.trim()).filter(Boolean),
      // The rooms in this building, each with its own price and capacity. Empty for a venue
      // that's just one space, which is most of them.
      /* EACH BLANK CELL IS THE VENUE'S, decided in `roomTerms_` (booking.gs) — the same call `capacityFor` and `priceData_` make, so the room the § */
      rooms: readKind_('room').rows
        .filter(x => key(x.venue) === key(r.name) && ON_(x.active))
        .map(x => {
          const t = roomTerms_(x, r);
          return {
            rowIndex: x._row, name: S(x.name),
            rate: t.rate, concession: t.concession,
            min: t.min, max: t.max, notes: S(x.notes),
            /* A room's own opening hours. § */
            avail: availGridOut(t.availability),
            /* WHAT IS ALREADY BOOKED IN IT (434), as `m16` codes, so the grid greys a taken room the way it greys a busy tutor. */
            busy: spaceBusy(S(r.name) + ' \u2014 ' + S(x.name)),
            details: ROOM_EDITABLE.reduce((a, f) => { a[f] = S(x[f]); return a; }, {})
          };
        }),
      details: VENUE_FIELDS.reduce((a, f) => { a[f] = S(r[f]); return a; }, {}),
      avail: availGridOut(r.availability)
    });
    /* THE BOROUGHS ARE THE OFFICIAL LIST (OPTION_SOURCES): a venue's own spelling never widens it. */
  });

  /* Only for an admin, and only on request — walking every row costs time, and a client has no use for a list of what needs fixing. § */
  if (S(p.health) === '1' || viewerIsAdmin) {
    /* THE DRIVE PROBE ONLY WHEN THE REPORT IS ASKED FOR BY NAME. § */
    try { payload.health.problems = dataProblems(S(p.health) === '1'); }
    catch (err) { payload.health.problems = [{ level: 'check failed', what: String(err), fix: '' }]; }
  }

  /* THE BRANDING, whole. Every row, whether or not the code knows the key — so something added
     to the tab is available to whatever is written next without the backend changing. */
  /* ---------- `brand` IS READ OFF THE REPOSITORY NOW § */

  /* ---------- THE LIBRARY SPREADSHEET IS NOT READ HERE ANY MORE § */

  /* THE FUNNEL'S QUESTIONS. § */
  /* ---------- THE STEPS ARE READ OFF THE REPOSITORY NOW § */

  /* THE FUNNEL'S ANSWERS. § */
  /* ---------- `kinds` IS READ OFF THE REPOSITORY NOW § */

  /* ---------- THE CAMPAIGNS, AND THE WORDS THEY SAY § */
  if (viewerIsAdmin) {
    const words = {};
  /* ---------- `copy` IS READ OFF THE REPOSITORY NOW § */
    /* SORTED BY THE VARIANT NUMBER, numerically — so 10 comes after 9 rather than after 1, which
       is what sorting them as text would have done the moment somebody wrote a tenth. */
    Object.keys(words).forEach(cid => Object.keys(words[cid]).forEach(slot =>
      words[cid][slot].sort((a, b) => (Number(a.variant) || 0) - (Number(b.variant) || 0))));

  /* ---------- `campaigns` IS READ OFF THE REPOSITORY NOW § */
  }

  /* THE HIGHLIGHTS (colour rules). Sent to every phone, because every screen paints text with them — and they are
     a handful of rows, so the cost of sending them is nothing against the cost of asking. */
  /* ---------- THE REELS § */
  /* ---------- `facts` IS READ OFF THE REPOSITORY NOW § */

  /* ---------- `highlights` IS READ OFF THE REPOSITORY NOW § */

  /* If the tab is empty — a fresh sheet, or somebody cleared it — the highlights that were asked for stand in. § */
  if (!payload.highlights.length) {
    payload.highlights = [
      { kind: 'prefix', match: '#', colour: 'blue',      weight: PEOPLE_.weight.hash },
      { kind: 'prefix', match: '@', colour: 'blue-soft', weight: PEOPLE_.weight.at },
      /* THREE COLOURS, THREE QUESTIONS, and that is the whole set: § */
      { kind: 'list',   match: 'subjects', colour: 'green',  weight: PEOPLE_.weight.subjects },
      /* THE LEVEL, pink. The fourth fact a booking is made of and the last one still uncoloured: § */
      { kind: 'list',   match: 'levels',   colour: 'pink',   weight: PEOPLE_.weight.levels },
      { kind: 'list',   match: 'wearables', colour: 'blue-soft', weight: PEOPLE_.weight.wearables },
      { kind: 'list',   match: 'venues',   colour: 'purple', weight: PEOPLE_.weight.venues },
      { kind: 'list',   match: 'tutors',   colour: 'red',    weight: PEOPLE_.weight.tutors },
      { kind: 'list',   match: 'clients',  colour: 'dim',    weight: PEOPLE_.weight.clients },
    ];
  }
}

/* ---------- `payload.personFacts` (kinds.json person.facts): the facts of each person whose profile is shared with the viewer (their own
   included), by the one sharing question (profileSharedWith_); no role or relation opens one (owner, 9 Dec). Signed out, none (null).
   A fact whose `what` is not on PERSON_FACT_KEYS (generated from kinds.json) is dropped. tools/checks/profile-seen.js. */
function profileSharedWith_(viewer, r) { const me = key(pidOf_(viewer || {})); return !!me && taskOwners_(taskKind_('person'), r || {}).map(key).indexOf(me) !== -1; }
function factsFor_(viewer) {
  if (!viewer || !pidOf_(viewer)) return null;
  const mine = {};
  readKind_('person').rows.forEach(r => { if (profileSharedWith_(viewer, r)) mine[key(pidOf_(r))] = 1; });
  /* A school year and an age are read from date of birth wherever one is known (schoolYearOf_); a typed one is then left unread. */
  const now = new Date(), born = {}, out = [];
  readKind_('person').rows.forEach(r => { const d = sheetDate(r[colName_('dateOfBirth')]), w = pidOf_(r).trim(); if (d && w && mine[key(w)]) born[w] = d; });
  Object.keys(born).forEach(w => {
    const y = schoolYearOf_(born[w], now);
    out.push({ who: w, what: 'age', value: String(ageOf_(born[w], now)), as_of: isoDate_(now) });
    if (y <= SHARED_SETTINGS.school.uk.years.length) out.push({ who: w, what: 'school_year', value: (y > 0 ? String(y) : 'Reception') + ' (' + iscedOf_(y).name + ')', as_of: isoDate_(now) }); // because: world:isced
  });
  return out.concat(readKind_('fact').rows
    .filter(r => PERSON_FACT_KEYS.indexOf(S(r.what).trim()) >= 0 && S(r.who).trim() && mine[key(r.who)]
      && !(born[S(r.who).trim()] && /^(school_year|age)$/.test(S(r.what).trim())))
    .map(r => ({ who: S(r.who).trim(), what: S(r.what).trim(), value: S(r.value), as_of: r[colName_('asOf')] instanceof Date ? isoDate_(r[colName_('asOf')]) : S(r[colName_('asOf')]) })));
}

/* SCHOOL YEAR FROM DATE OF BIRTH (settings.json schoolYear): the year group on `now` by the country's cut-off; Reception 0, below it negative. */
function schoolYearOf_(dob, now, country) {
  const Y = SHARED_SETTINGS.schoolYear, c = (Y.cutoff[country || Y.country] || '09-01').split('-').map(Number);
  const acad = d => d.getFullYear() - ((d.getMonth() + 1 < c[0] || (d.getMonth() + 1 === c[0] && d.getDate() < c[1])) ? 1 : 0);
  return acad(now) - acad(dob) - 5;
}
function ageOf_(dob, now) {
  const a = now.getFullYear() - dob.getFullYear();
  return (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) ? a - 1 : a;
}
/* The ISCED stage a year group is in (settings.json schoolYear.isced). */
function iscedOf_(year) { return SHARED_SETTINGS.schoolYear.isced.find(x => year <= x.upTo); }

/* THE PEOPLE KEPT IN THE STORE, to this viewer (store-places.gs personRowsFor_), as payload `persons`. */
function getPersonRows_(meAsked, payload) {
  try { payload.persons = personRowsFor_(placeImg_().rows, pidOf_(meAsked)); } catch (err) { payload.persons = []; }
}
