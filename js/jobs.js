/* @family. — js/jobs.js SESSIONS: a family's jobs, their stages, receipts and roster (moved out of book-*.js, 1 Dec). */
/* from book-spine.js */
const JOB_STAGES = [
  /* THE ROW EXISTS, SO IT WAS ASKED FOR. § */
  { row: 'Requested', is: j => true,
    when: j => S_(j.createdAt) || evAt_(j, 'Request', 1) },
  /* ---------- PUT TO A TUTOR, WHICH FOR MOST BOOKINGS IS THE SAME MOMENT AS THE ASKING § */
  { row: text_('applied-for'), is: j => true,
    when: j => evAt_(j, 'Apply', 1) || S_(j.createdAt) || evAt_(j, 'Request', 1) },
  /* THE BUSINESS HAS SAID YES. § */
  { row: 'Accepted',  is: j => jobAccepted_(j),
    when: j => evAt_(j, 'Accept', -1) },
  /* MONEY HAS MOVED. A seat at `Booked` is the machine's own record of a payment — `jobStage_` reads the same seats to decide which of the four documents this is § */
  { row: 'Paid',      is: j => jobStage_(j) === 'receipt',
    when: j => evAt_(j, 'Confirm', paidNeeds_(j)) },
];
/* from book-spine.js */

/* THE nTH EVENT OF A KIND, AND `-1` IS THE LAST. § */
function evAt_(j, action, n) {
  const all = (j && j.events || []).filter(e => norm(e && e.action) === norm(action));
  if (!all.length) return '';
  const e = n === -1 ? all[all.length - 1] : all[n - 1];
  return e ? S_(e.at) : '';
}
/* from book-spine.js */

/* ONE BUILDER, BOTH DOCUMENTS — which is the whole of what stops them drifting, the same argument `weekRows_` makes for the three week grids. § */
function stageRows_(j) {
  let on = true;
  return JOB_STAGES.map(st => {
    /* THE CHAIN. Once one is unticked, nothing below it can be — see the note above. `on` carries
       that down the list rather than each test repeating the ones before it. */
    on = on && !!j && !!st.is(j);
    /* ---------- ONE DATE FORMAT FOR THE FOUR, DECIDED HERE AND NOT IN FIVE PLACES § */
    const at = on && st.when ? st.when(j) : '';
    return { n: '', k: st.row, v: (at && fmtDate_(at)) || '',
             mul: '', rate: '', total: '', free: true, tick: on };
  });
}
/* from book-spine.js */

/* THE RECEIPT ITSELF — paper, head, columns, rows, total, barcode. § */
/* ---------- THE ROSTER § */
/* THE TWO FACES: the room and the person. § */
/* `facesOf_` WENT TOO — it looked up the venue and tutor photographs, and the last thing wanting
   them was the pair of grey squares at the top of the shared picture, removed earlier tonight. */

function rosterHtml(o) {
  const tutor = o.tutor || '';
  const seats = Math.max(0, Number(o.seats) || 0);
  const names = (o.names || []).filter(Boolean);
  const slots = [{ role: 'Tutor', name: tutor, filled: !!tutor, tutor: true }];
  for (let i = 0; i < seats; i++) slots.push({ role: 'Seat ' + (i + 1), name: (names[i] && names[i] !== UNNAMED) ? names[i] : 'Child', filled: true });
  /* Pad to four: the empty seats are the ones that say something. */
  while (slots.length < 4) slots.push({ role: 'Open', name: '', filled: false });
  slots.forEach(sl => {
    sl.face = sl.filled ? personFace_({ name: sl.name || sl.role }, { size: 34 }) : '';
    sl.said = sl.filled ? (sl.name ? fmtName_(sl.name) : sl.role) : 'Open';
  });
  return cardBlock_({ type: 'paperRoster', slots });
}
/* from book-spine.js */

/* `facesFor` AND `rosterPips` WENT WITH `jobCard`. § */

/* FOUR OBJECTS, NOT ONE OBJECT IN FOUR MOODS. § */
/* ---------- WHAT EACH COLUMN IS, IN ONE SMALL ROW AT THE TOP § */

/* THE PAPER ITSELF is drawn by the one renderer (`paperDoc` in cards-render.js). */
const receiptHtml = r => cardBlock_(Object.assign({ type: 'paperDoc' }, r));
/* from book-spine.js */

