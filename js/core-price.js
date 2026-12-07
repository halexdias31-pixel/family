/* @family. — core-price.js THE ONE PRICE (owner, 17 Nov): every sum a price is made of, for the site and the server alike. */
/* tools/cards-gen.js no longer copies it (unification 2): backend/files.json names this file, so Apps Script runs it as it stands (booking.gs priceCore_). */
/* Pure: it reads DATA, `num`, `norm`, `askProps_`, `spaceFor` and `computeLessonDates`, and the server hands it its own of each. */

/* R is the hourly rate, and it is the tutor's own. § */
/* NO PREFERENCE IS THE CHEAPEST TUTOR WHO COULD TAKE IT (owner, 28 Nov; `openTutors_`): no site-wide open rate. */


function activePromoFactor(ctx) {
  const promos = DATA.promotions || [];
  let factor = 1;
  promos.forEach(p => {
    if (promoApplies(p, ctx)) factor *= (parseFloat(p.value) || 1);
  });
  return factor;
}



/* DOES THIS PROMOTION APPLY to this booking? § */
function promoApplies(p, ctx) {
  if (!p || !p.active) return false;
  switch (String(p.type || '').toLowerCase()) {
    case 'bulk':          return ctx.lessonCount >= (parseFloat(p.threshold) || 999);
    case 'multi_student': return ctx.n           >= (parseFloat(p.threshold) || 999);
    case 'long_term':     return ctx.weeks       >= (parseFloat(p.threshold) || 999);
    default: return false;
  }
}

/* EACH LINE'S MULTIPLIER, IN THE ORDER THE LINES APPLY; the line keys are this map's own, after the base. because: word:derive (least work: code does it, not a person) */
const rateSteps_ = L => ({ subject: L.avgSubject, complexity: L.fSubjectCount,
                           level: L.L, daytime: (Number(L.D) || 1) * (Number(L.T) || 1), students: L.fChildrenAll });
const RATE_KEYS_ = ['base'].concat(Object.keys(rateSteps_({})));

/* ONE KIND OF PLACE (owner, 4 Dec): a place is online when it has a link and no address (no postcode), never by its name. because: site.holds+world */
const placeOnline_ = v => !!v && !!String(v.link || '').trim() && !String(v.postcode || '').trim();

/* THE RUNNING TOTAL after a given row has applied. § */
function runningAfter(key, L) {
  let p = L.chargeRate || 0;
  const step = rateSteps_(L);
  /* ROUNDED TO THE PENNY AT EVERY LINE (owner, 8 Nov), so each line's figure is the product of what the row shows. */
  for (const k of RATE_KEYS_) {
    if (k !== 'base') p = money_(p * (Number(step[k]) || 1));
    if (k === key) return p;
  }
  /* NET ON ONE ROW (owner, 7 Nov): the venue's rate, unless the family provides the space. */
  p += L.hosting ? 0 : (L.venueRate || 0);
  if (key === 'venue') return p;
  if (key === 'host') return p;
  p *= (L.hoursPerWeek || 0) || 1;
  if (key === 'hoursweek') return p;
  /* WEEKS, not dates. Hours-a-week already spans every day ticked, so multiplying by the date
     count — which is days × weeks — would count the days a second time. */
  p *= (L.weeksBooked || 0) || 1;
  if (key === 'term') return p;
  p /= (L.splitShares || 1);
  return p;
}

/* ---------- ONE READER FOR THE SUBJECT MULTIPLIERS § */
/* A TUTOR'S OWN MULTIPLIERS (owner, 28 Nov; day and time too, owner 5 Dec): their `subject_mult` / `level_mult` / `day_mult` / `time_mult` cell, "Maths=1.1, GCSE=1.2"; a name not in it is 1. */
function tutorMult_(cell, name) {
  const hit = String(cell || '').split(',').map(x => x.split('=')).find(x => norm(x[0]) === norm(name) && x.length === 2);
  const q = hit ? num(hit[1]) : NaN;
  return (isNaN(q) || q <= 0) ? 1 : q;
}
/* A NAMED TUTOR'S subject and level multiply by their own cell; the site-wide table is only for no tutor chosen. */
function subjectMult(name, tutorRow) {
  if (tutorRow) return tutorMult_(tutorRow.subjectMult, name);
  const m = DATA.multipliers || {};
  const table = m.subjects || m.subjectsEta || {};
  const q = num(table[name]);
  return (isNaN(q) || q <= 0) ? 1 : q;
}

/* ---------- AND ONE READER FOR THE LEVEL MULTIPLIERS § */
function levelMult(name, tutorRow) {
  if (tutorRow) return tutorMult_(tutorRow.levelMult, name);
  const q = num(((DATA.multipliers || {}).levels || {})[name]);
  return (isNaN(q) || q <= 0) ? 1 : q;
}


