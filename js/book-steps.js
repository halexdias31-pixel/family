/* @family. — book.js ONE FILE, SPLIT. § */

/* ---------- BOOK § */
/** Everything on the Book screen, in order. */
/* `openClassCard` WAS HERE — the coupon card, a torn ticket with a Take one button. Nothing draws
   one: the open classes are a dropdown on the booking form, not a kind in Find. */

/* ---------- YOUR SESSIONS CAME BACK TO THIS COLUMN, AND THE NOTE ABOVE IS WHY IT HAD TO § */
/* ---------- THE ORDER IS ONE FUNCTION, BECAUSE TWO THINGS NEED TO AGREE ABOUT IT § */

/* WHICH PAGE OF THE BOOKING COLUMN A SESSION IS ON, or -1. Page 0 is the form, so the receipts
   start at 1 — read off the same list that builds them rather than counted a second time. */

/* THE RECEIPT FOR THE BOOKING JUST SENT — see `ASKED_JOB` above for why it is one and not a list. § */

/* ---------- WHEN A SESSION IS OVER § */

/** Does this job meet on this date? See the note above for the answers and their order. */

/* ---------- REPAINTING BOOK WITHOUT LOSING THE PLACE § */
/* ---------- REPAINTING THE BOOKER, WHEREVER IT IS § */
function paintBook_() {
  /* ONE HOST NOW: Find › Booking (the column moved, 16 Nov); `paintStuff(true)` keeps the funnel's place. */
  if (typeof paintStuff === 'function') finderEach_(() => paintStuff(true));
}

/* `bookPages` WAS HERE — one pane per block for the Book column. `bookingPages_` in find.js does the
   same job for the funnel, which is where the blocks are drawn now. `bookBlocks` is unchanged and
   is what both ever called. */

/* The second argument was a header action — a "Sign in" link in the top right for anybody who was not. § */
/* `screen('book')` WAS HERE. A screen with no tab is a screen nobody can reach, and `bookPages` was
   its only caller — the same blocks are pages on Find now, assembled by `bookingPages_` there. */
/* `on('soon')` was here — "Not moved across yet", for screens that had not been rebuilt during
   the rewrite. They all have been, and nothing has carried `data-do="soon"` for a long time. */
/* THE BOOKER. Nine things have to be known before a session can be asked for: § */
/* EVERY ANSWER STARTS EMPTY, including the numbers. § */
const BOOKING = {
  /* `note` — the free-text line at the foot of the paper. An answer like any other, which is why it
     is here and not read off the box at the moment somebody presses send. */
  note: '',
  subjects: [], level: '', n: '', loc: '', hosting: '',
  /* WHEN A FAMILY ON A WAITING LIST CAN ACTUALLY COME. Only asked of a class — an ordinary session
     picks exact hours on the grid, which is a stronger answer than any of these. */
  avail: [],
  /* `m16` codes — Monday at four. One list replaces days, time and length, because ticking two
     adjacent hours says all three at once. */
  slots: [],
  /* WHICH OF YOUR OWN CHILDREN THIS IS FOR. § */
  kids: [],
  /* LESSONS RUN FROM A START DATE TO AN END DATE, weekly, skipping holidays (owner, 28 Nov), as dd/mm/yyyy. */
  startDate: '', endDate: '', tutor: '', service: '',
  /* WHICH QUESTION'S LIST IS OPEN, or '' for the form. Here rather than in the DOM for the reason
     `note` is: a redraw rebuilds the page, and state kept in the markup is state a redraw loses. */
  picking: '',
  /* AN ADMIN'S DISCOUNT (docs/history/353) — not a step, because it is not a question the family is asked: § */
  discValue: '',
};

/* WHERE FIND'S BOOKING STEPS ARE (find-account.js): which steps were answered, and the Days step's pick, which only Times reads. */
const BOOK_FIND = { done: {}, days: [], started: false, more: '', day: '', pin: [], get v() { return BOOKING; } };

/* THE TICKED HOURS, GROUPED INTO SESSIONS. § */
function bookRuns() {
  /* A LIST, WHATEVER HAPPENED. Anything that writes a string here is a bug elsewhere, and it
     should not become a crash three functions away from its cause. */
  const on = (Array.isArray(BOOKING.slots) ? BOOKING.slots : []).map(c => ({
    day: String(c).replace(/\d+$/, ''), hour: Number(String(c).match(/\d+$/) || 0),
  }));
  const runs = [];
  on.forEach(t => {
    /* The first hour of a run is one with nothing ticked directly before it in the same day. */
    if (on.some(x => x.day === t.day && x.hour === t.hour - 1)) return;
    let hours = 1;
    while (on.some(x => x.day === t.day && x.hour === t.hour + hours)) hours++;
    const dayName = (SLOT_DAYS.find(d => d[0] === t.day) || [])[1] || t.day;
    runs.push({ day: t.day, dayName, hour: t.hour, hours });
  });
  /* ---------- IN THE WEEK'S OWN ORDER, OFF `SLOT_DAYS` § */
  const dayAt_ = d => { const i = SLOT_DAYS.findIndex(x => x[0] === d); return i === -1 ? 99 : i; };
  return runs.sort((a, b) => dayAt_(a.day) - dayAt_(b.day) || a.hour - b.hour);
}