/** One row of a receipt, from the shape `breakdownRows` and `jobRows` both produce. */
function receiptRow(r) {
  /* A DAY SHOWS ITS HOURS, the same boxes the picker uses. */
  const hourCells = r.tick === undefined && !r.strip && !r.sel && !r.tally && r.hours
    ? ((slotGrid().rows.find(x => x.prefix === r.hours.day) || { hours: [] }).hours).map(h => ({ h: h.h, on: (BOOKING.slots || []).indexOf(h.code) !== -1 }))
    : null;
  return cardBlock_(Object.assign({}, r, { type: 'paperRow', hourCells, dash: dash_(),
    mul: S_(r.mul) ? r.mul : '', rate: S_(r.rate) ? r.rate : '', total: S_(r.total) ? r.total : '', v: r.v == null ? '' : r.v }));
}
/* from book-spine.js */

/* A SAVED JOB, AS A RECEIPT OF WHAT WAS ASKED FOR. § */
function jobRows(j) {
  const rows = [];
  let line = 0;
  const push = (k, v, total, opts) => {
    /* A ROW WITH NOTHING IN IT IS SKIPPED — a job with no tutor should not print an empty Tutor line. § */
    if ((v === '' || v == null) && !total) return;
    rows.push(Object.assign({
      n: (opts && opts.free) ? '' : String(++line).padStart(3, '0'),
      k, v: String(v), mul: '', rate: '', total: total || '',
    }, opts || {}));
  };

  /* THE FORM'S OWN LINES, IN THE FORM'S WORDS (owner, 8 Nov: "the booking form is the booking record"). */
  const wait = norm(j.kind) === 'waitlist';
  push('For', fmtName_(j.client || ((j.slots || [])[0] || {}).client || ''));
  push('Kind', wait ? text_('waiting-list-class') : text_('instant-class'));
  push('Subject', j.subject || '');
  push('Level', j.level || '');
  /* ---------- FOUR ROWS WERE READING NAMES THE PAYLOAD HAS NEVER SENT § */
  /* ---------- AND THE COUNT IS THE EXTRAS, BECAUSE THAT IS WHAT THE FORM ASKED § */
  push(text_('extra-seats'), seatsOf_(j) ? String(Math.max(0, seatsOf_(j) - 1)) : '');
  push('Venue', j.venue || j.location || '');
  push('Room', j.room || 'set by us');
  push('Space', takesAllSeats_(j.venue || j.location || '') ? 'Yes'
    : TRUEish_(j.clientHosts) ? text_('yes-no-room-hire') : text_('no-we-book-the-room'));
  /* ---------- SEVEN DAY ROWS WHERE THE `When` ROW WAS § */
  jobWeekRows_(j).forEach(r => rows.push(r));
  if (wait) push(text_('per-session'), j.hours ? j.hours + ' ' + plural_(Number(j.hours), 'hour') : '');
  push('Term', j.term || '');
  /* "JUST YOU" IS WRONG ON A WAITING LIST, and on an open one it is the opposite of true: § */
  /* ---------- AND ON AN OPEN SESSION IT WAS THE OPPOSITE OF TRUE TOO § */
  const going = Number(j.seatsGoing) || 0;
  const seatsFree = text_('open') + going + ' ' + plural_(going, 'seat') + ' free';
  push('Split', norm(j.kind) === 'waitlist'
    ? (going > 0 ? seatsFree : 'Full')
    : (j.splitEmails
      || (going > 0 && TRUEish_(j.openToOthers) ? seatsFree : text_('just-you'))));
  /* ---------- WHEN THE FAMILIES ON A LIST CAN COME, AS A LINE OF THE LIST'S OWN PAPER § */
  const wc = j.whenCould;
  if (wc && (wc.slots || []).length) {
    push(text_('can-come'), wc.slots.map(s => s.slot + ' ' + s.n + '/' + wc.people).join(', '), '',
         { free: true, tally: whenCouldHtml(j) });
  }
  /* ---------- WHEN IT RUNS, AND WHAT THE TERM WOULD COME TO § */
  if (norm(j.kind) === 'waitlist') {
    /* ITS WEEKS, from the "start – end" the list was opened with (owner, 28 Nov). */
    const span = String(j.term || '').split(' – '), iv = { weeks: span.length === 2 ? bookSpanWeeks_(span[0], span[1]) : 0 };
    /* ---------- `For` MEANS THE CLIENT, AND HERE IT MEANT THE TERM § */
    /* `Running` AND `Weeks left` WERE TWO PUSHES HERE and went with the form's — see the note by the waiting-list branch above. § */
    /* AND ONLY WHERE THERE IS A PRICE. `doGet` withholds it from a tutor who is not also paying —
       see `jobMoney_` — and "6 × £0.00" would print the hole as a figure. */
    if (iv && iv.weeks && j.price && !!may_('prices')) {
      /* "ABOUT", because the weeks are what is LEFT and nothing runs until the seats fill. A
         precise total here would be a promise the list cannot keep. */
      push('About', iv.weeks + ' × ' + fmtMoney_(j.price || 0), fmtMoney_((j.price || 0) * iv.weeks));
    }
  }

  if (j.tutor) push('Tutor', fmtName_(j.tutor));

  /* ---------- `dates` IS WHAT THE SERVER SENDS AND THIS ASKED FOR `sessionDates` § */
  const dates = String(j.dates || j.sessionDates || '')
    .split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  /* THE SAME EVERY-DATE LIST AS THE BOOKING CARD — see the note there. § */
  /* ---------- HOW MANY DATES IS NOT A FIGURE, AND THE FIGURE COLUMN IS SIZED FOR MONEY § */
  /* THE SAME COUNT AS THE BOOKING CARD, THROUGH `opts` BECAUSE THIS `push` HARDCODES `mul: ''`. § */
  push('Dates', dates.length ? dates.join(', ') : dash_(), '',
       { free: true, dates: true, mul: dates.length > 1 ? '× ' + dates.length : '' });

  push('Child', (j.forChildren || []).filter(Boolean).join(', '));
  push('Note', j.note || '');
  /* `Tutor is paid` AND `Left over` WERE ROWS HERE. § */

  /* ---------- WHERE IT IS, AND WHERE IT IS GOING § */
  stageRows_(j).forEach(r => rows.push(r));
  /* THE SAME ORDER THE FORM USES, so a receipt does not reshuffle what somebody just filled in — and NOT a dash for every question this job cannot answer. § */
  return spineRows_(rows, { on: wait ? 'wait' : 'book, tutoring' });
}
/* from book-spine.js */

