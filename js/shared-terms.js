/* @family. — js/shared-terms.js THE SCHOOL YEAR: EASTER, TERMS, HALF-TERMS AND HOLIDAYS: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- from js/core.js ---------- */
/* EASTER SUNDAY (Meeus/Butcher), as a local date: the one rule the site and the backend (booking.gs, setup.gs, via js/shared.js) both date by. */
function tdEaster_(yy) {
  const D = (y, m, d) => new Date(y, m, d);
  const a = yy % 19, b = Math.floor(yy / 100), c = yy % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return D(yy, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
function tdBankHolidays_(y) {
  const D = (m, d) => new Date(y, m, d), add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const wk = d => d.getDay() !== 0 && d.getDay() !== 6, iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  /* because: should+persons (bank holidays are set by law) */
  const firstMon = m => { const d = D(m, 1); return add(d, (8 - d.getDay()) % 7); }, lastMon = m => { const d = D(m + 1, 0); return add(d, -((d.getDay() + 6) % 7)); };
  let ny = D(0, 1); while (!wk(ny)) ny = add(ny, 1);
  const eas = tdEaster_(y);
  let c = D(11, 25); while (!wk(c)) c = add(c, 1);
  let b = add(c, 1); while (!wk(b)) b = add(b, 1);
  /* the 26th a weekday while the 25th was not (a Sunday Christmas): Boxing Day keeps the 26th, Christmas the 27th */
  if (wk(D(11, 26)) && !wk(D(11, 25))) { b = D(11, 26); c = D(11, 27); }
  return [[ny, "New Year's Day"], [add(eas, -2), 'Good Friday'], [add(eas, 1), 'Easter Monday'], [firstMon(4), 'Early May bank holiday'],
    [lastMon(4), 'Spring bank holiday'], [lastMon(7), 'Summer bank holiday'], [c, 'Christmas Day'], [b, 'Boxing Day']]
    .map(([d, n]) => [iso(d), n]).sort((p, q) => (p[0] < q[0] ? -1 : 1));
}
/* THE LAST DAY OF SUMMER TERM: 22 July, or the Friday before when that is a weekend. */
function tdJul_(y) { const d = new Date(y, 6, 22); return d.getDay() % 6 ? d : new Date(y, 6, d.getDay() ? 21 : 20); }
/* THE FIRST DAY OF A YEAR'S AUTUMN TERM: the first Wednesday from 1 Sep, or past the 5th the first Mon-Thu. */
function tdYear0_(y) {
  let d = new Date(y, 8, 1 + ((3 - new Date(y, 8, 1).getDay() + 7) % 7));
  if (d.getDate() > 5) { d = new Date(y, 8, 1); while (d.getDay() === 0 || d.getDay() > 4) d.setDate(d.getDate() + 1); }
  return d;
}
/* ---------- TERM DATES (491): THE YEAR AS INTERVALS — terms, half-terms and holidays, each with its real first and last day ---------- */
/* THE ONE SCHOOL-YEAR RULE (the Docket's term dates; the backend runs it too): a term runs Monday to Friday, a holiday Saturday to Sunday; `check-terms` holds the two together. */
function tdYear_(y) {
  const D = (yy, m, d) => new Date(yy, m, d), add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nth = (yy, mo, wd, n) => {
    if (n > 0) { const d = D(yy, mo, 1); return add(d, ((wd - d.getDay() + 7) % 7) + 7 * (n - 1)); }
    const d = D(yy, mo + 1, 0); return add(d, -((d.getDay() - wd + 7) % 7));
  };
  const fri = d => add(d, -((d.getDay() - 5 + 7) % 7)), mon = d => add(d, (8 - d.getDay()) % 7);
  const octMon = nth(y, 9, 1, -1), octHalf = octMon.getDate() + 4 > D(y, 10, 0).getDate() ? add(octMon, -7) : octMon; /* because: should (least work: code does it, not a person) */
  let xmas = fri(D(y, 11, 21)); if (xmas.getDate() < 16) xmas = D(y, 11, 20);
  let jan = mon(D(y + 1, 0, 2)); if (jan.getDate() <= 3 && D(y + 1, 0, 1).getDay() % 6 === 0) jan = add(jan, 1);
  const feb = mon(D(y + 1, 1, 12)), eas = tdEaster_(y + 1), gf = add(eas, -2), em = add(eas, 1);
  const floor = mon(em < D(y + 1, 2, 29) ? em : D(y + 1, 2, 29)), early = add(gf, -11), easStart = early > floor ? early : floor;
  const springEnd = gf < easStart ? add(gf, -1) : add(easStart, -3), summer = add(easStart, 14) > em ? add(easStart, 14) : add(em, 1);
  const may = nth(y + 1, 4, 1, -1), jul = tdJul_(y + 1);
  const terms = [['Autumn 1', tdYear0_(y), add(octHalf, -3)], ['Autumn 2', add(octHalf, 7), xmas], ['Spring 1', jan, add(feb, -3)],
    ['Spring 2', add(feb, 7), springEnd], ['Summer 1', summer, add(may, -3)], ['Summer 2', add(may, 7), jul]];
  /* THE BREAKS' NAMES AND KINDS, IN ORDER: settings.json's `calendar` (SHARED_SETTINGS), the summer last. */
  const hols = SHARED_SETTINGS.calendar.breaks, summerHols = hols[hols.length - 1];
  const out = [];
  terms.forEach((t, i) => {
    out.push({ name: t[0], kind: 'term', from: t[1], to: t[2] });
    if (i < hols.length - 1) out.push({ name: hols[i].name, kind: hols[i].kind, from: add(t[2], 1), to: add(terms[i + 1][1], -1) });
  });
  out.push({ name: summerHols.name, kind: summerHols.kind, from: add(jul, 1), to: add(tdYear0_(y + 1), -1) });
  return out;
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
function computeSessionDates(dayName, endDateStr, startDateStr) {
  const DAYS = WEEKDAYS_.map(d => d.toLowerCase());
  const target = DAYS.indexOf(String(dayName||'').toLowerCase().replace(/s$/,''));
  const end = parseDMY(endDateStr);
  if (target < 0 || !end) return [];
  const today = new Date(); today.setHours(0,0,0,0);
  const winStart = parseDMY(startDateStr);
  const d = (winStart && winStart > today) ? new Date(winStart) : new Date(today);
  while (d.getDay() !== target) d.setDate(d.getDate()+1);
  const out = [];
  while (d <= end) { /* ends: each date is a week after the last, and `end` is fixed. because: number */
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
        avail: r.avail, busy: r.busy || {}, rowIndex: r.rowIndex, fields: r.fields,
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
function spaceFor(label) {
  const want = norm(label);
  const all = bookableSpaces();
  /* An older saved "At home" answer is the venue row marked `takes_all_seats`, found by its field. */
  if (want === norm('At home')) return all.find(x => x.takesAllSeats) || null;
  return all.find(x => norm(x.label) === want) || null;
}
