/* @family. — 30_booking.gs (4 of 8) THE BOOKING MACHINE, and everything that decides who is in a session. § */



/* WRITE A RECEIPT, and never fail the thing it is recording. § */
function writeReceipt_(o) {
  try {
    const t = read(TAB.receipts);
    if (!t.sheet) return { error: 'no receipts tab — load ?setup=1' };
    /* THE NUMBER, AND WHY IT IS NOT A COUNT OF THE ROWS. § */
    const highest = t.rows.reduce((n, r) => {
      const seen = parseInt(String(S(r.receipt_id)).replace(/\D/g, ''), 10);
      return (seen > n) ? seen : n;
    }, 0);
    const id = 'R' + String(highest + 1).padStart(5, '0');
    const row = {
      receipt_id: id,
      kind: S(o.kind) || 'session',
      job_id: S(o.jobId), order_id: S(o.orderId),
      person_id: S(o.personId),
      issued_on: new Date(),
      /* Rounded to whole pence at the moment of writing, so the stored figure is the one anybody
         will ever be asked to pay. */
      total_pence: Math.round(N(o.total) * 100),
      currency: S(o.currency) || 'GBP',
      lines: JSON.stringify(o.lines || []),
      note: S(o.note),
    };
    addRow(t, row);
    clearCache();
    return { receiptId: id };
  } catch (err) {
    return { error: String((err && err.message) || err) };
  }
}

/* `weeksBetween` was here — whole weeks from today to an end date. § */


/* A GAME LOBBY. Everyone in the session readies up; changing the settings un-readies everybody. § */
function bmActionsFor(role, mine, theirs) {
  mine = mine || ''; theirs = theirs || '';
  // Leaving is ALWAYS available, at every stage, to everyone. Blocking it while a payment was in
  // flight was meant to stop a withdrawal racing the charge and leaving an unrecorded refund — but
  // the event log records both, in order, which is exactly the evidence a refund needs. Trapping
  // someone in a session to protect a bookkeeping detail was the wrong trade.
  if (mine === BM.PAYING || mine === BM.BOOKED) return [ACT.WITHDRAW];

  const out = [ACT.REQUEST, ACT.WITHDRAW, ACT.SAY, ACT.EDIT];
  /* NO ACCEPT/DECLINE (owner, 27 Nov): a tutor's availability is their yes in advance (addLesson), so nobody readies up or turns anyone down. */
  // The lobby's start button: both sides ready, and only the client pays.
  if (role === 'client' && mine === BM.AGREED && theirs === BM.AGREED) out.push(ACT.PAY);
  return out;
}

function bmApply(role, mine, theirs, action) {
  mine = mine || ''; theirs = theirs || '';
  if (bmActionsFor(role, mine, theirs).indexOf(action) === -1) {
    return { ok: false, mine, theirs, clear: '',
             error: role + ' cannot ' + action + ' from (' + (mine || '–') + ', ' + (theirs || '–') + ')' };
  }
  const e = BM_EFFECT[action];
  return { ok: true, mine: e.mine, theirs: e.theirs, clear: e.clear };
}

/* `bmConfirmPayment` was here. § */


/* `bmPossession` was here — whose move it is, worked out from the two statuses. § */


/* ---------- EVENTS § */
/* A PERSON'S NAME LIVES ON THEIR RECORD ONLY (owner, 30 Nov): a log row, a receipt or a link keeps their id, and the name is worked out when
   read. `personIdOf_`: the id of a row, an id, or a name that is exactly one person's; '' otherwise (a name nobody or two people have stays
   as it was written). `personNameOf_`: the name for an id, or the value as it is. */
function personIdOf_(v) {
  if (v && typeof v === 'object') return S(v.person_id);
  const want = key(v);
  if (!want) return '';
  const rows = read(TAB.people).rows, byId = rows.find(r => key(r.person_id) === want);
  if (byId) return S(byId.person_id);
  const hits = rows.filter(r => key(personDisplayName(r)) === want || key(S(r.first_name) + ' ' + S(r.last_name)) === want);
  return hits.length === 1 ? S(hits[0].person_id) : '';
}
function personNameOf_(v) {
  const k = key(v), r = k ? read(TAB.people).rows.find(x => key(x.person_id) === k) : null;
  return r ? personDisplayName(r) : S(v);
}

/* AN ACTOR OR TARGET THAT IS NO ONE'S, OR MORE THAN ONE PERSON'S, is never guessed: the id cell stays empty and the message says so. */
function eventUnmatched_(ev) {
  return ['actor', 'target'].filter(f => S(ev[f] && typeof ev[f] === 'object' ? ev[f].person_id : ev[f]) && !personIdOf_(ev[f]))
    .map(f => '[unmatched ' + f + ': ' + S(ev[f]) + '] ').join('');
}

function logEvent(ev) {
  try {
    // Self-heal a sheet that predates a column. Without `target`, an Accept loses WHO it was
    // aimed at — so a tutor chosen at booking stays "Applied" and the card offers to pick a
    // tutor who has already been picked. Depending on someone remembering to run ensureSchema_ is
    // not a safeguard.
    if (read(TAB.events).headers.indexOf('target') < 0) { ensureSchema_(); clearCache(); }
    addRow(read(TAB.events), {
      event_id: 'e-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      at: new Date(), job_id: S(ev.jobId), actor: personIdOf_(ev.actor), role: S(ev.role),
      action: S(ev.action), target: personIdOf_(ev.target), message: eventUnmatched_(ev) + S(ev.message),
      request_id: S(ev.requestId)
    });
    return true;
  } catch (err) {
    return false;
  }
}

/** A double-tapped Submit sends the same id twice. On a Pay that's two charges. */
function seenRequest(requestId) {
  if (!requestId) return false;
  return read(TAB.events).rows.some(r => S(r.request_id) === S(requestId));
}

function eventsForJob(jobId) {
  return read(TAB.events).rows
    .filter(r => S(r.job_id) === S(jobId))
    .map(r => ({ at: fmtDate(r.at), actor: personNameOf_(r.actor), role: S(r.role),
                 action: S(r.action), target: personNameOf_(r.target), message: S(r.message) }));
}

/* ---------- WHO IS IN A JOB § */
function participantsOf(jobId) {
  const state = {};        // name -> { name, role, status }
  eventsForJob(jobId).forEach(e => {
    const who = S(e.actor), target = S(e.target), act = S(e.action);
    if (!who) return;
    /* ---------- LEAVING, AND THE ONE CASE THAT MUST NOT VANISH § */
    if (act === ACT.WITHDRAW) {
      if (state[who] && state[who].status === BM.BOOKED) {
        state[who].status = 'Withdrawn';
        state[who].refundDue = true;
      } else {
        delete state[who];
      }
      return;
    }
    if (act === ACT.DECLINE)  { if (target && !(state[target] && state[target].refundDue)) delete state[target]; return; }  // a refund owed stays
    const cur = state[who] || { name: who, role: norm(e.role) === 'tutor' ? 'tutor' : 'client' };

    /* ---------- A REFUND OWED CANNOT BE ERASED BY A LATER EVENT § */
    /* A LINE STOOD HERE returning early on an Edit for anybody owed a refund, and it never once ran to any effect: § */
    if (act === ACT.REQUEST) cur.status = BM.WAITING;
    if (act === ACT.ACCEPT)  cur.status = BM.AGREED;
    if (act === ACT.PAY)     cur.status = BM.PAYING;
    // Terms changed: everyone drops to un-ready, the person who changed them included. This is the
    // whole point of the lobby — a change nobody re-approves cannot proceed to payment.
    if (act === ACT.EDIT) {
      /* NOT THE BOOKED, AND NOT THE WITHDRAWN EITHER. § */
      Object.keys(state).forEach(k => {
        if (state[k].status !== BM.BOOKED && state[k].status !== 'Withdrawn') {
          state[k].status = BM.WAITING;
        }
      });
      /* THE LINE ABOVE PROTECTS EVERY BOOKED PERSON AND THE MOVER WAS NOT ONE OF THEM. § */
      if (cur.status !== BM.BOOKED) cur.status = BM.WAITING;
    }
    // A note is just a note.
    if (act === ACT.SAY && !cur.status) cur.status = BM.WAITING;
    if (act === 'Confirm')   cur.status = BM.BOOKED;   // written by the payment return leg only
    state[who] = cur;
    // Accepting someone puts THEM at Accepted too — the agreement is mutual by definition.
    if (act === ACT.ACCEPT && target && state[target] && state[target].status !== 'Withdrawn') state[target].status = BM.AGREED;
  });
  return Object.keys(state).map(k => state[k]);
}

function clientsIn(jobId) { return participantsOf(jobId).filter(p => p.role === 'client'); }
function tutorsIn(jobId)  { return participantsOf(jobId).filter(p => p.role === 'tutor'); }

