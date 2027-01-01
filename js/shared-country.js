/* @family. — js/shared-country.js WHAT A COUNTRY DECIDES (money, place format, days, majority) AND THE TUTOR CARD; named to load before shared-forms (A–Z on the backend): a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once */
/* ---------- from js/core.js ---------- */
const esc = s  => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* THE LANGUAGE A PERSON READS (persons: each reads best in their own): the phone's own (navigator.languages; owner, 25 Dec: phone's
   language only), else English; on the backend, the record's `language`; only a
   language the site has words in (WORDS_LANG, built by tools/words-lang.js). <html lang> follows it. because: word:reads */
let langAt_ = null, langPick_ = '';
/* ASKED ONCE A PAINT (learn-paths: lang_ was asked per record per word said, ~1 s of a build): within one paint of the site, for the same
   person, chosen language and pick, the answer is the last one; elsewhere (the backend, no paints) asked afresh as ever. */
function lang_() {
  let u = null; try { u = typeof USER === 'object' ? USER : null; } catch (e) { /* USER not yet declared */ }
  const paintN = typeof DETAIL_PAINT_ === 'number' ? DETAIL_PAINT_ : null, L = lang_.once; /* kept on the function: no state at the top level (a warm backend instance asks afresh: no paints) */
  if (paintN != null && L && L.p === paintN && L.u === u && L.ul === (u && u.language) && L.pick === langPick_) return L.got;
  const got = langNow_(u); if (paintN != null) lang_.once = { p: paintN, u, ul: u && u.language, pick: langPick_, got }; return got;
}
function langNow_(u) {
  const have = typeof WORDS_LANG === 'object' ? WORDS_LANG : {};
  let pick = langPick_; if (!pick) try { pick = localStorage.getItem('familyLang') || ''; } catch (e) { /* no storage (or the backend): no pick */ }
  /* THE PHONE'S LANGUAGE ONLY (owner, 25 Dec): on a phone, the browser's languages alone; a saved or picked language never overrides them. Off a phone (the backend) the record's. */
  const want = typeof navigator === 'object' ? (navigator.languages || [navigator.language]) : [pick, u && u.language]; /* the asker's phone language (sent with the ask, dopost.gs) before the record's */
  let got = 'en';
  /* a locale the site has (pt-BR) for that very locale, else for its base language (pt-PT, pt read in the one Portuguese it has). because: persons */
  const keys = Object.keys(have), base = l => String(l || '').toLowerCase().split('-')[0];
  for (const l of want) { const x = String(l || '').toLowerCase(); if (!x) continue; if (base(x) === 'en') break;
    const k = keys.find(k => k.toLowerCase() === x) || keys.find(k => base(k) === base(x)); if (k) { got = k; break; } }
  if (got !== langAt_ && typeof document === 'object' && document.documentElement) document.documentElement.lang = got;
  langAt_ = got;
  return got;
}
/* IN ONE PERSON'S LANGUAGE (owner, 4 Dec: one language for the site, emails and notices): `fn` run with their chosen `language` as the
   pick, so every text_ it says is in the words they read; the backend's emails and notices are said this way, to the one they reach. because: persons */
function inLang_(lang, fn) { const was = langPick_; langPick_ = String(lang || ''); try { return fn(); } finally { langPick_ = was; langAt_ = null; } }
/* A DERIVED WORD IN THE PERSON'S LANGUAGE (owner, 22 Dec: any language): a detail's name, a kind, an end or a subject, said by its rule in
   English, then looked up by its English (settings.json words.derived, DERIVED_LANG); none there, the English. A capital stays. because: persons */
/* A COUNTRY'S NAME IN ONE LANGUAGE AND BACK (live walk, 26 Dec: under pt-BR the country step wrote country=Brasil, so an English page dropped it,
   and an English link's country=Brazil fell off on a pt-BR phone): a country is held by its English name (shell.js countryName_), said in the
   phone's language here (Intl, every two-letter region once per language), and written back by wordsEn_. tools/checks/link-lang.js */
function regionWords_(L) { const R = regionWords_.at || (regionWords_.at = {}); if (R[L]) return R[L]; const to = new Map(), back = new Map();
  try { const en = new Intl.DisplayNames(['en'], { type: 'region' }), me = new Intl.DisplayNames([L], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const a of A) for (const b of A) { const c = a + b, e = en.of(c), m = me.of(c); if (e && m && e !== c && !to.has(e)) { to.set(e, m); if (!back.has(m.toLowerCase())) back.set(m.toLowerCase(), e); } } } catch (e) { /* no Intl: names stay English */ }
  return (R[L] = { to, back }); }
