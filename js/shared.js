/* @family. — js/shared.js THE CODE BOTH SIDES RUN (owner queue 29 Nov, unification 2: one codebase front and back): pure functions the site
   and the backend share, kept once here. The site loads it after core.js; backend/files.json names it, so the Apps Script workflow pushes it into Apps
   Script as it stands. Pure: nothing at the top level but definitions; no window, document or DOM. */
/* ---------- from js/data.js ---------- */
/* ---------- A NAME PRINTED ABOVE ITS OWN HANDLE DOES NOT SAY THE HANDLE TOO § */
function nameBesideHandle_(name, handle) {
  const n = String(name || ''), h = String(handle || '').replace(/^@/, '');
  if (!h) return n;
  const tail = ' (@' + h + ')';
  return n.slice(-tail.length).toLowerCase() === tail.toLowerCase() ? n.slice(0, -tail.length) : n;
}
/* NAMES (owner, 8 Nov): § */
/* A NAME TYPED IN LOWER CASE ("fin") IS STILL SHOWN WITH ITS CAPITAL; a handle keeps its own case. */
const capFirst_ = s => (/^@/.test(String(s || '')) ? String(s) : String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1));
const nameKid_ = p => {
  const rs = [].concat(p.roles || [], p.role || [], p.type || []).map(r => String(r).toLowerCase());
  return p.kid === true || p.child === true || rs.some(r => r === 'kid' || r === 'child' || r === 'student');
};
function fmtName_(person, style) {
  const p = person && typeof person === 'object' ? person : { name: person };
  const first = String(p.first_name || p.firstName || '').trim(), last = String(p.last_name || p.lastName || '').trim();
  const full = nameBesideHandle_(String(p.name || p.title || (first + ' ' + last)).trim(), p.handle);
  const w = full.split(/\s+/).filter(Boolean);
  if (style === 'first') return capFirst_(first || (/[@(]/.test(full) ? full : w[0] || ''));
  if (style === 'full' && !nameKid_(p)) return capFirst_(full);
  /* FIRST NAME AND AN INITIAL FOR EVERY VIEWER, admins too (owner, 9 Nov); a style that is not a word is a viewer, kept for old callers. */
  if (first && last) return capFirst_(first) + ' ' + last.charAt(0).toUpperCase() + '.';
  if (w.length < 2 || /[@(]/.test(full)) return capFirst_(full);
  return capFirst_(w[0]) + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.';
}
function qualLevel_(v) {
  const t = String(v == null ? '' : v).trim(), k = x => String(x).toLowerCase().replace(/[^a-z0-9+]/g, '');
  if (!t) return '';
  const Q = SHARED_SETTINGS.levels.quals, want = k(t);
  const inList = Q.list.find(x => k(x) === want);
  if (inList) return inList;
  const say = Object.keys(Q.says).find(x => k(x) === want);
  if (say) return Q.says[say];
  const lib = SHARED_SETTINGS.levels.list.find(l => k(l.level) === want || (l.says || []).some(x => k(x) === want));
  return lib && Q.list.indexOf(lib.level) >= 0 ? lib.level : t;
}
/* ITS PLACE, HIGHEST FIRST; a level off the list goes last. */
/* because: world:isced (levels in their ladder order) */
function qualRank_(v) {
  const i = SHARED_SETTINGS.levels.quals.list.indexOf(qualLevel_(v));
  return i < 0 ? 999 : i;
}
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
  /* because: lawful (bank holidays are set by law) */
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
  const octMon = nth(y, 9, 1, -1), octHalf = octMon.getDate() + 4 > D(y, 10, 0).getDate() ? add(octMon, -7) : octMon; /* because: derived */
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
/* ---------- from js/find-marking.js ---------- */
/* THE STATUSES ARE THE ONES words.json names (`status-<id>`). because: derived */
const statusIds_ = () => Object.keys(WORDS_FILE).filter(k => /^status-/.test(k)).map(k => k.slice('status-'.length));
/* THE ONE MARK RESULT: marks of outOf, the verdict they make, one line why. A `state` (empty | wait | unmarked) means nothing was marked. */
function markResult_(marks, outOf, why, more) {
  const m = Math.max(0, Number(marks) || 0), of = Math.max(0, Number(outOf) || 0);
  const verdict = more && more.state === 'unmarked' ? 'attempted' : (more && more.state) || !of ? 'untried' : m >= of ? 'right' : m > 0 ? 'part' : 'wrong';
  return Object.assign({ marks: m, outOf: of, verdict, why: String(why || '').split('\n')[0] }, more || {});
}
/* ANY STORED VERDICT (`right`, `wrong`, `rule:n/m`, an old `ai:n/m`, `sent`, nothing) or a mark result -> its statusIds_ id */
function statusOf_(v) {
  if (v && typeof v === 'object') return statusIds_().includes(v.verdict) ? v.verdict : 'untried';
  const r = verdictOf_(v);
  return r ? r.verdict : 'untried';
}
const statusWord_ = v => text_('status-' + (statusIds_().includes(v) ? v : statusOf_(v)));
/* AND READ BACK: a stored verdict as the one shape; `ai:` is an old AI mark, read only, never made again */
function verdictOf_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'wrong') return markResult_(t === 'right' ? 1 : 0, 1, '', { method: 'dogma' });
  if (t === 'sent') return markResult_(0, 0, '', { method: 'unmarked', state: 'unmarked' });
  const m = /^(ai|rule):(\d{1,3})\/(\d{1,3})$/.exec(t);
  if (!m) return null;
  return markResult_(+m[2], +m[3], '', { method: m[1] === 'ai' ? 'ai' : 'rules' });
}
/* ---------- MARKING IT § */
function markNorm_(s) {
  return String(s == null ? '' : s)
    /* ONLY A REAL TAG IS A TAG. § */
    .replace(/<\/?[a-z][a-z0-9]*(?=[\s\/>])[^>]*>/gi, ' ')
    /* AND THE ENTITIES A CELL IS WRITTEN IN ARE THE CHARACTERS A CHILD TYPES. § */
    .replace(/&pound;/g, '£').replace(/&euro;/g, '€').replace(/&minus;/g, '−')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    /* WHAT A PASTE OR A PHONE'S SMART PUNCTUATION ADDS (508): invisible characters go, curly quotes are straight, full-width digits are digits. */
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '')
    .replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/[\uff10-\uff19]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xff10 + 48))
    .toLowerCase()
    /* A LINE BREAK OR A SEMICOLON BETWEEN VALUES IS THE LIST'S COMMA (R2): 3⏎4 and 3; 4 are "3, 4". */
    .replace(/\s*[\r\n;]+\s*/g, ', ').replace(/^[,\s]+|[,\s]+$/g, '')
    .replace(/[−–—]/g, '-')          /* minus, en dash, em dash */
    /* A DECIMAL WITH NO LEADING 0 IS THE SAME NUMBER: the keypad has a '.' key, so .5 is 0.5 (R2). */
    .replace(/(^|[^\d.)a-z])\.(?=\d)/g, '$10.')
    /* ONE SPELLING PER UNIT (R2): MARK_SYNONYMS below; superscript powers are ^2 ^3, as the keypad writes them. */
    .replace(/(\d)\s*(degrees?|deg|per\s?cent|percent)(?![a-z])/g, (m, d, u) => d + MARK_SYNONYMS[u.replace(/\s/g, '')])
    .replace(/[⁰¹²³⁴-⁹⁻]+/g, m => '^' + [...m].map(c => MARK_SUPS[c]).join(''))
    .replace(/[£$€]/g, '')
    /* A THOUSANDS SEPARATOR IS A COMMA, A SPACE, OR A THIN SPACE, and which one you get depends on who printed the paper. § */
    .replace(/(\d)[,\u2009\u00a0 ](?=\d\d\d\b)/g, '$1')
    /* A FRACTION HAS FOUR SPELLINGS AND A CHILD TYPES ONE OF THEM. § */
    .replace(/[\u2044\u2215]/g, '/')
    .replace(/[\u00bc\u00bd\u00be\u2150-\u215e]/g, c => ' ' + {
      '\u00bc': '1/4', '\u00bd': '1/2', '\u00be': '3/4', '\u2150': '1/7', '\u2151': '1/9',
      '\u2152': '1/10', '\u2153': '1/3', '\u2154': '2/3', '\u2155': '1/5', '\u2156': '2/5',
      '\u2157': '3/5', '\u2158': '4/5', '\u2159': '1/6', '\u215a': '5/6', '\u215b': '1/8',
      '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8' }[c] + ' ')
    .replace(/\s*\/\s*/g, '/')
    /* ---------- WHAT THE MATHS KEYPAD WRITES, WHICH IS A BRACKET ROUND EVERY SLOT § */
    .replace(/sqrt\s*/g, '√').replace(/(^|[^a-z])root\s*(?=[\d(])/g, '$1√')
    .replace(/(^|[^a-z])pi(?![a-z])/g, '$1π')
    .replace(/(\d)\s+(?=[√π])/g, '$1')
    /* the mixed-number key's whole box: (2) (1)/(3) is 2 1/3 */
    .replace(/(^|[^\w)])\((-?\d+)\)\s+(?=\(?\d+\)?\/)/g, '$1$2 ')
    .replace(/([√^])\((-?[a-z0-9.π]+)\)/g, '$1$2')
    .replace(/\((-?√?[a-z0-9.π]+(?:\^-?[a-z0-9.π]+)?)\)(?=\/)/g, '$1')
    .replace(/([\/^√])\((-?√?[a-z0-9.π]+)\)/g, '$1$2')
    /* AND THE SPACES ROUND A COLON, FOR THE SAME REASON ONE LINE UP. § */
    .replace(/\s*:\s*/g, ':')
    /* ---------- AND ROUND AN OPERATOR, WHICH IS THE COLON RULE FOR A THIRD CLASS OF CHARACTER § */
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '!=')
    .replace(/\*/g, '×').replace(/([\d²³¹⁰⁴-⁹])\s*x\s*(?=\d)/g, '$1×')
    .replace(/\s*([-+×÷=<>!])\s*/g, '$1')
    .replace(/\band\b|&/g, ',')
    .replace(/[.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    /* A TICK IS A TICK HOWEVER IT IS TYPED (owner, 18 Nov: a student's √ in a tick-or-cross table was marked wrong): the
       keypad's √ alone, ✔ or ☑ is ✓; ✘ or × alone is ✗. Only a whole answer or cell, so √9 stays a root. */
    .replace(/^[√✔☑]$/, '✓').replace(/^[✘×]$/, '✗');
}
/* A RAISED RUN IS A POWER, 10⁻¹⁴ as 10^-14 and 10²³ as 10^23, as the keypad stores it. */
const MARK_SUPS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
/* The words a unit is spelt in, each to the one symbol markNorm_ keeps. */
const MARK_SYNONYMS = { degree: '°', degrees: '°', deg: '°', percent: '%' };
/* ---------- OPTIONS ARE READ, AND THE ANSWER IS TYPED (owner, 9 Nov): one typed box for every part; the options are listed A, B, C to type. */
const CHOICE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/* WHAT WAS TYPED, AS OPTION NUMBERS (1-based): a letter, a number or an option's own words; null for nothing, [] for something that is no option. */
function choicePicks_(x, typed) {
  const opts = ((x && x.choices) || []).map(c => markNorm_(String(c).replace(/<[^>]*>/g, ' ')));
  const t = String(typed == null ? '' : typed).trim();
  if (!t) return null;
  const one = p => {
    const w = markNorm_(p);
    /* AN OPTION THAT IS ITSELF A LETTER (J, K, L, M) is read as itself first, before the A, B, C labels (owner, 18 Nov). */
    if (opts.indexOf(w) >= 0) return opts.indexOf(w) + 1;
    if (/^[a-z]$/.test(w) && w.charCodeAt(0) - 96 <= opts.length) return w.charCodeAt(0) - 96;
    if (/^\d+$/.test(w) && +w >= 1 && +w <= opts.length) return +w;
    const at = opts.indexOf(w);
    return at >= 0 ? at + 1 : 0;
  };
  const whole = one(t);
  if (whole) return [whole];
  let parts = t.split(/\s*(?:[,;>\n]|\bthen\b|\band\b)\s*/i).filter(Boolean);
  if (parts.length === 1) parts = t.split(/\s+/);
  const out = parts.map(one);
  return out.some(n => !n) ? [] : out;
}
/* ---------- from js/find-figures.js ---------- */
/* EVERY TAG ON A CARD IS AN ANSWER YOU CAN PICK IN THE FINDER: § */
const TAG_NAME = /[A-Za-z]/;
/* A TAG THAT IS ONLY TAGS ALREADY ON THE ROW, SIDE BY SIDE — `5-a-day Foundation` after `5-a-day` and `Foundation` — says nothing new. */
function tagMadeOf_(text, said) {
  const t = String(text).toLowerCase(), parts = said.map(w => String(w).toLowerCase()).filter(Boolean);
  const from = i => i === t.length || parts.some(p => t.startsWith(p, i) && (i + p.length === t.length || (t[i + p.length] === ' ' && from(i + p.length + 1))));
  return parts.length > 1 && t.indexOf(' ') > 0 && from(0);
}
/* A CARD'S FACET TAGS AS DATA (the master template's `tags`); tagRow_ draws them as a row. */
/* THE ONE TAG SET (owner, 23 Nov; kinds.json `tagSet` as CARD_TAGS): a facet's tag kind, '' when it is not one a card shows. */
const tagKindOf_ = f => { const k = CARD_TAGS.kinds.find(k => k.fields.indexOf(f) >= 0); return k ? k.kind : ''; };
/* THE ONE PICKER, the site's and the email's: `{ field, text }` tags in, the set's kinds out, one of each in its order, a `join` kind's */
/* tags as one ("Q1" "a" "i" is Q1ai), never more than a person notices at once (settings.json `notice.few`, Cowan 2001). Anything else on the tag rides along on the one kept. */
/* because: least-noticing (one tag of each kind, never more than notice.few) */
function tagsKept_(tags) {
  const out = [];
  CARD_TAGS.kinds.forEach(k => {
    const mine = (tags || []).filter(t => t && k.fields.indexOf(t.field) >= 0)
      .sort((a, b) => k.fields.indexOf(a.field) - k.fields.indexOf(b.field));
    if (!mine.length) return;
    out.push(k.join ? Object.assign({}, mine[0], { text: mine.map(t => t.text).join('') }) : mine[0]);
  });
  return out.slice(0, (SHARED_SETTINGS.notice || {}).few || 1);
}
/* ---------- from js/core.js ---------- */
const esc = s  => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function text_(key, vars) {
  const w = WORDS_FILE[key];
  const s = typeof w === 'string' ? w : key;
  return vars ? s.replace(/\{(\w+)\}/g, (all, k) => (vars[k] == null ? all : String(vars[k]))) : s;
}
/* FORMATS (owner, 8 Nov): one helper each, and check-format fails on a hand-formatted value. Times are 24-hour: 16:00. */
const fmtTime_ = t => {
  if (t instanceof Date || typeof t === 'number') { const d = new Date(t); return isNaN(d) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  const s = String(t ?? '').trim();
  if (!s) return '';
  /* A BARE HOUR ("9", a sheet's 16) IS THAT HOUR ON THE DOT. */
  if (/^\d{1,2}$/.test(s)) return s.padStart(2, '0') + ':00';
  let h, min;
  const m = s.match(/(\d{1,2}):(\d{2})\s*([ap]m)?/i);
  const a = m ? null : s.match(/^(\d{1,2})\s*([ap]m)$/i);
  if (m) { h = +m[1]; min = +m[2]; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); }
  else if (a) { h = +a[1] % 12 + (/p/i.test(a[2]) ? 12 : 0); min = 0; }
  else { const d = new Date(s); if (isNaN(d)) return s; h = d.getHours(); min = d.getMinutes(); }
  return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
};
/* A whole-hour span, 24-hour: 09:00–10:00. */
const fmtHours_ = (a, b) => fmtTime_(a + ':00') + '–' + fmtTime_(b + ':00');
/* ONE PLURAL (job R, 21 Nov): the word for n of a thing, `many` for an irregular (copy, copies); tools/one-plural.js keeps it the only one. */
const plural_ = (n, one, many) => (n === 1 ? one : many || one + 's');
/* Money always with pence: £12.00, and a minus sign before the pound. */
/* ONE FORMATTER FOR MONEY (foundation 3): `fmtMoney_(n)` £12.00; `fmtMoney_(n, 'hour')` £12.00/h. A price shown at all is the caller's may_('prices'). */
/* THE PLACE'S OWN FORMAT (owner queue 29 Nov, 10): a person's or place's country (settings.json schoolYear.country when none) names the Intl locale every date, time, count and sum is said in. */
/* WHAT EACH PART LOOKS AFTER (consequence pass, 1 Dec; because: persons, lawful): a teacher what serves the teaching, a carer (a family
   member, a child) what looking after needs, the keeper (an admin) everything keeping needs: roles.serves, by role id, derived at build
   from `should` and the kinds' ends (tools/kinds.js servesOf; none: all). A field's end is derived (tools/kinds.js fieldEndsOf); '' is who the row is, for everyone. A party to the row (its owner, their family, or named in it) sees it whole. */
const fieldEnd_ = (spec, f) => { const fe = (spec || {}).fieldEnd || {}; return Object.prototype.hasOwnProperty.call(fe, f) ? fe[f] : (spec || {}).end || ''; };
const partSees_ = (part, end) => { const sv = (SHARED_SETTINGS.roles.serves || {})[part || 'guest'];
  return !end || !sv || sv.indexOf(end) !== -1; };
const partyTo_ = (data, ids) => { const mine = [].concat(ids || []).filter(Boolean); return !!mine.length && Object.keys(data || {}).some(f =>
  String((data || {})[f] ?? '').split(',').some(x => mine.indexOf(x.trim()) !== -1)); };
/* THE AGE OF MAJORITY WHERE A PERSON IS (settings.json majority, by their country; none: schoolYear.country). because: lawful */
const adultAge_ = c => { const M = SHARED_SETTINGS.majority || {}, a = (M.age || {})[String(c || SHARED_SETTINGS.schoolYear.country || 'GB').toUpperCase()]; return a == null ? (M.age || {})[SHARED_SETTINGS.schoolYear.country] : a; };
const locale_ = c => 'en-' + String(c || SHARED_SETTINGS.schoolYear.country || 'GB').toUpperCase();
/* MONEY ROUNDS TO ITS CURRENCY'S SMALLEST COIN (settings.json `currency`): the minor unit is Intl's, never a written 100. */
function minorUnit_(cur) {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur || SHARED_SETTINGS.currency }).resolvedOptions().maximumFractionDigits; } catch (e) { return 2; }
}
function money_(x, cur) { const k = Math.pow(10, minorUnit_(cur)); return Math.round((Number(x) || 0) * k) / k; }
function fmtMoney_(n, style, c) {
  const v = Number(n) || 0, m = (v < 0 ? '−' : '') + new Intl.NumberFormat(locale_(c), { style: 'currency', currency: SHARED_SETTINGS.currency }).format(Math.abs(v));
  return style === 'hour' ? m + '/h' : m;
}
/* THE DAYS OF THE WEEK, Sunday first, as the calendar names them (Intl, en-GB): 4 Jan 1970 was a Sunday, day 3 after the epoch. because: world:standards */
const WEEKDAYS_ = Array.from({ length: 7 }, (_, i) => new Date((i + 3) * 864e5).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }));
const MON_FIRST_ = WEEKDAYS_.slice(1).concat(WEEKDAYS_.slice(0, 1));
/* Days of the week, short, Monday first: Mon Tue Wed Thu Fri Sat Sun (the calendar's three-letter abbreviation). because: world:standards */
const DAYS_SHORT = MON_FIRST_.map(d => d.slice(0, 3));
const fmtDay_ = v => {
  if (v instanceof Date) return isNaN(v) ? '' : DAYS_SHORT[(v.getDay() + 6) % 7];
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? '').trim());
  if (iso) return fmtDay_(new Date(+iso[1], +iso[2] - 1, +iso[3]));
  const s = String(v ?? '').trim().toLowerCase();
  const pre = { m: 0, tu: 1, w: 2, th: 3, f: 4, sa: 5, su: 6 };
  if (s in pre) return DAYS_SHORT[pre[s]];
  const i = DAYS_SHORT.findIndex(d => s.slice(0, 3) === d.toLowerCase());
  return i === -1 ? String(v ?? '') : DAYS_SHORT[i];
};
/* Dates always DD/MM/YY (08/11/26), from a Date, ms, ISO or an already-British string. */
const fmtDmy_ = v => {
  if (v instanceof Date || typeof v === 'number') { const d = new Date(v); return isNaN(d) ? '' : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getFullYear()).slice(-2)}`; }
  const s = String(v ?? '').trim();
  if (!s) return '';
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[3].padStart(2,'0')}/${iso[2].padStart(2,'0')}/${iso[1].slice(-2)}`;
  const m = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);   // already DD/MM/YYYY
  if (m) { const y = m[3].slice(-2); return `${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${y}`; }
  const d = new Date(s);
  return isNaN(d) ? s : fmtDmy_(d);
};
function fmtDate_(v, style, b) {
  if (style === 'time') return fmtTime_(v);
  if (style === 'day') return fmtDay_(v);
  if (style === 'hours') return fmtHours_(v, b);
  return fmtDmy_(v);
}
function dateOf_(v, keepTime) {
  if (v == null || v === '') return null;
  let d = null;
  if (v instanceof Date) d = new Date(v.getTime());
  else if (typeof v === 'number') d = v > 0 ? new Date(v) : null;
  else {
    const t = String(v).trim();
    const at = (y, mo, da, h, mi, se) => {
      const x = new Date(y, mo - 1, da, +(h || 0), +(mi || 0), +(se || 0));
      return x.getFullYear() === y && x.getMonth() === mo - 1 && x.getDate() === da ? x : null;
    };
    const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i);
    const dmy = t.match(/^(?:[A-Za-z]+,?\s+)?(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})(?:[\s,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    /* A day written inside other words ("25/10/2026 (half term)"); never the tail of an ISO date, which once read 2026-10-25 as 26/10/25. */
    const loose = !iso && !dmy && t.match(/(?:^|[^\d\/\-.])(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})(?![\d\/\-.])/);
    if (iso && iso[7]) d = new Date(t);
    else if (iso) d = at(+iso[1], +iso[2], +iso[3], iso[4], iso[5], iso[6]);
    else if (dmy) d = at(dmy[3].length === 2 ? 2000 + (+dmy[3]) : +dmy[3], +dmy[2], +dmy[1], dmy[4], dmy[5], dmy[6]);
    else if (loose) d = at(loose[3].length === 2 ? 2000 + (+loose[3]) : +loose[3], +loose[2], +loose[1]);
    else if (!/[A-Za-z]/.test(t)) d = null;            // digits we cannot read day-first: never new Date()'s month-first guess
    else d = new Date(t);                              // a sheet's Date as text ("Sun Oct 25 2026 …"), "25 Oct 2026"
  }
  if (!d || isNaN(d)) return null;
  if (!keepTime) d.setHours(0, 0, 0, 0);
  return d;
}
/* The site's one time zone, data/settings/settings.json `tz`; read when asked, so the backend's file order never matters. */
const tz_ = () => SHARED_SETTINGS.tz;
/* yyyy-mm-dd of that instant (now when none) in the one time zone: the day on a London wall, whatever the machine's clock says. */
function todayIso_(at) {
  const d = at == null ? new Date() : (at instanceof Date ? at : new Date(at));
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz_(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
/* ---------- ONE PERSON ROW, ONE TUTOR CARD (owner, 17 Nov): the server's `tutorOut_` and the site's `cardPatchTutor_` both read a row by this. */
/* Shared with the backend (js/shared.js). A row is the sheet's (`jobs` JSON, `photos` piped) or the form's (`job_N_*`, `photos_N`). */
/* because: world:isced (ages in their order) */
function ageRank_(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  if (/^adults?$/i.test(s) || /^18\s*\+$/.test(s)) return Infinity;
  if (!/^\d{1,3}$/.test(s)) return NaN;
  return Number(s) || null;
}
function ageOut_(v) {
  const n = ageRank_(v);
  return n === Infinity ? 'Adults' : (n == null || isNaN(n)) ? '' : n;
}
function tutorCardOf_(r, max) {
  const S = v => String(v ?? '').trim();
  /* because: number (a money cell read as a number) */
  const N = v => { const x = parseFloat(String(v ?? '').replace(/[£$,\s]/g, '')); return isNaN(x) ? 0 : x; };
  const m = max || {}, keys = Object.keys(r || {});
  let jobs = [];
  if ('jobs' in r) { try { jobs = JSON.parse(S(r.jobs) || '[]'); } catch (err) { jobs = []; } }
  else jobs = keys.map(k => (/^job_(\d+)_role$/.exec(k) || [])[1]).filter(Boolean).sort((a, b) => a - b)
    .map(n => ({ role: r['job_' + n + '_role'], where: r['job_' + n + '_where'], from: r['job_' + n + '_from'], to: r['job_' + n + '_to'] }));
  const face = S(r.photo);
  const photos = 'photos' in r ? S(r.photos).split('|')
    : keys.filter(k => /^photos_\d+$/.test(k)).sort((a, b) => a.slice(7) - b.slice(7)).map(k => r[k]);
  return {
    image: S(r.photo), mediaUrl: S(r.video), videoFile: S(r.video_file),
    jobs: (Array.isArray(jobs) ? jobs : []).map(o => ({ role: S((o || {}).role), where: S((o || {}).where), from: S((o || {}).from), to: S((o || {}).to) }))
      .filter(o => o.role || o.where).slice(0, m.jobs || Infinity),
    /* THE OTHER PHOTOGRAPHS, links only, without the face. */
    photos: photos.map(S).filter((v, i, all) => /^https?:\/\//i.test(v) && v !== face && all.indexOf(v) === i).slice(0, m.photos || Infinity),
    /* NO ADJECTIVES, HEADLINE OR TYPED YEARS (owner, 30 Nov): no family's booking decision uses them; experience is derived (tutorOut_ `since`). */
    /* WHERE THEY TEACH: their town and how far they travel, beside the venues they picked (tutorOut_ `venues`). */
    town: S(r.town), travelKm: N(r.travel_km),
    rate: N(r.rate_per_hour),
    /* 0 means "no limit set"; blank means "no view", and the smallest real booking is one student for one hour. */
    minStudents: N(r.min_students) || 1, maxStudents: N(r.max_students),
    minHours: N(r.min_hours) || 1, maxHours: N(r.max_hours),
    ageMin: ageOut_(r.age_min), ageMax: ageOut_(r.age_max),
    extraSeat: N(r.extra_seat_rate),
    /* THEIR OWN SUBJECT AND LEVEL MULTIPLIERS (owner, 28 Nov), read by core-price.js `tutorMult_`. */
    subjectMult: S(r.subject_mult), levelMult: S(r.level_mult)
  };
}
/* ---------- from js/find-bundles.js ---------- */

/* ---------- from js/find-account.js ---------- */
/* A PIN'S LENGTH, every PIN field's (form.js `askTags_`) and the backend's (this same file). */
const SIGN_PIN_LEN = 4;
/* ---------- from js/find-facets.js ---------- */
/* A SHOW FITS A TAG (kcTidy_'s KC_TAG_MAX, 30), or the card moves it to an open-only line: § */
/* facet-show:<field>, in facetSay_), else the first of its reference ("II-II.122.3"), its name before a § */
const SHOW_MAX = 30;
/* because: least-noticing (a show fits a tag, or moves to an open-only line) */
function showForms_(s) {
  s = String(s == null ? '' : s).trim();
  if (s.length <= SHOW_MAX) return [s];
  const trim = t => t.replace(/[\s,;:.?!'’·/&…-]+$/, '');
  const head = t => trim(t.slice(0, SHOW_MAX - 1).replace(/\s+\S*$/, ''));
  const out = [], ref = /^((?:[IVX]+(?:-[IVX]+)*\.)?\d+(?:\.\d+)+)\s/.exec(s), cut = trim(s.replace(/\s*[([].*$/, ''));
  /* A NUMBERED PART ("…, part 55", "…, Canon 8") KEEPS ITS NUMBER: the end is what tells it from its neighbours. */
  const num = /(?:^|[\s,;:.-])((?:part|canon|section|chapter|book|article|question|no\.?|act|scene)\s+[\w.]+|\d+[\w.]*)$/i.exec(s);
  const ends = tail => trim(s.slice(0, SHOW_MAX - tail.length - 2).replace(/\s+\S*$/, '')) + '… ' + tail;
  if (ref) out.push(ref[1]);
  /* A TITLE AND ITS SUBTITLE ("Paper 3 · Section A: Statistics") says the title, never "Section A…". */
  const head1 = trim(s.replace(/:\s.*$/, ''));
  if (!ref && head1 !== s && head1.length >= 4 && head1.length <= SHOW_MAX) out.push(head1);
  if (num && !ref) out.push(ends(num[1]));
  if (cut.length >= 4 && cut.length <= SHOW_MAX) out.push(cut);
  const h = head(cut.length >= 4 ? cut : s);
  if (h.length >= 4) out.push(h + '…');
  out.push(ends(s.slice(-12).replace(/^\S*\s/, '').replace(/^[\s,;:.-]+/, '')), s.slice(0, SHOW_MAX - 1).trim() + '…');
  return out.filter(t => t.length <= SHOW_MAX && t.length > 2);
}
/* ---------- from js/form.js ---------- */
/* WHAT A FORM STILL LACKS (job G: one form engine): its kind's form `gaps` in kinds.json, each a `say` and `all` (or `any` of lists) of "field:test". */
/* The phone asks it before sending and the backend again on receipt (this same code, with FORM_GAPS). */
const FORM_TESTS = {
  filled: v => String(v == null ? '' : v).trim() !== '',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()),
  postcode: v => /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(String(v || '').trim()),
  isodate: v => /^\d{4}-\d\d-\d\d$/.test(String(v || '').trim()),
  image: v => /^data:image\//i.test(String(v || '')),
  pics: v => [].concat(v || []).some(x => /^data:image\//i.test(String(x || ''))),
  yes: v => v === true || /^true$/i.test(String(v || '')),
  yesno: v => /^(yes|no)$/i.test(String(v || '').trim()),
  rate: v => Number(v) > 0 && Number(v) < 1000,
};
function formGaps_(gaps, body) {
  const ok = t => { const [f, test] = t.split(':'); return FORM_TESTS[test](body[f]); };
  return (gaps || []).filter(g => !(g.any ? g.any.some(l => l.every(ok)) : (g.all || []).every(ok))).map(g => g.say);
}
/* ONE CLASH RULE (owner, 26 Nov: the timetable as a tool, no double-booking): a kind's kinds.json `clash` names its id, name, days, start, end */
/* and term fields; an item sharing a day with another row whose times cross (17:00–18:00 then 18:00–19:00 is fine), the same term or either */
/* without one, is refused with the clash named. The phone asks it (storeWrite_), the backend again (items.gs itemWrite_; this same code). */
const CLASH_DAYS = MON_FIRST_.map(d => d.toLowerCase());
function clashDays_(v) {
  const s = String(v == null ? '' : v).toLowerCase(), out = [];
  if (/\b(daily|every ?day)\b/.test(s)) return [0, 1, 2, 3, 4, 5, 6];
  const day = w => { w = w.replace(/[^a-z]/g, '').replace(/(..)s$/, '$1'); return w.length < 2 ? -1 : CLASH_DAYS.findIndex(d => d.indexOf(w) === 0); };
  s.replace(/\s*(?:-|–|\bto\b)\s*/g, '-').split(/[\s,;/&+]+|\band\b/).filter(Boolean).forEach(t => {
    if (/^weekdays?$/.test(t)) { out.push(0, 1, 2, 3, 4); return; }
    if (/^weekends?$/.test(t)) { out.push(5, 6); return; }
    const [a, b] = t.split('-').map(day);
    if (a < 0) return;
    if (b == null || b < 0) { out.push(a); return; }
    for (let i = a; ; i = (i + 1) % 7) { out.push(i); if (i === b) break; }
  });
  return out.filter((d, i) => out.indexOf(d) === i);
}
function clashMin_(v) {
  const m = String(v == null ? '' : v).trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]) % (m[3] ? 12 : 24);
  if (m[3] === 'pm') h += 12;
  return h * 60 + Number(m[2] || 0);
}
function clashOf_(rule, item, rows) {
  if (!rule || !item) return '';
  const days = clashDays_(item[rule.days]), s = clashMin_(item[rule.start]), e = clashMin_(item[rule.end]);
  if (!days.length || s == null || e == null) return '';
  const term = x => String(x == null ? '' : x).trim().toLowerCase(), t = term(item[rule.term]), id = String(item[rule.id] == null ? '' : item[rule.id]);
  const hm = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  for (const r of rows || []) {
    if (id && String(r[rule.id]) === id) continue;
    const rs = clashMin_(r[rule.start]), re = clashMin_(r[rule.end]), rt = term(r[rule.term]);
    if (rs == null || re == null || !(s < re && rs < e) || (t && rt && t !== rt)) continue;
    const d = clashDays_(r[rule.days]).find(x => days.indexOf(x) !== -1);
    if (d == null) continue;
    const name = String(r[rule.name] == null ? '' : r[rule.name]).trim() || 'another session';
    return 'Overlaps ' + CLASH_DAYS[d][0].toUpperCase() + CLASH_DAYS[d].slice(1) + ' ' + hm(rs) + '–' + hm(re) + ' with ' + name + '.';
  }
  return '';
}
/* ONE PHONE, HANDLE AND EMAIL RULE (unify lane D, 21 Nov): the site and the backend (this same code) read and refuse by these alone; tools/one-contact.js fails a second copy. */
/* THE CODES OFFERED, the first the default: constants.gs PHONE_CODES on the backend, get-start's `phoneCodes` on the site. */
function phoneCodes_() {
  const c = typeof PHONE_CODES !== 'undefined' ? PHONE_CODES : (typeof DATA !== 'undefined' && DATA ? DATA.phoneCodes : null);
  return Array.isArray(c) && c.length ? c : ['+44'];
}
/* THE PHONE CELL AS TWO BOXES (code, number). */
/* because: world:standards (phone numbers as country code and number (E.164)) */
function phoneOut(cellValue) {
  const codes = phoneCodes_();
  let v = String(cellValue == null ? '' : cellValue).trim().replace(/^00/, '+');
  if (!v) return { phone_cc: codes[0], phone_no: '' };
  if (v[0] === '+') {
    const digits = v.slice(1).replace(/\D/g, '');
    const cc = codes.filter(c => digits.indexOf(c.slice(1)) === 0).sort((a, b) => b.length - a.length)[0];
    if (cc) return { phone_cc: cc, phone_no: v.replace(/^\+\s*/, '').replace(new RegExp('^' + cc.slice(1)), '').trim() };
    const m = v.match(/^\+(\d{1,4})\s*(.*)$/);
    return { phone_cc: m ? '+' + m[1] : codes[0], phone_no: m ? m[2].trim() : v };
  }
  return { phone_cc: codes[0], phone_no: v.replace(/^0(?=\d)/, '') };
}
/* TWO BOXES BACK AS ONE CELL: digits and spaces, a code typed twice dropped, one trunk 0 off (Italy keeps it). */
function phoneIn(fields) {
  const t = x => String(x == null ? '' : x).trim();
  const cc = /^\+\d{1,4}$/.test(t(fields.phone_cc)) ? t(fields.phone_cc) : phoneCodes_()[0];
  let no = t(fields.phone_no);
  const ccd = cc.slice(1);
  if (/^(\+|00)/.test(no)) no = no.replace(/^(\+|00)\s*/, '').replace(new RegExp('^' + ccd + '\\s*'), '');
  no = no.replace(/[^\d ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cc !== '+39') no = no.replace(/^0(?=\d)/, '');
  return no ? cc + ' ' + no : '';
}
/* A HANDLE: 3 to 30, a letter first, then letters, numbers, _ and -. As typed (no @, lower case), and as meant (look-alike digits folded). */
const HANDLE_SHAPE = /^[a-z][a-z0-9_-]{2,29}$/;
const handleTyped_ = v => String(v == null ? '' : v).trim().replace(/^@/, '').toLowerCase();
function handleFold_(v) {
  return String(v == null ? '' : v).toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g');
}
/* ---------- from js/data-text.js ---------- */
/* ---------- WHEN SOMETHING HAPPENED § */
/* AN ISO DAY AND MINUTE'S LENGTH, from the format itself. */
const ISO_DAY_LEN = 'YYYY-MM-DD'.length, ISO_MIN_LEN = 'YYYY-MM-DDTHH:MM'.length;
/* A TURN, BY DEFINITION, IN DEGREES; the half from it. */
const FULL_TURN = 360, HALF_TURN = FULL_TURN / 2;
const MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];
/* ---------- from js/find-aloud.js ---------- */
/* THE LIBRARY'S LEVELS, ONE TABLE (R4): data/settings/settings.json `levels` — each level's key stages, tiers, other spellings and rung. */
const LEVEL_TABLE = SHARED_SETTINGS.levels.list;
/* THE SCHOOL YEARS, THE ONE BASE FACT (owner, 30 Nov): data/settings/isced.json `school.uk`; the Level ladder and its words are derived from it. */
const SCHOOL_ = SHARED_SETTINGS.school.uk;
const SCHOOL_STAGES = [...new Set(SCHOOL_.years.map(y => y.stage))];
const stageSay_ = v => (SCHOOL_STAGES.indexOf(v) === -1 ? v : v + (SCHOOL_.exams[v] ? ' (' + SCHOOL_.exams[v] + ')' : ''));
/* THE MENU'S ORDER: the key stages as the school years run, then every level off the ladder in the levels table's order. */
/* THE EXAMS IN SCHOOL ORDER, each first at the stage it ends (SATs, GCSE, A-Level). */
const EXAM_ORDER_ = [...new Set(SCHOOL_STAGES.map(st => SCHOOL_.exams[st]).filter(Boolean))];
const LEVEL_LADDER_ = () => SCHOOL_STAGES.concat(LEVEL_TABLE.filter(e => !(e.ladder !== false && e.rung && e.stages.length) && e.level !== 'SATs').map(e => e.level));
/* ---------- from js/find-finder.js ---------- */
/* ---------- THE SAME FIFTY WORDS, FIVE THOUSAND TIMES EACH § */
const SPELL_KEYS = new Map();
const spellKey_ = v => {
  const raw = String(v == null ? '' : v);
  let k = SPELL_KEYS.get(raw);
  if (k === undefined) {
    k = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    SPELL_KEYS.set(raw, k);
  }
  return k;
};
/* ---------- from js/find-levels.js ---------- */
function levelsIn_(cell) {
  const key = v => String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9+]/g, '');
  const find = v => LEVEL_TABLE.find(l => key(l.level) === key(v) || l.says.some(s => key(s) === key(v)));
  const out = [];
  const add = v => { if (v && out.indexOf(v) === -1) out.push(v); };
  /* TWO KNOWN LEVELS JOINED: by a dash, `to` or a slash (a list), or a bare hyphen at any point where both sides are levels. */
  const pair = t => {
    const e = t.split(/\s*[–—/]\s*|\s+-\s+|\s+to\s+/i);
    if (e.length === 2 && find(e[0]) && find(e[1])) return [find(e[0]), find(e[1]), t.indexOf('/') !== -1];
    for (let i = t.indexOf('-'); i > 0; i = t.indexOf('-', i + 1)) {
      const a = find(t.slice(0, i)), b = find(t.slice(i + 1));
      if (a && b) return [a, b, false];
    }
    return null;
  };
  String(Array.isArray(cell) ? cell.join(',') : cell == null ? '' : cell).split(',').forEach(atom => {
    const t = atom.trim();
    if (!t) return;
    const l = find(t);
    if (l) { add(l.level); return; }
    const p = pair(t);
    if (!p) { add(t); return; }
    const [a, b, list] = p;
    /* Only two rungs of the ladder span the levels between; a slash, or an end off the ladder (AS, 11+), is just the two. */
    if (list || !a.rung || !b.rung) { add(a.level); add(b.level); return; }
    const lo = Math.min(a.rung, b.rung), hi = Math.max(a.rung, b.rung);
    LEVEL_TABLE.filter(e => e.rung >= lo && e.rung <= hi).forEach(e => add(e.level));
  });
  return out;
}
/* WHAT LEVEL A THING IS TAUGHT AT, FROM WHICHEVER OF THE TWO COLUMNS HAS IT. § */
/* Every level, as a list (O1); none in either column, its key stage's (`ksFallback_`). */
/* The funnel asks this of every item for every list, and a cell holds one of a few dozen spellings: each is read once. */
const LEVELS_IN = new Map();
const levelsMemo_ = cell => {
  const k = Array.isArray(cell) ? cell.join(',') : String(cell == null ? '' : cell);
  let v = LEVELS_IN.get(k);
  if (!v) { v = Object.freeze(levelsIn_(k)); LEVELS_IN.set(k, v); }
  return v;
};
function levelsOf_(x) {
  const band = (x && x.bandType === 'stage' && x.bandValue) ? String(x.bandValue) : '';
  const own = levelsMemo_(band || (x && x.level) || (x && x.row && x.row.level) || '');
  return own.length ? own : levelsMemo_(ksFallback_(x));
}
/* ---------- WHICH KEY STAGE A SATs ROW IS, AND ONLY A SATs ROW § */
/* because: world:dfe (SATs are taken at key stages) */
function satsStagesOf_(x) {
  /* ONLY A SATs ROW (owner, as its note says): a KS3 sheet taught across `KS2, KS3` keeps both (unify batch 7, the email's rule). */
  if (levelsOf_(x).indexOf('SATs') === -1) return [];
  const yr = (x && x.bandType === 'year') ? Number(x.bandValue) : NaN;
  if (yr >= 1 && yr <= 6) return [yr <= 2 ? 'KS1' : 'KS2'];
  const named = /\bks\s*([12])\b/i.exec(String((x && x.bandType === 'stage' && x.bandValue)
    || (x && x.level) || (x && x.row && x.row.level) || ''));
  if (named) return ['KS' + named[1]];
  const out = [];
  keyStagesOf_(x).forEach(k => {
    const m = /^ks\s*([12])$/i.exec(k);
    if (m && out.indexOf('KS' + m[1]) < 0) out.push('KS' + m[1]);
  });
  return out.sort();
}
/* ---------- A KEY STAGE, SAID AS THE QUALIFICATION AT THE END OF IT § */
/* Off LEVEL_TABLE: the level on the ladder (a rung) whose stages hold it — KS5 is A-Level, not AS. */
function ksLevel_(k) {
  const l = LEVEL_TABLE.find(e => e.rung && e.stages.some(s => spellKey_(s) === spellKey_(k)));
  return l ? l.level : String(k || '');
}
/* The `key_stage` cell as a list — `KS3, KS4` is two key stages, as the facet has always read it. */
function keyStagesOf_(x) {
  return String((x && x.keystage) || '').split(',').map(s => s.trim()).filter(Boolean);
}
/* ---------- WHERE A ROW HAS NO LEVEL, ITS KEY STAGE SAYS ONE § */
/* because: world:dfe (a key stage names its levels) */
function ksFallback_(x) {
  const yr = (x && x.bandType === 'year') ? Number(x.bandValue) : NaN;
  const st = (SHARED_SETTINGS.school.uk.years.find(y => y.year === yr) || {}).stage; // because: world:dfe (a school year is in one key stage)
  if (st) return ksLevel_(st);
  const ks = keyStagesOf_(x).filter(k => /^ks[1-5]$/i.test(k)).sort();
  return ks.length ? ksLevel_(ks[ks.length - 1]) : '';
}
function yearOf(x) {
  const own = String((x && x.year) || '').trim();

  /* ---------- THE COLUMN HOLDS DATES, NOT YEARS § */
  const inOwn = own.match(/\b(19|20)\d{2}\b/);
  if (inOwn) return inOwn[0];

  /* A short label that is not a date and not a year — "Spec", "Sample" — is somebody being
     deliberate, so it is kept. Anything long enough to be a sentence is not a year, and passing it
     through is what produced the mess above. */
  if (own && own.length <= 9 && !/\s/.test(own)) return own;

  const m = String((x && x.examWave) || '').match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : '';
}
/* THE NAME OF AN EXAM SERIES, FROM THE MONTH IT SAT IN. § */
function seriesOf_(m) {
  /* `MONTH_NAMES` FROM data.js — this file had TWO private copies of the twelve months and games.js
     had a third until somebody deleted it with a note saying why. One list, one place. */
  const MONTH = MONTH_NAMES;
  const n = Number(m);
  if (!isFinite(n) || n < 1 || n > MONTH.length) return '';
  if (n >= 5 && n <= 7) return SERIES_SUMMER;
  if (n >= 10 && n <= 12) return SERIES_AUTUMN;
  return MONTH[n - 1];
}
/* THE TWO SEASON WORDS ARE CONSTANTS BECAUSE TWO OTHER PLACES HAVE TO AGREE WITH THEM, and a word spelled out in three files is the fault this whole file is § */
const SERIES_SUMMER = 'Summer';
const SERIES_AUTUMN = 'Autumn';
/* THE WAVE OF A THING, AS A HUMAN WOULD SAY IT. § */
function waveOf(x) {
  const raw = String((x && x.examWave) || '').trim();
  if (!raw) return waveFromDoc_(x);

  const MONTH = MONTH_NAMES;

  /* ---------- A PHASE WORD IS A THIRD SPELLING OF THE SAME THING § */
  const phase = raw.match(/^(first|second|third)\s+wave$/i);
  if (phase) {
    const mth = Number((x && x.month) || (x && x.row && x.row.month) || 0);
    const yr  = yearOf(x);
    const series = seriesOf_(mth) || (/^first$/i.test(phase[1]) ? SERIES_SUMMER : SERIES_AUTUMN);
    return yr ? series + ' ' + yr : raw;
  }

  /* ALREADY A SITTING. "June 2024", "Nov 2023" — somebody typed what they meant. */
  const said = raw.match(/^([A-Za-z]{3,9})\s+((?:19|20)\d{2})$/);
  if (said) {
    const i = MONTH.findIndex(m => m.toLowerCase().startsWith(said[1].toLowerCase().slice(0, 3)));
    return i < 0 ? raw : seriesOf_(i + 1) + ' ' + said[2];
  }

  /* A DATE THAT CAME THROUGH AS TEXT. § */
  const long = raw.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b[^]*?\b((?:19|20)\d{2})\b/);
  if (long) {
    const i = MONTH.findIndex(m => m.slice(0, 3) === long[1]);
    return i < 0 ? long[2] : seriesOf_(i + 1) + ' ' + long[2];
  }

  const iso = raw.match(/\b((?:19|20)\d{2})-(\d{2})-\d{2}\b/);
  if (iso) {
    return seriesOf_(parseInt(iso[2], 10)) + ' ' + iso[1];
  }

  /* Nothing recognisable but a year in it somewhere — better than the whole string. */
  const bare = raw.match(/\b(19|20)\d{2}\b/);
  return bare ? bare[0] : raw;
}
/* ---------- A PAST PAPER WITH NO SITTING OF ITS OWN TAKES ITS PAPER'S § */
function waveFromDoc_(x) {
  const r = (x && x.row) || x || {};
  /* ONE QUESTION SET (UNIFY item 3): a board's set has a sitting, read off its board tag, not a kind of its own. */
  if (!String((x && x.examBoard) || r.exam_board || '').trim()) return '';
  const doc = docById_(paperIdOf_(r)) || {};
  /* AND THE NAME, WHICH IS WHAT THE COVER PRINTS. § */
  const named = /\s[\u2014\u2013]\s([A-Za-z]{3,9})\s+((?:19|20)\d{2})\s*$/.exec(String(doc.name || r.name || ''));
  const fromName = named ? MONTH_NAMES.findIndex(m => m.toLowerCase().startsWith(named[1].toLowerCase().slice(0, 3))) + 1 : 0;
  const mth = Number((x && x.month) || r.month || doc.month || 0) || fromName;
  const yr = yearOf(x) || String(doc.year || '').trim() || (named ? named[2] : '');
  /* A YEAR WITH NO MONTH IS NOT A SITTING, and it is refused rather than returned bare: § */
  const series = seriesOf_(mth);
  return series && /^(19|20)\d{2}$/.test(yr) ? series + ' ' + yr : '';
}
/* ---------- from js/find-cells.js ---------- */
/* ---------- A GRID OR TABLE WITH BLANKS IS ANSWERED IN THE ONE BOX, ITS PARTS IN ORDER (359; owner, 22 Nov) */
/* `cells` READ: one entry a blank, in reading order -- `{ label, ways }`, and `ways` empty for a blank not asked. */
/* THE NAMED CHARACTER REFERENCES THE SITE'S TEXT USES (WHATWG HTML), one table for cards, attributes and cells. because: world:standards */
const HTML_ENT = { frasl: '\u2044', times: '\u00d7', pi: '\u03c0', minus: '\u2212', ne: '\u2260', nbsp: '\u00a0', plusmn: '\u00b1', radic: '\u221a',
  rho: '\u03c1', theta: '\u03b8', lambda: '\u03bb', infin: '\u221e', lt: '<', gt: '>', amp: '&', hellip: '\u2026', rarr: '\u2192', prime: '\u2032',
  int: '\u222b', asymp: '\u2248', cup: '\u222a', cap: '\u2229', mu: '\u03bc', sigma: '\u03c3', epsilon: '\u03b5', alpha: '\u03b1', phi: '\u03c6',
  omega: '\u03c9', tau: '\u03c4', Delta: '\u0394', Phi: '\u03a6', rsquo: '\u2019', lsquo: '\u2018', delta: '\u03b4', Omega: '\u03a9', Sigma: '\u03a3', eta: '\u03b7', gamma: '\u03b3', beta: '\u03b2', nu: '\u03bd', psi: '\u03c8', ndash: '\u2013', le: '\u2264', ge: '\u2265', deg: '\u00b0', frac12: '\u00bd', divide: '\u00f7', quot: '"', apos: "'",
  rdquo: '\u201d', ldquo: '\u201c', mdash: '\u2014', pound: '\u00a3', micro: '\u00b5' };
function cellsOf_(x) {
  /* an HTML entity (`&rsquo;`) is its character first, so its `;` never splits a blank; a label is up to 60 characters (17 Nov) */
  const raw = String((x && x.cells) || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#'
    ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10))
    : (HTML_ENT[e] || HTML_ENT[e.toLowerCase()] || m)).replace(/\u00a0/g, ' ').trim();
  if (!raw) return [];
  return raw.split(';').map((c, i) => {
    const m = /^\s*([^=|]{1,60}?)\s*=\s*(.*)$/.exec(c);
    const ways = (m ? m[2] : c).trim();
    return { label: m ? m[1].trim() : String(i + 1), ways: ways === '-' ? '' : ways };
  });
}
/* ---------- from js/rules.js ---------- */
/* ONE SHAPE, whatever arrived: `{ set: {id: 'universal'}, hist: [{id, was, to, at}] }`, known unlocked ids only. the backend runs this file; core.gs `rulesClean_` wraps it. */
function rulesSane_(v) {
  let o = v;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { return null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const set = {}, s = o.set && typeof o.set === 'object' ? o.set : {};
  Object.keys(s).forEach(k => { const r = RULE_OF_(k); if (r && !r.lock && s[k] === 'universal') set[k] = 'universal'; });
  const ok = x => x === 'exception' || x === 'universal';
  const hist = (Array.isArray(o.hist) ? o.hist : []).filter(h => h && RULE_OF_(h.id) && !RULE_OF_(h.id).lock && ok(h.was) && ok(h.to))
    .slice(-RULES_HIST_MAX).map(h => ({ id: String(h.id), was: h.was, to: h.to, at: String(h.at || '').slice(0, new Date(0).toISOString().length) })); // because: world:standards (an ISO 8601 instant)
  return { set: set, hist: hist };
}
/* ---------- from js/map.js ---------- */
const dkMin_ = v => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?$/.exec(String(v == null ? '' : v).trim()); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) / 6e4 : null; };
/* A DAY'S MINUTES and THE WEEK'S DAYS, from the one days list (settings `days`): .ics BYDAY codes are each name's first two letters. */
const DK_DAY_MIN = 24 * 60, DK_BYDAY = SHARED_SETTINGS.days.map(([, d]) => d.slice(0, 2).toUpperCase());
const dkIso_ = m => new Date(m * 6e4).toISOString().slice(0, ISO_MIN_LEN);
const dkEv_ = i => !!i && dkMin_(i.start) != null;
const dkRep_ = i => !!i && i.repeat === '8h';
/* HIS DAY'S DIVISIONS ARE HIS OWN FACT (owner, 30 Nov: "06:00, 12:00 and 18:00"), kept in his todo cell as `cycle` (backend job
   docket-cycle-1dec), never in code: dkCycleSet_ reads them from the cell wherever it is read. None given: one cycle a day, from midnight. */