/* WHAT A BOOKING EARNS, FROZEN WHEN IT IS AGREED (docs/history/353) § */
function jobMoneyFreeze_(row, cfg, now) {
  if (!row || S(row.priced_at) !== '' || S(row.gross) === '') return null;
  const r2 = money_;
  const gross = N(row.gross);
  const pct = Math.max(0, N((cfg || {}).card_fee_pct)), fixed = Math.max(0, N((cfg || {}).card_fee_fixed));
  const fees = gross > 0 ? r2(gross * pct / 100 + fixed) : 0;
  const net = r2(gross - N(row.tutor_payout) - N(row.venue_cost) - N(row.materials_cost)
                 - N(row.tickets_cost) - fees);
  return { card_fees: fees, net_profit: net, priced_at: now || new Date() };
}
/* AGREED IS EVERYBODY AT AGREED OR PAST IT, AND AT LEAST ONE FAMILY. § */
function jobAgreed_(jobId) {
  const ps = participantsOf(jobId);
  const ok = [BM.AGREED, BM.PAYING, BM.BOOKED];
  return ps.some(p => p.role === 'client') && ps.every(p => ok.indexOf(p.status) !== -1);
}
/* ---------- A DISCOUNT IS AN ADMIN'S, AND A CODE IS ITS OWN ROW'S § */
function discountRefusal_(body, isAdmin, codeRow, today) {
  const f = ['discountType', 'discountValue', 'discountCode', 'discountAbsorbedBy'];
  if (!f.some(k => S((body || {})[k]) !== '')) return '';
  if (!isAdmin) return 'Only @family. gives a discount. Nothing was sent.';
  const type = S(body.discountType);
  if (type !== '%' && type !== '£') return 'A discount is a % or £. Nothing was sent.';
  const value = N(body.discountValue);
  if (!(value > 0) || (type === '%' && value > 100)) return 'That discount is not a number this can take. Nothing was sent.';
  const by = S(body.discountAbsorbedBy);
  if (by && by !== 'Business' && by !== 'Shared with tutor') return 'A discount is absorbed by the business or shared with the tutor. Nothing was sent.';
  const code = S(body.discountCode);
  if (!code || !codeRow) return '';
  if (!ON_(codeRow.active)) return 'The code ' + code + ' is switched off. Nothing was sent.';
  const ends = S(codeRow.expires) ? sheetDate(codeRow.expires) : null;
  if (ends && today && ends.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
    return 'The code ' + code + ' has expired. Nothing was sent.';
  }
  if (N(codeRow.max_uses) > 0 && N(codeRow.used) >= N(codeRow.max_uses)) {
    return 'The code ' + code + ' has been used all ' + N(codeRow.max_uses) + ' times. Nothing was sent.';
  }
  if (S(codeRow.type) && (S(codeRow.type) !== type || N(codeRow.value) !== value)) {
    return 'The code ' + code + ' is ' + (S(codeRow.type) === '%' ? N(codeRow.value) + '%' : fmtMoney_(N(codeRow.value)))
         + ', not what was sent. Nothing was sent.';
  }
  return '';
}

/** Derived. A tutor is Confirmed once a client has accepted them. */
function tutorStatusOf(jobId) {
  const ts = tutorsIn(jobId);
  if (ts.some(t => t.status === BM.AGREED || t.status === BM.BOOKED)) return 'Confirmed';
  return ts.length ? 'Applied' : 'Open';
}

/** The four words in the job_status list, and only those. */
function jobStatusOf(jobId) {
  const cs = clientsIn(jobId);
  if (!cs.length) return 'cancelled';                       // nobody left — it's over
  if (cs.some(c => c.status === BM.BOOKED)) return 'active';
  /* A WITHDRAWN SEAT IS A RECORD, NOT A PERSON COMING. § */
  if (cs.every(c => c.status === 'Withdrawn')) return 'cancelled';
  return 'unconfirmed';
}

/* ---------- A ROOM'S BLANK CELL IS ITS VENUE'S § */
function roomTerms_(room, venue) {
  const v = venue || {};
  return {
    rate: S(room.rate_per_hour) === '' ? N(v.cost_per_hour) : N(room.rate_per_hour),
    /* NOT THE VENUE'S. A concession is a second price on this one room, and a venue has no column
       for one — blank is "no concession rate", which is what it already meant. */
    concession: N(room.concession_rate),
    min: N(room.min_capacity) || N(v.min_students) || 1,
    max: N(room.max_capacity) || N(v.max_students),
    availability: S(room.availability) || S(v.availability),
  };
}

/* "Colliers Wood Library — Small room 1" → the venue's row, the room's row, and the room's terms. § */
function spaceOf_(label) {
  const parts = S(label).split('—').map(x => x.trim());
  const at = parts[0], roomName = parts.slice(1).join('—').trim();
  const venue = read(TAB.venues).rows.find(x => key(x.name) === key(at)) || null;
  const room = roomName
    ? (read(TAB.rooms).rows.find(x => key(x.venue) === key(at) && key(x.name) === key(roomName)) || null)
    : null;
  return { venue, room, terms: room ? roomTerms_(room, venue) : null };
}

/** The seat cap for a job: the lowest of the tutor's, the venue's and the job's own. */
function capacityFor(kind, name) {
  if (!name) return 0;
  if (kind === 'venue') {
    // "Richmond Library — Small room 1" narrows to that room's own capacity; a bare venue name, or a
    // room with no capacity typed, falls back to the building's — `roomTerms_` does the falling back.
    const sp = spaceOf_(name);
    if (sp.terms && sp.terms.max) return sp.terms.max;
    return sp.venue ? N(sp.venue.max_students) : 0;
  }
  const p = findPerson(name);
  return p ? N(p.max_students) : 0;
}

/* A VENUE WHOSE ROW SAYS `takes_all_seats` (owner, 8 Nov: the client's house) — a field, not a name; same as `takesAllSeats_` on the phone. */
function takesAllSeats_(loc) {
  const v = S(loc) ? spaceOf_(loc).venue : null;
  return !!v && TRUE_(v.takes_all_seats);
}

/* THE SEAT CAP A NEW BOOKING MEETS (owner, 7 Nov): the smaller of the tutor's and the place's — every venue row, Home and Online too. Same rule as `seatLimits` on the phone. */
function seatCapFor_(location, tutorName) {
  const place = capacityFor('venue', S(location));
  /* A NAMED TUTOR WITH NO CAPACITY SET HOLDS 1 SEAT (owner, 7 Nov). */
  const tutorCap = S(tutorName) && findPerson(S(tutorName)) ? (capacityFor('person', tutorName) || 1) : 0;
  const caps = [place, tutorCap].filter(x => x > 0);
  return caps.length ? Math.min.apply(null, caps) : 0;
}

/* ---------- A TUTOR'S MONTH, SESSION BY SESSION (405) ----------
   Paid bookings (`active`) this tutor is confirmed on; each booking's money shared evenly over its dates, as `profitActual_` does on the phone. */
function payStatement_(tutor, ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(S(ym));
  if (!tutor || !m) return null;
  const y = Number(m[1]), mo = Number(m[2]) - 1, me = key(personDisplayName(tutor));
  const cfg = config();
  const r2 = money_;
  /* THE FIRST FIGURE WRITTEN WINS: the booking's own price, else the money frozen when it was agreed (353). */
  const cash = (j, a, b) => S(j[a]) !== '' ? N(j[a]) : N(j[b]);
  const rows = [];
  read(TAB.jobs).rows.forEach(j => {
    const jobId = S(j.job_id) || String(j._row);
    if (norm(j.kind) === 'waitlist' || jobStatusOf(jobId) !== 'active') return;
    const t = tutorsIn(jobId).find(p => p.status === BM.AGREED || p.status === BM.BOOKED);
    if (!t || key(t.name) !== me) return;
    const all = sessionDatesOf(j).map(sheetDate).filter(Boolean);
    const here = all.filter(d => d.getFullYear() === y && d.getMonth() === mo);
    if (!here.length) return;
    const kids = S(j.for_children).split(/[,\n]/).map(x => x.trim()).filter(Boolean).length;
    const students = kids || clientsIn(jobId).filter(c => c.status !== 'Withdrawn').length || 1;
    const paid = cash(j, 'price_total', 'gross'), pay = cash(j, 'tutor_pay', 'tutor_payout'), kept = cash(j, 'admin_profit', 'net_profit');
    here.forEach(d => rows.push({
      date: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), job: jobId,
      what: (S(j.level) + ' ' + S(j.subject)).trim() || 'Session',
      hours: N(j.hours_per_session) || N(cfg.h) || 2, students,
      paid: r2(paid / all.length), business: r2(kept / all.length), tutor: r2(pay / all.length) }));
  });
  rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const sum = k => r2(rows.reduce((t, r) => t + r[k], 0));
  return { month: S(ym), tutor: personDisplayName(tutor), tutorId: S(tutor.person_id), sessions: rows,
           totals: { sessions: rows.length, hours: sum('hours'), paid: sum('paid'), business: sum('business'), tutor: sum('tutor') } };
}

/* WHO IS OWED MONEY BACK (owner, 7 Nov): nobody who leaves a paid block of several lessons, whatever the notice; a single lesson is refunded only if left 24h or more before it starts. */
function refundOwedPure_(dates, startTime, leftAt) {
  if ((dates || []).length !== 1) return false;
  const day = sheetDate(dates[0]), left = leftAt instanceof Date ? leftAt : sheetDate(leftAt);
  if (!day || !left || isNaN(left)) return true;            // cannot tell: the admin decides
  const m = String(startTime || '').match(/(\d{1,2}):(\d{2})/);
  const starts = new Date(day.getFullYear(), day.getMonth(), day.getDate(), m ? +m[1] : 0, m ? +m[2] : 0);
  return starts.getTime() - left.getTime() >= 24 * 36e5;
}