/* ---------- WHAT ONE EXTRA SEAT ADDS, AS A FRACTION OF THE RATE § */
/* AN EXTRA SEAT COSTS AT MOST THE FIRST STUDENT (620) — the server's `SEAT_RATE_MAX`, as a share of the rate. */
/* THE MOST AN EXTRA SEAT MAY BE, AS A SHARE OF THE RATE: kinds.json's `extra_seat_rate` max (askProps_, form.js), read when asked. */
const STAFF_SEAT_MAX_ = () => askProps_('extra_seat_rate').max;
/* THE EXTRA SEAT IS THE TUTOR'S OWN FIELD ONLY (owner, 28 Nov): their `extra_seat_rate`, a share of their rate, blank = 0.5 (owner, 5 Dec), never above 1.
   No site-wide `c` and no `B`; the extra-seat money goes up the manager chain (`chainShares_`). */
/* K FOR A TUTOR WHO HAS NOT SET ONE (owner, 5 Dec): half the rate for each extra child. */
const SEAT_SHARE_BLANK_ = 0.5;
function seatShare_(tutorRow) {
  const seatOwn = !!tutorRow && Number(tutorRow.extraSeat) > 0;
  const cRaw = seatOwn ? Number(tutorRow.extraSeat) : SEAT_SHARE_BLANK_;
  const cUsed = Math.min(cRaw, STAFF_SEAT_MAX_(), 1);
  return { cRaw, seatOwn, cUsed };
}

/* NO FORMAT, PRACTICAL OR TRIP ON A BOOKING (463): a booking is teaching and a room. */
/* ---------- THE ONE SUM FROM CHARGED TO NET § */
function bookMoney_(m) {
  m = m || {};
  const pos = x => { const v = Number(x); return isFinite(v) && v > 0 ? v : 0; };
  const teaching = pos(m.tutorPay) + pos(m.profit);
  const venue = pos(m.venue);
  /* TRAVEL (owner, 28 Nov): config `travel_fee` per whole in-person lesson, none online; never discounted, all of it the tutor's. */
  const travel = pos(m.travel);
  const gross = teaching + venue + travel;
  const d = m.discount || {};
  const discountType = d.type === '%' ? '%' : (d.type === '£' ? '£' : '');
  const discountValue = discountType ? pos(d.value) : 0;
  /* THE DISCOUNT IS OFF THE TEACHING, NO MAXIMUM, SHARED (owner, 12 Nov): tutor and @family. each lose the same %; room and card fees are not discounted. */
  const asked = !discountValue ? 0
    : discountType === '%' ? teaching * Math.min(discountValue, 100) / 100
    : discountValue;
  const tutor = pos(m.tutorPay), p = pos(m.feePct) / 100, f = pos(m.feeFixed);
  const discount = Math.min(money_(asked), teaching);
  const scale = teaching > 0 ? 1 - discount / teaching : 1;
  const tutorPayout = money_(tutor * scale + travel);
  const charged = money_(gross - discount);
  const cardFees = charged > 0 ? money_(charged * p + f) : 0;
  /* THE MANAGERS' PART OF THE EXTRA-SEAT MONEY, after the discount like the tutor's (`chainShares_`); it comes out of @family.'s. */
  const seatMoney = pos(m.seatMoney) * scale;
  const managers = ((m.chain && m.chain.managers) || []).map(x => ({ id: x.id, name: x.name, share: x.share,
    amount: money_(seatMoney * x.share) }));
  const managerTotal = money_(managers.reduce((a, x) => a + x.amount, 0));
  const net = money_(charged - tutorPayout - venue - cardFees - managerTotal);
  return { managers, managerTotal, seatMoney, travel,
    gross, discount, discountType, discountValue, discountCode: String(d.code || ''),
    absorbedBy: discount ? text_('shared-with-tutor') : '',
    charged, teaching, tutorPayout, venue, cardFees, net, margin: charged > 0 ? net / charged : 0,
  };
}

/* ---------- WHO SHARES A TUTOR'S EXTRA-SEAT MONEY (history 1217): the tutor half; each manager up half of what is left; the admin the rest.
   A blank, missing or looping `manager` ends the walk at the admin. */
/* P, THE BUSINESS SHARE OF EACH EXTRA SEAT (owner, 5 Dec): one site-wide config row `P` (blank = 0.5); the tutor keeps 1 − P of it. */
/* THE BUSINESS SHARE OF EACH EXTRA SEAT: config `business_seat_share` (once `P`, read first while it is there, so a new-name row seeded before config-names-7dec renames it never wins). */
const businessShare_ = () => { const V = (((typeof DATA !== 'undefined' && DATA && DATA.constants) || {}).vars || {}), raw = String(V.P != null && String(V.P).trim() !== '' ? V.P : (V.business_seat_share == null ? '' : V.business_seat_share)), v = Number(raw);
  return isFinite(v) && v >= 0 && v <= 1 && raw.trim() !== '' ? v : 0.5; };
