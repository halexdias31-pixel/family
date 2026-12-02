/* @family. — js/shared-levels.js LEVELS, KEY STAGES AND EXAM SERIES: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should (least work: time spent on work that helps nobody is taken from what should asks) */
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
  if (n >= 10 && n <= 12) return SERIES_AUTUMN; // because: world:dfe (Ofqual's exam series: summer May-July, autumn October-December)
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
