/* @family. — js/avail.js AVAILABILITY: the week grid, its days, hours and blocks (moved out of book-*.js, 1 Dec). */
/* from book-rows.js */
/* EVERY `<select>` IS THE PLATFORM'S OWN AGAIN THE OWNER, 9 OCTOBER: § */

/* ---------- ELEVEN HOURS, SAID ONCE § */
/* ---------- AND THE WEEK ROUND IT, BECAUSE THERE WERE THREE OF THESE § */
/* ---------- THE WEEK AS SEVEN ROWS OF THE CARD, NOT ONE BLOCK UNDER ONE ROW § */
function weekRows_(days, cell, opts) {
  const o = opts || {};
  const cols = ((days[0] || {}).hours || []).map(h => (typeof h === 'object' ? h.h : h));
  /* THE WEEK'S HOURS, ONCE (the grid's own, owner 7 Nov): four boxes ticked over two days is × 4, the hours a week
     `priceFrom` multiplies by, never × 2 twice (docs/history/525). */
  const week = days.reduce((n, d) => n + (Number(d.mul) || 0), 0);
  /* ON THE LAST TICKED DAY (owner, 8 Nov): × 4 on an empty Monday read as Monday's; it closes the week's ticks instead. */
  const last = days.reduce((at, d, i) => (Number(d.mul) > 0 ? i : at), 0);
  return days.map((d, i) => ({
    n: '', k: fmtDate_(d.label, 'day'), v: '',
    /* ---------- HOW MANY HOURS THE WEEK IS, IN THE COLUMN THAT MULTIPLIES § */
    mul: (i === last && week) ? '\u00d7 ' + week : '', rate: '',
    total: (i === last && week && o.total) ? o.total : '',
    /* THE STEP EVERY ONE OF THESE ROWS BELONGS TO. `bookBreakdown` matches a price line to its
       question on `id`, and seven rows answering one question all carry the same one. */
    id: o.id || '',
    /* ---------- THE ANSWER IS DRAWN, NOT WRITTEN § */
    /* ---------- AND A TEN-COLUMN STRIP HAS NO ROOM TO LETTER EVERY COLUMN § */
    strip: cardBlock_({ type: 'paperStrip', head: i ? '' : (o.ruler ? 'ruler' : 'cols'), from: String(cols[0]), to: String(cols[cols.length - 1]),
      cols: cols.map(String), cells: d.hours.map(h => cell(h, d)).join('') }),
    /* A DAY WITH NOTHING OPEN COLLAPSES. § */
    shut: !!d.shut,
    off: !!o.off,
    /* ---------- ONE SENTENCE, UNDER THE LAST DAY § */
    say: (i === days.length - 1 && o.say) ? { text: String(o.say), warn: false } : null,
  }));
}
/* from book-rows.js */

/* A DAY IS ITS SHORT NAME, Mon to Sun, everywhere (owner, 8 Nov). */
function weekGrid_(days, cell) {
  const cols = ((days[0] || {}).hours || []).map(h => (typeof h === 'object' ? h.h : h));
  return cardBlock_({ type: 'paperWeek', cols, days: days.map(d => ({ label: fmtDate_(d.label, 'day'), cells: d.hours.map(h => cell(h, d)).join('') })) });
}
/* from book-rows.js */

/* ---------- THE WAITING LIST'S WEEK, IN BLOCKS § */
function blockWeekRows_() {
  const on = BOOKING.avail || [];
  /* ---------- `is-blocks` HAS GONE AND `blk` HAS NOT § */
  return weekRows_(
    SLOT_DAYS.map(([, label]) => ({
      label: label,
      /* `h` IS WHAT THE HEADER GETS — the hour number on the other two weeks and the block's name
         here, which is the one thing that differs in the strip above the first row. */
      hours: SLOT_BLOCKS.map(b => ({ h: b.head, block: b, day: label })),
    })),
    (c) => {
      const phrase = blockPhrase_(c.day, c.block);
      /* THE PHRASE ITSELF, not a code. § */
      return tile_({ form: true, look: 'hr blk' + (on.indexOf(phrase) !== -1 ? ' on' : ''), off: true, title: phrase, aria: phrase, act: 'book-block', data: { when: phrase }, html: '' });
    },
    { id: 'avail' });
}
/* from book-rows.js */

