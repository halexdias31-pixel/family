/* @family. — js/book-price.js BOOKING PRICES: a booking's price, breakdown and money lines (moved out of book-*.js, 1 Dec). */
/* from book-rows.js */

/* THE WAITING LIST'S ROWS, after `For`: a seat's price shared, the term's estimate, the stages. */
function waitBreakdownRows_(rows, push) {
  const w = bookPrice();
  if (!w) return rows;
  /* WHAT KIND OF THING THIS IS, FIRST. § */
  push('Kind', text_('waiting-list-class'), '', '', '', { free: true });
  push('A seat', esc(BOOKING.loc || 'no venue'), '', fmtMoney_(w.chargePerHour, 'hour'),
    fmtMoney_(w.perSeatSession), { end: true, step: 'loc' });
  push(text_('shared-by'), familiesSay_(w.seats), '', '', '', { free: true });
  push(text_('per-session'), esc(w.hours) + ' hours', '', '', '', { free: true });

  /* WHAT ITS WEEKS WOULD COME TO, start date to end date (owner, 28 Nov). */
  const weeks = bookSpanWeeks_();
  if (weeks) {
    push('About', esc(weeks) + ' × ' + fmtMoney_(w.perSeatSession),
      '', '', fmtMoney_(w.perSeatSession * weeks), { est: true });
  }

  /* THE FIVE STAGES, NONE OF THEM TICKED — for the same reason as the ones on the ordinary form below, and a waiting list nobody has joined is not a special case. § */
  stageRows_(null).forEach(r => rows.push(r));
  return rows;
}
/* from book-rows.js */

function breakdownRows(L) {
  const fmt = { esc, pct: x => x };
  const rows = [];
  let line = 0;
  const push = (k, v, mul, rate, total, opts) => rows.push(Object.assign({
    n: (opts && opts.free) ? '' : String(++line).padStart(3, '0'),
    k, v: v || '', mul: mul || '', rate: rate || '', total: total || '',
  }, opts || {}));

  /* ---------- WHO IT IS FOR, AT THE TOP § */
  /* READ FROM THE BOOKING, NOT FROM `L`. § */
  /* ---------- "NOBODY YET" IS AN ANSWER, NOT A NAME § */
  const forWhom = BOOKING.client === NOBODY ? '' : (BOOKING.client || (USER && USER.name) || '');
  if (forWhom) push('For', esc(fmtName_(forWhom)), '', '', '', { free: true, who: true });

  /* ---------- A WAITING LIST HAS A DIFFERENT BREAKDOWN, AND WAS SHOWN THE WRONG ONE § */
  if (isWaiting_()) return waitBreakdownRows_(rows, push);

  ['rate', 'shape'].forEach(group => {
    const inGroup = PRICE_ROWS.filter(r => r.group === group);

    if (group === 'shape') {
      bookRuns().forEach(r => {
        push(fmtDate_(r.dayName, 'day'), fmtDate_(r.hour, 'hours', r.hour + r.hours), '', '', '',
          { day: true, step: 'slots', hours: r });
      });
      /* ---------- `Hours a week` WAS THE THIRD ROW TO SAY THE SAME THING § */
    }

    inGroup.forEach((r, gi) => {
      if (r.show && !r.show(L)) return;
      const c = priceCells(r, L, fmt);
      const plain = r.value
        ? String(r.value(L)).replace(/<span class="note">[\s\S]*?<\/span>/g, '')
                            .replace(/<[^>]*>/g, '').trim()
        : '';
      const asked = { base: 'tutor', subject: 'subjects', level: 'level', students: 'n',
                      venue: 'loc', host: 'hosting', term: 'startDate' }[r.key];
      /* AN UNANSWERED ROW SHOWS A DASH, the same as one on the unpriced card — see `stepRows_`. § */
      /* NO CONTROL ON A PRICED ROW: its answer is a Find step (find-account.js). */
      const sel = '';
      push(r.row || r.label, plain || (asked ? dash_() : ''), c.mul, c.rate, c.total,
        /* ---------- `step` IS ALWAYS THE STEP, EVEN WHEN THE ROW HAS A CONTROL § */
        /* ---------- NO WEEK HANGS OFF A PRICED ROW ANY MORE § */
        { end: gi === inGroup.length - 1, step: asked, key: r.key, sel: sel });
      /* THE ROOM IS NOT THE FAMILY'S TO PICK (owner, 7 Nov): staff set it after booking (`setRoom`). */
      if (r.key === 'venue') push('Room', 'set by us after booking', '', '', '', { free: true });
    });
  });

  /* ---------- AND THE COUNT OF FAMILIES IS ON BOTH DOCUMENTS NOW § */

  /* ---------- AND IT IS EVERY DATE AGAIN, WHICH IS THE OWNER'S CALL AND THE SECOND TIME ROUND § */
  /* ---------- AND HOW MANY OF THEM THERE ARE GOES IN THE COLUMN THAT COUNTS § */
  const dates = (L.sessionDates || []).map(d => fmtDate_(d));
  /* NO "× sessions" HERE (owner, 7 Nov): Term's weeks × the week's hours is the one period multiplier the sum uses. */
  push('Dates', dates.length ? dates.join(', ') : dash_(), '', '', '', { free: true, dates: true });

  /* ---------- WHERE THIS ONE IS, TOO § */
  stageRows_(null).forEach(r => rows.push(r));
  /* ---------- THREE ROWS SAYING THE SAME NOTHING § */
  return rows;
}
/* from book-spine.js */