function chainShares_(tutorId, people) {
  const CHAIN_GIVE = businessShare_();
  const byId = {};
  (people || []).forEach(p => { if (p && p.personId) byId[String(p.personId)] = p; });
  const boss = p => !!p && p.owner === true; // the relation (answers for the site), never a label
  const me = byId[String(tutorId || '')];
  if (boss(me)) return { tutor: 1, managers: [], admin: 0 };
  const managers = [], seen = {};
  seen[String(tutorId || '')] = 1;
  let left = CHAIN_GIVE, m = String((me && me.manager) || '').trim();
  while (m && byId[m] && !boss(byId[m]) && !seen[m]) {
    managers.push({ id: m, name: String(byId[m].title || m), share: left / 2 });
    left -= left / 2;
    seen[m] = 1;
    m = String(byId[m].manager || '').trim();
  }
  return { tutor: 1 - CHAIN_GIVE, managers, admin: left };
}

/* THE THREE FIGURES A BOOKING ROW KEEPS, per family and after the discount, so client pays = tutor + admin + room and fees to the penny. */
function bookShares_(L) {
  const e = L && L.earn;
  if (!e || !(Number(L.total) > 0)) return null;
  const n = Math.max(1, Number(L.splitShares) || 1), p2 = x => money_((Number(x) || 0) / n);
  const pays = p2(e.charged), tutor = p2(e.tutorPayout), fees = p2(e.venue + e.cardFees);
  const managers = (e.managers || []).map(x => ({ name: x.name, share: x.share, amount: p2(x.amount) }));
  const up = managers.reduce((a, x) => a + x.amount, 0);
  return { pays, tutor, fees, managers, admin: money_(pays - tutor - fees - up) };
}

/* A PRICE IN PENCE, SPLIT BY ITS LESSONS (refactor S4a): the one place pounds become pence and a price is shared out over lessons, for the
   backend's lessons (post-booking.gs lessonPrice_, lessonMoneyOf_, post-booking-shape.gs, booking.gs). `shares` is serverPrice_'s { price, tutorPay }. */
const lessonShare_ = (pence, lessons) => (lessons ? Math.round((Number(pence) || 0) / lessons) : 0);
function lessonPence_(shares, lessons) {
  const total = Math.round((Number(shares.price) || 0) * 100);
  return { totalPence: total, perLessonPence: Math.round(total / lessons), tutorPayPence: Math.round((Number(shares.tutorPay) || 0) * 100) };
}
/* A LESSON PRICED FOR 1, 2, … LEARNERS (`each`, lessonPence_ each): what one lesson costs and pays for each count. */
const seatPence_ = (each, lessons) => ({ seatPence: each.map(x => x.perLessonPence), seatPayPence: each.map(x => lessonShare_(x.tutorPayPence, lessons)) });

/* THE RUNNING RATE JUST BEFORE A ROW (the breakdown's `of`): `runningAfter` the row above it, so the card and the price round alike. */
function rateBase(L, key) {
  const at = RATE_KEYS_.indexOf(key);
  return at > 0 ? runningAfter(RATE_KEYS_[at - 1], L) : runningAfter('students', L);
}

/* ---------- A PRICE THAT NOBODY HAS TYPED IS NOT A PRICE OF ZERO § */
function priced_(v) {
  if (v === null || v === undefined || String(v).trim() === '') return undefined;
  const n = Number(String(v).replace(/[^0-9.-]/g, ''));
  return isFinite(n) ? n : undefined;
}

/* ---------- THREE CARDS, ONE PRICE (620): n students pay x + k·x·(n−1) + g·x·(n−1) an hour — x the rate, k the tutor's share, g @family.'s ---------- */
/* THE PARTS AS PRICED, through `seatShare_` (the booking's own reader): a blank is the config's usual. */
function cardSeatParts_(rate, seat) {
  const s = seatShare_({ extraSeat: seat });
  return { k: s.cUsed, kOwn: s.seatOwn, kx: money_(rate * s.cUsed) };
}
/* WHAT n STUDENTS PAY AN HOUR: the booking's own seat line (`priceSeats_`, `runningAfter`), before subjects, level, day and time multiply it. */
const cardGroupTotal_ = (rate, seat, n) => runningAfter('students',
  { chargeRate: rate, fChildrenAll: priceSeats_({ extraSeat: seat }, Math.max(1, n)).fSeats });

