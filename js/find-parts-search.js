/* @family. — js/find-parts-search.js WHAT A QUESTION IS ABOUT, AS WORDS: codes, publishers, markup, preambles, the search haystack: a piece of find-parts.js (found by the glob; backend/files.json takes js/find-parts*.js). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- WHAT A QUESTION IS ABOUT, AS WORDS § */
/* THE PUBLISHER'S NAME IN BOTH SPELLINGS, because the file holds one and people type the other. § */
function companyAtoms_(v) {
  const said = String(v || '').trim();
  if (!said) return '';
  const key = spellKey_(said);
  return key && key !== said.toLowerCase() ? said + ' ' + key : said;
}

/* ---------- THE CODE PRINTED ON THE COVER, WHICH THE SEARCH BOX COULD NOT SEE § */
/* THE CODE IS A FACT ABOUT THE PAPER, so it is read off the paper's own row rather than copied onto every question under it. § */
function specIndex_() {
  const rows = libDocRows_();
  const at = {};
  rows.forEach(r => {
    if (!libIsDoc_(r)) return;
    const pid = paperIdOf_(r);
    const code = String(r.spec_code || (r.row && r.row.spec_code) || '').trim();
    if (pid && code) at[pid] = code;
  });
  return at;
}

function paperCodeAtoms_(row, at) {
  const out = [];
  const spec = String((row && row.spec_code) || (at && at[paperIdOf_(row)]) || '').trim();
  if (spec) { out.push(spec); const k = spellKey_(spec); if (k && k !== spec.toLowerCase()) out.push(k); }
  String((row && row.paper_id) || '').split(/[^A-Za-z0-9]+/).forEach(seg => {
    if (seg.length < 4 || seg.length > 8) return;
    if (!/[A-Za-z]/.test(seg) || !/\d/.test(seg)) return;
    out.push(seg);
  });
  return out.join(' ');
}

/* ---------- MARKUP INTO WORDS, IN ONE PLACE § */
function plainText_(s) {
  return String(s == null ? '' : s)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(nbsp|amp|lt|gt|minus|frasl|deg|pi|times|divide|radic|rsquo|ldquo|rdquo|mdash);/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function searchText_(r) {
  return plainText_((r && (r.html || '')) + ' ' + (r && (r.lead || '')));
}

/* `practicalText_` — THE GUIDE IS WHAT SOMEBODY IS LOOKING FOR, AND THE SEARCH COULD NOT SEE IT. § */
function practicalText_(p) {
  return plainText_([p.aim, p.outcome, p.science, p.safety, p.feasible, p.venue, p.excluded,
                     p.notes, p.mathsLink, p.specRef, p.hazard,
                     /* THE KIT IS `{name, qty}` NOW AND BOTH HALVES GO IN. § */
                     (p.equipment || []).map(e => e.name + ' ' + e.qty).join(' '),
                     (p.steps || []).join(' '),
                     (p.risks || []).join(' '), (p.variables || []).join(' '),
                     (p.log || []).join(' ')].filter(Boolean).join(' '));
}

/* `projectText_` — `practicalText_`'s move for the projects: § */
/* A COURSEWORK IS LOOKED FOR BY ITS NAMES, whether or not its row happens to say them: § */
/* ---------- THE NAMES A SUBJECT GOES BY IN A TIMETABLE § */
const PROJ_SUBJECT_SAID = { 'Design and Technology': 'DT D&T' };

function projectText_(p) {
  const said = plainText_([p.projectType === 'coursework' ? 'coursework NEA non-exam assessment' : '',
                           PROJ_SUBJECT_SAID[p.subject] || '',
                           p.board, p.specRef, p.summary, p.makes, p.safety, p.share,
                           (p.materials || []).map(e => e.name + ' ' + e.qty).join(' '),
                           (p.steps || []).join(' ')].filter(Boolean).join(' '));
  /* AND EVERY HYPHENATED WORD AGAIN WITHOUT ITS HYPHEN. § */
  const joined = (said.match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g) || []).map(w => w.replace(/-/g, ''));
  return joined.length ? said + ' ' + joined.join(' ') : said;
}

/* ---------- EVERY PAPER, DERIVED FROM ITS OWN QUESTIONS § */
/* `allTopics()`, `topicBy`, `paperText_`, `paperPages_` AND `paperMismatches()` WERE ALL HERE. § */

