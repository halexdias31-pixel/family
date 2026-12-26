/* @family. — doGet's payload: terms, questions and jobs. Called from doGet in doget.gs (1140). */

function getQuestions_(payload) {
  /* questions -------------------------------------------------------------------------- ONE ROW PER PART, plus a stem row per question. § */
  try {
    /* ---------- THE QUESTIONS COME FROM THE REPOSITORY NOW § */
  } catch (err) { payload.questions = []; }


  // --- resources -> checklists --------------------------------------------------------------
  /* The nest the checklist needs: § */
  /* THE CHECKLISTS MOVED WITH THEM. § */
}

/* The jobs into classes, under the keys the site asks for. */
function getJobs_(meAskedName, viewerIsAdmin, vis, cfg, placesTab, jobsTab, payload) {
  // --- jobs ---------------------------------------------------------------------------------
  const meRow = meAskedName ? findPerson(meAskedName) : null;
  const viewerTutor = !!meRow && (holdsSite_(meRow) || relationsOf_(meRow).teaches);
  jobsTab.forEach(j => {
    const jobId = jobIdOf_(j) || String(j._row);
    const cs = clientsIn(jobId), ts = tutorsIn(jobId);
    // A job nobody is in is cancelled and invisible. Derived from the participants, so a stale
    // status cell can't keep a dead job on the page.
    if (!cs.length) return;

    const confirmedTutor = ts[0];
    const caps = [capacityFor('person', confirmedTutor && confirmedTutor.name),
                  capacityFor('venue', bookingPlace_(j)), bookingSeats_(j)].filter(x => x > 0);
    const maxKids = caps.length ? Math.min.apply(null, caps) : 4;
    const dates = bookingDatesOf_(j), at = bookingAt_(j);

    /* ---------- WHAT A STRANGER MAY SEE OF SOMEBODY ELSE'S BOOKING § */
    /* AGAINST THE NAME THE TOKEN RESOLVED TO. `?name=` here bought the whole of a booking — every
       family on it by name, and the addresses below — to anybody who could spell one seat. */
    const iAmIn = viewerIsAdmin
      || (!!meAskedName && cs.some(c => key(c.name) === key(meAskedName)))
      || (!!meAskedName && ts.some(t2 => key(t2.name) === key(meAskedName)));
    const openToOthers = bookingOpen_(j);
    const seatsGoing = Math.max(0, maxKids - cs.length);
    /* NO PREFERENCE IS OPEN TO EVERY APPROVED TUTOR until one is chosen: tutors apply, the client picks. */
    const canApply = viewerTutor && TRUE_(j.stealable) && !confirmedTutor && !ts.some(t2 => key(t2.name) === key(meAskedName));
    if (!iAmIn && !canApply && !(openToOthers && seatsGoing > 0)) return;

    /* ---------- WHO MAY SEE WHICH FIGURE, DECIDED HERE AND NOWHERE ELSE § */
    const iTeach = !!meAskedName && ts.some(t2 => key(t2.name) === key(meAskedName));
    const iPay = !!meAskedName && cs.some(c => key(c.name) === key(meAskedName));
    const tutorOnly = iTeach && !iPay && !viewerIsAdmin;
    /* A CHILD OR PARENT SEES THEIR OWN SEAT'S NAMES ONLY (386) — another family on a shared class is a seat. */
    const iBooked = !!meAskedName && cs[0] && key(cs[0].name) === key(meAskedName);
    const namesOk = !vis || iTeach || iBooked;
    const seatName = n => (!vis || iTeach || key(n) === key(meAskedName)) ? n : '';

    const x = { jobId, cs, ts, confirmedTutor, maxKids, dates, at, iAmIn, openToOthers, seatsGoing, canApply, iTeach, tutorOnly, namesOk, seatName };
    const card = Object.assign(jobCardWhat_(j, x, viewerIsAdmin, cfg), jobCardWho_(j, x, meAskedName, viewerIsAdmin, vis, placesTab));
    payload.jobs.push(meAskedName ? card : jobGuest_(card, x, placesTab));
  });
}