/* The config readers priceFrom's helpers share: a constant by any of its names, and a surcharge lookup. */
function priceKnobs_() {
  const m = DATA.multipliers || {};
  const v = (DATA.constants || {}).vars || {};
  const cv  = (...keys) => { for (const key of keys) { const x = num(v[key]); if (!isNaN(x)) return x; } return 0; };
  const cvD = (key, dflt, ...alts) => { for (const key2 of [key, ...alts]) { const x = num(v[key2]); if (!isNaN(x)) return x; } return dflt; };
  /* A SURCHARGE IS A MULTIPLIER, so the neutral value is 1. § */
  /* LEVELS GO THROUGH `levelMult`, which is this same rule lifted out so the subject cards and the level cards can ask the question too. § */
  const sur = (group, value) => {
    if (group === 'levels') return levelMult(value);
    const x = num((m[group] || {})[value]);
    return (isNaN(x) || x <= 0) ? 1 : x;
  };
  /* THE TRAVEL FEE (owner, 28 Nov): one config row, £ per whole in-person lesson (default 5). */
  /* the owner's settled way (data/settings/settings.json choices): choices:travel. because: owner */
  const travelFee = () => cvD('travel_fee', 5);
  return { cv, cvD, sur, travelFee };
}

/* The booking as asked for, every field defaulted, so an empty spec still prices. */
function priceSpec_(spec) {
  const endDate = spec.endDate || '';
  return {
    subjects: spec.subjects || [],
    n: Math.max(1, parseInt(spec.n) || 1),
    weeks: parseFloat(spec.weeks) || 1,
    interval: spec.interval || '',
    endDate,
    startDate: spec.startDate || '',
    lastSun: spec.lastSun || endDate,
    loc: spec.loc || '',
    day: spec.day || '',
    time: spec.time || '',
    level: spec.level || '',
    tutor: spec.tutor || '',
    splitOthers: parseInt(spec.splitOthers) || 0,
    i: spec.i,
    hosting: spec.hosting,
  };
}

/* The room rent, the rate charged, and every per-hour multiplier and config rate. */
function priceRates_(spec, q, knobs) {
  const { cv, cvD, sur } = knobs;
  const venue = (DATA.venues || []).find(x => norm(x.title) === norm(q.loc));
  // "I'll host the venue" — the client provides the space (or it's their home), so they don't
  // pay venue rent. Auto-on and locked for a home venue. When hosting, the V term drops to 0.
  // A room's own rate wins over the building's — a small room and a large one at Richmond are
  // different prices, and the venue's single figure could only ever be right for one of them.
  const space = spaceFor(q.loc);
  const venueRate = space ? space.rate : (venue ? (parseFloat(venue.bestRate) || 0) : 0);
  const V = q.hosting ? 0 : venueRate;

  /* THE PRICING FORMULA ================== P = § */

  /* THE PER-HOUR MULTIPLIERS. § */
  // What the tutor is paid per hour. Each tutor row carries its own `constant`; the row named
  // "No preference" holds the default, so switching the default is a sheet edit, not a code
  // change. Only if no tutor (and no such row) resolves do we fall back to the M variable.
  /* WHAT THE CLIENT PAYS PER HOUR, before any multiplier. § */
  // Two ways to book, two rates:
  //   a named tutor  -> that tutor's own rate_per_hour
  //   No preference  -> the cheapest tutor who could take it (`openTutors_`, owner 28 Nov)
  // Whoever ends up taking an open job is paid from the price already agreed, so an open rate
  // below the dearest tutor's comes out of the margin every time they're the one who applies.
  /* `spec.tutorRow`: a row not yet saved — the Staff hub's pricing (405) asks this same sum of the figures being typed. */
  const tutorRow = spec.tutorRow || (q.tutor ? (DATA.tutors || []).find(t => norm(t.title) === norm(q.tutor)) : null);
  const tutorRate = Number(tutorRow && tutorRow.rate) || 0;
  // Named tutor: their own charge-out rate. No preference: the open rate, which is fixed because a
  // job nobody has claimed can't be priced on the rate of a tutor who hasn't taken it yet.
  const chargeRate = Math.max(0, tutorRate);
  const usingTutorRate = tutorRate > 0;
  const M = tutorRate || cv('M', 'open_rate_per_hour');   // tutor's £/hr
  const L = tutorRow ? levelMult(q.level, tutorRow) : sur('levels', q.level);   // level multiplier: 1.1 is "10% more", whoever teaches it
  /* With several days and times in one booking, the DEAREST applies. Averaging would let a cheap
     Monday offset a Sunday, so a booking that includes the expensive slot would cost less than one
     that is only the expensive slot. */
  const worstOf = (group, csv) => String(csv || '').split(',').map(x => x.trim()).filter(Boolean)
    /* Starts at 1 rather than 0 now that `sur` is neutral there — the `|| 1` on the end was the patch that hid this fault for days and times, and a patch that is no § */
    .reduce((hi, one) => Math.max(hi, tutorRow ? tutorMult_(tutorRow[group === 'days' ? 'dayMult' : 'timeMult'], one) : sur(group, one)), 1); /* a named tutor's own day and time multipliers (missing = 1), as their subject and level. because: owner */
  const D = worstOf('days',  q.day);
  const T = worstOf('times', q.time);

  // Subjects: the AVERAGE of the chosen subjects' multipliers — so a pricey subject among three
  // exerts only a third of its pull. (Σ Sᵢ)/k, written out.
  const subjAdds = q.subjects.map(x => subjectMult(x, tutorRow));
  const k = Math.max(1, subjAdds.length);                       // k = subject count
  // The mean of the chosen subjects' multipliers: Maths at 1.0 and Physics at 1.2 gives 1.1, so a
  // dear subject among three carries a third of its weight. No subjects chosen means no effect.
  const avgSubject = subjAdds.length ? subjAdds.reduce((x, y) => x + y, 0) / k : 1;


  const s = cv('s', 'extra_subject_share');  // F = 1 + s(k−1): the share each extra subject adds (a site setting)

  /* No fallback. An unchosen length is 0, not the configured default — a default here put 'x 2 hrs' on the card beside a control still reading '———', which is the § */
  const h = num(spec.hours) > 0 ? num(spec.hours) : 0;
  return { venueRate, V, tutorRow, chargeRate, usingTutorRate, M, L, D, T, k, avgSubject, s, h };
}

