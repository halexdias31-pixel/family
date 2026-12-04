/* @family. — doGet's payload: people, family, venues, campaigns and highlights (the colour rules text is painted with). Called from doGet in doget.gs (1140). */

/* People into tutors and students. */
/* ONE TUTOR CARD, AS SENT. */
function tutorOut_(r, i, name, listed, qp, venuesTab) {
  return {
    id: i, type: 'tutor', role: ROLE_LABEL[mainRole(r)] || ROLE_LABEL.tutor, child: isChild_(r),
    /* A TITLE IS A SEPARATE FIELD RATHER THAN A LONGER `role` STRING, because `role` is one word: § */
    titles: titlesOf(r),
    /* ---------- WHO THEY ARE, NOT WHAT THEY ARE CALLED § */
    personId: S(r.person_id),
    listed: listed,      // so the site can show which ones are hidden, and offer the switch
    /* AND WHICH OF THE HIDDEN ONES ASKED — a Tutor box ticked in Settings (`LISTED_PENDING`). § */
    pending: tutorPending_(r),
    /* THE HANDLE OR NOTHING — never the first name in its place. § */
    title: name, handle: S(r.handle),
    subtitle: S(r.city) || 'London',
    /* THE FIGURE, ONLY WHEN THE FACE IS THE FIGURE (`pfp:avatar`) — `faceFig_` in core.gs. § */
    avatar: faceFig_(r).avatar,
    dbs: TRUE_(r.dbs_checked),
    /* SAFETY, AS THE FACTS (owner, 30 Nov: the profile from first principles): when the DBS was checked (the date, never the number), and how
       many references their application named. EXPERIENCE, NEVER TYPED: the earliest year stored, a qualification's or their first lesson here (owner, 1 Dec), and which it is. */
    dbsOn: fmtDate(r.dbs_checked_on), refs: tutorRefs_(r), since: tutorSince_(r, qp).year, sinceFrom: tutorSince_(r, qp).from,
    travelKm: N(r.travel_km),
    /* When they last confirmed their details are current. § */
    detailsConfirmed: fmtDate(r.details_confirmed),
    /* AND THE BUSINESS'S CUT OF THAT SEAT, THIS TUTOR'S OWN (docs/history/345) — '' for a blank cell, which is the config tab's `B`, and nought for nought, which is § */
    /* A TUTOR'S OWN CUT IS IGNORED SINCE 8 NOV: config B is the one share, so none is sent. */
    /* WHO MANAGES THEM, a person id ('' is the admin) — the site's `chainShares_` walks it to split the extra-seat money. */
    manager: S(r.manager),
    /* THE VENUES THEY ARE HAPPY AT, off `venues.tutors_happy_here` — `venuesFor_` is the one
       reader, and the Settings page is the one writer. Names, in the tab's order. */
    venues: venuesFor_(r, venuesTab),
    focus: focusOf_(r.focus),
    xp: N(r.xp), credits: N(r.credits),
    /* THE GAPS IN THEIR DOCKET (owner, 29 Nov: booking.gs tutorAvail_), and the lesson lengths those free blocks allow. */
    avail: availGridOut(tutorHoursSaid_(r)), lengths: lessonLengthsPure_(tutorAvail_(r)),
    /* WHAT THEY ARE ALREADY TEACHING, as the same `m16` codes — so the booking grid can show an hour as taken WITHOUT the tutor's own availability having been edited. § */
    busy: busyHours(personDisplayName(r)),
    /* ---------- THE SAME SUBJECT TWICE IS ONE SUBJECT § */
    /* WHAT THEY TEACH, THE SPECIALISM FIRST — derived from the two ticks on their rows of the `qualifications` tab by `teachesOf_`, which dedupes, so a sheet typed § */
    teaches: teachesOf_(r).all,
    teachesMain: teachesOf_(r).first,
    teachesSpec: teachesOf_(r).main,
    /* EVERY ONE, OFF THEIR ROWS OF THE `qualifications` TAB — `qualsList_` in core.gs. § */
    quals: qp.map(qualSentence_),
    qualsParts: qp,
    /* words alone, no mark before them. because: site.form */
    actionText: 'Watch Intro',
    /* THE ROW'S OWN FIELDS, by the one mapping the site also reads a saved row by (`tutorCardOf_`, js/shared.js). */
    ...tutorCardOf_(r)
  };
}