/* AN OPEN CLASS AS A SIGNED-OUT VIEWER SEES IT (owner, 26 Dec: private unless made public, for everyone): only what it takes to see the class
   (what, when, where by area, seats, price) and its tutor by their public name (get-people.gs publicName_); no client, seat, chat, pay or
   address. `where` is a public venue's name or Online, never a home. One list, `jobs`. tools/checks/guest-lessons.js. because: should.private */
const JOB_GUEST_KEYS = ['id', 'type', 'kind', 'openToOthers', 'seatsGoing', 'status', 'subject', 'level', 'service', 'title', 'subtitle', 'day', 'time',
  'term', 'capacity', 'maxKids', 'spotsLeft', 'isFull', 'weeks', 'dates', 'hours', 'startDate', 'endDate', 'price'];
function jobGuest_(card, x, placesTab) {
  const o = {}; JOB_GUEST_KEYS.forEach(k => { if (card[k] !== undefined) o[k] = card[k]; });
  const loc = S(card.location), venue = (placesTab || []).find(p => key(p.name) === key(loc));
  o.location = venue ? S(venue.name) : (norm(loc) === 'online' ? 'Online' : '');
  const t = x.confirmedTutor && x.confirmedTutor.name ? findPerson(x.confirmedTutor.name) : null;
  o.tutor = t ? publicName_(t) : '';
  return o;
}

/* One job's card, what and when and what it costs (who sees which figure is decided in `getJobs_`). */
function jobCardWhat_(j, x, viewerIsAdmin, cfg) {
  const { jobId, cs, maxKids, dates, at, iAmIn, openToOthers, seatsGoing, canApply, iTeach, tutorOnly } = x;
  return {
    id: jobId, rowIndex: j._row, type: 'job',
    /* SAID PLAINLY so the phone does not have to work it out — and so it cannot work it out
       wrongly and offer a join on something that is not open. */
    /* WHICH KIND OF TASK THIS IS, and it was not being sent at all. § */
    kind: norm(j.kind) || '',
    /* AND WHAT A SEAT COSTS, for a class. § */
    openToOthers: openToOthers,
    seatsGoing: seatsGoing,
    /* WHEN THE PEOPLE ON THE LIST CAN COME, gathered and counted — see `waitlistWhen`. § */
    whenCould: norm(j.kind) === 'waitlist' ? waitlistWhen(jobId) : null,
    canAsk: !iAmIn && openToOthers && seatsGoing > 0,
    canApply: canApply,
    status: jobStatusOf(jobId),
    subject: S(j.subject), level: S(j.level), service: S(j.service),
    title: (S(j.level) + ' ' + S(j.subject)).trim(),
    subtitle: (at.day || 'TBD') + ' @ ' + (fmtTime(at.time) || 'TBD'),
    day: at.day, time: fmtTime(at.time),
    /* EVERY BOOKED HOUR, so the saved card's week shows the ticks the client chose (434). */
    slotCodes: typeof jobCodes_ === 'function' ? jobCodes_(j).join(',') : '',
    location: bookingPlace_(j) || 'Online',
    /* WHAT A SEAT COSTS. A class row carried no price at all — so the card read `j.price`, found nothing, and printed "Your seat £0.00" on a list that is priced § */
    price: tutorOnly ? '' : bookingPrice_(j),
    tutorPay: (viewerIsAdmin || iTeach) && S(bookingMoney_(j).tutorPay) !== '' ? N(bookingMoney_(j).tutorPay) : '',
    adminKeeps: viewerIsAdmin && S(bookingMoney_(j).adminProfit) !== '' ? N(bookingMoney_(j).adminProfit) : '',
    /* THE ROOM AND CARD FEES, so the admin's card adds up: client pays = tutor + this + admin. */
    feesKept: viewerIsAdmin ? money_(N(bookingMoney_(j).venueCost) + N(bookingMoney_(j).cardFees)) : '',
    /* AND WHICH TERM, so the card can say when. `term_name` is the column; `term` is what I
       called it and it does not exist. */
    term: S(j[colName_('termName')]),
    tags: [bookingPlace_(j) || 'Online', S(j.service) || 'Group'].filter(Boolean),
    capacity: cs.length + '/' + maxKids + ' in',
    currentKids: cs.length, maxKids, spotsLeft: Math.max(0, maxKids - cs.length),
    isFull: cs.length >= maxKids,
    weeks: dates.length, dates: dates.join(', '),
    hours: bookingHours_(j) || N(cfg.h) || N(cfg[colName_('hoursPerSession')]) || 2,
    startDate: dates[0] || '', endDate: dates[dates.length - 1] || '',
    /* ---------- WHEN IT WAS ASKED FOR, WHICH HAS BEEN WRITTEN AND NEVER SENT § */
    createdAt: fmtDate(j[colName_('createdAt')])
  };
}