function sayWords_(s) {
  const WORD_NUM_ = sayWords_.num || (sayWords_.num = /^(.*\D) (\d+)$/); /* a word and its number (Level 7), kept on the function (wordsEn_ reads it) */
  const t = String(s ?? ''), l = lang_(); if (l === 'en' || !t) return t;
  /* a month or weekday the records keep in English (MONTH_NAMES) is the same one in the person's words, by Intl, no list written. because: world:cldr */
  /* worked out once a language, never once a word (live walk, 25 Dec: a formatter made per word and per month over a screen of thousands of
     choices ran the phone out of memory under pt-BR, Read › KS4; tools/checks/say-dates-once.js) */
  const DT = sayWords_.dt || (sayWords_.dt = {}), L = locale_(), M = DT[L] || (DT[L] = (() => { const m = new Map();
    for (const [part, at] of [['month', i => Date.UTC(COUNTRY_.anyYear, i, 1)], ['weekday', i => Date.UTC(COUNTRY_.mondayYear, 0, 1 + i)]]) {
      const en = new Intl.DateTimeFormat('en-GB', { [part]: 'long', timeZone: 'UTC' }), me = new Intl.DateTimeFormat(L, { [part]: 'long', timeZone: 'UTC' });
      for (let i = 0, first = en.format(at(0)); i === 0 || en.format(at(i)) !== first; i++) { const w = me.format(at(i)); m.set(en.format(at(i)), w.charAt(0).toUpperCase() + w.slice(1)); } }
    return m; })());
  if (M.has(t)) return M.get(t);
  { const rw = typeof regionWords_ === 'function' && regionWords_(L).to.get(t); if (rw) return rw; }
  /* A NAME THAT IS ONE CONCEPT (a topic, Cell biology): its Wikidata label in the reader's language (js/concept-names.js, tools/concept-names.js:
     each name checked against its item's English names); any other stays as the words below say it. tools/checks/formula-concepts.js */
  { const c = typeof CONCEPT_NAMES === 'object' && CONCEPT_NAMES[t]; if (c && typeof c[l] === 'string') return /^[A-Z]/.test(t) ? c[l].charAt(0).toUpperCase() + c[l].slice(1) : c[l]; }
  const D = typeof DERIVED_LANG === 'object' && DERIVED_LANG[l], cap = (w, s) => (/^[A-Z]/.test(s) ? w.charAt(0).toUpperCase() + w.slice(1) : w);
  /* AND A WHOLE TEXT OF THE WORDS FILE (pt-BR walk, 26 Dec: a site-made card headed "Chess for four"): its key's text in the reader's words, a text with no slot only */
  const WL = typeof WORDS_LANG === 'object' && WORDS_LANG[l], WB = WL && (sayWords_.wb || (sayWords_.wb = {}))[l] || (WL && (sayWords_.wb[l] = (() => { const m = new Map();
    Object.keys(typeof WORDS_FILE === 'object' ? WORDS_FILE : {}).forEach(k => { const e = WORDS_FILE[k]; if (typeof e === 'string' && typeof WL[k] === 'string' && !/[{<]/.test(e) && !m.has(e.toLowerCase())) m.set(e.toLowerCase(), WL[k]); }); return m; })()));
  const one = s => { const w = (D && D[s.toLowerCase()]) ?? (WB && WB.get(s.toLowerCase())); if (typeof w === 'string') return cap(w, s);
    /* a word and its number (Level 7, Reading level 3): the word's, the number as it is */
    const n = s.match(WORD_NUM_), nw = n && D && D[n[1].toLowerCase()]; if (typeof nw === 'string') return cap(nw, s) + ' ' + n[2];
    /* an English ordinal (6th) by the language's own pattern ({n}th) */
    const o = s.match(/^(\d+)(st|nd|rd|th)$/), ow = o && D && D['{n}th']; return typeof ow === 'string' ? ow.replace('{n}', o[1]) : null; };
  /* a list of words (Byzantine, Cretan): each its own, only when every one has one */
  const whole = one(t); if (whole != null || !/, /.test(t)) return whole == null ? t : whole;
  const parts = t.split(', ').map(one); return parts.every(p => p != null) ? parts.join(', ') : t;
}
/* A WORD BACK IN ENGLISH (live, 25 Dec: a shared English link opened the home screen on a pt-BR phone, as the address held "Tarefa"): the
   reverse of sayWords_, so the address is one language (the records' own) and opens on any phone. js/shell.js addrRead_, pathAddr_ */
function wordsEn_(s) {
  const t = String(s ?? ''), l = lang_(); if (l === 'en' || !t) return t;
  /* A SITE WORD SAID IN THE PHONE'S LANGUAGE IS WRITTEN BACK AS ITS ENGLISH (live, 26 Dec: signed in under pt-BR, "Made by: Me" wrote
     whose=Feito+por+mim): every word the site says by key (WORDS_LANG, text_), whole, as WORDS_FILE says it, as a derived word is. tools/checks/link-lang.js */
  const WL = typeof WORDS_LANG === 'object' && WORDS_LANG[l], WF = typeof WORDS_FILE === 'object' ? WORDS_FILE : {};
  const S = wordsEn_.said || (wordsEn_.said = {}), RS = S[l] || (S[l] = Object.keys(WL || {}).reduce((m, k) => { const v = WL[k]; if (typeof v === 'string' && typeof WF[k] === 'string' && !/[{}]/.test(v) && !(v.toLowerCase() in m)) m[v.toLowerCase()] = WF[k]; return m; }, {}));
  if (t.toLowerCase() in RS) return RS[t.toLowerCase()];
  { const rw = typeof regionWords_ === 'function' && regionWords_(locale_()).back.get(t.toLowerCase()); if (rw) return rw; }
  const D = typeof DERIVED_LANG === 'object' && DERIVED_LANG[l]; if (!D) return t;
  const E = wordsEn_.once || (wordsEn_.once = {}), R = E[l] || (E[l] = Object.keys(D).reduce((m, k) => { if (typeof D[k] === 'string' && !(D[k].toLowerCase() in m)) m[D[k].toLowerCase()] = k; return m; }, {}));
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1), one = x => { const k = R[x.toLowerCase()]; if (k) return /^[A-Z]/.test(x) ? cap(k) : k;
    const n = x.match(sayWords_.num || (sayWords_(''), sayWords_.num)), nk = n && R[n[1].toLowerCase()]; if (nk) return (/^[A-Z]/.test(x) ? cap(nk) : nk) + ' ' + n[2];
    for (let i = 0; i < 12; i++) { const at = Date.UTC(COUNTRY_.anyYear, i, 1), w = new Intl.DateTimeFormat(locale_(), { month: 'long', timeZone: 'UTC' }).format(at);
      if (w.toLowerCase() === x.toLowerCase()) return new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(at); }
    return x; };
  return t.split(', ').map(one).join(', ');
}
function text_(key, vars) {
  const L = lang_() !== 'en' && WORDS_LANG[langAt_];
  const w = (L && typeof L[key] === 'string') ? L[key] : WORDS_FILE[key];
  const s = typeof w === 'string' ? w : ((typeof W_ === 'function' && W_(key)) || key); /* a fact's word comes from the facts (W_). because: should.word */
  return vars ? s.replace(/\{(\w+)\}/g, (all, k) => (vars[k] == null ? all : String(vars[k]))) : s;
}
/* FORMATS (owner, 8 Nov; 3 Dec: one format, from the person's language): each written by Intl (CLDR) through fmtWhen_; 12 or 24 hours as the phone's region writes them (owner, 25 Dec). because: persons+world:cldr */
/* A day to say a clock time on (any year), a year whose 1 January was a Monday, and the century a two-digit year is in. § */
const COUNTRY_ = { anyYear: 2000, mondayYear: 2024, century: 2000 };
const CLOCK_ = { hour: '2-digit', minute: '2-digit' }; /* 12 or 24 hours as the phone's region writes them (owner, 25 Dec) */
/* MINUTES AFTER MIDNIGHT (a rule's 960) AS A CLOCK TIME, by the one format: 16:00. */
const fmtMin_ = n => fmtTime_(Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')); /* because: persons+world:cldr (a person reads best in their own language) */
const fmtTime_ = t => {
  if (t instanceof Date || typeof t === 'number') { const d = new Date(t); return isNaN(d) ? '' : fmtWhen_(d, CLOCK_); }
  const s = String(t ?? '').trim();
  if (!s) return '';
  /* A BARE HOUR ("9", a sheet's 16) IS THAT HOUR ON THE DOT. */
  if (/^\d{1,2}$/.test(s)) return fmtWhen_(new Date(COUNTRY_.anyYear, 0, 1, +s, 0), CLOCK_); /* because: world:standards (the calendar) */
  let h, min;
  const m = s.match(/(\d{1,2}):(\d{2})\s*([ap]m)?/i);
  const a = m ? null : s.match(/^(\d{1,2})\s*([ap]m)$/i);
  if (m) { h = +m[1]; min = +m[2]; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); }
  else if (a) { h = +a[1] % 12 + (/p/i.test(a[2]) ? 12 : 0); min = 0; }
  else { const d = new Date(s); if (isNaN(d)) return s; h = d.getHours(); min = d.getMinutes(); }
  return fmtWhen_(new Date(COUNTRY_.anyYear, 0, 1, h, min), CLOCK_); /* because: world:standards (the calendar) */
};
/* A whole-hour span, 24-hour: 09:00–10:00. */
const fmtHours_ = (a, b) => fmtTime_(a + ':00') + '–' + fmtTime_(b + ':00');
/* ONE PLURAL (job R, 21 Nov): the word for n of a task, `many` for an irregular (copy, copies); tools/one-plural.js keeps it the only one. */
const plural_ = (n, one, many) => (n === 1 ? one : many || one + 's');
/* Money always with pence: £12.00, and a minus sign before the pound. */
/* ONE FORMATTER FOR MONEY (foundation 3): `fmtMoney_(n)` £12.00; `fmtMoney_(n, 'hour')` £12.00/h. Everyone sees prices (owner, 9 Dec). */
/* THE PLACE'S OWN FORMAT (owner queue 29 Nov, 10): a person's or place's country (settings.json schoolYear.country when none) names the Intl locale every date, time, count and sum is said in. */
/* WHAT EACH PART LOOKS AFTER (consequence pass, 1 Dec; because: persons+should.private): a teacher what serves the teaching, a carer (a family
   member, a child) what looking after needs, the owner (an admin) everything keeping needs: SHARED_SETTINGS.serves (a member's, a guest's), derived at build
   from `should` and the kinds' ends (tools/kinds.js servesOf; none: all). A detail's end is derived (tools/kinds.js fieldEndsOf); '' is who the row is, for everyone. A party to the row (its owner, their family, or named in it) sees it whole. */