/* Every question, in the order somebody assembles a booking: § */
/* IS THIS A SHARED CLASS. Asked in one place and read everywhere, because the alternative is the
   same string comparison written nine times and one of them eventually spelt differently. */
/* ---------- WHICH BRANCH, AND WHY THE NAME CHANGED § */
/* THE ANSWER FOR A SEAT NOBODY HAS DECIDED ABOUT. § */
const UNNAMED = text_('someone-else');

/* THE ANSWER THAT MEANS THE LIST HAS NOBODY ON IT YET. Named once, because the option, the refusal
   on the session branch and the send that turns it into `openWaitlist` all have to mean one
   string. */
const NOBODY = text_('nobody-yet-just-open-it');

/* ---------- THE CLASSES ON OFFER, NAMED FOR A DROPDOWN § */
const NEW_LIST = text_('start-a-new-one');

/* THE BOOKING QUESTIONS ARE DATA (kinds.json bookform › booking: each field's `step`, in `rows` order), read by `formSteps_` (form.js).
   What is left here is what cannot be data: the named sources, tests and refusals the steps name. */
const BOOK_FNS = {
  from: {
    clients: () => DATA.clients,
    /* THE CHOSEN CLIENT'S OWN CHILDREN, yourself included (owner, 7 Nov: another client's children were offered); your own list only when you have no row. */
    children: () => {
      const forWhom = BOOKING.client || (USER && USER.name) || '';
      const c = (DATA.clients || []).find(x => norm(x.name) === norm(forWhom));
      if (c || !USER || norm(forWhom) !== norm(USER.name)) return ((c && c.children) || []).filter(Boolean);
      return (USER.children || USER.kids || []).filter(Boolean);
    },
    openJobs: () => openJobs_(),
    subjects: () => subjectRows(),
    levels: () => (DATA.dropdowns || {}).levels,
    tutors: () => DATA.tutors,
    venues: () => bookableSpaces(),
    /* THE WEEKS A BOOKING MAY START AND END: each Monday for a year from this week's, and each Sunday from the start's week. */
    startWeeks: () => bookWeeks_(1, new Date()),
    endWeeks: () => bookWeeks_(0, parseDMY(BOOKING.startDate) || new Date()),
    /* ALWAYS FOUR CHOICES, so the control stays put; past the cap is greyed by `overCap`, never hidden (owner, 7 Nov). At home, the tutor's whole capacity. */
    seats: () => {
      const lim = seatLimits(spaceFor(BOOKING.loc), tutorRow_(), BOOKING.loc);
      if (homeSeats_() > 0) return [String(lim.max)];
      const out = [];
      for (let i = lim.min; i <= lim.min + 3; i++) out.push(String(i));
      return out;
    },
    hourGrid: () => slotGrid().rows.length ? ['grid'] : [],
    /* THE LESSON LENGTHS THE TUTOR'S FREE DOCKET BLOCKS ALLOW (owner, 29 Nov): the server's `lengths`, never a typed list. */
    lengths: () => ((tutorRow_() || {}).lengths || []).map(String),
  },
  minutesSay: v => v + ' min',
  /* conditions (`when`, `unless`) */
  waiting: () => isWaiting_(),
  atHome: () => takesAllSeats_(BOOKING.loc),
  /* tests and labels over one row (`filter`, `label`) */
  sameKind: j => isWaitJob_(j) === isWaiting_() && (isWaiting_() || !!j.canAsk),
  openClass: j => openClassLabel_(j),
  roomCosts: v => v === 'Yes' || venueRate_() > 0,
  /* the whole list (`then`): yourself first; nobody first on a waiting list, last otherwise */
  meFirstNobody: names => {
    const me = (USER && USER.name) || '';
    const people = [me].concat(names.filter(n => norm(n) !== norm(me))).filter(Boolean);
    return isWaiting_() ? [NOBODY].concat(people) : people.concat([NOBODY]);
  },
  /* shown text (`say`) */
  tutorListed: v => { const t = (DATA.tutors || []).find(x => norm(x.title) === norm(v)); return v + (t && t.listed === false ? ' · not listed' : ''); },
  extraSeats: v => String(Math.max(0, Number(v) - 1)),
  /* `fallback` */
  me: () => (USER && USER.name) || '',
  waitNoPreference: () => isWaiting_() ? text_('no-preference') : '',
  atHomeYes: () => takesAllSeats_(BOOKING.loc) ? 'Yes' : '',
  dateSay: v => fmtDate_(parseDMY(v), 'day') + ' ' + v,
  homeSeats: () => homeSeats_() > 0,
  /* `set`: what answering a step does to the others (book-rows.js) */
  kidsFor: () => bookKidsFor_(),
  howSet: () => { BOOKING.tutor = ''; if (!isWaiting_()) BOOKING.joining = ''; },
  seatsFollowKids: list => { if (list && list.length > (Number(BOOKING.n) || 1)) BOOKING.n = String(list.length); },
  joiningSet: () => joiningSet_(),
  homeHostsItself: () => { if (takesAllSeats_(BOOKING.loc)) BOOKING.hosting = ''; },
  /* refusals (`check`, `off`) */
  needsSomebody: v => (v === NOBODY && !isWaiting_()) ? 'a session needs somebody in it — this opens a waiting list' : '',
  teaches: v => {
    if (v === text_('no-preference')) return '';
    const t = (DATA.tutors || []).find(x => norm(x.title) === norm(v));
    if (!t || !BOOKING.subjects.length) return '';
    const teaches = (t.teaches || []).map(x => norm(String(x).replace(/\s*\([^)]*\)/, '')));
    const missing = BOOKING.subjects.filter(sub => teaches.indexOf(norm(sub)) === -1);
    return missing.length ? 'does not teach ' + missing.join(', ') : '';
  },
  roomHolds: v => { const sp = spaceFor(v); return sp && Number(sp.max) && BOOKING.n > Number(sp.max) ? 'holds ' + sp.max + ', you asked for ' + BOOKING.n : ''; },
  overCap: v => { const lim = seatLimits(spaceFor(BOOKING.loc), tutorRow_(), BOOKING.loc); return Number(v) > lim.max ? (lim.why.max || 'the place') + ' holds ' + lim.max : ''; },
  seatLimits: v => {
    const lim = seatLimits(spaceFor(BOOKING.loc), tutorRow_(), BOOKING.loc);
    if (Number(v) > lim.max) return 'more than ' + (lim.why.max || 'the limit') + ' allows';
    if (Number(v) < lim.min) { const need = Math.max(0, lim.min - 1); return (lim.why.min || 'the minimum') + ' needs ' + need + ' extra ' + plural_(need, 'seat'); }
    return '';
  },
};
const BOOK_STEPS = formSteps_('booking', BOOK_FNS);