/* The real session dates across every run and term window, and the counts billed from them. */
/* because: persons+world (a person agrees to do a thing in return for money; only the times that happen) */
function priceDates_(spec, q) {
  /* The ACTUAL sessions that will run, across EVERY run in the booking. § */
  const runList = spec.runs && spec.runs.length ? spec.runs
    : String(q.day || '').split(',').map(x => x.trim()).filter(Boolean).map(d => ({ dayName: d }));
  const DAY_FROM_PREFIX = Object.fromEntries(SHARED_SETTINGS.days);
  /* One date per DAY, not per run. § */
  const bookedDays = [...new Set(runList
    .map(r => r.dayName || DAY_FROM_PREFIX[r.day] || '')
    .filter(Boolean))];
  /* ---------- ONE WINDOW PER TERM, NOT ONE ACROSS ALL OF THEM § */
  /* ONE WINDOW (owner, 28 Nov): the booking's start date to its end date; `computeLessonDates` skips the holidays. */
  const windows = [{ startDate: q.startDate, lastSun: q.lastSun }];
  const seenDay = {};
  /* THE DATES THE BOOKING CARRIES (`spec.sessionDates`), when given: the server prices those, not a window it would work out again. */
  const sessionDates = spec.sessionDates ? spec.sessionDates.slice() : bookedDays
    .map(d => windows
      .map(w => computeLessonDates(d, w.lastSun || w.endDate, w.startDate))
      .reduce((all, list) => all.concat(list), []))
    .reduce((all, list) => all.concat(list), [])
    .filter(dt => { const k = dt.getTime(); if (seenDay[k]) return false; seenDay[k] = 1; return true; })
    .sort((a, b) => a - b);
  // A live job already knows how many sessions it runs; only a fresh booking derives them
  // from the term window. spec.slots lets a job card price itself without a term dropdown.
  /* Sessions come from the actual dates. § */
  const slots = spec.slots || sessionDates.length || 0;
  const weeksLeft = q.interval ? (parseFloat(spec.weeks) || 0) : 0;
  const W = slots;                             // bill by real sessions, not raw week count
  const firstDate = sessionDates[0] || null;
  const A = firstDate ? Math.max(0, Math.floor((firstDate - new Date()) / (7 * 864e5))) : 0;
  return { runList, bookedDays, sessionDates, slots, weeksLeft, W, firstDate, A };
}

/* THE SEATS CHARGED, n IN THE FORMULA (owner, 5 Dec), the one rule price and booking both read: at the client's home (a place whose row
   `takes_all_seats`) the tutor's max; elsewhere the children booked, at least the tutor's min; never above the tutor's max (blank max = none).
   `over` is a booking of more children than the tutor's max, which no booking may seat. because: owner */
function seatsCharged_(tutorRow, children, home) {
  const t = tutorRow || {}, lo = Number(t.minStudents) || 1, hi = Number(t.maxStudents) || 0, c = Math.max(1, parseInt(children) || 1);
  const want = home ? (hi || c) : Math.max(c, lo);
  return { n: hi > 0 ? Math.min(want, hi) : want, over: hi > 0 && c > hi, home: !!home, max: hi };
}