const DK_CYCLE = ['00:00'];
/* because: once (his day's divisions are read from his own record, said once there) */
const dkCycleSet_ = cell => { const c = (cell && Array.isArray(cell.cycle) ? cell.cycle : []).map(String).filter(x => /^\d\d:\d\d$/.test(x)).sort(); DK_CYCLE.length = 0; (c.length ? c : ['00:00']).forEach(x => DK_CYCLE.push(x)); };
const dkOn_ = now => { now = String(now || ''); const hm = now.slice(11, 16), n = DK_CYCLE.filter(x => x <= hm).length; if (n) return now.slice(0, ISO_DAY_LEN) + '/' + n; const d = new Date(Date.UTC(+now.slice(0, 4), +now.slice(5, 7) - 1, +now.slice(8, 10)) - (DK_DAY_MIN * 6e4)); return (isNaN(d) ? now.slice(0, ISO_DAY_LEN) : d.toISOString().slice(0, ISO_DAY_LEN)) + '/' + DK_CYCLE.length; };
const dkTrackOf_ = (it, on) => { const hm = DK_CYCLE[+String(on || '').split('/')[1] - 1]; return (Array.isArray(it && it.tracks) ? it.tracks : []).map(s => /^(\d+)@(\d\d:\d\d)=(.+)$/.exec(String(s))).filter(m => m && m[2] === hm).map(m => ({ step: +m[1], id: m[3] })); };
/* POSITION BY TIME (task, 1 Dec; because: world, least-noticing): no tick moves anything, so a rotation's row and a reading's passage are worked out
   from time alone: the count of the item's occurrences since its own `start` (its rrule, dkOccur_), else of whole cycles (8h) or days since then;
   with no start, since 1970-01-01. Nothing stored; it changes only when time does. */