/* THE EARLIEST YEAR STORED: any qualification's year received or their first lesson on the site (the earliest date of a job they were
   confirmed on), the earlier winning; '' when neither is known. The jobs are read once a request. */
let FIRST_LESSONS_ = null;
function tutorSince_(r, qp) {
  if (!FIRST_LESSONS_) {
    FIRST_LESSONS_ = {};
    read(TAB.jobs).rows.forEach(j => {
      const id = S(j.job_id), who = id ? key(confirmedTutorOf_(id)) : '';
      if (!who) return;
      sessionDatesOf(j).map(sheetDate).filter(Boolean).forEach(d => { if (!FIRST_LESSONS_[who] || d < FIRST_LESSONS_[who]) FIRST_LESSONS_[who] = d; });
    });
  }
  const first = FIRST_LESSONS_[key(personDisplayName(r))], q = (qp || []).map(x => Number((/\b(19|20)\d\d\b/.exec(x.received) || [])[0])).filter(Boolean);
  const qy = q.length ? Math.min.apply(null, q) : 0, ly = first ? first.getFullYear() : 0;
  if (!qy && !ly) return { year: '', from: '' };
  return qy && (!ly || qy <= ly) ? { year: String(qy), from: 'qualification' } : { year: String(ly), from: 'lesson' };
}
/* HOW MANY REFERENCES THEIR APPLICATION NAMED (the latest application with any), a count only: names and contacts stay private. */
function tutorRefs_(r) {
  const mine = read(TAB.applications).rows.filter(a => S(a.person_id) === S(r.person_id))
    .map(a => [a.ref1_name, a.ref2_name].filter(v => S(v)).length).filter(Boolean);
  return mine.length ? mine[mine.length - 1] : 0;
}

function peopleClient_(r, viewerIsAdmin, payload) {
  if (viewerIsAdmin && (hasRole(r, 'client') || hasRole(r, 'parent'))) {
    /* AND THEIR CHILDREN, so the booking form can ask WHICH of them once a client is chosen.
       Names only — the same rule as the list itself, and for the same reason. */
    payload.clients.push({
      name: nameFor_(r),
      /* ITS ID, so the booking names the payer and the server finds the learner among their children (owner, 30 Nov: admin books a client in). Admin only. */
      id: S(r.person_id),
      /* BY FIRST NAME — the owner, 10 Oct: *"dont show children's last name"* (`nameFor_`, people.gs).
         The ticklist these fill is what goes into `for_children`, so the booking keeps the name
         the admin saw. */
      children: childrenOf(S(r.person_id)).map(c => nameFor_(c)),
    });
  }
}

function peopleClaims_(r, meRow, payload) {
  if (meRow && S(r.person_id) === S(meRow.person_id)) {
    read(TAB.family).rows.forEach(f => {
      if (norm(f.state) !== 'asked') return;
      if (S(f.child_id) !== S(r.person_id)) return;
      const parent = findPerson(S(f.parent_id));
      payload.claims.push({
        rowIndex: f._row,
        from: parent ? nameFor_(parent) : S(f.parent_id),
        asked: S(f.asked_on),
      });
    });
  }
}

function peopleEveryone_(r, viewerIsAdmin, payload) {
  if (viewerIsAdmin && !hasRole(r, 'tutor') && !whoMay_(r, 'admin')) {
    payload.everyone.push({
      /* THE HANDLE OR NOTHING, as on `tutors` — and an admin's card says "no handle yet" for a
         blank one, so a hand-typed child is seen to need one ("New PIN" gives it them). */
      /* A CHILD BY FIRST NAME (`nameFor_`) — the admin included, who reads the surname in the sheet.
         The card prints the handle, so two children called Sam are told apart by it. */
      personId: S(r.person_id), title: nameFor_(r, true), handle: S(r.handle),
      role: ROLE_LABEL[mainRole(r)] || ROLE_LABEL.client, child: isChild_(r), image: S(r.photo),
      /* AND THE FIGURE WHEN IT IS THEIR PICTURE — an admin is already sent this person's face, so
         the face drawn as the figure tells them nothing they could not already see. `faceFig_`. */
      avatar: faceFig_(r).avatar,
    });
  }
}