/* Each extra seat's fraction: the tutor's own (blank = 1, at most 1), named by where it came from for the admin view. */
function priceSeats_(tutorRow, n) {
  const { seatOwn, cUsed } = seatShare_(tutorRow);
  const seatSource = (seatOwn ? 'tutor ' : 'usual ') + cUsed;
  const fSeats = 1 + cUsed * (n - 1);
  return { cUsed, seatSource, fSeats };
}

/* A WAITLIST SEAT (`spec.waitlist`): the room plus the open rate plus `waitlist_extra_seat` £ per seat after the first, an hour, shared by `spec.seats`, over `h` hours. */
function priceWaitlist_(spec, knobs) {
  const seats = Math.max(1, parseInt(spec.seats) || 1);
  /* THE CHEAPEST TUTOR AT THAT PLACE, by their own rate (owner, 28 Nov); none, no price. */
  const tutor = Math.min(Infinity, ...openTutors_({ loc: spec.loc }).map(t => Number(t.rate)));
  if (!isFinite(tutor)) return null;
  /* No teaching rate is an unpriced session, not a cheap one. */
  if (tutor <= 0) return null;
  const hourly = (num(spec.room) || 0) + tutor + knobs.cv('waitlist_extra_seat') * (seats - 1);
  const hours = knobs.cv('h', 'hours_per_session') || 2;
  /* Rounded to the penny at the seat, not at the total, so the seats add up to what each is charged. */
  const perSeatHour = money_(hourly / seats);
  return { seats, hours, hourlyWhole: money_(hourly), perSeatHour,
           perSeatSession: money_(perSeatHour * hours) };
}

/* WHO COULD TAKE A NO-PREFERENCE BOOKING (owner, 28 Nov): a tutor with their own rate who teaches every subject at that level
   (`teaches`, "Maths (GCSE)"; an entry with no level fits any), is free at every ticked hour (`avail`, spec.slotCodes, and not `busy` on another job) and
   is happy at the place (`venues`). A question not yet answered rules nobody out. */
function openTutors_(spec) {
  const lvl = norm(spec.level || ''), codes = spec.slotCodes || [];
  const subjOf = x => norm(String(x).replace(/\s*\([^)]*\)/, '')), lvlOf = x => norm((String(x).match(/\(([^)]+)\)/) || [, ''])[1]);
  return ((typeof DATA !== 'undefined' && DATA && DATA.tutors) || []).filter(t => Number(t.rate) > 0
    && (spec.subjects || []).every(s => (t.teaches || []).some(x => subjOf(x) === norm(s) && (!lvl || !lvlOf(x) || lvlOf(x) === lvl)))
    && codes.every(c => { const v = (t.avail || {})[c] !== undefined ? t.avail[c] : (t.avail || {})[norm(c)]; return v === true || v === 'TRUE'; })
    /* AND NOT ALREADY TEACHING THEN (owner, 28 Nov): `busy`, the hours their other jobs hold (booking.gs `busyHours`). */
    && !codes.some(c => !!(t.busy || {})[c])
    && (!spec.loc || (t.venues || []).some(v => norm(v) === norm(spec.loc))));
}