/* ---------- THE WEEK, ON THE PAPER § */
function stepWeekRows_(st) {
  /* ---------- ALWAYS DRAWN § */
  if (!st.grid) return [];

  /* ---------- ONE WEEK ON THE CARD, AND WHICH ONE DEPENDS ON THE BRANCH § */
  if (st.grid === 'blocks') return isWaiting_() ? blockWeekRows_() : [];
  if (isWaiting_()) return [];

  const g = slotGrid();
  const on = BOOKING.slots || [];
  /* `g.days`, NOT `g.rows`: § */
  return weekRows_(
    g.days.map(r => ({ label: r.label, hours: r.hours, shut: !r.hours.some(h => h.open),
                       /* THE TICKS THEMSELVES, counted where they are read. */
                       mul: r.hours.filter(h => on.indexOf(h.code) !== -1).length })),
    /* THE REASON, not just "not available": an hour never worked and an hour already taught are the same grey box; only the second is worth another week. */
    (h, d) => tile_({ form: true, look: 'hr' + (on.indexOf(h.code) !== -1 ? ' on' : '') + (h.open ? '' : ' shut'), off: true,
      title: h.h + ':00' + (h.why ? ' — ' + h.why : h.open ? '' : ' — not available'),
      aria: d.label + ' ' + h.h + ':00' + (h.open ? '' : ', ' + (h.why || 'not available')), act: 'book-slot', data: { code: h.code }, html: '' }),
    { id: st.id, ruler: true,
      /* ---------- A WEEK NOBODY IS FREE FOR IS STILL DRAWN § */
      /* NO SENTENCE WHILE ANY HOUR IS OPEN (owner, 8 Nov): the grey cells say it; only an empty grid needs words. */
      say: g.why,
      /* THE WEEK'S RUNNING TOTAL, in the last column like every priced line (owner, 8 Nov). */
      total: weekTotal_() });
}
/* from book-rows.js */

/* RATE × HOURS A WEEK, bare like every running total (a unit overflowed the column at 390px); blank until there is a rate and an hour to multiply. */
function weekTotal_() {
  try {
    const L = bookPrice();
    if (!L || !L.hoursPerWeek || !L.chargeRate || !may_('prices')) return '';
    return fmtMoney_(runningAfter('hoursweek', L));
  } catch (e) { return ''; }
}
/* from book-spine.js */

/* THE DAYS THE WEEK ROW LEFT OUT, by label, so the spine does not invent them; none when no week was drawn. */
function weekLeft_(steps) {
  const weekDrew = steps.filter(r => r.strip).map(r => r.k);
  const weekLeft = {};
  if (weekDrew.length) SLOT_DAYS.forEach(([, label]) => { if (weekDrew.indexOf(fmtDate_(label, 'day')) === -1) weekLeft[fmtDate_(label, 'day')] = true; });
  return weekLeft;
}
/* from book-spine.js */

