/* @family. — js/shared-levels.js LEVELS, KEY STAGES AND EXAM SERIES: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once (the glob finds each piece, not a person) */
const YEAR_RE = /\b(19|20)\d{2}\b/; /* a year of 1900-2099, said once */
/* ---------- from js/data-text.js ---------- */
/* ---------- WHEN SOMETHING HAPPENED § */
/* AN ISO DAY AND MINUTE'S LENGTH, from the format itself. */
const ISO_DAY_LEN = 'YYYY-MM-DD'.length, ISO_MIN_LEN = 'YYYY-MM-DDTHH:MM'.length;
/* A CLOCK TIME WRITTEN AS ONE (HH:MM), the one test of its shape. */
const HH_MM_RE = /^\d\d:\d\d$/, HH_MM_PARTS_RE = /^(\d\d):(\d\d)$/; /* a time of day, and its hours and minutes */
/* A DAY WRITTEN WHOLE AS ONE (ISO 8601 YYYY-MM-DD and nothing else), the one test of it. */
/* A YES/NO WORD as a cell holds it, a number written as text, and a range's divider ("7–11", "7 to 11"): said once, the backend and tools read them too. */
const BOOL_WORD_RE = /^(true|false)$/i, NUMBER_TEXT_RE = /^-?\d+(\.\d+)?$/, RANGE_SPLIT_RE = /\s*[–—/]\s*|\s+-\s+|\s+to\s+/i;
const ISO_DAY_RE = /^\d{4}-\d\d-\d\d$/, ISO_DAY_PARTS_RE = /^(\d{4})-(\d{2})-(\d{2})$/, ISO_DAY_START_RE = /^\d{4}-\d\d-\d\d/; /* a day, and its year, month and day */
/* THE MONTHS' NAMES, FROM THE CALENDAR ITSELF (Intl, en-GB): never typed. because: world:time */
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(0, i)));
/* ---------- from js/find-aloud.js ---------- */
/* THE LIBRARY'S LEVELS, ONE TABLE (R4): data/settings/settings.json `levels` — each level's key stages, tiers, other spellings and rung. */
const LEVEL_TABLE = SHARED_SETTINGS.levels.list;
/* THE SCHOOL YEARS, THE ONE BASE FACT (owner, 30 Nov): data/settings/isced.json `school.uk`; the Level ladder and its words are derived from it. */
const SCHOOL_ = SHARED_SETTINGS.school.uk;
const SCHOOL_STAGES = [...new Set(SCHOOL_.years.map(y => y.stage))];
/* THE MENU'S ORDER: the key stages as the school years run, then every level off the ladder in the levels table's order. */
/* THE EXAMS IN SCHOOL ORDER, each first at the stage it ends (SATs, GCSE, A-Level). */
const EXAM_ORDER_ = [...new Set(SCHOOL_STAGES.map(st => SCHOOL_.exams[st]).filter(Boolean))];
/* ---------- from js/find-finder.js ---------- */
/* ---------- THE SAME FIFTY WORDS, FIVE THOUSAND TIMES EACH § */
const SPELL_KEYS = new Map();
const spellKey_ = v => {
  const raw = String(v == null ? '' : v);
  let k = SPELL_KEYS.get(raw);
  if (k === undefined) {
    k = (typeof wordsEn_ === 'function' ? wordsEn_(raw) : raw).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, ''); /* "&" IS "and" (audit, 26 Dec: "Arcs & Sectors" and "Arcs and sectors" were two topics; capitals never counted): tools/checks/one-key-a-value.js */ /* ONE WORD IN ANY LANGUAGE (live, 25 Dec: an English link on a pt-BR phone): "Tarefa" and "Task" are one choice (shared-country.js wordsEn_) */
    SPELL_KEYS.set(raw, k);
  }
  return k;
};
/* ---------- from js/find-levels.js ---------- */
/* the committed library text of levels ("KS2, KS3"): its comma-cut atoms, the one reader of that text here. */
const levelAtoms_ = t => String(t == null ? '' : t).split(',');
function levelsIn_(cell) {
  const key = v => String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9+]/g, '');
  const find = v => LEVEL_TABLE.find(l => key(l.level) === key(v) || l.says.some(s => key(s) === key(v)));
  const out = [];
  const add = v => { if (v && out.indexOf(v) === -1) out.push(v); };
  /* TWO KNOWN LEVELS JOINED: by a dash, `to` or a slash (a list), or a bare hyphen at any point where both sides are levels. */
  const pair = t => {
    const e = t.split(RANGE_SPLIT_RE);
    if (e.length === 2 && find(e[0]) && find(e[1])) return [find(e[0]), find(e[1]), t.indexOf('/') !== -1];
    for (let i = t.indexOf('-'); i > 0; i = t.indexOf('-', i + 1)) {
      const a = find(t.slice(0, i)), b = find(t.slice(i + 1));
      if (a && b) return [a, b, false];
    }
    return null;
  };
  /* a list is its values, each one atom whatever commas it holds; only the committed library files' comma text (a string) is cut, as
     tools/lib/clean.js lists reads it. */
  (Array.isArray(cell) ? cell : levelAtoms_(cell)).forEach(atom => {
    const t = String(atom == null ? '' : atom).trim();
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
function yearOf(x) {
  const own = String((x && x.year) || '').trim();

  /* ---------- THE COLUMN HOLDS DATES, NOT YEARS § */
  const inOwn = own.match(YEAR_RE);
  if (inOwn) return inOwn[0];

  /* A short label that is not a date and not a year — "Spec", "Sample" — is somebody being
     deliberate, so it is kept. Anything long enough to be a sentence is not a year, and passing it
     through is what produced the mess above. */
  if (own && own.length <= 9 && !/\s/.test(own)) return own;

  const m = String((x && x.examWave) || '').match(YEAR_RE);
  return m ? m[0] : '';
}
/* THE NAME OF AN EXAM SERIES, FROM THE MONTH IT SAT IN. § */
function seriesOf_(m) {
  /* `MONTH_NAMES` FROM data.js — one list, one place. */
  const MONTH = MONTH_NAMES;
  const n = Number(m);
  if (!isFinite(n) || n < 1 || n > MONTH.length) return '';
  if (n >= 5 && n <= 7) return SERIES_SUMMER;
  if (n >= 10 && n <= 12) return SERIES_AUTUMN; // because: world:dfe (Ofqual's exam series: summer May-July, autumn October-December)
  return MONTH[n - 1];
}
/* THE TWO SEASON WORDS ARE CONSTANTS BECAUSE TWO OTHER PLACES HAVE TO AGREE WITH THEM, and a word spelled out in three files is the fault this whole file is § */
const SERIES_SUMMER = 'Summer';
const SERIES_AUTUMN = 'Autumn';