/* One job's card, who is on it and what each viewer may see of them. */
function jobCardWho_(j, x, meAskedName, viewerIsAdmin, vis, placesTab) {
  const { jobId, cs, ts, confirmedTutor, iAmIn, iTeach, namesOk, seatName } = x;
  return {
    /* THE CHILDREN, as a list. The roster puts a name on a seat and says "Child" for the rest,
       so a tutor opening a session knows who to expect. */
    forChildren: iAmIn && namesOk
      ? bookingPeople_(j) : [],
    /* The TUTOR is not private — who teaches a session is the task somebody deciding whether
       to join most wants to know, and every tutor is already listed publicly. */
    /* ---------- WHOSE BOOKING IT IS, SAID PLAINLY § */
    client: iAmIn && namesOk ? ((cs[0] && cs[0].name) || '') : '',
    tutor:  iAmIn ? ((confirmedTutor && confirmedTutor.name)
                     || (ts[0] && ts[0].name) || '') : '',
    requestedTutor: (confirmedTutor && confirmedTutor.name) || text_('no-preference'),
    tutorStatus: tutorStatusOf(jobId),
    /* ---------- WHO BOOKS THE ROOM, WHICH THE RECEIPT HAS BEEN ANSWERING FOR ITSELF § */
    clientHosts: TRUE_(j[colName_('clientHosts')]),
    /* ---------- AND WHO THE BOOKING IS SPLIT WITH, TO THE PERSON WHO CHOSE THEM § */
    splitEmails: (viewerIsAdmin
                  || (!!meAskedName && cs[0] && key(cs[0].name) === key(meAskedName)))
      ? S(j[colName_('splitEmails')]) : '',
    stealable: TRUE_(j.stealable),
    // Emitted in the shape the frontend already reads, so nothing there had to change. The
    // numbering is presentational now — there are no fixed slots behind it.
    /* NO NAMES TO SOMEBODY WHO IS NOT IN IT. The seats are still there — the point is how many
       are going — but each is a seat rather than a person. */
    slots: cs.map((c, i) => ({ n: i + 1,
                               client: iAmIn ? seatName(c.name) : '', chat: '' })),
    tutorSlots: ts.map((t, i) => ({ key: 'abc'[i] || String(i), name: t.name, chats: {} })),
    offerTurn: '',
    /* ---------- THE LOG, TO THE PEOPLE ON IT (342, the review) § */
    events: iAmIn ? eventsForJob(jobId).filter(e => !vis || iTeach || seesPerson_(vis, findPerson(e.actor))) : [],
    // Looked up now rather than copied onto the job when it was booked: a tutor who changes
    // their photo should change it on every class they teach, not just future ones.
    image: (placesTab.find(v => key(v.name) === key(bookingPlace_(j))) || {}).photo || '',
    image2: confirmedTutor ? ((findPerson(confirmedTutor.name) || {}).photo || '') : ''
  };
}