/* HOW MANY BOOKED SEATS `jobStage_` IS WAITING FOR — one on a session, the whole house on a waiting list. § */
function paidNeeds_(j) {
  return norm(j && j.kind) === 'waitlist' ? seatsOf_(j) : 1;
}
/* from book-spine.js */
/* The form's name for it, kept for its callers and the flow checks that call it with the price they hold. */
const bookBreakdown = (L, foot) => bookingDoc_(null, foot, L);
/* from book-spine.js */

/* ---------- `moneyBlock` STOOD HERE, AND THE FIGURES ARE ROWS OF THE PAPER NOW § */

/* ---------- HOW MANY SEATS A SESSION HAS § */
const seatsOf_ = j => Math.max(0, Number((j && (j.maxKids || j.maxStudents)) || 0));
/* from book-spine.js */

/* ---------- THREE PEOPLE, THREE FIGURES, AND EACH SEES THEIR OWN § */
function jobMoney_(j) {
  const has = v => v !== '' && v != null && isFinite(Number(v));
  const say = v => has(v) ? fmtMoney_(Number(v)) : dash_();
  if (typeof may_ === 'function' && may_('admin')) {
    /* A WAITING LIST'S `price` IS ONE SEAT, NOT A TOTAL — `doGet` says so beside it — so "Client pays" over it would name the per-seat figure as everything the § */
    const seat = norm(j.kind) === 'waitlist';
    /* ADMIN EARNS IS WHAT IS LEFT, so the three lines always add up; a stored figure counted before the discount once said tutor £600 on a £302.40 booking. */
    const fees = has(j.feesKept) ? Number(j.feesKept) : 0;
    const left = has(j.price) && has(j.tutorPay) ? Number(j.price) - Number(j.tutorPay) - fees : j.adminKeeps;
    return { label: seat ? text_('each-seat-pays') : text_('client-pays'), total: say(j.price),
             more: [{ k: text_('tutor-earns'), t: say(j.tutorPay) }]
               .concat(fees ? [{ k: text_('room-and-fees'), t: say(fees) }] : [])
               .concat([{ k: text_('admin-earns'), t: seat ? say(j.adminKeeps) : say(left) }]) };
  }
  /* A CHILD'S SESSION HAS NO FIGURE ON IT (398) — `jobReceipt` draws no total row. */
  if (!may_('prices')) return { label: null, total: '', more: [], none: true };
  const me = USER ? norm(USER.name) : '';
  const teaches = !!me && (norm(j.tutor) === me
    || (j.tutorSlots || []).some(t => norm(t.name) === me));
  const pays = !!me && (j.slots || []).some(sl => norm(sl.client) === me);
  if (teaches && !pays) return { label: text_('you-earn'), total: say(j.tutorPay), more: [] };
  return { label: null, total: fmtMoney_(j.price || 0), more: [] };
}
/* from book-spine.js */

/* AND THE FORM, WHILE IT IS BEING PRICED — for an admin only, and only once `priceFrom` has said what the tutor and the business would take. § */
/* ---------- AND THE MONEY BLOCK, WHICH IS THOSE TWO ROWS GROWN UP (docs/history/353) § */
/* ---------- WHAT THE JOB ROW KEEPS OF THE MONEY BLOCK § */

