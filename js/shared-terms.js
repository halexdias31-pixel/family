/* @family. — js/shared-terms.js THE SCHOOL YEAR: EASTER, TERMS, HALF-TERMS AND HOLIDAYS: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once (the glob finds each piece, not a person) */
/* ---------- from js/core.js ---------- */
/* A LOCAL DAY N DAYS ON (n may be negative): the one day step of the school year. */
const tdAdd_ = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/* ---------- TERM DATES (491): THE YEAR AS INTERVALS — terms, half-terms and holidays, each with its real first and last day ---------- */
/* THE MAINSTREAM DATES (owner, 2 Dec): the date most councils of the country publish for each break, read in the build by tools/gen.js (its card, world:gov-uk)
   (SHARED_SETTINGS.termDates, by GSS country letter; E England). A break runs from the day after the last school day to the day before the next;
   a term fills the days between. A year the councils have not yet published (or its summer before) gives null: no guessed dates. because: persons (the term dates most places in one law say) */
function tdYear_(y, country) {
  const C = ((SHARED_SETTINGS.termDates || {}).countries || {})[country || 'E'] || { years: {} }, cur = C.years[y], prev = C.years[y - 1];
  if (!cur || !prev) return null;
  const at = s => { const [yy, mm, dd] = s.split('-').map(Number); return new Date(yy, mm - 1, dd); }, add = tdAdd_; /* because: persons (the term dates most places in one law say) */
  const hols = SHARED_SETTINGS.calendar.breaks, terms = SHARED_SETTINGS.calendar.terms, out = []; /* because: world:england (a term's name: its school term, then its half, counted from the last holiday) */
  let from = add(at(prev[prev.length - 1][1]), 1), t = 0, half = 1;
  cur.forEach((b, i) => {
    out.push({ name: terms[t] + ' ' + half, kind: 'term', from: from, to: add(at(b[0]), -1) });
    if (hols[i].kind === 'holiday') { t++; half = 1; } else half++;
    out.push({ name: hols[i].name, kind: hols[i].kind, from: at(b[0]), to: at(b[1]) });
    from = add(at(b[1]), 1);
  });
  return out;
}
/* THE LAST DAY OF THE SCHOOL TERM A DAY IS IN (owner, 5 Dec: every lesson finishes at the end of the term, none goes beyond it): the day before
   the first holiday (not a half-term) that starts after it, from the mainstream dates (SHARED_SETTINGS.termDates, as tdYear_ reads them);
   '' when the councils have not published it (no guessed date). Pure; a yyyy-mm-dd in and out. because: persons (the term dates most places in one law say) */
function tdTermEnd_(day, country) {
  const C = ((SHARED_SETTINGS.termDates || {}).countries || {})[country || 'E'] || { years: {} }, hols = SHARED_SETTINGS.calendar.breaks, d = String(day || '').slice(0, 10);
  if (!ISO_DAY_RE.test(d)) return '';
  const y = +d.slice(0, 4);
  for (const k of [y - 1, y]) {
    const b = (C.years[k] || []).find((x, i) => hols[i] && hols[i].kind === 'holiday' && x[0] > d);
    if (b) { const [yy, mm, dd] = b[0].split('-').map(Number), e = new Date(Date.UTC(yy, mm - 1, dd - 1)); return e.toISOString().slice(0, 10); }
  }
  return '';
}
function num(raw) {
  if (typeof raw === 'number') return raw;
  const t = String(raw == null ? '' : raw).trim().replace(/[£$,\s]/g, '');
  if (!t) return NaN;
  const frac = t.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
  if (frac) { const den = parseFloat(frac[2]); return den === 0 ? NaN : parseFloat(frac[1]) / den; }
  if (t.endsWith('%')) { const p = parseFloat(t); return isNaN(p) ? NaN : p / 100; }
  return parseFloat(t);
}
/* The old name, kept for its callers (core-price.js, book-*.js, booking.gs `P.parseDMY`). */
function parseDMY(s) { return dateOf_(s); }
/* ---------- AND THE WEEKS THEY FALL IN STILL COUNT AS WEEKS § */
function computeLessonDates(dayName, endDateStr, startDateStr) {
  const DAYS = WEEKDAYS_.map(d => d.toLowerCase());
  const target = DAYS.indexOf(String(dayName||'').toLowerCase().replace(/s$/,''));
  const end = parseDMY(endDateStr);
  if (target < 0 || !end) return [];
  const today = new Date(); today.setHours(0,0,0,0);
  const winStart = parseDMY(startDateStr);
  const d = (winStart && winStart > today) ? new Date(winStart) : new Date(today);
  while (d.getDay() !== target) d.setDate(d.getDate()+1);
  const out = [];
  while (d <= end) { /* ends: each date is a week after the last, and `end` is fixed. because: world */
    /* EVERY WEEK FROM START TO END (owner, 28 Nov): no holiday is skipped, in any country; a single lesson can be moved. */
    out.push(new Date(d));
    d.setDate(d.getDate()+7);
  }
  return out;
}
function bookableSpaces() {
  const out = [];
  (DATA.venues || []).forEach(v => {
    if (v.rooms && v.rooms.length) {
      v.rooms.forEach(r => out.push({
        label: v.title + ' \u2014 ' + r.name, venue: v.title, room: r.name,
        rate: r.rate, concession: r.concession, min: r.min, max: r.max, image: v.image,
        avail: r.avail, busy: r.busy || {}, rowIndex: r.rowIndex, details: r.details,
        minHours: v.minHours, maxHours: v.maxHours, takesAllSeats: !!v.takesAllSeats
      }));
    } else {
      out.push({ label: v.title, venue: v.title, room: '',
                 rate: Number(v.bestRate) || 0, concession: 0,
                 min: v.minCapacity || 1, max: v.maxCapacity, image: v.image,
                 avail: v.avail, minHours: v.minHours, maxHours: v.maxHours,
                 takesAllSeats: !!v.takesAllSeats });
    }
  });
  return out;
}
/* A venue answer saved before venues were rows. § */
const TERMS_ = { legacyHome: 'At home' };
function spaceFor(label) {
  const want = norm(label);
  const all = bookableSpaces();
  /* An older saved "At home" answer is the venue row marked `takes_all_seats`, found by its detail. */
  if (want === norm(TERMS_.legacyHome)) return all.find(x => x.takesAllSeats) || null;
  return all.find(x => norm(x.label) === want) || null;
}