const dkCount_ = (it, now) => { const t = dkMin_(String(now || '').slice(0, ISO_MIN_LEN).replace(' ', 'T')), s = dkMin_(it && it.start);
  if (t == null) return 0;
  if (s != null && it.rrule) return Math.max(0, dkOccur_(it, s, t).length - 1);
  const t0 = s == null ? 0 : s, d = Math.floor(t / DK_DAY_MIN) - Math.floor(t0 / DK_DAY_MIN);
  if (!dkRep_(it)) return Math.max(0, d);
  const c = +String(dkOn_(now)).split('/')[1] || 1, cs = s == null ? 1 : +String(dkOn_(String(it.start).replace('T', ' '))).split('/')[1] || 1;
  return Math.max(0, d * DK_CYCLE.length + c - cs); };
/* Each track's bookmark, { <track id>: passages read }: one passage per occurrence since the item's start (dkCount_). */
const dkMarks_ = (it, now) => { const o = {}, n = dkCount_(it, now); (Array.isArray(it && it.tracks) ? it.tracks : []).forEach(s => { const m = /=(.+)$/.exec(String(s)); if (m) o[m[1]] = n; }); return o; };
function dkOccur_(it, from, to) {
  const s = dkMin_(it && it.start), r = {}, list = v => (Array.isArray(v) ? v : []);
  if (s == null) return [];
  String(it.rrule || '').toUpperCase().replace(/^RRULE:/, '').split(';').forEach(p => { const k = p.split('='); if (k[0] && k[1]) r[k[0].trim()] = k[1].trim(); });
  const step = Math.max(1, Math.floor(+r.INTERVAL) || 1), count = Math.max(0, Math.floor(+r.COUNT) || 0);
  const um = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/.exec(r.UNTIL || ''), until = um ? Date.UTC(+um[1], +um[2] - 1, +um[3], um[4] ? +um[4] : 23, um[5] ? +um[5] : 59) / 6e4 : null;
  const ex = list(it.exdate).map(dkMin_), moved = {}, got = [];
  list(it.moved).forEach(x => { const p = String(x).split('='), a = dkMin_(p[0]), b = dkMin_(p[1]); if (a != null && b != null) moved[a] = b; });
  /* because: events (a docket item's occurrences, in time order) */
  const keep = m => { if (ex.indexOf(m) >= 0) return; const n = moved[m] != null ? moved[m] : m; if (n >= from && n <= to && got.indexOf(n) < 0) got.push(n); };
  const days = (r.BYDAY || '').split(',').map(d => DK_BYDAY.indexOf(d.trim().slice(-2))).filter(d => d >= 0).sort((a, b) => a - b);
  const gap = r.FREQ === 'HOURLY' ? 60 * step : r.FREQ === 'DAILY' ? DK_DAY_MIN * step : r.FREQ === 'WEEKLY' ? 10080 * step : 0, far = to + 31 * DK_DAY_MIN;
  if (!gap) keep(s);
  else {
    const d0 = Math.floor(s / DK_DAY_MIN), mon = d0 - ((d0 + 3) % 7), tod = s - d0 * DK_DAY_MIN, wk = r.FREQ === 'WEEKLY', ds = wk ? (days.length ? days : [(d0 + 3) % 7]) : [0];
    const base = wk ? mon * DK_DAY_MIN + tod : s, skip = count ? 0 : Math.max(0, Math.floor((from - 31 * DK_DAY_MIN - base) / gap));
    for (let k = skip, n = 0; k < skip + 20000; k++) {
      const b = base + k * gap;
      if (b > far || (until != null && b > until + 10080)) break;
      let stop = false;
      for (const d of ds) {
        const m = b + d * DK_DAY_MIN;
        if (m < s) continue;
        if ((until != null && m > until) || (count && n >= count) || m > far) { stop = true; break; }
        n++; keep(m);
      }
      if (stop) break;
    }
  }
  list(it.rdate).map(dkMin_).forEach(m => { if (m != null) keep(m); });
  return got.sort((a, b) => a - b);
}
/* WHICH OCCURRENCE IS IN HAND at `now`: the last today that has begun, else the next (within a year and a bit); '' when none is left. Pure. */
function dkSlot_(it, now) {
  const t = dkMin_(now), d0 = t == null ? null : Math.floor(t / DK_DAY_MIN) * DK_DAY_MIN;
  if (t == null) return '';
  const o = dkOccur_(it, d0, t + 400 * DK_DAY_MIN), cur = o.filter(m => m <= t).pop(), next = o.find(m => m > t);
  return cur != null ? dkIso_(cur) : next != null ? dkIso_(next) : '';
}
/* because: least-noticing (what he needs now comes first) */
function dkSort_(items, now, leaves) {
  now = String(now || '');
  items = items || [];
  /* UNKNOWN MINUTES ARE NOT 0 (owner, 28 Nov), NOR A PICKED NUMBER (owner, 30 Nov): the median of the known minutes of items of its own kind
     (repeating, event, one-off), else of every item; none known at all, 0. */
  const dkKind_ = it => (dkEv_(it) ? 'e' : dkRep_(it) ? 'r' : 'o'), known = it => it && it.minutes !== '' && it.minutes != null && isFinite(+it.minutes);
  /* because: true-now (an unknown time is the median of known ones, never a made-up number) */
  const med = a => { const v = a.map(Number).sort((x, y) => x - y), n = v.length; return n ? (n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
  const medAll = med(items.filter(known).map(it => it.minutes)) || 0, medOf = {};
  [...new Set(items.map(dkKind_))].forEach(k => { const m = med(items.filter(it => known(it) && dkKind_(it) === k).map(it => it.minutes)); medOf[k] = m == null ? medAll : m; });
  const unknownMin = it => medOf[dkKind_(it)];
  const day = now.slice(0, ISO_DAY_LEN), hm = v => { const m = /^(\d{1,2}):(\d\d)$/.exec(String(v == null ? '' : v).trim()); return m ? +m[1] * 60 + +m[2] : null; };
  const t = hm(now.slice(11, 16)) || 0, ut = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const wd = (new Date(ut(day)).getUTCDay() + 6) % 7, L = Array.isArray(leaves) ? leaves : [];
  const num = v => Math.max(0, +v || 0), mins = it => (it.minutes === '' || it.minutes == null || !isFinite(+it.minutes) ? unknownMin(it) : num(it.minutes));
  const g = { standing: [], open: [], later: [], when: {} }, ev = {};
  /* THE FIRST MINUTE (from today's 00:00, at or after `at`) IT MAY START AND STILL FINISH: in its days, its window, and, a `stay` one, with no leave
     over the moment it ends (start + minutes + runs: owner 28 Nov, you must be there when it beeps, not for the whole run). */
  const startAt = (it, at) => {
    const need = mins(it) + num(it.runs), f = hm(it.from), u = hm(it.until), days = it.days && typeof clashDays_ === 'function' ? clashDays_(it.days) : [];
    const end = !dkRep_(it) && it.date ? Math.round((ut(String(it.date)) - ut(day)) / (DK_DAY_MIN * 6e4)) : 7;
    for (let d = 0; d <= Math.min(7, end); d++) {
      const w = (wd + d) % 7;
      if (days.length && days.indexOf(w) < 0) continue;
      let s = Math.max(at - d * DK_DAY_MIN, f == null ? 0 : f);
      for (let k = 0; k < DK_DAY_MIN && s < DK_DAY_MIN; k++) {
        if (u != null && s + need > u) break;
        const E = d * DK_DAY_MIN + s + need, hit = it.stay ? L.find(x => x.s <= E && x.e > E) : null;
        if (!hit) return d * DK_DAY_MIN + s;
        s = Math.max(hit.e - d * DK_DAY_MIN - need, s + 1);
      }
    }
    return null;
  };
  items.forEach((it, i) => {
    if (!it) return;
    /* A STANDING LINE (owner, 28 Nov): never ticked, never gone, above everything, not open work. */
    if (it.standing === true) return g.standing.push(i);
    /* NO DONE STATE (owner, 1 Dec: no tick anywhere): an event is pinned at its time, open once its occurrence in hand has begun, else later
       from then; with none left it has passed and drops out by itself (nothing written). */
    if (dkEv_(it)) { const k = dkSlot_(it, now), m = dkMin_(k) - dkMin_(day);
      if (!k) return;
      if (m <= t) return g.open.push(i);
      if (m < DK_DAY_MIN) { g.open.push(i); g.when[i] = m; ev[i] = m - (it.lead == null || it.lead === '' ? 0 : num(it.lead)); return; }
      g.later.push(i); g.when[i] = m < 7 * DK_DAY_MIN ? m : null; return; }
    /* A DATED ONE-OFF WHOSE DAY HAS PASSED DROPS OUT BY ITSELF (owner, 1 Dec); an undated one stays until removed. */
    if (!dkRep_(it) && it.date && String(it.date) < day) return;
    const at = startAt(it, t);
    if (at === t) g.open.push(i); else { g.later.push(i); g.when[i] = at; }
  });
  const free = t + g.open.reduce((n, i) => n + mins(items[i]), 0);
  const last = it => (dkRep_(it) || !it.date ? null : Math.round((ut(String(it.date)) - ut(day)) / (DK_DAY_MIN * 6e4)) * DK_DAY_MIN + (hm(it.until) == null ? DK_DAY_MIN : hm(it.until)) - mins(it) - num(it.runs));
  const tier = it => { const ls = last(it); return dkEv_(it) ? -1 : ls != null && ls < free - mins(it) ? 2 : 3; };
  const key = i => { const it = items[i], k = tier(it), r = num(it.runs);
    return [k, k === 2 ? last(it) : r > 0 ? 0 : 1, k === 2 ? 0 : r > 0 ? -r : mins(it), i]; };
  /* because: least-noticing (events in hand first, then what is due: what he needs now first) */
  const by = (a, b) => { const x = key(a), y = key(b); for (let n = 0; n < x.length; n++) if (x[n] !== y[n]) return x[n] - y[n]; return 0; };
  g.open.sort(by);
  /* BEFORE (owner, 28 Nov: "Brush teeth has to go before breakfast"): an open item whose `before` names another open one (its title or its `group`,
     any case: `meal` for every item of the meal group; `one-offs` for every open item with no `repeat` and no `start`; `*` for every other open item: owner 28 Nov, "it should still be at the top", whenever the
     cycle is begun, until ticked) is placed ahead of it, absolutely, over a deadline at risk too; two `*` items keep the list's order between them;
     everything else keeps the order above. An event stays on top, never
     jumped. A ticked one is not open, so it binds nothing. Each in turn, in that order, comes after whatever must go before it (pulled
     up just ahead of it, theirs ahead of them); a cycle is broken where it closes on itself, so both stay listed, each once. tools/docket-before.js. */
  const nm = v => String(v == null ? '' : v).trim().toLowerCase(), must = (a, b) => { const A = items[a], B = items[b];
    const star = X => Array.isArray(X.before) && X.before.some(x => nm(x) === '*');
    return a !== b && Array.isArray(A.before) && ((star(A) && (!star(B) || a < b)) || A.before.some(x => nm(x) === nm(B.title) || (!!nm(B.group) && nm(x) === nm(B.group)) || (nm(x) === 'one-offs' && !dkRep_(B) && !dkEv_(B)))); };
  const top = g.open.filter(i => tier(items[i]) <= 0), rest = g.open.filter(i => tier(items[i]) > 0), out = top.slice();
  const put = (b, path) => { if (out.indexOf(b) >= 0 || path.indexOf(b) >= 0) return; rest.forEach(a => { if (must(a, b)) put(a, path.concat(b)); }); if (out.indexOf(b) < 0) out.push(b); };
  rest.forEach(b => put(b, []));
  g.open = out;
  /* OUT WHILE IT RUNS (owner, 28 Nov): an open `out` item is a leave from the moment the plan would start it for its minutes; no order may have
     one away over a `stay` item's end. Where one does, the out item goes just before the stay item, or the stay item just after it, whichever
     finishes everything (its runs too) sooner, the first on a tie; never above an event in hand. tools/docket-plan.js checks it. */
  /* A ROTATING LINE IS WHERE ITS ROW IS (owner, 28 Nov: pull-ups are out, time away like Shopping): dkRot_'s row's `place`, else its own. */
  const plc = i => { const it = items[i], r = it.rotate ? dkRot_(items, i, now) : null; return (r && r.row && r.row.place) || it.place; };
  /* because: events (he cannot be out while a thing at home is still running: one place at a time) */
  const span = o => { let c = t, fin = t; const ends = [], outs = [];
    o.forEach(i => { const it = items[i], m = mins(it); if (it.stay && num(it.runs)) ends.push([i, c + m + num(it.runs)]); if (plc(i) === 'out') outs.push([i, c, c + m]);
      c += m; fin = Math.max(fin, c + num(it.runs)); });
    const bad = outs.map(([o2, s, e]) => { const w = ends.find(([, E]) => s <= E && E < e); return w ? [o2, w[0]] : null; }).find(Boolean);
    return { fin, bad }; };
  for (let k = 0, sp = span(g.open); sp.bad && k < g.open.length; k++, sp = span(g.open)) {
    const [o2, w] = sp.bad, cut = (a, x) => a.filter(y => y !== x), at2 = (a, x, n) => a.slice(0, n).concat(x, a.slice(n));
    const A = (z => at2(z, o2, Math.max(top.length, z.indexOf(w))))(cut(g.open, o2)), B = (z => at2(z, w, z.indexOf(o2) + 1))(cut(g.open, w));
    const ok = [A, B].map(o => ({ o, s: span(o) })).filter(x => !x.s.bad).sort((x, y) => x.s.fin - y.s.fin);
    if (!ok.length) break;
    g.open = ok[0].o;
  }
  /* A COMMITMENT CLIMBS AS ITS TIME NEARS: before the first item that would make the running total (unknown minutes: the median of its kind) pass its latest
     start. Placed last, after `before` and out-while-it-runs: its time wins; `before` never pushes it below an item. */
  const up = g.open.filter(i => ev[i] != null).sort((a, b) => ev[a] - ev[b] || a - b);
  let o = g.open.filter(i => ev[i] == null), lo = 0;
  while (lo < o.length && dkEv_(items[o[lo]]) && ev[o[lo]] == null) lo++;
  up.forEach(e => { let run = t, k = 0;
    for (; k < o.length; k++) { if (k >= lo && run + mins(items[o[k]]) > ev[e]) break; run += mins(items[o[k]]); }
    o.splice(k, 0, e); lo = k + 1; });
  g.open = o;
  g.later.sort((a, b) => (g.when[a] == null ? 1e9 : g.when[a]) - (g.when[b] == null ? 1e9 : g.when[b]) || a - b);
  return g;
}
function dkLeaves_(items, now) {
  const t0 = dkMin_(String(now || '').slice(0, ISO_DAY_LEN)), out = [];
  if (t0 == null) return out;
  (Array.isArray(items) ? items : []).forEach(it => { const n = Math.max(0, +(it && it.minutes) || 0);
    if (dkEv_(it) && n && it.place !== 'home') dkOccur_(it, t0 - n, t0 + 8 * DK_DAY_MIN).forEach(m => out.push({ s: m - t0, e: m - t0 + n })); });
  return out;
}
const DK_POOLS = {};
/* ONE RULE PER LIST (owner, 30 Nov: "repeating things come from one rule, not copies"): a line with `of: "*"` is every group of its list at
   once, each group's row chosen exactly as a line of that group would be (the same lead and style), named together ("Eggs · Oats · …"); its
   each group's row by time (dkCount_). Out if any row is out. Pure. */
function dkRotAll_(items, i, now) {
  const it = items[i], P = typeof DK_POOLS === 'object' && DK_POOLS ? DK_POOLS[it.rotate] : null;
  if (!P || !Array.isArray(P.rows)) return null;
  const by = (P.spec || {}).by || 'group';
  const groups = [...new Set(P.rows.filter(r => r && r.name && r[by]).map(r => String(r[by])))];
  const virt = groups.map(g => Object.assign({}, it, { of: g }));
  const its = items.slice(0, i).concat(virt, items.slice(i + 1));
  const per = virt.map((v, k) => dkRot_(its, i + k, now)).filter(x => x && x.row), rows = per.map(x => x.row);
  return { row: rows.length ? { name: rows.map(x => x.name).join(' · '), place: (rows.find(x => x.place === 'out') || rows[0]).place } : null,
    rows, fits: [].concat(...per.map(x => x.fits.filter(f => f !== x.row))), style: per.length ? per[0].style : '' };
}
function dkRot_(items, i, now) {
  if (items && items[i] && items[i].rotate && String(items[i].of).trim() === '*') return dkRotAll_(items, i, now);
  const it = items && items[i], P = it && it.rotate && typeof DK_POOLS === 'object' && DK_POOLS ? DK_POOLS[it.rotate] : null;
  if (!P || !Array.isArray(P.rows)) return null;
  const S = P.spec || {}, nm = v => String(v == null ? '' : v).trim().toLowerCase(), cyc = dkOn_(now), by = S.by || 'group';
  /* THE FIRST MEAL (owner, 28 Nov: "why would I eat eggs for dinner?"): the `first` style (breakfast) is only the first cycle's; later cycles drop it, and a row left with no style is out. */
  const first = /\/1$/.test(cyc), sty = r => String((r && r[S.share]) || '').split(',').map(nm).filter(Boolean).filter(v => first || !S.first || v !== nm(S.first));
  const bought = [].concat(...items.filter(x => x && x.buys === it.rotate && Array.isArray(x.bought)).map(x => x.bought)).map(nm);
  const inG = g => P.rows.filter(r => r && r.name && nm(r[by]) === nm(g) && (!S.share || sty(r).length));
  /* THE ROW BY TIME (because: world, least-noticing): the group's rows turned by the count since the item's start (dkCount_), a bought row first. */
  const order = (x, rows) => { const k = rows.length ? dkCount_(x, now) % rows.length : 0, turned = rows.slice(k).concat(rows.slice(0, k));
    return turned.filter(r => bought.indexOf(nm(r.name)) >= 0).concat(turned.filter(r => bought.indexOf(nm(r.name)) < 0)); };
  const cur = (x, rows) => order(x, rows)[0] || null;
  const fit = (rows, s) => rows.filter(r => sty(r).some(v => v === s || (!!S.any && v === nm(S.any))));
  let style = '';
  if (S.share && S.lead) {
    const li = items.findIndex(x => x && x.rotate === it.rotate && nm(x.of) === nm(S.lead)), lead = li >= 0 ? cur(items[li], inG(S.lead)) : null;
    const others = items.filter(x => x && x.rotate === it.rotate && nm(x.of) !== nm(S.lead)).map(x => inG(x.of));
    let most = -1;
    sty(lead).filter(s => s !== nm(S.any)).forEach(s => { const n = others.filter(rows => fit(rows, s).length).length; if (n > most) { most = n; style = s; } });
    if (nm(it.of) === nm(S.lead)) { const all = inG(S.lead); return { row: cur(it, all), fits: order(it, all), style }; }
  }
  const all = inG(it.of), f = style ? fit(all, style) : all, rows = f.length ? f : all;
  return { row: cur(it, rows), fits: order(it, rows), style };
}
/* A SLOT'S OPTION (owner, 27 Nov; by time, task 1 Dec; because: world, least-noticing): its options in turn, one per occurrence since its start (dkCount_). */
function dkOption_(it, now) {
  const o = Array.isArray(it && it.options) ? it.options.filter(Boolean) : [];
  return o.length ? o[dkCount_(it, now) % o.length] : '';
}
function dkTitle_(it, now, items) {
  const r = it && it.rotate && Array.isArray(items) ? dkRot_(items, items.indexOf(it), now) : null;
  if (r && r.row) return String(r.row.name);
  const o = dkOption_(it, now);
  return (String(it.title || '') || 'Untitled') + (o ? ' · ' + o : '');
}
/* WHEN A LATER ONE CAN START: "from 09:00" today, "from Sat 09:00" another day, "not this week" never. */
function dkWhen_(at, now) {
  if (at == null) return text_('dk-not-week');
  const d = Math.floor(at / DK_DAY_MIN), m = at % DK_DAY_MIN, s = String(now || ''), wd = (new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay() + 6 + d) % 7;
  const hhmm = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  return text_('dk-from', { at: (d ? SHARED_SETTINGS.days[wd][1].slice(0, 3) + ' ' : '') + hhmm });
}
function dkNowNextOf_(items, now, leaves) {
  const g = dkSort_(items, now, leaves), row = (i, tags) => ({ at: String(i), title: dkTitle_(items[i], now, items), tags });
  return { name: text_('docket'), head: text_('docket'),
    rows: g.open.map(i => row(i, g.when[i] != null ? [dkWhen_(g.when[i], now)] : [])).concat(g.later.map(i => row(i, [dkWhen_(g.when[i], now)]))) };
}
function dkSay_(m) {
  return m.rows.length ? text_('dk-say-now', { name: m.name, first: m.rows[0].title, left: m.rows.length }) : text_('dk-say-over', { name: m.name });
}
/* ---------- from js/find-bundles.js ---------- */
/* EACH FACET'S HUE (tools/facet-hues.js writes this line): a card's tag is `h` + TAG_OF[field], on the site and in the email alike. */
const TAG_OF = {forLabel: 1, kindLabel: 0, toolName: 3, kindOwn: 2, profileType: 2, settingFor: 1, venueArea: 8, venueFor: 9, venueSize: 10, partnerStatus: 11, foodMeal: 3, foodShop: 4, taskList: 2, taskRepeat: 3, subject: 3, shelf: 9, wReligion: 3, histKind: 9, wCollection: 0, histPart: 11, wWork: 9, wSection: 4, wSource: 5, wLanguage: 5, wForm: 1, wAuthor: 11, wText: 6, wBook: 11, wChapter: 7, wUnit: 8, wPrimacy: 2, mScope: 1, mMake: 8, mModel: 10, mGen: 7, mEngine: 4, mSystem: 3, pcType: 3, pcSocket: 2, pcIface: 0, pcLinks: 1, mPhase: 11, mMarket: 9, mYears: 5, mSize: 2, mValves: 4, mBadge: 5, mFuel: 6, mPart: 5, mPrice: 0, cCategory: 7, cGroup: 8, cPeriod: 9, cState: 10, fighter: 11, decade: 11, division: 0, boutRound: 2, boutMethod: 1, boutWinner: 3, boutEvent: 0, histEra: 6, histMaterial: 10, histFormat: 7, histRole: 1, personName: 5, personYears: 6, personFrom: 4, histRepository: 0, histSide: 2, histFound: 8, histDated: 5, histTheatre: 3, required: 7, level: 5, documentType: 6, keystage: 4, yearGroup: 8, bandValue: 0, topic: 4, subTopic: 0, topicPart: 6, topicDetail: 5, topicPoint: 7, examBoard: 9, specTopic: 11, specPoint: 6, tier: 4, examYear: 10, examMonth: 2, examDay: 1, paperId: 6, paperSection: 10, qNumber: 10, qPart: 7, qSub: 8, marks: 4, needCalc: 8, needs: 9, myTried: 7, myResult: 6, source: 10}; // because: small

/* SUBJECTS:start *//* GENERATED by tools/subjects.js from data/settings/subjects-register.json (Ofqual; off-ladder from their own regulator): the one subject list,
/* GENERATED by tools/subjects.js from data/settings/subjects-register.json (DfE KS1–KS3, Ofqual KS4 up, off-ladder from their own sources):
   the one subject list, every other subject name the data uses mapped onto it (`says`), a generated set the register splits (`papers`),
   the curriculum's own short names (`short`); `unmapped` waits for its source. Never edit by hand. */
const SUBJECTS = {"list":["Accounting","Ancient History","Arabic","Art and Design","Astronomy","Bengali","Biblical Hebrew","Biology","Business","Business Studies","Chemistry","Chinese","Citizenship Studies","Classical Civilisation","Classical Greek","Combined Science","Computer Science","Computing","Dance","Design and Technology","Digital Technology","Drama","Drama and Theatre","Driving Theory","Economics","Electronics","Engineering","English","English Language","English Language and Literature","English Literature","Environmental Science","Environmental Technology","Film Studies","Food Preparation and Nutrition","French","Further Mathematics","Geography","Geology","German","Government and Politics","Greek","Gujarati","Health and Social Care","History","History of Art","Irish","Italian","Japanese","Languages","Latin","Law","Life and Health Sciences","Mathematics","Media Studies","Modern Hebrew","Moving Image Arts","Music","Music Technology","Non-verbal Reasoning","Nutrition and Food Science","Panjabi","Performing Arts","Persian","Philosophy","Physical Education","Physics","Polish","Politics","Portuguese","Professional Business Services","Psychology","Religious Studies","Russian","Science","Sociology","Software Systems Development","Spanish","Sports Science and the Active Leisure Industry","Statistics","Technology and Design","Turkish","Urdu","Verbal Reasoning"],"says":{"Citizenship":"Citizenship Studies","Phonics":"English","Properties and changes of materials":"Chemistry","States of matter":"Chemistry","Subject content – Biology":"Biology","Subject content – Chemistry":"Chemistry","Subject content – Physics":"Physics"},"papers":{"P-FAM-GEN-SC-x-forces-s2":"Science","P-FAM-GEN-SC-x-forces-s3":"Science","P-FAM-GEN-EN-x-critical-reading-and-comprehensi-s1":"English Language","P-FAM-GEN-EN-x-critical-reading-and-comprehensi-s2":"English Language","P-FAM-GEN-EN-x-critical-reading-and-comprehensi-s3":"English Language","P-FAM-GEN-EN-x-critical-reading-and-comprehensi-s4":"English Language","P-FAM-GEN-EN-x-detailed-study-s1":"English Literature","P-FAM-GEN-EN-x-detailed-study-s2":"English Literature","P-FAM-GEN-EN-x-detailed-study-s3":"English Literature","P-FAM-GEN-EN-x-detailed-study-s4":"English Literature","P-FAM-GEN-EN-x-reading-comprehension-and-readin-s1":"English Literature","P-FAM-GEN-EN-x-reading-comprehension-and-readin-s2":"English Literature","P-FAM-GEN-EN-x-reading-comprehension-and-readin-s3":"English Literature","P-FAM-GEN-EN-x-reading-comprehension-and-readin-s4":"English Literature","P-FAM-GEN-EN-x-spoken-language-s13":"English Language","P-FAM-GEN-EN-x-spoken-language-s14":"English Language","P-FAM-GEN-EN-x-spoken-language-s15":"English Language","P-FAM-GEN-EN-x-writing-s22":"English Language","P-FAM-GEN-EN-x-writing-s23":"English Language","P-FAM-GEN-EN-x-writing-s24":"English Literature","P-FAM-GEN-EN-x-writing-s25":"English Literature"},"short":{"Mathematics":"Maths"},"unmapped":["Study Skills"]};
/* A ROW'S SUBJECT, ON THE ONE LIST: its set's, else its mapped name, else itself. */
function subjectOn_(s, paper) { const t = String(s == null ? '' : s).trim(); return (paper && SUBJECTS.papers[paper]) || SUBJECTS.says[t] || t; }
/* SUBJECTS:end */

/* BIRTH_YEAR_MIN:start *//* GENERATED by tools/oldest-living.js: the oldest living person's birth year (data/settings/oldest-living.json); no one alive was born before it. */
/* GENERATED by tools/oldest-living.js: the oldest living person's birth year (data/settings/oldest-living.json); no one alive was born before it. */
const BIRTH_YEAR_MIN = 1909;
/* BIRTH_YEAR_MIN:end */