function peopleStudent_(r, maySeeChildren, vis, payload) {
  if (hasRole(r, 'student') && maySeeChildren && (!vis || vis[S(r.person_id)])) {
    payload.students.push({
      /* ---------- `siblings` AND `friends` WERE HERE, AND THEY WENT TO EVERY STUDENT § */
      avatar: S(r.avatar),
      /* THE FIRST NAME, AS IT ALWAYS WAS — for everybody on the board, child or not: § */
      name: kidFirst_(r) || nameFor_(r, true),
      handle: S(r.handle),
      xp: N(r.xp), credits: N(r.credits)
    });
  }
}

function getPeople_(meAsked, viewerIsAdmin, vis, people, venuesTab, payload) {
  // --- people -> tutors + students ---------------------------------------------------------
  people.forEach((r, i) => {
    const name = personDisplayName(r);
    if (!name) return;
    /* `listed` decides whether a profile is PUBLIC. Blank counts as listed: every existing row
       predates the column, and hiding fifteen people the moment this deployed would be the worst
       possible reading of an empty cell. */
    const listed = ON_(r.listed);
    /* An admin sees the unlisted ones too, marked. Without that a tutor switched off vanishes
       from the site and can only be switched back on in the spreadsheet — which would make the
       control worse than not having one. */
    if ((listed || viewerIsAdmin) && (hasRole(r, 'tutor') || whoMay_(r, 'admin'))) {
      /* READ ONCE, SENT TWICE — `quals` and `qualsParts` below are one list in two spellings. */
      const qp = qualsParts_(r);
      payload.tutors.push(tutorOut_(r, i, name, listed, qp, venuesTab));
    }
    /* ---------- CHILDREN ARE NOT SENT TO STRANGERS § */
    /* THE TOKEN, NOT THE QUERY STRING. `?person=<any id>` or `?name=<any name>` made somebody a
       student or a parent for the length of one request, and `maySeeChildren` is what sends every
       child's row to the phone. */
    const meRow = meAsked;
    payload.clients = payload.clients || [];
    const iAmStudent = !!meRow && hasRole(meRow, 'student');
    const iAmParent = !!meRow && hasRole(meRow, 'client');
    const maySeeChildren = viewerIsAdmin || iAmStudent || iAmParent;

    /* ---------- WHO AN ADMIN MAY BOOK ON BEHALF OF § */
    peopleClient_(r, viewerIsAdmin, payload);

    /* ---------- CLAIMS WAITING ON THIS PERSON § */
    peopleClaims_(r, meRow, payload);

    /* ---------- EVERYONE, FOR AN ADMIN'S PEOPLE COLUMN § */
    peopleEveryone_(r, viewerIsAdmin, payload);

    peopleStudent_(r, maySeeChildren, vis, payload);
  });
}