/* A HOME BOOKING'S SEAT COUNT, the tutor's whole capacity (owner, 8 Nov); 0 when not at home or on a waiting list. */
function homeSeats_() {
  if (isWaiting_() || !takesAllSeats_(BOOKING.loc)) return 0;
  return seatLimits(null, tutorRow_(), BOOKING.loc).max;
}

/* Held in `BOOKING` itself, so the row, the price and the request all read the same total. */
function bookHomeSeats_() {
  const n = homeSeats_();
  if (!n) return;
  BOOKING.n = String(n);
}

const tutorRow_ = () => (DATA.tutors || []).find(t => norm(t.title) === norm(BOOKING.tutor)) || null;

/* SEVERAL ANSWERS OR ONE is the booking form's (kinds.json `many`), never written on the step. */
BOOK_STEPS.forEach(st => { st.multi = !!formAsk_('booking', st.id).many; });
const bookStep_ = id => BOOK_STEPS.find(s => s.id === id);

/* ---------- BACK TO NOTHING, FROM THE STEP LIST ITSELF § */
function resetBooking_(keepDraft) {
  BOOK_STEPS.forEach(st => {
    /* A list question gets an empty list and a single one gets an empty string, because that is what each is tested against — `[].length` for one, `''` for the other. § */
    BOOKING[st.id] = (st.multi || st.grid) ? [] : '';
  });
  /* THE ONE THAT IS NOT AN ANSWER: § */
  BOOKING.note = '';
  BOOKING.discValue = '';
  /* AND WHICH LIST IS OPEN, for the same reason: it is about the form rather than about the
     booking. A reset with it left set would draw the next booking's first page as a picker for a
     question nobody had pressed. */
  BOOKING.picking = '';
  BOOK_FIND.done = {}; BOOK_FIND.days = []; BOOK_FIND.started = false; BOOK_FIND.more = ''; BOOK_FIND.day = '';
  BOOK_PREFILLED = false;
  /* AND THE DRAFT OF IT — sent, or started again, is not a booking to bring back (`bookKeep_`). § */
  if (keepDraft) return;
  try { draftDrop_('book', 'form'); } catch (e) { /* storage can be blocked; the app runs without it */ }
}