/* ---------- `jobSaid_` STOOD HERE, AND THE STAGE IS FOUR TICKS NOW § */

/* `jobStatusSaid_` AND THE `Status` ROW WENT (owner, 29 Oct): the four ticks above it already say where a booking is. */

function jobStage_(j) {
  const paid = (j.slots || []).filter(sl => /^booked$/i.test(String(sl.status || '')));
  if (norm(j.kind) === 'waitlist') {
    const seats = seatsOf_(j);
    if (!seats) return 'waitlist';   // unpriced: it cannot be full
    return paid.length >= seats ? 'receipt' : 'waitlist';
  }
  return paid.length ? 'receipt' : 'application';
}
/* from book-spine.js */

/* HAS IT BEEN ACCEPTED YET — which is a different question from which of the four it is. § */
function jobAccepted_(j) {
  /* THE TWO SIDES SPEAK DIFFERENT WORDS, and reading them as one list is why this said "pending" on a session that had been accepted. § */
  const seats = j.slots || [];
  if (!seats.length) return false;
  const clientsOk = seats.every(sl => /^(agreed|paying|booked)$/i.test(String(sl.status || '')));
  /* A TUTOR IS OPTIONAL. § */
  const tutorsOk = (j.tutorSlots || []).every(sl => /^confirmed$/i.test(String(sl.status || '')));
  return clientsOk && tutorsOk;
}
/* from book-spine.js */

const jobReceipt = (j, foot) => bookingDoc_(j, foot);
/* from book-spine.js */

/* ---------- ASKING TO JOIN SOMEBODY ELSE'S SESSION IS A TILE ON ITS PAPER NOW § */
/* ---------- THE STEP THAT WAS NOT THERE AT ALL § */
/* `payBlock` AND `leaveBlock` WERE HERE. Both are marks in the tile row under the card now —
   `jobOpts_` in tiles-jobs.js — which is where every other kind in this app keeps its actions, and the
   reasoning is written there. */

/* ---------- WHEN THE FAMILIES ON A LIST CAN COME § */
function whenCouldHtml(j) {
  const w = j && j.whenCould;
  if (!w || !w.slots || !w.slots.length) return '';
  /* A COUNT OUT OF NOBODY IS NOT A BAR. `people` is the number of families who answered, so it is
     never below a slot's own count — but a payload that sent it blank would draw `Infinity%`. */
  const of = Math.max(1, Number(w.people) || 0);
  return cardBlock_({ type: 'paperWhenCould', people: w.people, slots: w.slots.map(s => ({ n: s.n, slot: s.slot, all: s.all,
    f: Math.round(Math.min(100, (Number(s.n) || 0) / of * 100) / 10) * 10 })) });
}
/* from book-steps.js */
function jobIsPast_(j) {
  const end = String((j && j.endDate) || '').trim();
  if (!end) return false;
  const d = typeof parseDMY === 'function' ? parseDMY(end) : new Date(end);
  if (!d || isNaN(+d)) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return d < today;
}
/* from book-steps.js */

/* `pastJobs_` WENT WITH `pastCard_`. `stuffItems` sorts the three kinds itself, off `jobIsPast_` and
   `isWaitJob_` directly, because it needs all three in one pass rather than one list at a time. */