/* The names on this job who paid, withdrew and are owed a refund by `refundOwedPure_`. */
function refundsOwedFor_(j, jobId) {
  const left = {};
  read(TAB.events).rows.forEach(r => {
    if (S(r.job_id) === S(jobId) && S(r.action) === ACT.WITHDRAW) left[personNameOf_(r.actor)] = r.at;
  });
  return participantsOf(jobId)
    .filter(p => p.refundDue && refundOwedPure_(sessionDatesOf(j), fmtTime(j.start_time), left[p.name]))
    .map(p => p.name);
}

function sessionDatesOf(j) {
  return S(j.session_dates).split(',').map(x => x.trim()).filter(Boolean);
}

/* ========== A LESSON IS AN EVENT ON THE ONE LIST (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE; MONEY) ==========
   A lesson is a Docket event (kinds.json docket list: start, rrule, rdate, exdate, moved; the .ics standard) plus who (tutor, learner, payer),
   place/room or an online Meet link, and its price (no payment on the site, owner 28 Nov; the owner's private per-term paid tick). It lives
   once, in the learner's own `lessons` cell ({ v: 1, lessons: [...] }), written only by addLesson, makeLesson and lessonPaid, never by a Docket
   save, so nobody edits their own price; the learner's, payer's and tutor's Dockets read it (lessons). The tutor's availability (settings, m09 to su20) is their yes
   in advance: a lesson inside it is confirmed at once and the tutor is told, never asked. A lesson runs every week from its start date to
   its end date, no holiday skipped (owner, 28 Nov: no terms); a single lesson can be moved; money is counted from the day it became a lesson to the end date; nobody cancels and nothing is paid or refunded through the site (owner, 28 Nov). Pure parts first (tools/lesson-book.js runs them in the backend vm). */
const LESSONS_CELL_MAX = 45000, LESSON_MINUTES_MAX = 240;
const lsMin_ = s => { const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(S(s)); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 6e4 : null; };
const lsIso_ = m => new Date(m * 6e4).toISOString().slice(0, 16);
const lsDay_ = d => (d instanceof Date ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10) : S(d).slice(0, 10));
/* EVERY OCCURRENCE from `start` to the day `untilDay` (yyyy-mm-dd), as .ics reads it: DTSTART, a weekly/daily RRULE (INTERVAL, BYDAY, COUNT, UNTIL),
   RDATE (a different first one: Sat 14:30 once, then Wed 18:00 weekly), EXDATE, and `moved` ('old=new', one occurrence moved). Pure. */
function lessonOccurPure_(it, untilDay) {
  const s = lsMin_(it && it.start), r = {}, list = v => (Array.isArray(v) ? v : S(v) ? S(v).split(',') : []);
  if (s == null) return [];
  const end = untilDay ? lsMin_(S(untilDay).slice(0, 10) + 'T23:59') : null;
  S(it.rrule).toUpperCase().replace(/^RRULE:/, '').split(';').forEach(p => { const k = p.split('='); if (k[0] && k[1]) r[k[0].trim()] = k[1].trim(); });
  const step = Math.max(1, Math.floor(+r.INTERVAL) || 1), count = Math.max(0, Math.floor(+r.COUNT) || 0);
  const um = /^(\d{4})(\d\d)(\d\d)/.exec(r.UNTIL || ''), until = um ? Date.UTC(+um[1], +um[2] - 1, +um[3], 23, 59) / 6e4 : null;
  const last = until != null && end != null ? Math.min(until, end) : (until != null ? until : end);
  const ex = list(it.exdate).map(lsMin_), moved = {}, got = [];
  list(it.moved).forEach(x => { const p = S(x).split('='), a = lsMin_(p[0]), b = lsMin_(p[1]); if (a != null && b != null) moved[a] = b; });
  const keep = m => { if (ex.indexOf(m) >= 0) return; const n = moved[m] != null ? moved[m] : m; if (got.indexOf(n) < 0) got.push(n); };
  const gap = r.FREQ === 'DAILY' ? 1440 * step : r.FREQ === 'WEEKLY' ? 10080 * step : 0;
  if (!gap) keep(s);
  else {
    const days = (r.BYDAY || '').split(',').map(d => SHARED_SETTINGS.days.map(([, day]) => day.slice(0, 2).toUpperCase()).indexOf(d.trim().slice(-2))).filter(d => d >= 0).sort((a, b) => a - b);
    const d0 = Math.floor(s / 1440), mon = d0 - ((d0 + 3) % 7), tod = s - d0 * 1440, wk = r.FREQ === 'WEEKLY', ds = wk ? (days.length ? days : [(d0 + 3) % 7]) : [0];
    const base = wk ? mon * 1440 + tod : s;
    let n = 0;
    for (let k = 0; k < 600; k++) {
      const b = base + k * gap;
      if (last != null && b > last) break;
      let stop = false;
      for (const d of ds) {
        const m = b + d * 1440;
        if (m < s) continue;
        if ((last != null && m > last) || (count && n >= count)) { stop = true; break; }
        n++; keep(m);
      }
      if (stop) break;
    }
  }
  list(it.rdate).map(lsMin_).forEach(m => { if (m != null && (last == null || m <= last)) keep(m); });
  return got.sort((a, b) => a - b).map(lsIso_);
}
/* WHAT A BOOKING PAYS FOR (owner, 28 Nov: every week from the start date to the end date, no holiday skipped): every occurrence from the
   first to `endDay` (yyyy-mm-dd); `term` is the span's name ("dd/mm/yyyy – dd/mm/yyyy"), the paid tick's key. Pure. */
function lessonPlanPure_(it, endDay) {
  const to = S(endDay).slice(0, 10), dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  if (!/^\d{4}-\d\d-\d\d$/.test(to) || lsMin_(it && it.start) == null) return { term: null, dates: [], skipped: [] };
  const dates = lessonOccurPure_(it, to);
  return { term: dates.length ? { name: dmy(dates[0]) + ' \u2013 ' + dmy(to), from: dates[0].slice(0, 10), to } : null, dates, skipped: [] };
}
/* THE TUTOR'S YES IN ADVANCE: every hour each occurrence touches is ticked in their availability (`availSet` codes, m09 to su20). Pure. */
function lessonInAvailPure_(dates, minutes, avail) {
  const pre = AVAIL_DAYS.map(([code]) => code), mins = Math.max(1, N(minutes) || 60);
  return (dates || []).length > 0 && dates.every(o => { const s = lsMin_(o); if (s == null) return false;
    for (let m = s; m < s + mins; m = (Math.floor(m / 60) + 1) * 60) { const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
      if (!avail[pre[(d + 3) % 7] + String(h).padStart(2, '0')]) return false; }
    return true; });
}
/* THE WEEKLY GRID FAMILIES SEE (a 7-day summary only; booking checks the actual dates, canTakePure_): the gaps in their Docket (owner, 29 Nov: no separate grid): every hour of the week's grid (AVAIL_DAYS x
   AVAIL_HOURS) not touched, in the seven days from `nowIso`, by a timed Docket event (its `minutes`, else an hour; a bare day blocks the day)
   or a lesson they teach. `items` the Docket's items, `lessons` [{ dates, minutes }]. The codes, comma-separated (availSet reads them). Pure. */
function availFromGapsPure_(items, lessons, nowIso) {
  const pre = AVAIL_DAYS.map(([code]) => code), d0 = S(nowIso).slice(0, 10), lo = lsMin_(d0 + 'T00:00');
  if (lo == null) return '';
  const hi = lo + AVAIL_DAYS.length * 1440, to = lsIso_(hi).slice(0, 10), busy = {};
  const block = (s, mins) => { for (let m = s; m < s + mins && m < hi; m = (Math.floor(m / 60) + 1) * 60) if (m >= lo) {
    const d = Math.floor(m / 1440); busy[pre[(d + 3) % 7] + String(Math.floor((m % 1440) / 60)).padStart(2, '0')] = true; } };
  (items || []).forEach(it => { if (!it || !S(it.start)) return;
    const allDay = !/T\d\d:\d\d/.test(S(it.start)), x = allDay ? Object.assign({}, it, { start: S(it.start).slice(0, 10) + 'T00:00' }) : it;
    lessonOccurPure_(x, to).forEach(o => block(lsMin_(o), allDay ? 1440 : Math.max(1, N(it.minutes) || 60))); });
  (lessons || []).forEach(l => ((l && l.dates) || []).forEach(o => { const m = lsMin_(o); if (m != null) block(m, Math.max(1, N(l.minutes) || 60)); }));
  const out = [];
  AVAIL_DAYS.forEach(([p]) => AVAIL_HOURS.forEach(h => { const c = p + String(h).padStart(2, '0'); if (!busy[c]) out.push(c); }));
  return out.join(',');
}
/* THE LESSON LENGTHS ON OFFER (owner, 29 Nov): from the free blocks, every half hour from 30 minutes to the longest run of free hours in a
   day (at most LESSON_MINUTES_MAX). `codes` as availFromGapsPure_ gives. Pure. */