/* ---------- AN ADMIN'S DISCOUNT IS ONE LINE, A PERCENTAGE § */
function discountRow_(L) {
  if (isWaiting_()) return '';
  /* ONLY AN ADMIN SETS A DISCOUNT (owner, 7 Nov): everybody sees the line, greyed for the rest; the server refuses theirs (`discountRefusal_`). */
  const admin = typeof may_ === 'function' && may_('admin');
  const e = (L && L.earn) || { discount: 0 };
  return receiptRow({ n: '', k: 'Discount', v: '', mul: '', cls: 'rc-disc', ctl: bkCtl_('discValue'),
    rate: '',
    total: e.discount > 0 ? '− ' + fmtMoney_(e.discount / ((L && L.splitShares) || 1)) : dash_(),
    sel: cardBlock_({ type: 'paperInput', kind: 'number', id: bkCtl_('discValue'), act: 'book-disc', field: 'discValue',
      value: admin ? BOOKING.discValue : '', placeholder: '% off', off: !admin, aria: 'Discount, per cent off' }) });
}
/* from book-spine.js */

/* ---------- WHAT THE CLIENT PAYS, A LINE LIKE THE ONES ABOVE IT § */
function formMoney_(L) {
  if (!(typeof may_ === 'function' && may_('admin'))) return { label: null, more: [] };
  /* THE SAME THREE FIGURES THE BOOKING ROW KEEPS (`bookShares_`): after the discount, so pays = tutor + admin + fees to the penny. */
  const sh = typeof bookShares_ === 'function' ? bookShares_(L) : null;
  const dash = dash_();
  return { label: text_('client-pays'), total: sh ? fmtMoney_(sh.pays) : dash,
           more: [{ k: text_('tutor-earns'), t: sh ? fmtMoney_(sh.tutor) : dash }]
             .concat(sh ? sh.managers.map(m => ({ k: m.name + ' (manager, ' + (Math.round(m.share * 1000) / 10) + '% of extra seats)', t: fmtMoney_(m.amount) })) : [])
             .concat(sh && sh.fees > 0 ? [{ k: text_('room-and-fees'), t: fmtMoney_(sh.fees) }] : [])
             .concat([{ k: text_('admin-earns'), t: sh ? fmtMoney_(sh.admin) : dash }]) };
}
/* from book-spine.js */
/* AN ADMIN'S MONEY, ONE BUILDER FOR THE FORM AND THE SAVED BOOKING: Client pays, then who earns what, as ordinary lines. */
function moneyLines_(m) {
  return [{ k: m.label, t: m.total, cls: 'rc-pays' }].concat((m.more || []).map(x => ({ k: x.k, t: x.t, cls: 'rc-earn' })))
    .map(x => receiptRow({ n: '', k: x.k, v: '', mul: '', rate: '', total: x.t, cls: x.cls })).join('');
}
/* from book-spine.js */
function payRow_(L) {
  const m = formMoney_(L);
  if (!m.label || isWaiting_()) return '';
  return moneyLines_(m);
}
/* from book-spine.js */
/* THE SAVED BOOKING'S DISCOUNT LINE: the form's box, read-only, so the two documents keep one line list. */
function discountSaid_(j) {
  const pc = Number(j && j.discountValue) || 0;
  return receiptRow({ n: '', k: 'Discount', v: '', mul: '', rate: '', cls: 'rc-disc', total: dash_(),
    sel: cardBlock_({ type: 'paperInput', kind: 'number', value: pc > 0 ? String(pc) : '', placeholder: '% off', off: true, aria: 'Discount, per cent off' }) });
}
/* from book-steps.js */

/* What the chosen place costs an hour — the ROOM's own rate where there is one, because a small
   room and a large one at the same venue are different prices and the building's single figure
   could only ever be right for one of them. */
function venueRate_() {
  if (!BOOKING.loc) return 0;
  const sp = spaceFor(BOOKING.loc);
  if (sp) return Number(sp.rate) || 0;
  const v = (DATA.venues || []).find(x => norm(x.title) === norm(BOOKING.loc));
  return v ? Number(v.bestRate) || 0 : 0;
}
/* from book-steps.js */