/** A job, on the same paper a booking is drawn on. */
/* WHICH OF THE FOUR A SAVED BOOKING IS. § */
/* ---------- THE WEEK, ON A RECEIPT, WITH THE BOOKED HOURS LIT § */
/* ---------- THE SAME SEVEN ROWS ON THE RECEIPT § */
function jobWeekRows_(j) {
  /* THE PAYLOAD SENDS `day` AND `slotCodes`; reading only `weekday` drew every saved booking's grid empty (owner, 8 Nov). */
  const days = String((j && (j.weekday || j.day)) || '').split(',').map(norm).filter(Boolean);
  const start = parseInt(String((j && (j.time || j.startTime)) || '').split(':')[0], 10);
  const hrs = Math.max(1, Number(j && (j.hours || j.hoursPerSession)) || 1);
  const hours = SLOT_HOURS;
  const codes = String((j && j.slotCodes) || '').split(',').map(x => x.trim()).filter(Boolean);
  if (codes.length) {
    return weekRows_(
      SLOT_DAYS.map(([c, label]) => {
        const lit = hours.filter(h => codes.indexOf(c + h) !== -1);
        return { label: label, hours: hours, on: lit.length > 0, lit: lit, mul: lit.length };
      }),
      (h, d) => {
        const on = d.lit.indexOf(h) !== -1;
        return tile_({ form: true, look: 'hr' + (on ? ' on' : ' shut'), off: true, title: h + ':00', aria: d.label + ' ' + h + ':00', html: '' });
      },
      { off: true, ruler: true });
  }
  return weekRows_(
    SLOT_DAYS.map(([, label]) => {
      const runs = days.indexOf(norm(label)) !== -1;
      /* THE SAME FIGURE THE FORM PRINTS, off the row rather than off the ticks — a saved job holds `hours_per_session` and one span, so a day it runs on is that many § */
      return { label: label, hours: hours, on: runs, mul: runs ? hrs : 0 };
    }),
    (h, d) => {
      const lit = d.on && isFinite(start) && h >= start && h < start + hrs;
      return tile_({ form: true, look: 'hr' + (lit ? ' on' : ' shut'), off: true, title: h + ':00', aria: d.label + ' ' + h + ':00', html: '' });
    },
    { off: true, ruler: true });
}
/* from book-steps.js */

/* ONE SESSION, ONE PANE. § */
/* ---------- `weekGrid` AND `initWeek` STOOD HERE — `Your week`, FOLDED INTO THE TIMETABLE § */

/* ---------- WHICH DAYS A SESSION RUNS ON, AND WHETHER IT IS RUNNING ON ONE § */
const DAY3_ = SHARED_SETTINGS.days.map(([, day]) => day.slice(0, 3).toLowerCase());
/* from book-steps.js */

/* The day codes the availability grids are written in. `m16` is Monday at four. */
const SLOT_DAYS = SHARED_SETTINGS.days;
/* from book-steps.js */

/* ---------- NINE TILL NINE, WRITTEN ONCE (owner, 11 Nov: every grid, one span; the last cell is 20:00–21:00) § */
const SLOT_HOURS = SHARED_SETTINGS.hours;
/* from book-steps.js */

/* ---------- MORNING, AFTERNOON, EVENING — THE WAITING LIST'S OWN COLUMNS § */
/* ---------- `head` IS THE COLUMN LABEL AND `name` IS THE WORD THAT GETS STORED § */
const SLOT_BLOCKS = [
  { key: 'morning',   name: 'Morning',   head: 'Morn', from: 0 },
  { key: 'afternoon', name: 'Afternoon', head: 'Aft',  from: 12 },
  { key: 'evening',   name: 'Evening',   head: 'Eve',  from: 17 },
];
/* from book-steps.js */

/* ---------- WHAT THE ROW SAYS, WHICH IS NOT WHAT IS STORED § */
function blockSay_(list) {
  const on = list || [];
  const out = [];
  SLOT_BLOCKS.forEach(b => {
    /* IN THE WEEK'S OWN ORDER, off `SLOT_DAYS`, so Sunday cannot sort to the front. */
    const days = [];
    SLOT_DAYS.forEach(([, label], i) => {
      if (on.indexOf(blockPhrase_(label, b)) !== -1) days.push(i);
    });
    if (!days.length) return;
    const runs = [];
    days.forEach(i => {
      const last = runs[runs.length - 1];
      if (last && last.to === i - 1) last.to = i; else runs.push({ from: i, to: i });
    });
    const short = i => String(SLOT_DAYS[i][1]).slice(0, 3);
    out.push(runs.map(r => r.to - r.from >= 2 ? short(r.from) + '\u2013' + short(r.to)
                         : r.to === r.from ? short(r.from)
                         : short(r.from) + ' \u00b7 ' + short(r.to)).join(' \u00b7 ')
             + ' ' + b.name.toLowerCase() + 's');
  });
  return out.join(', ');
}
/* from book-steps.js */

/* ---------- WHAT IS STORED IS THE SENTENCE, NOT A CODE § */
const blockPhrase_ = (dayName, b) => dayName + ' ' + b.name.toLowerCase();
/* from book-steps.js */