/* Your family, the venues, the health report, the campaigns and the highlights. */
/* because: word:look-after (your own family and nobody else's) */
function getFamilyVenues_(p, meAsked, viewerIsAdmin, venuesTab, payload) {
  /* ---------- YOUR OWN FAMILY, AND NOBODY ELSE'S § */
  /* BUILT BY `familyOf_` BELOW, so the sign-in reply (`loginReplyFor_`) sends exactly this list in
     exactly this shape — two copies of who counts as your family would be the `childrenOf` fault. */
  try {
    const fam = familyOf_(meAsked);
    payload.familyFor = fam.familyFor;
    payload.family = fam.family;
  } catch (err) { payload.familyFor = ''; payload.family = []; }

  // --- venues -------------------------------------------------------------------------------
  venuesTab.forEach((r, i) => {
    const title = S(r.name);
    if (!title) return;
    const rate = N(r.cost_per_hour);
    payload.venues.push({
      id: i, type: 'venue', title,
      borough: S(r.borough), city: S(r.city),
      /* WHERE IT IS, as two numbers. § */
      postcode: S(r.postcode), lat: N(r.lat) || 0, lng: N(r.lng) || 0,
      focus: focusOf_(r.focus),
      subtitle: S(r.borough) || S(r.city) || 'London',
      image: S(r.photo), link: S(r.link), description: S(r.description),
      bestRate: rate, actionText: 'Book Session',
      tags: [S(r.town), rate > 0 ? '+£' + rate + '/h' : ''].filter(Boolean),
      /* One is the floor everywhere. A blank minimum used to mean zero, so a venue nobody had
         filled in offered "0 students" and a tutor with no limits offered a session of no hours
         — neither is a thing you can book. */
      maxCapacity: N(r.max_students), minCapacity: N(r.min_students) || 1,
      takesAllSeats: TRUE_(r.takes_all_seats),
      minHours: N(r.min_hours) || 1, maxHours: N(r.max_hours),
      minNoticeDays: N(r.notice_days),
      comfort: S(r.tutors_happy_here).split(/[,\n]/).map(x => x.trim()).filter(Boolean),
      // The rooms in this building, each with its own price and capacity. Empty for a venue
      // that's just one space, which is most of them.
      /* EACH BLANK CELL IS THE VENUE'S, decided in `roomTerms_` (booking.gs) — the same call `capacityFor`, `priceData_` and `waitlistPrice` make, so the room the § */
      rooms: read(TAB.rooms).rows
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
            fields: ROOM_EDITABLE.reduce((a, f) => { a[f] = S(x[f]); return a; }, {})
          };
        }),
      fields: flat(VENUE_GROUPS).reduce((a, f) => { a[f] = S(r[f]); return a; }, {}),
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
  /* ---------- `facets` IS READ OFF THE REPOSITORY NOW § */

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
      { kind: 'prefix', match: '#', colour: 'blue',      weight: 30 },
      { kind: 'prefix', match: '@', colour: 'blue-soft', weight: 30 },
      /* THREE COLOURS, THREE QUESTIONS, and that is the whole set: § */
      { kind: 'list',   match: 'subjects', colour: 'green',  weight: 20 },
      /* THE LEVEL, pink. The fourth fact a booking is made of and the last one still uncoloured: § */
      { kind: 'list',   match: 'levels',   colour: 'pink',   weight: 20 },
      { kind: 'list',   match: 'wearables', colour: 'blue-soft', weight: 15 },
      { kind: 'list',   match: 'venues',   colour: 'purple', weight: 20 },
      { kind: 'list',   match: 'tutors',   colour: 'red',    weight: 20 },
      { kind: 'list',   match: 'clients',  colour: 'dim',    weight: 10 },
    ];
  }
}

/* ---------- `payload.personFacts` (kinds.json person.facts): an admin every fact, a tutor their own students', anybody else NONE (null). */
/* A fact whose `what` is not on PERSON_FACT_KEYS (generated from kinds.json) is dropped. */
function factsFor_(viewer) {
  if (!viewer || isChild_(viewer)) return null;
  const admin = whoMay_(viewer, 'admin');
  if (!admin && !hasRole(viewer, 'tutor')) return null;
  let mine = null;
  if (!admin) {
    mine = {};
    bookedCircles_().forEach(c => { if (c.teach.some(t => key(t.person_id) === key(viewer.person_id))) c.learn.forEach(s => { mine[key(s.person_id)] = 1; }); });
  }
  /* A school year and an age are read from date of birth wherever one is known (schoolYearOf_); a typed one is then left unread. */
  const now = new Date(), born = {}, out = [];
  read(TAB.people).rows.forEach(r => { const d = sheetDate(r.date_of_birth), w = S(r.person_id).trim(); if (d && w && (!mine || mine[key(w)])) born[w] = d; });
  /* A TEACHER IS SENT ONLY THE FACTS THAT SERVE THE TEACHING (owner, 3 Dec: PERSON_FACT_TEACHING, derived from the kinds' ends). because: should.private */
  const may = k => !mine || PERSON_FACT_TEACHING.indexOf(k) !== -1;
  Object.keys(born).forEach(w => {
    const y = schoolYearOf_(born[w], now);
    if (may('age')) out.push({ who: w, what: 'age', value: String(ageOf_(born[w], now)), as_of: isoDate_(now) });
    if (may('school_year') && y <= SHARED_SETTINGS.school.uk.years.length) out.push({ who: w, what: 'school_year', value: (y > 0 ? String(y) : 'Reception') + ' (' + iscedOf_(y).name + ')', as_of: isoDate_(now) }); // because: world:isced
  });
  return out.concat(read(TAB.facts).rows
    .filter(r => PERSON_FACT_KEYS.indexOf(S(r.what).trim()) >= 0 && may(S(r.what).trim()) && S(r.who).trim() && (!mine || mine[key(r.who)])
      && !(born[S(r.who).trim()] && /^(school_year|age)$/.test(S(r.what).trim())))
    .map(r => ({ who: S(r.who).trim(), what: S(r.what).trim(), value: S(r.value), as_of: r.as_of instanceof Date ? isoDate_(r.as_of) : S(r.as_of) })));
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