function lessonLengthsPure_(codes) {
  const have = availSet(codes);
  let best = 0;
  AVAIL_DAYS.forEach(([p]) => { let run = 0; AVAIL_HOURS.forEach(h => { run = have[p + String(h).padStart(2, '0')] ? run + 1 : 0; best = Math.max(best, run); }); });
  const out = [];
  const half = Math.round(60 / 2); /* a half hour */
  for (let m = half; m <= Math.min(best * 60, LESSON_MINUTES_MAX); m += half) out.push(m);
  return out;
}
/* A CLASH: an occurrence overlapping one of `others` ({ dates, minutes, cancelled }). The first clash, or ''. Pure. */
function lessonClashPure_(dates, minutes, others) {
  const mins = Math.max(1, N(minutes) || 60);
  for (const o of dates || []) {
    const a = lsMin_(o);
    for (const x of others || []) for (const p of x.dates || []) {
      if ((x.cancelled || []).indexOf(p) >= 0) continue;
      const b = lsMin_(p); if (a < b + Math.max(1, N(x.minutes) || 60) && b < a + mins) return o;
    }
  }
  return '';
}
/* WHAT A VIEWER IS SENT (a child never sees a price; a child's data goes only to the child, their parents, the tutor and admins): `as` is
   'payer' | 'admin' | 'tutor' | 'learner' (an adult) | 'child'; anyone else is sent nothing (null). The per-term `paid` tick is the owner's
   private note (owner, 28 Nov): only an admin is sent it. Every copy keeps the `meet` link (the Join button). Pure. */
const LESSON_MONEY = ['totalPence', 'perLessonPence', 'seatPence', 'paid'];
function lessonForViewerPure_(ls, as) {
  if (!ls || ITEM_CELL_KINDS.lessons.viewers.sees.indexOf(as) < 0) return null;
  const o = JSON.parse(JSON.stringify(ls));
  if (as === 'child' || as === 'tutor' || (as === 'learner' && S(ls.payerId) !== S(ls.learnerId))) LESSON_MONEY.forEach(k => { delete o[k]; });
  if (as !== 'admin') delete o.paid;
  if (as !== 'tutor' && as !== 'admin') { delete o.tutorPayPence; delete o.seatPayPence; }
  if (!lessonOursPure_(ls)) LESSON_MONEY.concat(['tutorPayPence', 'seatPayPence']).forEach(k => { delete o[k]; });
  return o;
}
/* HOW FAR AHEAD AN OPEN-ENDED LESSON'S DATES ARE DRAWN (owner, 29 Nov: no end date runs until stopped): a year from `nowIso`. Pure. */
const lessonHorizonPure_ = nowIso => new Date(Date.parse(S(nowIso).slice(0, 10) + 'T00:00Z') + 365 * 864e5).toISOString().slice(0, 10);
/* THE FIRST OCCURRENCE FROM `nowIso` ON (an event made a lesson counts forward only, owner 28 Nov), or ''. Pure. */
function lessonFirstFromPure_(it, nowIso) {
  const d = new Date(Date.parse(S(nowIso).slice(0, 10) + 'T00:00Z') + 400 * 864e5).toISOString().slice(0, 10);
  return lessonOccurPure_(it, d).find(o => o >= S(nowIso).slice(0, 16)) || '';
}
/* THROUGH WHOM IT IS BOOKED (owner, 28 Nov): `through` is '@family' or another company's name; only an @family lesson carries a price, an
   invoice or tutor pay. None given is @family. Pure. */
const LESSON_US = '@family';
const lessonOursPure_ = ls => { const t = S(ls && ls.through).trim().toLowerCase().replace(/[.\s]+$/, ''); return !t || t === LESSON_US; };
/* WHO COMES TO ONE OCCURRENCE (owner, 28 Nov: siblings): the lesson's `learners` (else its learnerId), with a swap for that date only, kept
   the .ics way as a RECURRENCE-ID override in `moved`: '<its start>=<its start, or a new one>=<out id>><in id>'. `occ` is the occurrence as
   drawn (the moved start). Pure. */
function lessonWhoPure_(ls, occ) {
  let who = (Array.isArray(ls && ls.learners) && ls.learners.length ? ls.learners : [S(ls && ls.learnerId)]).map(S).filter(Boolean);
  (Array.isArray(ls && ls.moved) ? ls.moved : []).forEach(x => { const p = S(x).split('='), sw = /^([^>]+)>(.+)$/.exec(S(p[2]).trim());
    if (!sw || (S(p[1]) || S(p[0])).slice(0, 16) !== S(occ).slice(0, 16)) return;
    who = who.map(id => (id === sw[1] ? sw[2] : id)); });
  return who.filter((x, i, a) => a.indexOf(x) === i);
}
/* EVERYONE WHO COMES TO ANY OCCURRENCE: its learners and anyone swapped in for a date. Pure. */
const lessonAllWhoPure_ = ls => lessonWhoPure_(ls, '').concat((Array.isArray(ls && ls.moved) ? ls.moved : []).map(x => (/>(.+)$/.exec(S(S(x).split('=')[2])) || [])[1]).filter(Boolean))
  .filter((x, i, a) => a.indexOf(x) === i);
/* WHO CAME, AND FOR HOW LONG (owner, 30 Nov: a lesson whose learners vary each week). A `varies` lesson holds every possible learner in
   `learners`; each session's record is `came['<occ yyyy-mm-ddThh:mm>'] = { <id>: minutes }`, none kept meaning everyone due (lessonWhoPure_)
   for the whole lesson. Pure. */
function lessonCamePure_(ls, occ) {
  const at = S(occ).slice(0, 16), full = Math.round(N(ls && ls.minutes) || 60), rec = ls && ls.came && typeof ls.came === 'object' ? ls.came[at] : null, o = {};
  if (rec && typeof rec === 'object') Object.keys(rec).forEach(id => { const m = Math.round(N(rec[id])); if (m > 0) o[id] = Math.min(m, full); });
  else lessonWhoPure_(ls, at).forEach(id => { o[id] = full; });
  return o;
}
/* ONE SESSION'S MONEY, by the rules it was booked at: `seatPence` / `seatPayPence` are one lesson priced (priceFrom) for 1, 2, … learners.
   Seats = learner-minutes over the lesson's minutes (half the hour each is one seat; both all hour is two), never under one (the hour was
   booked), between whole seats in proportion. Pure. */
function lessonSessionPure_(ls, occ) {
  const came = lessonCamePure_(ls, occ), full = Math.round(N(ls && ls.minutes) || 60);
  const seats = Math.max(1, Object.keys(came).reduce((a, k) => a + came[k], 0) / full);
  const at = arr => { const a = (Array.isArray(arr) ? arr : []).map(N); if (!a.length) return 0;
    const k = Math.min(Math.floor(seats), a.length), lo = a[k - 1], hi = k < a.length ? a[k] : lo; return Math.round(lo + (seats - k) * (hi - lo)); };
  return { came, seats, pence: at(ls && ls.seatPence), payPence: at(ls && ls.seatPayPence) };
}
const lessonVariesPure_ = ls => !!(ls && ls.varies && Array.isArray(ls.seatPence) && ls.seatPence.length);
/* THE MONEY A LESSON MAKES, never stored (owner, 28 Nov): two Docket items derived from it. On the booking's first day (its due date, rule 1.39), "Invoice <family> —
   £X (N lessons)": one price formula (perLessonPence) times the lessons booked from start to end, plus what the family's previous booking with
   this tutor came out different by (lessons cancelled or added after it was invoiced land on this invoice). "Pay <tutor> — £Y (N lessons)":
   the tutor's pay per lesson times the lessons actually taught (past, not cancelled) and not yet paid. `paid` holds the ticks: `invoice` (a
   day) and `pay` (lessons paid so far). Another company's lesson makes neither. `names` { family, address, tutor }, the invoice's name and address the payer's own record's (owner, 29 Nov: never re-typed); `prior` the previous booking or
   null. A weekly lesson with no end date (open-ended, owner 29 Nov) makes no invoice but "<family>: set an end date to invoice". Pure. */