/* ---------- WHEN, AS ONE QUESTION § */

/** An availability grid as a set of `m16` codes, from whatever shape the payload uses. */
function availSet_(a) {
  const out = {};
  if (!a) return out;
  if (Array.isArray(a)) { a.forEach(k => { out[norm(k)] = true; }); return out; }
  Object.keys(a).forEach(k => {
    const v = a[k];
    if (v === false || v === '' || v === 0) return;
    /* Either `{ m16: true }` or `{ m: [16,17] }` — both shapes exist in the sheet's history. */
    if (Array.isArray(v)) v.forEach(h => { out[norm(k) + String(h).padStart(2, '0')] = true; });
    else out[norm(k)] = true;
  });
  return out;
}
/* from book-steps.js */

/** Which hours can be booked, and why not when there are none. */
function slotGrid() {
  const t = tutorRow_();
  const sp = spaceFor(BOOKING.loc);
  const venue = (DATA.venues || []).find(x => norm(x.title) === norm(BOOKING.loc));
  const tAvail = availSet_(t && t.avail);
  /* A CLIENT'S HOUSE KEEPS NO HOURS (445): a stray cell on its row emptied the grid; it is open whenever the tutor is. */
  const vAvail = takesAllSeats_(BOOKING.loc) ? {} : availSet_((sp && sp.avail) || (venue && venue.avail));
  const haveT = Object.keys(tAvail).length, haveV = Object.keys(vAvail).length;

  /* NOTHING SET WAS READ AS EVERYTHING FREE, and for a TUTOR that is over. § */
  /* ---------- AND WHAT THE TUTOR IS ALREADY TEACHING § */
  const tBusy = (t && t.busy) || {};
  /* AND WHAT THE ROOM ALREADY HOLDS (434): the server refuses a clash, so the grid says so first. */
  const sBusy = (sp && sp.busy) || {};
  /* A TUTOR'S WEEK IS A GUIDE, NEVER A LOCK (488): any hour may be asked and the tutor accepts or declines. Only the room shuts a cell. */
  /* A VENUE'S HOURS ARE A GUIDE TOO (owner, 11 Nov): a client's house missing `takes_all_seats` left one stray cell open and the whole week untappable. */
  const open = code => !sBusy[code];
  /* WHY it is not free, so the grid can say. A tutor who does not work Tuesdays and a tutor who is
     already teaching that Tuesday look identical greyed out, and only one of them is worth asking
     about a different week. */
  /* `whyShut` rather than `why` — there is already a `why` below for the grid as a WHOLE ("nobody
     has set any hours yet"), and this is per cell. Two different questions and they were one word
     apart from being the same variable. */
  const whyShut = code => sBusy[code] ? 'room booked'
    : (haveV && !vAvail[code]) ? 'venue usually closed — we check'
    : tBusy[code] ? 'tutor usually teaching then — they decide'
    : (haveT && !tAvail[code]) ? 'outside their usual hours — they decide' : '';

  /* EVERY DAY AND EVERY HOUR, ALWAYS — the ones nobody is free for greyed rather than removed. § */
  /* ---------- `rows` IS STILL ALL SEVEN; `days` IS WHAT THE WEEK DRAWS § */
  /* THE SPAN IS `SLOT_HOURS` AND THE ARGUMENT FOR ITS TWO ENDS IS WRITTEN THERE — including why the
     late end cannot be pushed past `AVAIL_HOURS` without moving that first. */
  const hours = SLOT_HOURS;
  const rows = SLOT_DAYS.map(([prefix, label]) => ({
    prefix, label,
    hours: hours.map(h => {
      const code = prefix + String(h).padStart(2, '0');
      /* AND WHY NOT, carried on the cell so the grid can say it rather than just greying out. § */
      return { h, code, open: open(code), why: whyShut(code) };
    }),
  }));
  const anyOpen = rows.some(r => r.hours.some(h => h.open));

  /* ---------- THE DAYS THE WEEK DRAWS § */
  const days = rows;

  const why = anyOpen ? '' : text_('that-room-is-booked-every-hour');
  return { rows, days, why, anyOpen };
}