/* A PRICE IS A DETAIL (owner, 9 Dec: kind is just a detail): kinds.json `details.price`, the price details of every kind alike (the backend's
   TASK_STORE_KINDS.prices, the phone's TASK_KINDS.prices). */
const priceDetails_ = () => (typeof TASK_STORE_KINDS === 'object' && TASK_STORE_KINDS.prices) || (typeof TASK_KINDS === 'object' && TASK_KINDS.prices) || [];
/* WHO MAY SEE THIS DETAIL (Mark 2 step 4: one privacy check, run by the phone and the backend alike): a kind's `see.hide.admin` from all but
   the owner. Prices are hidden from nobody (owner, 9 Dec: children see prices like everyone else). because: should.private+owner */
const seeHides_ = (hide, admin) => (!admin && (hide || {}).admin) || [];
/* A DETAIL'S END: its own (tools/kinds.js fieldEndsOf), else a price detail's the kind's money end (an exchange or an offer), else the kind's. */
const detailEnd_ = (spec, f) => { const fe = (spec || {}).fieldEnd || {}; return Object.prototype.hasOwnProperty.call(fe, f) ? fe[f]
  : (spec || {}).moneyEnd && priceDetails_().indexOf(f) !== -1 ? spec.moneyEnd : (spec || {}).end || ''; };