function lessonMoneyPure_(ls, nowIso, names, prior) {
  if (!ls || !lessonOursPure_(ls) || !(N(ls.perLessonPence) > 0)) return [];
  const now = S(nowIso).slice(0, 16).replace(' ', 'T'), nm = names || {}, paid = ls.paid && typeof ls.paid === 'object' ? ls.paid : {};
  const open = !S(ls.end) && !!S(ls.rrule);
  const booked = Array.isArray(ls.dates) ? ls.dates : [], held = l => lessonOccurPure_(l, S(l.end) || now.slice(0, 10)).filter(d => d >= S(l.from || '').slice(0, 10));
  const real = held(ls), first = booked[0] || real[0] || '';
  const per = N(ls.perLessonPence), tper = booked.length ? Math.round(N(ls.tutorPayPence) / booked.length) : 0;
  const carry = prior && lessonOursPure_(prior) && Array.isArray(prior.dates) ? held(prior).length - prior.dates.length : 0;
  const out = [], pounds = p => '\u00a3' + (Math.round(p) / 100).toFixed(2), ls_ = n => n + (Math.abs(n) === 1 ? ' lesson' : ' lessons');
  /* NO END DATE (owner, 29 Nov): no whole-booking invoice; a request for one on the owner's Docket instead. */
  if (open) out.push({ id: 'END-' + S(ls.id), kind: 'end-date', lessonId: S(ls.id), title: S(nm.family || 'family') + ': set an end date to invoice', done: false });
  else if (first && now.slice(0, 10) >= first.slice(0, 10)) {
    const n = booked.length + carry;
    /* DUE BEFORE THE FIRST LESSON (rule 1.39, owner 29 Nov): the payment's due date is the booking's first lesson date, never typed. */
    const due = first.slice(0, 10);
    /* A VARYING LESSON: each session at its own price (lessonSessionPure_; a session not yet recorded counts everyone due). */
    const sum = lessonVariesPure_(ls) ? booked.reduce((a, d) => a + lessonSessionPure_(ls, d).pence, 0) + carry * per : n * per;
    out.push({ id: 'INV-' + S(ls.id), kind: 'invoice', lessonId: S(ls.id), term: 'invoice', date: due, due, n, pence: sum,
      to: { name: S(nm.family), address: S(nm.address) },
      title: 'Invoice ' + S(nm.family || 'family') + ' \u2014 ' + pounds(sum) + ' (' + ls_(n) + '), due ' + due.slice(8, 10) + '/' + due.slice(5, 7) + '/' + due.slice(0, 4), done: !!paid.invoice });
  }
  const taught = real.filter(d => d < now).length, owed = taught - Math.max(0, Math.floor(N(paid.pay) || 0));
  const tsum = lessonVariesPure_(ls) ? real.filter(d => d < now).slice(-Math.max(owed, 0) || real.length).reduce((a, d) => a + lessonSessionPure_(ls, d).payPence, 0) : owed * tper;
  if ((tper > 0 || lessonVariesPure_(ls)) && owed > 0 && tsum > 0) out.push({ id: 'PAY-' + S(ls.id) + '-' + taught, kind: 'pay', lessonId: S(ls.id), term: 'pay:' + taught, n: owed, pence: tsum,
    title: 'Pay ' + S(nm.tutor || 'tutor') + ' \u2014 ' + pounds(tsum) + ' (' + ls_(owed) + ')', done: false });
  return out;
}
/* A PLACE (owner, 28 Nov): one private record { id, name, address, postcode, meet (Online's Google Meet link) }; the minutes to get there are
   worked out (placeLeadsPure_, owner 29 Nov), never typed;
   kept with the lessons (the `places` list of a lessons cell), never on the public venues list; a lesson points to it by `placeId`. By id, else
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
/* A PERSON'S LESSONS CELL, read; never throws. */
function lessonsOfRow_(r) {
  let got = null; try { got = JSON.parse(S(r && r.lessons)); } catch (e) { got = null; }
  return got && Array.isArray(got.lessons) ? got.lessons : [];
}
/* HOW `viewer` STANDS TO A LESSON: payer (or a parent of the learner), learner (an adult), child (the learner, a child), admin, tutor, or ''. */
function lessonViewAs_(viewer, ls) {
  if (!viewer || !ls) return '';
  const id = S(viewer.person_id);
  if (id && (id === S(ls.learnerId) || lessonAllWhoPure_(ls).indexOf(id) >= 0)) return isChild_(viewer) ? 'child' : (id === S(ls.payerId) ? 'payer' : 'learner');
  if (id && id === S(ls.payerId)) return 'payer';
  if (rankAtLeast_(viewer, 'admin')) return 'admin';
  if (id && id === S(ls.tutorId)) return 'tutor';
  if (id && lessonAllWhoPure_(ls).some(l => acceptedParents(l).some(p => S(p.person_id) === id))) return 'payer';
  return '';
}
/* EVERY LESSON ON THE SITE, each with the people row it lives on. */
function allLessons_() {
  const out = [];
  read(TAB.people).rows.forEach(r => lessonsOfRow_(r).forEach(ls => out.push({ row: r, ls })));
  return out;
}

/** Refuse anything this person may not do — once, before any handler runs. */
function accessDenied(action, body) {
  /* THE ONE TABLE (86a): PERMISSIONS, its level by levelOf_. */
  const need = permNeed_(action);
  // An action nobody has classified is refused. A new handler should be unreachable until
  // somebody has decided who it is for, rather than open until somebody notices.
  if (!need) return 'That action is not recognised.';
  return gateDenied_(need, body);
}

/* THE GATE AT ONE LEVEL (anyone, self, admin): '' lets them through; the item door asks it at `self`. */
function gateDenied_(need, body) {
  if (need === 'anyone') return '';
  /* THE OLD ADMIN CHECK READ A NAME OFF THE REQUEST and is left to the token branch below, which
     resolves the person before asking whether they are an admin. */
  /* `clientName` counts as being signed in. § */
  /* ---------- BEING SIGNED IN IS A TOKEN, NOT A NAME § */
  if (need === 'self' || need === 'admin') {
    const who = authWhoIs_(body.token);
    if (!who) return text_('err-sign-in-again');
    body.name = personDisplayName(who);
    body.personId = S(who.person_id);
    /* ADMIN IS ASKED OF THE ROW THE TOKEN RESOLVED TO, not of its display name looked up again. § */
    if (need === 'admin' && !whoMay_(who, 'admin')) return text_('err-not-authorised');
    /* NAMING SOMEBODY ELSE AS THE ADMIN IS OVER. Anything reading `adminName` gets the signed-in
       person, so the two can no longer disagree. */
    if (S(body.adminName)) body.adminName = body.name;
  }
  return '';
}

/* ---------- FINDING ONE ROW BY ITS OWN NAME § */
function rowById_(t, idColumn, id, fallbackRow) {
  const want = S(id);
  if (want && t.headers.indexOf(idColumn) >= 0) {
    const hit = t.rows.find(r => S(r[idColumn]) === want);
    if (hit) return hit;
  }
  if (fallbackRow) return t.rows.find(r => r._row === Number(fallbackRow)) || null;
  return null;
}

/* ---------- INVITATIONS § */

/* WHO IS ACTUALLY TEACHING A SESSION, by name, or '' if nobody has been settled on yet. § */
function confirmedTutorOf_(jobId) {
  const t = tutorsIn(jobId).find(x => x.status === BM.AGREED || x.status === BM.BOOKED);
  return t ? t.name : '';
}