/* ---------- ONE ITEM PER PART § */
/* A PREAMBLE IS ONE IDEA AT THREE SCOPES, NOT THREE FEATURES. § */
/* ---------- A SCOPE HOLDS SEVERAL PREAMBLES, AND IT USED TO HOLD EXACTLY ONE § */
/* ---------- AND A FOURTH SCOPE, A LETTER: THE "(d)" OPENING § */
const stemLetter_ = p => { const s = partBare_(p && p.part); return /^[a-z]$/.test(s) ? s : ''; };
function stemIndex_(all) {
  const at = { paper: {}, section: {}, question: {}, letter: {} };
  /* because: world:dfe (papers, sections, questions and parts as exam boards number them) */
  const put = (bag, key, r) => { (bag[key] || (bag[key] = [])).push(r); };
  all.forEach(r => {
    if (!isPreamble_(r)) return;
    const pid = paperIdOf_(r);
    if (!pid) return;
    const has = r.q !== undefined && r.q !== null && r.q !== '';
    if (has && stemLetter_(r)) put(at.letter, pid + '|' + r.q + '|' + stemLetter_(r), r);
    else if (has) put(at.question, pid + '|' + r.q, r);
    else if (r.section) put(at.section, pid + '|' + r.section, r);
    else put(at.paper, pid, r);
  });
  /* Stable, because `sort` is stable in every engine this runs on and a preamble with no
     `sort_order` must not be reordered against its neighbours by the sort that exists for the
     ones that do. */
  [at.paper, at.section, at.question, at.letter].forEach(bag => {
    Object.keys(bag).forEach(k => { bag[k].sort((a, b) => (a.order || 0) - (b.order || 0)); });
  });
  return at;
}

/* OUTERMOST FIRST, because that is the order the paper prints them in and the order they have to be read in: § */
function preamble_(r, at) {
  const pid = paperIdOf_(r);
  const out = [];
  /* EACH SCOPE IS A LIST NOW — see `stemIndex_` above for what a single row cost. `|| []` rather
     than a guard, because a scope nothing wrote has no key at all and every caller below already
     handles an empty list. */
  /* A STEM WHOSE WORDS ARE STILL IN THE LEDGER COUNTS (397): `libHasField_` reads `libHas` as well as the field. */
  const add = xs => (xs || []).forEach(x => { if (x && (x.html || x.diagram || libHasField_(x, 'html') || libHasField_(x, 'diagram'))) out.push(x); });
  add(at.paper[pid]);
  if (r.section) add(at.section[pid + '|' + r.section]);
  if (r.q !== undefined && r.q !== null && r.q !== '') {
    add(at.question[pid + '|' + r.q]);
    /* THE PART'S LETTER, read the way a typed reference is (`qRefBits_`): "d(ii)" and "dii" are (d). */
    const bits = qRefBits_(partBare_(r.part));
    if (bits && bits.letter && at.letter) add(at.letter[pid + '|' + r.q + '|' + bits.letter]);
  }
  return out;
}

/* WHAT YOU HAVE TO HAVE IN FRONT OF YOU, FROM THE PAPER AND FROM THE QUESTION. § */
/* ---------- OFF THE FILE, FOR THE REASON `libDocRows_` IS WRITTEN DOWN ONCE § */
function needsIndex_(all) {
  const rows = (typeof LIBRARY_ROWS !== 'undefined' && LIBRARY_ROWS && LIBRARY_ROWS.length)
    ? LIBRARY_ROWS : (all || []);
  const at = {};
  rows.forEach(r => {
    if (!libIsDoc_(r)) return;
    const pid = paperIdOf_(r);
    if (pid) at[pid] = asList_(String(r.needs || '').split(','));
  });
  return at;
}

/* THE CELL'S CALCULATOR, IN THE WORDS A PERSON SAYS — the value itself, so the button, the chip and the tag agree (396). */
const NEED_WORDS = { 'no calculator': 'Non-calculator', 'calculator': 'Calculator allowed' };
function needsOf_(r, at) {
  const out = [];
  const add = v => { v = NEED_WORDS[String(v || '').trim().toLowerCase()] || v; if (v && out.indexOf(v) === -1) out.push(v); };
  ((at && at[paperIdOf_(r)]) || []).forEach(add);
  asList_(String((r && r.needs) || '').split(',')).forEach(add);
  /* ---------- AND THE PRINTED SHEET, WHICH IS READ RATHER THAN RE-TYPED § */
  if (r && r.needsPrint) add('Printed sheet');
  return out;
}

/* THE SEARCH HAYSTACK FOR ONE QUESTION — see the `text` getter in `questionItems`, which is the
   only caller and the reason this is a function rather than an expression in the object literal. */
function questionText_(r, lead, spec) {
  return searchText_(r) + lead.map(p => ' ' + searchText_(p)).join('')
            + ' ' + topicAtoms_(r.row ? r.row.topics : r.topics).join(' ')
            + ' ' + companyAtoms_(r.row ? r.row.company : r.company)
            /* AND THE CODE ON THE COVER — see `paperCodeAtoms_`. Off the raw file row, because
               `spec_code` and `paper_id` are both columns of it and neither is enumerated onto the
               payload object. */
            + ' ' + paperCodeAtoms_(r.row || r, spec);
}