const partSees_ = (part, end) => { const sv = (SHARED_SETTINGS.serves || {})[part || 'guest'];
  return !end || !sv || sv.indexOf(end) !== -1; };
const partyTo_ = (data, ids) => { const mine = [].concat(ids || []).filter(Boolean); return !!mine.length && Object.keys(data || {}).some(f =>
  String((data || {})[f] ?? '').split(',').some(x => mine.indexOf(x.trim()) !== -1)); };
/* THE AGE OF MAJORITY WHERE A PERSON IS (settings.json majority, by their country; none: schoolYear.country). because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const adultAge_ = c => { const M = SHARED_SETTINGS.majority || {}, a = (M.age || {})[String(c || SHARED_SETTINGS.schoolYear.country || 'GB').toUpperCase()]; return a == null ? (M.age || {})[SHARED_SETTINGS.schoolYear.country] : a; };
/* THE LOCALE EVERYTHING ON SCREEN IS WRITTEN IN (owner, 3 Dec: one format, from the person's language): their language (lang_), in their
   country when the language names none (en → en-GB); Intl (CLDR) writes each date, time, number and amount from it. because: persons+world:cldr */
/* THE PHONE'S REGION FORMAT (owner, 25 Dec: dates and times follow the phone's region): the region of the phone's language setting (navigator.language, as the phone's Settings give it), else the school year's country (a server, a check). tools/checks/phone-region.js */
const phoneRegion_ = () => (typeof navigator === 'object' && navigator && (/-([A-Za-z]{2}|\d{3})(?:-|$)/.exec(String(navigator.language || '')) || [])[1]) || '';
const locale_ = c => { const l = lang_(), r = !c && phoneRegion_(); return r ? l.split('-')[0] + '-' + r.toUpperCase() : /-/.test(l) && !c ? l : l.split('-')[0] + '-' + String(c || SHARED_SETTINGS.schoolYear.country || 'GB').toUpperCase(); };
/* THE ONE DATE AND TIME WRITER: every screen writes a date or time through this, never its own words or pattern. because: persons+world:cldr */
/* A DATE FORMATTER MADE ONCE per locale and options, not once per date said (Intl's formatters are costly to make). because: world:standards */
const FMT_WHEN_ = new Map();
const fmtWhen_ = (d, opts) => { const k = locale_() + '|' + JSON.stringify(opts || {}); let f = FMT_WHEN_.get(k); if (!f) FMT_WHEN_.set(k, f = new Intl.DateTimeFormat(locale_(), opts)); return f.format(d instanceof Date ? d : new Date(d)); };
/* MONEY ROUNDS TO ITS CURRENCY'S SMALLEST COIN (settings.json `currency`): the minor unit is Intl's, never a written 100. */
function minorUnit_(cur) {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur || SHARED_SETTINGS.currency }).resolvedOptions().maximumFractionDigits; } catch (e) { return 2; }
}
function money_(x, cur) { const k = Math.pow(10, minorUnit_(cur)); return Math.round((Number(x) || 0) * k) / k; }
function fmtMoney_(n, style, c) {
  const v = Number(n) || 0, m = (v < 0 ? '−' : '') + new Intl.NumberFormat(locale_(c), { style: 'currency', currency: SHARED_SETTINGS.currency, ...(Math.abs(v) % 1 ? {} : { minimumFractionDigits: 0, maximumFractionDigits: 0 }) }).format(Math.abs(v));
  /* PENCE ONLY WHEN NOT ZERO (owner, 4 Dec): a number of money as £40, £12.50. because: should.word */
  return m + ({ hour: '/h' }[style] || ''); /* a rate's own suffix, by its style */
}
/* THE DAYS OF THE WEEK AS THE RECORDS NAME THEM (Intl, en: keys, never on screen; fmtDay_ writes a day in the person's language): 4 Jan 1970 was a Sunday, day 3 after the epoch. because: world:standards */
const WEEKDAYS_ = Array.from({ length: 7 }, (_, i) => new Date((i + 3) * 864e5).toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' }));
const MON_FIRST_ = WEEKDAYS_.slice(1).concat(WEEKDAYS_.slice(0, 1));
/* Days of the week, short, Monday first: Mon Tue Wed Thu Fri Sat Sun (the calendar's three-letter abbreviation). because: world:standards */
const DAYS_SHORT = MON_FIRST_.map(d => d.slice(0, 3));
const fmtDay_ = v => {
  if (v instanceof Date) return isNaN(v) ? '' : fmtWhen_(v, { weekday: 'short' });
  const iso = ISO_DAY_PARTS_RE.exec(String(v ?? '').trim());
  if (iso) return fmtDay_(new Date(+iso[1], +iso[2] - 1, +iso[3]));
  const s = String(v ?? '').trim().toLowerCase();
  const pre = { m: 0, tu: 1, w: 2, th: 3, f: 4, sa: 5, su: 6 };
  const on = i => fmtWhen_(new Date(COUNTRY_.mondayYear, 0, 1 + i), { weekday: 'short' }); /* 1 Jan 2024 was a Monday; because: world:standards */
  if (s in pre) return on(pre[s]);
  const i = DAYS_SHORT.findIndex(d => s.slice(0, 3) === d.toLowerCase());
  return i === -1 ? String(v ?? '') : on(i);
};
/* ONE DAY SHAPE (owner, 4 Dec; settings.json choices.format; because: site.form): a day is its weekday, day and month, "Wed 9 Dec", the year after only when it is not
   this year's, from a Date, ms, ISO or a day-first string. because: should.word+persons */
const fmtDmy_ = v => { /* choices:format */
  if (v instanceof Date || typeof v === 'number') {
    const d = new Date(v); if (isNaN(d)) return '';
    return fmtWhen_(d, Object.assign({ weekday: 'short', day: 'numeric', month: 'short' }, d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {})).replace(/,/g, '');
  }
  const s = String(v ?? '').trim();
  if (!s) return '';
  const d = dateOf_(s);
  return d ? fmtDmy_(d) : s;
};
function fmtDate_(v, style, b) {
  /* EACH STYLE ITS OWN FORMATTER, by name (no style branched on); any other is the date as day, month, year. */
  return ({ time: () => fmtTime_(v), day: () => fmtDay_(v), hours: () => fmtHours_(v, b) }[style] || (() => fmtDmy_(v)))();
}
/* A DATE AS `yyyy-mm-dd`, its local day: the one form a date picker speaks (site and backend). */
function isoDate_(v) {
  const p = n => ('0' + n).slice(-2), d = dateOf_(v);
  return d ? d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) : '';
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
    else if (dmy) d = at(dmy[3].length === 2 ? COUNTRY_.century + (+dmy[3]) : +dmy[3], +dmy[2], +dmy[1], dmy[4], dmy[5], dmy[6]);
    else if (loose) d = at(loose[3].length === 2 ? COUNTRY_.century + (+loose[3]) : +loose[3], +loose[2], +loose[1]);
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
/* 'YYYY-MM-DD HH:MM' of that instant (now when none) on a London wall (settings `tz`), never UTC: the day's parts 00:00, 08:00, 16:00 stay right in summer time. */
/* one formatter per zone, and one answer per minute (it was a new Intl formatter on every call: 20 µs, thousands of times a draw). */
const LOCAL_MIN_ = { tz: null, fmt: null, at: NaN, say: '' };
function localMinIso_(at) {
  const d = at == null ? new Date() : (at instanceof Date ? at : new Date(at)), z = tz_(), min = Math.floor(d.getTime() / 6e4);
  if (LOCAL_MIN_.tz !== z) { LOCAL_MIN_.tz = z; LOCAL_MIN_.at = NaN; LOCAL_MIN_.fmt = new Intl.DateTimeFormat('en-GB', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  if (min === LOCAL_MIN_.at) return LOCAL_MIN_.say;
  const p = {}; LOCAL_MIN_.fmt.formatToParts(d).forEach(x => { p[x.type] = x.value; });
  const say = p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute;
  if (isFinite(min)) { LOCAL_MIN_.at = min; LOCAL_MIN_.say = say; } return say;
}
/* ---------- ONE PERSON ROW, ONE TUTOR CARD (owner, 17 Nov): the server's `tutorOut_` and the site's `cardPatchTutor_` both read a row by this. */
/* Shared with the backend (js/shared.js). A row (sheet or form) holds `jobs` as JSON and `photos` piped, as many as given (owner, 2 Dec: no limits). */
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
  return n === Infinity ? text_('adults') : (n == null || isNaN(n)) ? '' : n; /* said by its word (tools/checks/ui-words.js) */
}
function tutorCardOf_(r) {
  let jobs = [];
  try { jobs = JSON.parse(S(r.jobs) || '[]'); } catch (err) { jobs = []; }
  const face = S(r.photo);
  const photos = S(r.photos).split('|');
  return {
    image: S(r.photo), mediaUrl: S(r.video), videoFile: S(r.video_file),
    jobs: (Array.isArray(jobs) ? jobs : []).map(o => ({ role: S((o || {}).role), where: S((o || {}).where), from: S((o || {}).from), to: S((o || {}).to) }))
      .filter(o => o.role || o.where),
    /* THE OTHER PHOTOGRAPHS, links only, without the face. */
    photos: photos.map(S).filter((v, i, all) => /^https?:\/\//i.test(v) && v !== face && all.indexOf(v) === i),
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
    subjectMult: S(r.subject_mult), levelMult: S(r.level_mult), dayMult: S(r.day_mult), timeMult: S(r.time_mult)
  };
}