/* ---------- THE HOURS SOMEBODY IS ALREADY TEACHING § */
/* ---------- AND ONLY WHILE THE SESSION IS RUNNING § */
function busyHours(tutorName, from, to) {
  const out = {};
  if (!S(tutorName)) return out;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lo = from || today, hi = to || lo;
  read(TAB.jobs).rows.forEach(j => {
    const id = S(j.job_id) || String(j._row);
    if (!id) return;
    /* A JOB NOBODY IS IN IS NOT BUSY TIME. `jobStatusOf` reads a cancelled session from the roster,
       so an hour is released the moment the last person leaves — no cleanup, no second path. */
    if (jobStatusOf(id) === 'cancelled') return;
    /* And only where THIS tutor is actually the one teaching it. Somebody who applied and was not
       chosen is not busy. */
    if (key(confirmedTutorOf_(id)) !== key(tutorName)) return;

    /* ---------- A SESSION MAY RUN ON MORE THAN ONE DAY, AND THIS MISSED ALL OF THEM § */
    const when = sessionDatesOf(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (when.length && (when[when.length - 1] < lo || when[0] > hi)) return;

    /* EVERY BOOKED HOUR, off `slot_codes` (434) — the old weekday + start + length read Mon 10–12 + Fri 16–18 as Fri 10–12. */
    jobCodes_(j).forEach(c => { out[c] = S(j.subject) || 'Booked'; });
  });
  return out;
}

/* ---------- THE HOURS A BOOKING ASKS FOR, AS THE GRID'S OWN CODES § */
const DAY_CODE_ = { monday: 'm', mon: 'm', tuesday: 'tu', tue: 'tu', wednesday: 'w', wed: 'w',
                    thursday: 'th', thu: 'th', friday: 'f', fri: 'f',
                    saturday: 'sa', sat: 'sa', sunday: 'su', sun: 'su' };
function bookingCodes_(body) {
  const sent = slotCodes_(body.slots);
  if (sent.length) return sent;
  const from = Number(String(fmtTime(body.time)).split(':')[0]);
  if (!S(body.time) || !isFinite(from)) return [];
  const hours = Math.max(1, N(body.hours) || 1);
  const out = [];
  S(body.day).split(',').map(x => DAY_CODE_[norm(x)]).filter(Boolean).forEach(d => {
    for (let h = from; h < from + hours; h++) out.push(d + String(h).padStart(2, '0'));
  });
  return out;
}

/* ---------- THE CODES A REQUEST SENDS, READ STRICTLY § */
function slotCodes_(v) {
  const seen = {};
  return S(v).split(',').map(x => norm(x)).filter(x => {
    if (!/^(m|tu|w|th|f|sa|su)\d{2}$/.test(x) || Number(x.slice(-2)) > 23 || seen[x]) return false;
    seen[x] = 1;
    return true;
  });
}

/* ---------- A JOB'S BOOKED HOURS, AS CODES (434) ---------- */
/* `slot_codes` when the row has it; an older row's weekday + start + length otherwise — what the backfill writes, so both read alike. */
function jobCodes_(j) {
  const kept = slotCodes_(j && j.slot_codes);
  if (kept.length) return kept;
  const days = String(S(j && j.weekday)).split(',').map(x => DAY_CODE_[norm(x)]).filter(Boolean);
  const raw = S(j && j.start_time);
  const from = Number(String(fmtTime(j && j.start_time)).split(':')[0]);
  if (!days.length || !raw || !isFinite(from)) return [];
  const hours = Math.max(1, N(j.hours_per_session) || N(config().h) || 2);
  const out = [];
  days.forEach(d => { for (let h = from; h < from + hours && h <= 23; h++) out.push(d + String(h).padStart(2, '0')); });
  return out;
}

/* ---------- THE HOURS A ROOM IS ALREADY TAKEN (434) ---------- */
/* Derived from `jobs`, never stored (time-design 1). Only a real room row counts: a bare venue, a home or Online is not one space. */
function spaceBusy(label, from, to) {
  const out = {};
  const sp = spaceOf_(label);
  if (!sp.room) return out;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lo = from || today, hi = to || lo;
  read(TAB.jobs).rows.forEach(j => {
    if (key(j.venue) !== key(label)) return;
    const id = S(j.job_id) || String(j._row);
    if (!id || jobStatusOf(id) === 'cancelled') return;
    const when = sessionDatesOf(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (when.length && (when[when.length - 1] < lo || when[0] > hi)) return;
    jobCodes_(j).forEach(c => { out[c] = S(j.subject) || 'Booked'; });
  });
  return out;
}

/* A BOOKING MUST NOT LAND ON A ROOM ALREADY TAKEN (434): two families were both accepted for one room at one hour. */
function roomClashRefusal_(body) {
  const label = S(body.location);
  const dates = S(body.dates).split(',').map(sheetDate).filter(Boolean).sort((a, b) => a - b);
  const busy = spaceBusy(label, dates[0], dates[dates.length - 1]);
  const taken = bookingCodes_(body).filter(c => busy[c]);
  if (!taken.length) return '';
  return label + ' is already booked at ' + taken.slice(0, 3).map(codeSaid_).join(', ')
    + (taken.length > 3 ? ' and ' + (taken.length - 3) + ' more' : '') + ' in those weeks. Pick other hours, or another room.';
}

/* ---------- THE BACKFILL: EVERY OLD JOB GETS ITS slot_codes (434) ---------- */

/* A CODE AS A PERSON SAYS IT — `m16` is `Monday 16:00`. */
function codeSaid_(c) {
  const p = String(c).replace(/\d+$/, ''), h = String(c).slice(p.length);
  const day = Object.keys(DAY_CODE_).find(k => DAY_CODE_[k] === p && k.length > 3) || p;
  return day.charAt(0).toUpperCase() + day.slice(1) + ' ' + h + ':00';
}

/* THE LIFE OF A WAITLIST THE NUMBERS ARE HERE AND NOWHERE ELSE. § */
const WAIT = {
  /* ENOUGH TO ASK. Below this nobody is prompted for money. */
  ASK_AT: 3,
  /* ENOUGH TO RUN. Once this many have paid it is a session. */
  RUNS_AT: 3,
  /* HOW LONG BEFORE THE START IT SHUTS. Three weeks: a room has to be booked, a tutor found and
     four families told, and a list still taking names inside that is a list making promises the
     calendar cannot keep. */
  SHUTS_DAYS_BEFORE: 21
};

/* WHERE A LIST HAS GOT TO, counted from the roster rather than stored. § */
function waitStage_(job) {
  const cs = clientsIn(S(job.job_id) || String(job._row));
  const paid   = cs.filter(c => c.status === BM.BOOKED).length;
  const asked  = cs.filter(c => c.status === BM.PAYING).length;
  const keen   = cs.length;                       // everybody on it, however far along
  const seats  = N(job.max_students) || 4;

  /* SHUT IS A DATE, NOT A DECISION. Read before anything else, because a list past its closing date
     is not gathering interest whatever its roster says. */
  const shutsOn = sheetDate(job.closes_on);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const shut = !!(shutsOn && today > shutsOn);

  const stage = paid >= WAIT.RUNS_AT ? 'running'
              : shut                 ? 'shut'
              : keen >= WAIT.ASK_AT  ? 'paying'
              :                        'interest';

  return { stage: stage, keen: keen, asked: asked, paid: paid, seats: seats,
           /* SEATS LEFT IS OFF THE ROOM, not off the three that make it run: once it is running the
              fourth seat is still for sale. */
           left: Math.max(0, seats - keen),
           shutsOn: shutsOn || null };
}

/* THE ONE WAITLIST A VENUE MAY HAVE OPEN. § */
function openWaitlistAt(venueName) {
  return read(TAB.jobs).rows.find(j => {
    if (norm(j.kind) !== 'waitlist') return false;
    if (key(j.venue) !== key(venueName)) return false;
    const cs = clientsIn(S(j.job_id) || String(j._row));
    if (!cs.length) return false;                        // nobody on it — it is not a live list
    const st = waitStage_(j).stage;
    return st !== 'running' && st !== 'shut';
  }) || null;
}

/* THE DAYS NOBODY IS TAUGHT, INSIDE A TERM. § */
/* BANK HOLIDAYS BY THE ONE FORMULA (owner, 28 Nov: formula only, no list): js/shared.js tdBankHolidays_, as local dates. */
function bankHolidays(y) {
  return tdBankHolidays_(y).map(h => ({ date: new Date(+h[0].slice(0, 4), +h[0].slice(5, 7) - 1, +h[0].slice(8, 10)), name: S(h[1]) }));
}


/* ---------- daily trigger § */
function closeFinishedJobs() {
  const t = read(TAB.jobs);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  t.rows.forEach(j => {
    const dates = sessionDatesOf(j).map(sheetDate).filter(Boolean).sort((a, b) => a - b);
    if (!dates.length) return;
    if (dates[dates.length - 1] < today && norm(j.status) !== 'ended') {
      setCell(t, j, 'status', 'ended');
    }
  });
}
/* SIGNING IN: HASHING, SESSIONS, AND NOT LETTING SOMEBODY GUESS THREE THINGS WERE WRONG AND THEY ARE THE THREE THINGS EVERY LOGIN GETS WRONG. § */
/* ---------- THE SIMPLE VERSION: ONE `pin` CELL, AND NOTHING ELSE ON THE ROW § */
const AUTH = {
  SESSION_DAYS: 30,      // signed in for a month, then the PIN again
  FREE_TRIES: 10,        // nothing happens at all until the eleventh wrong answer
  WAITS: [1, 2, 5, 15, 60],  // minutes: one rung per wrong answer after that, then the last for ever
  /* A DAY WITH NO WRONG ANSWER STARTS THE COUNT AGAIN. § */
  QUIET_HOURS: 24,
  /* A PIN SENT BY "Forgotten your PIN?" § */
  RESET_HOURS: 24,
  RESET_GAP_MINS: 15,
  RESET_MISSES: 5,
  /* "SEND THE LINK AGAIN" — see `resendLink` in dopost.gs. § */
  LINK_GAP_MINS: 15,
  /* A NEW ADDRESS WAITING TO BE PROVED — see `authMove*_`. The link that moves it works for a week, and
     only where the account is signed in; after that the change is forgotten and the old address stays. */
  MOVE_DAYS: 7
};

function authProps_() { return PropertiesService.getScriptProperties(); }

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
  const p = S(pin);
  const obvious = ['1234', '12345', '123456', '1234567', '12345678', '123123', '4321', '654321'];
  return /^(\d)\1+$/.test(p) || obvious.indexOf(p) !== -1;
}

/* ---------- A PIN THIS BACKEND MAKES UP § */
function authFreshPin_() {
  let made = '';
  for (let tries = 0; tries < 20; tries++) {
    const low = Math.pow(10, SIGN_PIN_LEN - 1);
    made = String(low + Math.floor(Math.random() * 9 * low));
    if (!pinWeak_(made)) break;
  }
  return made;
}

/* ---------- THE THROTTLE, KEPT OFF THE SHEET § */
function authThrottleKey_(r) { return 'AUTH_TRIES_' + S(r.person_id || personDisplayName(r)); }

function authThrottle_(r) {
  try { return JSON.parse(authProps_().getProperty(authThrottleKey_(r)) || '{}'); }
  catch (err) { return {}; }
}

function authWaitMins_(r) {
  const until = N(authThrottle_(r).until);
  const left = until - Date.now();
  return left > 0 ? Math.ceil(left / 60000) : 0;
}


function authWrong_(t, r) {
  const was = authThrottle_(r);
  /* ---------- A QUIET DAY WIPES THE SLATE § */
  const quiet = N(was.at) > 0 && Date.now() - N(was.at) > AUTH.QUIET_HOURS * 36e5;
  const n = (quiet ? 0 : N(was.n)) + 1;
  let until = 0, step = -1;
  if (n > AUTH.FREE_TRIES) {
    step = Math.min(n - AUTH.FREE_TRIES - 1, AUTH.WAITS.length - 1);
    until = Date.now() + AUTH.WAITS[step] * 60000;
  }
  try {
    authProps_().setProperty(authThrottleKey_(r), JSON.stringify({ n: n, until: until, at: Date.now() }));
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  /* Told on the FIRST rung only — an email per guess is a mailbox nobody reads. */
  if (step !== 0) return;
  const said = text_('mail-attempts-said', { brand: BRAND_NAME, who: S(r.handle) ? '@' + S(r.handle) : personDisplayName(r), n: n });
  try { notify(personDisplayName(r), text_('mail-attempts-subject'), said + text_('mail-attempts-own-tail'), 'security'); }
  catch (err) { /* a failed warning must not block the sign-in throttle */ }
  /* ---------- AND A CHILD WITH NO ADDRESS HAS A GROWN-UP WHO IS TOLD § */
  if (S(r.email)) return;
  /* CONFIRMED GROWN-UPS ONLY — the rule `notify` keeps (`addressPending_`), read in `authGrownUps_`. § */
  const tos = authGrownUps_(r);
  if (!tos.length) return;
  try {
    deliverOrThrow_(null, 'security', { to: tos.join(','), email: { subject: text_('mail-attempts-subject'),
      lines: emailLines_(text_('mail-attempts-kid-body', { said: said, first: S(r.first_name) || 'them' })) } });
  } catch (err) { /* a failed courtesy note must not undo the work already done */ }
}

/* ---------- WHO IS WRITTEN TO FOR A CHILD WITH NO ADDRESS OF THEIR OWN § */
function authGrownUps_(r) {
  const tos = acceptedParents(S(r && r.person_id))
    .filter(p => !addressPending_(p)).map(p => S(p.email)).filter(Boolean);
  const typed = S(r && r.parent_email);
  if (typed && !addressPending_(r) && tos.map(norm).indexOf(norm(typed)) === -1) tos.push(typed);
  return tos;
}

/* A successful sign-in, a PIN reset by e-mail and a PIN change all clear it: § */
function authClearThrottle_(t, r) {
  try { authProps_().deleteProperty(authThrottleKey_(r)); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* A FORGOTTEN PIN IS SENT BESIDE THE OLD ONE, AND REPLACES IT ONLY WHEN IT IS USED "FORGOTTEN YOUR PIN?" § */
function authResetKey_(r) { return 'AUTH_RESET_' + S(r.person_id || personDisplayName(r)); }

function authResetPut_(r, held) {
  try { authProps_().setProperty(authResetKey_(r), JSON.stringify(held)); return true; }
  catch (err) { return false; }
}

function authResetDrop_(r) {
  try { authProps_().deleteProperty(authResetKey_(r)); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* WHAT THE PERSON TAKING A ROW BACK IS TOLD ABOUT A CHANGE OF ADDRESS THAT WAS WAITING — `authResetTake_` cancels it. § */
function authMoveSaid_(to) {
  if (!S(to)) return '';
  return 'A change of this account\'s email to ' + S(to) + ' was waiting to be confirmed, and it has been '
       + 'cancelled. If you asked for it, type the new address again in Settings.';
}

/* ---------- SESSIONS, KEPT OFF THE SHEET § */
function authSessionKey_(token) { return 'AUTH_S_' + authDigest_(token); }

function authNewSession_(t, r) {
  const token = Utilities.getUuid() + Utilities.getUuid();
  const props = authProps_();
  try {
    const all = props.getProperties(), now = Date.now();
    Object.keys(all).forEach(k => {
      if (k.indexOf('AUTH_S_') !== 0) return;
      try { if (N(JSON.parse(all[k]).until) < now) props.deleteProperty(k); } catch (err) { props.deleteProperty(k); }
    });
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  props.setProperty(authSessionKey_(token),
    JSON.stringify({ id: S(r.person_id), until: Date.now() + AUTH.SESSION_DAYS * 864e5 }));
  authClearThrottle_(t, r);
  return token;
}

/* WHO IS CALLING, decided by the token and by nothing else. */
function authWhoIs_(token) {
  const given = S(token);
  if (!given) return null;
  let s = null;
  try { s = JSON.parse(authProps_().getProperty(authSessionKey_(given)) || 'null'); } catch (err) { /* a malformed stored value counts as absent */ }
  if (!s || !s.id || N(s.until) < Date.now()) return null;
  const row = read(TAB.people).rows.find(x => S(x.person_id) === S(s.id)) || null;
  /* A ROLE THAT NEVER SIGNS IN (settings.json roles `signIn: false`, a contact): no token is ever theirs. */
  return row && ROLES_.ids[mainRole(row)].signIn === false ? null : row;
}

/* ---------- A PENDING ADDRESS PROVED BY ITS OWNER: CONFIRMED, AND THE LINK RETIRED § */
function authConfirmed_(t, r) {
  setCell(t, r, 'verified', 'TRUE');
  setCell(t, r, 'verify_token', '');
  clearCache();
}

/* ---------- AND THE CHILDREN THE REGISTRANT PUT ON IT ARE HELD, NOT HANDED OVER § */
function authTakeBack_(t, r) {
  authConfirmed_(t, r);
  return authHoldChildren_(r);
}

function authHoldChildren_(r) {
  const id = S(r && r.person_id);
  if (!id) return 0;
  const fam = read(TAB.family);
  let held = 0;
  fam.rows.forEach(x => {
    if (S(x.parent_id) !== id) return;
    const st = norm(x.state);
    if (st !== 'accepted' && st !== 'asked') return;
    if (setCell(fam, x, 'state', 'held')) held++;
    setCell(fam, x, 'answered_on', new Date());
  });
  if (held) clearCache();
  return held;
}

/* WHAT THE PERSON WHO HAS JUST TAKEN A ROW BACK IS TOLD ABOUT ITS CHILDREN — laid over the sign-in reply by each door that can take one back. § */
function authHeldSaid_(n) {
  if (!n) return '';
  return 'Your email is confirmed now. The account was in use before anybody had confirmed it, so the '
       + (n === 1 ? 'child' : n + ' children') + ' on it ' + (n === 1 ? 'has' : 'have')
       + ' been taken off until we have checked who they belong to. Get in touch with us and we will put '
       + 'them back.';
}

/* A PIN CHANGED, A PIN RESET, A ROW TAKEN BACK: § */
function authEndSession_(t, r) {
  const id = S(r && r.person_id);
  if (!id) return;
  try {
    const props = authProps_(), all = props.getProperties();
    Object.keys(all).forEach(k => {
      if (k.indexOf('AUTH_S_') !== 0) return;
      try { if (S(JSON.parse(all[k]).id) === id) props.deleteProperty(k); } catch (err) { /* a malformed stored value counts as absent */ }
    });
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}

/* A NEW EMAIL ADDRESS WAITS BESIDE THE OLD ONE UNTIL IT IS PROVED — BY THE ACCOUNT, SIGNED IN FOUND BY ROUND THREE OF THE PR #130 REVIEW, AND OLDER THAN IT: § */
function authMoveKey_(r) { return 'AUTH_MOVE_' + S(r && (r.person_id || personDisplayName(r))); }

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

/* THE MOVE A LINK BELONGS TO, by its key: `{ owner, move }` — `authResetFind_`'s shape and reason. */
function authMoveFind_(key) {
  const want = S(key);
  if (!want) return null;
  try {
    const all = authProps_().getProperties();
    const hit = Object.keys(all).filter(k => k.indexOf('AUTH_MOVE_') === 0).map(k => {
      let move = null;
      try { move = JSON.parse(all[k]); } catch (err) { /* a malformed stored value counts as absent */ }
      return { owner: k.slice('AUTH_MOVE_'.length), move: move };
    /* `e`, not `x` — the reason is over `authResetFind_`'s. */
    }).find(e => e.move && S(e.move.key) && authSame_(S(e.move.key), want));
    if (!hit || !S(hit.move.to) || N(hit.move.until) < Date.now()) return null;
    return hit;
  } catch (err) { return null; }
}

/* THE LINK TO THE NEW ADDRESS. It names nobody: the reader may be a stranger whose address was typed by
   mistake, and the account's name and handle are not theirs to be told. Throws as `MailApp` does. */
function moveMail_(to, key) {
  accessMail_(S(to), 'mail-move', { link: siteLink_('verify', key), days: AUTH.MOVE_DAYS });
}

/* ---------- PERMISSIONS (generated) ---------- */
/* GENERATED by tools/permissions.js from kinds.json `posts`: edit the json, never this. */
/* Each action's allowed tiers: anyone (signed out), member (signed in), child, admin. Not listed → refused. */
const PERMISSIONS = {
  addLesson: ['member', 'child', 'admin'],
  adminUnlinkFamily: ['admin'],
  answerClaim: ['member', 'child', 'admin'],
  applyTeach: ['member', 'child', 'admin'],
  changePin: ['member', 'child', 'admin'],
  claimChild: ['member', 'child', 'admin'],
  claudeNoteAdd: ['admin'],
  claudeNoteDone: ['admin'],
  clientError: ['anyone', 'member', 'child', 'admin'],
  decideApplication: ['admin'],
  decideSuggestion: ['admin'],
  deleteJob: ['admin'],
  digestPreview: ['admin'],
  digestSendNow: ['admin'],
  docketAddress: ['admin'],
  docketImport: ['admin'],
  factSet: ['admin'],
  findChild: ['member', 'child', 'admin'],
  forgotPin: ['anyone', 'member', 'child', 'admin'],
  googleLogin: ['anyone', 'member', 'child', 'admin'],
  hands: ['member', 'child', 'admin'],
  healthLog: ['anyone', 'member', 'child', 'admin'],
  history: ['member', 'child', 'admin'],
  item: ['anyone', 'member', 'child', 'admin'],
  joinWaitlist: ['member', 'admin'],
  lessonCame: ['member', 'admin'],
  lessonPaid: ['member', 'child', 'admin'],
  lessonSwap: ['member', 'admin'],
  lessons: ['member', 'child', 'admin'],
  libExport: ['admin'],
  libImport: ['admin'],
  libImportDrive: ['admin'],
  libImportList: ['admin'],
  libImportMachine: ['anyone', 'member', 'child', 'admin'],
  linkChild: ['admin'],
  listApplications: ['admin'],
  listClientErrors: ['admin'],
  listRecords: ['admin'],
  listStaff: ['admin'],
  listSuggestions: ['admin'],
  makeChild: ['member', 'child', 'admin'],
  makeLesson: ['member', 'admin'],
  markWorking: ['member', 'child', 'admin'],
  move: ['member', 'child', 'admin'],
  openWaitlist: ['admin'],
  payStatement: ['member', 'child', 'admin'],
  photoFile: ['member', 'child', 'admin'],
  pinLink: ['anyone', 'member', 'child', 'admin'],
  pinShow: ['admin'],
  placeSave: ['admin'],
  pushSet: ['member', 'child', 'admin'],
  pushState: ['member', 'child', 'admin'],
  pushSubscribe: ['member', 'child', 'admin'],
  pushUnsubscribe: ['member', 'child', 'admin'],
  raiseHand: ['member', 'child', 'admin'],
  register: ['anyone', 'member', 'child', 'admin'],
  report: ['member', 'child', 'admin'],
  reportQuestion: ['member', 'child', 'admin'],
  resendLink: ['member', 'child', 'admin'],
  resetPin: ['member', 'child', 'admin'],
  savePhoto: ['member', 'child', 'admin'],
  saveRecordsPage: ['admin'],
  saveTimetable: ['member', 'child', 'admin'],
  setMyRoles: ['member', 'child', 'admin'],
  setRoom: ['member', 'child', 'admin'],
  signAgreement: ['member', 'child', 'admin'],
  signOut: ['member', 'child', 'admin'],
  submitAnswer: ['member', 'child', 'admin'],
  suggest: ['member', 'child', 'admin'],
  suggestUpload: ['admin'],
  tidyOldRows: ['admin'],
  verifyEmail: ['anyone', 'member', 'child', 'admin'],
  verifyLogin: ['anyone', 'member', 'child', 'admin'],
  videoPart: ['member', 'child', 'admin'],
  workFileDelete: ['member', 'child', 'admin'],
  workFileOpen: ['member', 'child', 'admin'],
  workFileSave: ['member', 'child', 'admin'],
  workFilesOf: ['member', 'child', 'admin'],
  workingOf: ['member', 'child', 'admin'],
};

/* THE GATE'S LEVEL FOR AN ACTION: anyone, self or admin; '' refuses it. */
function permNeed_(action) {
  return Object.prototype.hasOwnProperty.call(PERMISSIONS, action) ? levelOf_(PERMISSIONS[action]) : '';
}

/* THE LEVEL FROM THE TIERS (tools/permissions.js `levelOf`, the same words): anyone, self (signed in; the handler checks whose row) or admin. */
function levelOf_(roles) {
  return roles.indexOf('anyone') !== -1 ? 'anyone' : roles.indexOf('member') !== -1 ? 'self' : roles.indexOf('admin') !== -1 ? 'admin' : '';
}

/* A CHILD REFUSED WHAT A MEMBER MAY DO (398, money): the action's tiers name member and not child. */
function permChildDenied_(action) {
  const r = Object.prototype.hasOwnProperty.call(PERMISSIONS, action) ? PERMISSIONS[action] : null;
  return !!r && r.indexOf('member') !== -1 && r.indexOf('child') === -1;
}

/* Each item kind:verb → the tiers allowed. Not listed → refused. */
const ITEM_PERMISSIONS = {
  'answer:read': ['member', 'child', 'admin'],
  'answer:save': ['member', 'child', 'admin'],
  'application:list': ['admin'],
  'business:save': ['admin'],
  'card:read': ['admin'],
  'clienterror:list': ['admin'],
  'content:save': ['admin'],
  'fact:save': ['admin'],
  'favourite:save': ['member', 'child', 'admin'],
  'hand:read': ['member', 'child', 'admin'],
  'hand:save': ['member', 'child', 'admin'],
  'history:read': ['member', 'child', 'admin'],
  'job:delete': ['admin'],
  'library:read': ['anyone', 'member', 'child', 'admin'],
  'listed:save': ['admin'],
  'notify:save': ['member', 'child', 'admin'],
  'person:delete': ['admin'],
  'person:read': ['admin'],
  'person:save': ['admin'],
  'practical:save': ['admin'],
  'profile:read': ['member', 'child', 'admin'],
  'profile:save': ['member', 'child', 'admin'],
  'project:save': ['admin'],
  'push:delete': ['member', 'child', 'admin'],
  'push:read': ['member', 'child', 'admin'],
  'push:save': ['member', 'child', 'admin'],
  'pushsetting:save': ['member', 'child', 'admin'],
  'question:read': ['anyone', 'member', 'child', 'admin'],
  'question:save': ['admin'],
  'record:list': ['admin'],
  'record:save': ['admin'],
  'room:save': ['member', 'child', 'admin'],
  'spotlight:save': ['admin'],
  'staff:list': ['admin'],
  'statement:read': ['member', 'child', 'admin'],
  'suggestion:list': ['admin'],
  'timetable:save': ['member', 'child', 'admin'],
  'todo:save': ['member', 'child', 'admin'],
  'tools:read': ['anyone', 'member', 'child', 'admin'],
  'words:save': ['admin'],
  'workfile:delete': ['member', 'child', 'admin'],
  'workfile:list': ['member', 'child', 'admin'],
  'workfile:read': ['member', 'child', 'admin'],
  'workfile:save': ['member', 'child', 'admin'],
  'working:read': ['member', 'child', 'admin'],
  'working:save': ['member', 'child', 'admin'],
};

/* WHETHER THIS TIER MAY kind:verb. */
function itemMay_(kind, verb, role) {
  const r = Object.prototype.hasOwnProperty.call(ITEM_PERMISSIONS, kind + ':' + verb) ? ITEM_PERMISSIONS[kind + ':' + verb] : null;
  return !!r && r.indexOf(role) !== -1;
}

/* WHAT THE ITEM DOOR ANSWERS kind:verb WITH: `self` your own, `other` an admin asking after somebody else (`logged` leaves a lens_log row, `blank` may name nobody). */
function itemDoors_() {
  return {
    'profile:save': { self: itemSave_ },
    'todo:save': { self: itemSave_ },
    'spotlight:save': { self: itemSave_ },
    'favourite:save': { self: itemSave_ },
    'answer:save': { self: postSaveAnswers_ },
    'answer:read': { self: postMyAnswers_ },
    'words:save': { self: itemSave_ },
    'business:save': { self: itemSave_ },
    'profile:read': { self: postMyProfile_, other: postLensOpen_, logged: true },
    'notify:save': { self: itemSave_ },
    'card:read': { other: postGetProfile_ },
    'listed:save': { self: itemSave_ },
    'timetable:save': { self: itemSave_ },
    'hand:save': { self: postRaiseHand_ },
    'hand:read': { self: postRaiseHand_ },
    'fact:save': { self: itemSave_ },
    'record:list': { self: recordsAction_ },
    'record:save': { self: recordsAction_ },
    'working:save': { self: postSaveWorking_ },
    'working:read': { self: postWorkingOf_ },
    'history:read': { self: postHistory_ },
    'workfile:save': { self: postWorkFile_ },
    'workfile:list': { self: postWorkFile_ },
    'workfile:read': { self: postWorkFile_ },
    'workfile:delete': { self: postWorkFile_ },
    'clienterror:list': { self: postListClientErrors_ },
    'suggestion:list': { self: postListSuggestions_ },
    'application:list': { self: postListApplications_ },
    'statement:read': { self: postPayStatement_ },
    'staff:list': { self: postListStaff_ },
    'push:read': { self: pushAction_ },
    'push:save': { self: pushAction_ },
    'push:delete': { self: pushAction_ },
    'pushsetting:save': { self: pushAction_ },
    'room:save': { self: postSetRoom_ },
    'job:delete': { self: postDeleteJob_ },
    'person:read': { other: postPersonGet_, blank: true },
    'person:save': { self: postPersonSave_ },
    'person:delete': { self: postPersonDelete_ },
  };
}
/* ---------- END PERMISSIONS ---------- */