function priceFrom(spec) {
  spec = spec || {};
  const knobs = priceKnobs_();
  if (spec.waitlist) return priceWaitlist_(spec, knobs);
  /* NO PREFERENCE: priced as the cheapest tutor who could take it, their own rate and multipliers; nobody fits, no price. */
  if (!spec.tutor && !spec.tutorRow && !spec.openPicked) {
    const each = openTutors_(spec).map(t => Object.assign(priceFrom(Object.assign({}, spec, { tutorRow: t, tutor: t.title, openPicked: true })), { openTutor: t.title }));
    const best = each.reduce((lo, x) => (!lo || x.chargePerHour < lo.chargePerHour ? x : lo), null)
      || Object.assign(priceFrom(Object.assign({}, spec, { openPicked: true })), { openTutor: '' });
    best.tutor = ''; best.summary.requestedTutor = '';
    return best;
  }
  const q = priceSpec_(spec);
  const { subjects, n, weeks, interval, endDate, startDate, lastSun, loc, day, time, level, tutor, splitOthers, i, hosting } = q;
  const { venueRate, V, tutorRow, chargeRate, usingTutorRate, M, L, D, T, k, avgSubject, s, h } = priceRates_(spec, q, knobs);
  const { runList, bookedDays, sessionDates, slots, weeksLeft, W, firstDate, A } = priceDates_(spec, q);
  const place = (DATA.venues || []).find(x => norm(x.title) === norm(loc));
  const seats = seatsCharged_(tutorRow, n, !!(place && place.takesAllSeats));

  // --- The parts ------------------------------------------------------------------------------
  // Subjects and seats are FRACTIONS of the base rate, not flat amounts. A flat £5 for a second
  // seat means 36% more on a £14 tutor and 20% more on a £25 one — the same number meaning two
  // different things, and needing re-tuning every time a rate moves. As a fraction it holds its
  // meaning: 0.4 is "an extra seat costs 40% of the first", whoever is teaching.
  //
  // Both sit INSIDE the discount brackets, so a long booking discounts the extra seats too.
  // The venue stays outside: room hire doesn't change with how many people are in the room.
  // Everything in the hourly bracket is now a multiplier. One kind of thing instead of two: a
  // surcharge no longer has to be re-tuned when a tutor's rate moves, because 1.1 means "10% more"
  // whoever is teaching, where £1 meant 3.6% on one rate and 2.0% on another.
  const baseHourly = chargeRate * avgSubject * L * D * T;
  /* THE ONE FORMULA (owner, 5 Dec): X = R × S × L × D × T (S the subjects' mean), F = 1 + s(k−1); family X·F(1+(n−1)K)d + venue,
     tutor X·F(1+(n−1)K(1−P))d, business X·F(n−1)KPd; K the tutor's extra_seat_rate, P `businessShare_`, d every discount multiplier. */
  const fSubjects  = 1 + s * (k - 1);
  const { cUsed, seatSource, fSeats } = priceSeats_(tutorRow, seats.n);
  /* Both discounts count units BEYOND the first: § */
  /* Three discounts, all counting units BEYOND the first, all clamped at zero — a discount that goes negative becomes a surcharge, which is how booking for this § */
  /* Both neutral. The coefficients are still read from config so nothing downstream breaks, but
     they don't move the price while there's no row on the card to say they did. */
  const fBulk      = 1;
  const fAdvance   = 1;
  /* A block discount — cheaper per hour for a longer unbroken session — was asked for and isn't here, deliberately. § */
  const discountFactor = fBulk * fAdvance;
  const discountFloored = false;
  const F = 0;

  // Kept under their old names so nothing downstream had to change.
  const perChildHourly = baseHourly;
  const R = baseHourly * fSubjects;
  const addSubjects = R - baseHourly;                      // what the extra subjects added, in £
  const addChildren = R * (fSeats - 1);                    // what the extra seats added, in £
  const fSubjectCount = fSubjects, fChildrenAll = fSeats;

  const promoAdj = activePromoFactor({ subjects, n: seats.n, weeks: W, day, time, level,
                                       lessonCount: spec.lessonCount || 1 });
  const { weeksBooked, hoursTotal, splitShares, chargePerHour, tutorPay, profitTotal, venueTotal, travel, lessons,
          cost, tutorHourly, belowMinWage, mo, total, wholeTotal, shareAmount } = priceMoney_(spec, knobs,
    { R, fSeats, discountFactor, promoAdj, V, splitOthers, bookedDays, sessionDates, slots,
      chargeRate, avgSubject, L, D, T, fSubjects, cUsed, M, tutorRow, online: placeOnline_((DATA.venues || []).find(x => norm(x.title) === norm(loc))),
      rows: { chargeRate, avgSubject, fSubjectCount: fSubjects, L, D, T, fChildrenAll: fSeats, n: seats.n } });
  return {
    i, total, weeks, slots, n, seats, V, loc, day, time, level, subjects, tutor, interval, endDate, startDate, lastSun,
    // True once we know the real dates; a term-based estimate still shows, marked as provisional.
    slotsKnown: spec.slotsKnown !== false && slots > 0,
    // Weeks remaining in the chosen interval — reportable, never counted from.
    weeksLeft,
    provisional: !sessionDates.length && slots > 0,
    runs: runList,
    // What the venue WOULD cost. V is zero when hosting, so without this the saving can't be shown.
    venueRate, hosting, seatSource,
    hoursPerWeek: num(spec.hoursPerWeek) || 0, weeksBooked,
    // The two discount factors, so the card can show them as their own rows rather than folding
    // them silently into the total.
    fBulk, fAdvance, A,
    // The headline rate actually in play: this tutor's, or the open rate. The Tuition row shows it,
    // and showing anything else is how an edited rate appeared to have no effect.
    chargeRate,
    // The real dates this booking runs on. These ARE the billing basis — slots is their count —
    // so showing them is showing the client exactly what they're paying for, not a summary of it.
    sessionDates, firstDate,
    // every factor exposed so the breakdown can explain the price
    M, L, D, T, avgSubject, k, s, h, A, W, cUsed,
    usingTutorRate,
    perChildHourly, addSubjects, addChildren, fSubjectCount, fChildrenAll, fBulk, fAdvance,
    discountFactor, discountFloored, F, R,
    chargePerHour, hoursTotal, tutorPay, venueTotal, travel, lessons, cost, tutorHourly, belowMinWage,
    promoAdj, splitOthers, splitShares, shareAmount, profitTotal, wholeTotal,
    // THE MONEY BLOCK'S FIGURES, whole-booking — see `bookMoney_`. Only an admin's screen draws them.
    earn: mo,
    summary: { service: (typeof document !== 'undefined' ? val('c-service') : ''), level,
               subject: subjects.join(', '), location: loc, day, time, students: n,
               interval, weeks, requestedTutor: tutor }
  };
}

