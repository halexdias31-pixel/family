/* @family. — js/find-parts-numerals.js A PART'S NAME, THE PAPER'S ID AND THE ORDER OF A QUESTION'S PARTS: a piece of find-parts.js (found by the glob; backend/files.json takes js/find-parts*.js). because: should.auto (the glob finds each piece, not a person) */
/* ---------- WHAT A PART IS CALLED § */
/* WHOLE NUMERAL FIRST, so "iv" is four and not letter i followed by v. Trying letter-then-numeral
   first would match that greedily and be wrong on exactly the parts nobody checks. */
const ROMAN_ONLY = /^(i{1,3}|iv|vi{0,3}|ix|xi{0,3})$/i;
const LETTER_ROMAN = /^([a-z])(i{1,3}|iv|vi{0,3}|ix|xi{0,3})$/i;

function qPartBits_(part) {
  const s = String(part == null ? '' : part).trim();
  if (!s) return null;
  if (ROMAN_ONLY.test(s)) return { letter: '', roman: s };
  const m = s.match(LETTER_ROMAN);
  return m ? { letter: m[1], roman: m[2] } : null;
}

/* The name on a card: Q1.1 · Q5b · Q5a(i) · Q1.3(i) § */
const NUM_ROMAN = /^(\d+)(i{1,3}|iv|vi{0,3}|ix|xi{0,3})$/i;
function qPartName_(part) {
  const s = String(part == null ? '' : part).trim();
  if (!s) return '';
  if (/^\d+$/.test(s)) return '.' + s;
  const n = NUM_ROMAN.exec(s);
  if (n) return '.' + n[1] + '(' + n[2].toLowerCase() + ')';
  const b = qPartBits_(s);
  return b ? b.letter + '(' + b.roman + ')' : s;
}

/* ---------- ONE READER FOR THE PAPER'S ID § */
function paperIdOf_(r) {
  return (r && (r.paperId || r.paper_id || r.paper)) || '';
}

/* ---------- THE ORDER OF A QUESTION'S PARTS, DECIDED FOR THE WHOLE QUESTION AT ONCE § */
const romanVal_ = s => {
  const v = { i: 1, v: 5, x: 10 };
  let n = 0;
  for (let k = 0; k < s.length; k++) {
    const a = v[s[k]] || 0, b = v[s[k + 1]] || 0;
    n += a < b ? -a : a;
  }
  return n;
};
const partBare_ = p => String(p == null ? '' : p).trim().toLowerCase().replace(/[()\s]/g, '');
function partKeyOf_(part, numerals) {
  const s = partBare_(part);
  if (!s) return '';
  if (/^\d+$/.test(s)) return padNums_(s);
  if (numerals && ROMAN_ONLY.test(s)) return padNums_(String(romanVal_(s)));
  /* `3ix` after `3v`, by value — as letters "ix" sorts first. */
  const n = NUM_ROMAN.exec(s);
  if (n) return padNums_(n[1]) + padNums_(String(romanVal_(n[2].toLowerCase())));
  const m = /^([a-z])(i{1,3}|iv|vi{0,3}|ix|xi{0,3})?$/.exec(s);
  if (m) return m[1] + (m[2] ? padNums_(String(romanVal_(m[2]))) : '');
  return padNums_(s);
}
/* THE DECISION ITSELF, ONE PER QUESTION AND KEYED BY THE ROW: § */
function partNumerals_(rows) {
  const by = {};
  (rows || []).forEach(r => {
    if (!r || isPreamble_(r) || isDocument_(r)) return;
    const k = paperIdOf_(r) + '|' + (r.q == null ? '' : r.q);
    (by[k] = by[k] || []).push(r);
  });
  const out = new Map();
  Object.keys(by).forEach(k => {
    const list = by[k];
    const numerals = list.every(r => { const s = partBare_(r.part); return !s || ROMAN_ONLY.test(s); });
    list.forEach(r => out.set(r, numerals));
  });
  return out;
}
function partKeys_(rows) {
  const numerals = partNumerals_(rows);
  const out = new Map();
  numerals.forEach((n, r) => out.set(r, partKeyOf_(r.part, n)));
  return out;
}

/* ---------- A PART, TAKEN APART FOR ITS TAGS: `ai` IS [a] [ii] § */
/* AN ITEM'S SPLIT: the one `questionItems` worked out with its question's numeral decision, or -- for an item built anywhere else, a harness's or a kept copy's § */
const qSplitOf_ = x => (x && (x.qSplit || partSplit_(x.qPart != null ? x.qPart : x.part, true))) || { part: '', sub: '' }; /* a question thing's own `part` (isQ_ was gone, so every split threw) */
function partSplit_(part, numerals) {
  const s = partBare_(part);
  if (!s) return { part: '', sub: '' };
  if (/^\d+$/.test(s)) return { part: '.' + Number(s), sub: '' };
  if (numerals && ROMAN_ONLY.test(s)) return { part: '', sub: s };
  const n = NUM_ROMAN.exec(s);
  if (n) return { part: '.' + Number(n[1]), sub: n[2] };
  const m = /^([a-z])(i{1,3}|iv|vi{0,3}|ix|xi{0,3})?$/.exec(s);
  return m ? { part: m[1], sub: m[2] || '' } : null;
}