/* ---------- A LIVE CLASS IS ONE THAT IS ACTUALLY RUNNING § */
const liveJobs_ = () => myJobs_()
  .filter(j => !jobIsPast_(j) && jobStage_(j) === 'receipt');
/* from book-steps.js */

/* ---------- ONE WIDGET PER SESSION, NOT ONE WIDGET OF SESSIONS § */
function liveWidgets_() {
  if (!USER || typeof liveJobs_ !== 'function') return [];
  return liveJobs_().slice()
    .sort((x, y) => String(x.startDate || '').localeCompare(String(y.startDate || '')))
    .map(j => {
      const id = String(j.id || j.jobId || '');
      const when = [j.weekday, j.time].filter(Boolean).join(' ');
      const name = [[j.subject, j.level].filter(Boolean).join(' · ') || 'Session', when]
        .filter(Boolean).join(' · ');
      return {
        id: 'live:' + id,
        kind: 'tool',
        /* UNDER TOOLS ON FIND (790): it was filed under Booking, which the funnel does not offer, and shown on the Tools column, which went into Find. */
        label: text_('your-sessions'),
        name: name,
        what: text_('who-is-in-it'),
        into: 'live-body-' + id,
        start: () => fillRoster_(id),
        html: renderCard({ kind: 'panel', look: 'live-roster', name: name, tags: [{ text: name }], body: [{ type: 'paperBox', id: 'live-body-' + id }] }),
      };
    });
}
/* from book-steps.js */

/** The seats for one session. Redrawn on open, so a seat taken since the last load shows. */
function fillRoster_(jobId) {
  const el = $('live-body-' + jobId);
  if (!el) return;
  const j = (typeof myJobs_ === 'function' ? myJobs_() : [])
    .find(x => String(x.id || x.jobId || '') === String(jobId));
  if (!j) {
    /* IT WENT WHILE THE WIDGET WAS OPEN — withdrawn, or cancelled by us. Said rather than left
       blank, because an empty roster reads as a class nobody has joined. */
    el.innerHTML = empty_(text_('this-session-is-no-longer-yours'));
    return;
  }
  el.innerHTML = rosterHtml({
    tutor: j.tutor || '',
    seats: seatsOf_(j),
    names: (j.slots || []).map(sl => sl.client).filter(Boolean),
  });
}
/* from book-steps.js */

/* WHOSE SESSIONS ARE WHOSE. Asked in one place because `Receipts` and `Coupons` are the two halves
   of one split, and two functions doing halves of a split is how a job ends up in both or neither. */
function myJobs_() {
  const jobs = DATA.liveJobs || DATA.jobs || [];
  return USER ? jobs.filter(j => norm(j.client) === norm(USER.name)
                              || norm(j.tutor) === norm(USER.name)) : [];
}
/* from book-steps.js */

function openJobs_() {
  const mine = myJobs_();
  return (DATA.liveJobs || DATA.jobs || []).filter(j => !mine.includes(j));
}
/* from book-steps.js */

/** The days a job runs on, Monday-first indices — every day of `Monday, Friday`, not the first. */
function jobDays_(j) {
  return String((j && (j.weekday || j.day)) || '').split(',')
    .map(x => DAY3_.indexOf(norm(x).slice(0, 3))).filter(i => i !== -1)
    .filter((i, k, a) => a.indexOf(i) === k);
}
/* from book-steps.js */

/** Its session dates as midnight Dates, off the comma list the job row carries. */
function jobDates_(j) {
  return String((j && j.dates) || '').split(',').map(x => parseDMY(x.trim())).filter(Boolean);
}
/* from book-steps.js */

/* ---------- THE ONE YOU JUST ASKED FOR § */
let ASKED_JOB = '';
/* from book-steps.js */

const isWaiting_ = () => /wait/i.test(String(BOOKING.how || ''));
/* from book-steps.js */

function openClassLabel_(j) {
  const left = Math.max(0, (Number(j.maxKids) || 0) - (Number(j.currentKids) || 0));
  /* WHEN IT RUNS, FOR ONE THAT ALREADY DOES. § */
  const when = isWaitJob_(j) ? '' : [j.weekday, j.time].filter(Boolean).join(' ');
  return [j.subject || 'Class', j.location || j.venue, when,
          left ? left + ' seats left' : 'full']
    .filter(Boolean).join(' · ');
}
/* from book-steps.js */

/* ---------- A LIST AND A CLASS ARE JOINED DIFFERENTLY § */
const isWaitJob_ = j => norm(j && j.kind) === 'waitlist';
/* from book-steps.js */

/* The job behind the chosen label, or null for "start a new one" and for a class that has gone
   since the page loaded. */
function joinedJob_() {
  const v = BOOKING.joining;
  if (!v || v === NEW_LIST) return null;
  return (openJobs_() || []).find(j => openClassLabel_(j) === v) || null;
}