/* Hours booked, the per-hour charge, and who is paid what — the shares add up to what the client pays. */
function priceMoney_(spec, knobs, p) {
  const { R, fSeats, discountFactor, promoAdj, V, splitOthers, bookedDays, sessionDates, slots,
          chargeRate, avgSubject, L, D, T, fSubjects, cUsed, M } = p;
  /* HOURS A WEEK × WEEKS RUN (sessions ÷ days a week): sessions can differ in length, and 22 Mon+Tue sessions are 11 weeks. */
  const runsPerWeek = Math.max(1, bookedDays.length || 1);
  /* ---------- BILLED BY THE SESSIONS THAT EXIST, NOT THE WEEKS THAT REMAIN § */
  const weeksBooked = sessionDates.length
    ? Math.max(1, Math.round(sessionDates.length / runsPerWeek))
    : (slots ? Math.round(slots / runsPerWeek) : 0);
  const hoursTotal = (num(spec.hoursPerWeek) || 0) * weeksBooked;
  /* The per-hour figure is real as soon as a rate is known — it does not need a length or a term. § */
  /* SPLITTING DIVIDES BOTH FIGURES. § */
  const splitShares = splitOthers + 1;
  /* THE HOURLY RATE THE ROWS SHOW, penny-rounded line by line (`runningAfter`), so gross = rows × hours exactly. */
  const rate = money_(runningAfter('students', p.rows) * discountFactor * promoAdj);
  const chargePerHour = (rate + V) / splitShares;
  const teachTotal = hoursTotal ? chargePerHour * hoursTotal : null;

  /* THE SHARES ADD UP TO WHAT THE CLIENT PAYS, so each comes from the same numbers. */
  /* TUTOR = THEIR OWN RATE FOR THE FIRST SEAT + THEIR EXTRA-SEAT RATE FOR EACH OTHER, × HOURS (owner, 8 Nov); @family. keeps the rest of the teaching. */
  const r = money_(runningAfter('daytime', p.rows) * discountFactor * promoAdj);
  /* THE EXTRA-SEAT MONEY IS SHARED UP THE MANAGER CHAIN (`chainShares_`); the 1-to-1 rate stays the tutor's. */
  const chain = chainShares_(p.tutorRow && p.tutorRow.personId, (typeof DATA !== 'undefined' && DATA && DATA.tutors) || []);
  const seatHour = money_(r * cUsed * Math.max(0, (p.rows.n || 1) - 1));
  const tutorHour = money_(r + seatHour * chain.tutor);
  const tutorPay    = Math.min(tutorHour, rate) * hoursTotal;
  const profitTotal = rate * hoursTotal - tutorPay;
  const venueTotal  = V * hoursTotal;                                   // venue gets
  /* TRAVEL: per whole lesson (not per child), £0 when the lesson is online (a place with a link and no address, placeOnline_); only once there is a priced total. */
  const lessons = sessionDates.length || slots || 0;
  const travel = (hoursTotal && !p.online && rate > 0) ? money_(knobs.travelFee() * lessons) : 0;
  const cost        = tutorPay + venueTotal;                            // what the job costs us

  /* THE TUTOR'S REAL £/HOUR, shown (never clamped) so a discount under minimum wage is seen. */
  const tutorHourly = hoursTotal ? tutorPay / hoursTotal : 0;
  const belowMinWage = M > 0 && tutorHourly > 0 && tutorHourly < M;

  /* ---------- WHAT THE BOOKING EARNS, AFTER EVERYTHING IT COSTS (docs/history/353) § */
  const mo = bookMoney_({
    hours: hoursTotal,
    tutorPay, profit: profitTotal, venue: venueTotal,
    discount: spec.discount || null, seatMoney: seatHour * hoursTotal, chain,
    travel,
    feePct: knobs.cvD('card_fee_pct', 0), feeFixed: knobs.cvD('card_fee_fixed', 0),
  });
  /* THE TOTAL IS THE CHARGED FIGURE NOW, still per family. § */
  const total = teachTotal === null ? null : mo.charged / splitShares;
  const wholeTotal = total === null ? null : mo.charged;
  return { weeksBooked, hoursTotal, splitShares, chargePerHour, tutorPay, profitTotal, venueTotal, travel, lessons,
           cost, tutorHourly, belowMinWage, mo, total, wholeTotal, shareAmount: total };
}