/** What the pricing chain wants, out of what has been answered so far. */
/* A YEAR OF WEEKS FROM `from`'s: Mondays (`day` 1) to start on, Sundays (0) to end on, as dd/mm/yyyy. */
function bookWeeks_(day, from) {
  const d = new Date(from); d.setHours(0, 0, 0, 0);
  while (d.getDay() !== day) d.setDate(d.getDate() + (day === 1 ? -1 : 1));
  return Array.from({ length: 53 }, (_, k) => fmtDate_(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * k)));
}
/* from book-steps.js */
/* HOW MANY WEEKS THE SPAN COVERS, holidays included (the sessions count is the dates'). */
function bookSpanWeeks_(from, to) {
  const a = parseDMY(from || BOOKING.startDate), b = parseDMY(to || BOOKING.endDate);
  return a && b && b >= a ? Math.round((b - a) / (7 * 864e5)) + 1 : 0;
}
/* from book-steps.js */
function bookSpec() {
  const runs = bookRuns();
  /* The session length IS the length of a run — not a separate answer that has to be reconciled with the hours ticked. § */
  const hours = runs.length ? runs[0].hours : 0;
  const perWeek = runs.reduce((n, r) => n + r.hours, 0);
  const days = [...new Set(runs.map(r => r.dayName))];
  const firstHour = runs.length ? fmtDate_(runs[0].hour + ':00', 'time') : '';
  return Object.assign({
    subjects: BOOKING.subjects, level: BOOKING.level, n: Number(BOOKING.n) || 1,
    loc: (spaceFor(BOOKING.loc) || {}).label || BOOKING.loc,
    /* The answer, or the rule when it has not been given: a venue that charges nothing is hosted
       whether or not anybody said so. */
    hosting: takesAllSeats_(BOOKING.loc) ? true : BOOKING.hosting ? BOOKING.hosting === 'Yes'
                             : isHome(BOOKING.loc),
    /* NO SPLIT (owner, 12 Nov): one family pays for its booking; the chain's share count stays 1. */
    splitOthers: 0,
    day: days.join(', '), time: firstHour,
    hours: hours,
    /* EVERY TICKED HOUR, added up. § */
    hoursPerWeek: perWeek,
    /* The runs themselves, so the chain can work out the real session dates across every day. */
    runs: runs.map(r => ({ dayName: r.dayName, day: r.day, hours: r.hours })),
    /* EVERY TICKED HOUR'S CODE, so No preference is priced by a tutor free at them (`openTutors_`). */
    slotCodes: (Array.isArray(BOOKING.slots) ? BOOKING.slots : []).slice(),
    /* ---------- THE SPAN: ONE START DATE, ONE END DATE (owner, 28 Nov), the record saying both. */
    interval: BOOKING.startDate && BOOKING.endDate ? BOOKING.startDate + ' – ' + BOOKING.endDate : '',
    weeks: bookSpanWeeks_(),
    startDate: BOOKING.startDate || '', endDate: BOOKING.endDate || '',
    lastSun: BOOKING.endDate || '',
    tutor: BOOKING.tutor === text_('no-preference') ? '' : BOOKING.tutor,
    /* AN ADMIN'S ALONE, and asked here as well as hidden on the form: a draft carried from an admin's
       session to a family's on one device must not price their booking with the admin's discount. */
    discount: (typeof may_ === 'function' && may_('admin') && !isWaiting_() && Number(BOOKING.discValue) > 0)
      ? { type: '%', value: BOOKING.discValue, by: text_('shared-with-tutor') }
      : null,
  });
}
/* from book-steps.js */

/* The price so far, or nothing. Shown from the moment it can be worked out rather than at the end
   — the whole point of asking in this order is that somebody can stop when it gets too dear. */
/* ---------- A WAITING LIST IS PRICED A DIFFERENT WAY, AND WAS NOT PRICED AT ALL § */
function waitPrice_() {
  /* ---------- THE ANSWER, NOT THE INGREDIENTS § */
  const w = (DATA.waitlistSeat || {})[BOOKING.loc];
  if (!w || !(w.perHour > 0)) return null;
  return {
    chargePerHour: w.perHour,
    perSeatSession: w.perSession,
    seats: w.seats, hours: w.hours,
  };
}
/* from book-steps.js */

/* ONE MONEY OBJECT PER FORM STATE (owner, 12 Nov): a draw asks ~6 times; the memo lives one tick, so fresh data is never priced stale. */
let BOOK_PRICE_MEMO = null;
/* from book-steps.js */
function bookPrice() {
  let key = '';
  try { key = JSON.stringify(BOOKING); } catch (e) { return bookPriceNow_(); }
  if (BOOK_PRICE_MEMO && BOOK_PRICE_MEMO.key === key) return BOOK_PRICE_MEMO.L;
  const L = bookPriceNow_();
  BOOK_PRICE_MEMO = { key, L };
  Promise.resolve().then(() => { BOOK_PRICE_MEMO = null; });
  return L;
}
/* from book-steps.js */

function bookPriceNow_() {
  if (isWaiting_()) {
    /* THE VENUE IS THE ONLY ANSWER IT NEEDS. Level does not change what a seat costs, and the day
       is not settled until the list fills — so a list can be priced the moment somebody says where. */
    if (!BOOKING.loc) return null;
    const w = waitPrice_();
    return (w && w.chargePerHour > 0) ? w : null;
  }
  if (!BOOKING.subjects.length) return null;
  const L = priceFrom(bookSpec());
  return (L && L.chargePerHour > 0) ? L : null;
}
