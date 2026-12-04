/* @family. — js/mark-levels.js THE CRITERIA MARKER (owner, 2 Dec: the site never uses AI; all marking is mechanical code, long essays too).
   A typed answer is marked against its own mark scheme's text as tools/gen/paper-pdfs.js stored it (the question's `answer`): the scheme's
   level bands ("Level 3 7-9 marks"), its indicative points (the bullets after "indicative content" / "may include"), each point's own because: keeper
   alternatives ("/", " or "), and what its level descriptors ask of form (quotation, paragraphs, development). No per-question code: a because: keeper (the site checks only by marks a person can read)
   scheme gives these or the question stays "Can't be marked yet". Accuracy is refined later; every decision here is the scheme's. because: keeper (the site checks only by marks a person can read) */
const markLines_ = h => String(h == null ? '' : h).replace(/<\s*li[^>]*>/gi, '\n• ').replace(/<\s*(br|\/p|\/li|\/div|\/tr)[^>]*>/gi, '\n')
  .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'"); /* because: keeper (the site checks only by marks a person can read) */
/* A WORD'S STEM: its common English endings dropped, so "persuades", "persuading", "persuasive" meet. because: keeper (the site checks only by marks a person can read) */
const markStem_ = w => String(w).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ations?|ments?|nesses|ness|ingly|ings?|ively|ive|ions?|ies|ied|ers?|edly|ed|ly|es|s)$/, '')
  .replace(/(.)\1$/, '$1');
const markWords_ = s => (String(s).toLowerCase().match(/[a-z0-9][a-z0-9'-]*[a-z0-9]|[a-z0-9]/g) || []);
/* A BULLET LINE of the scheme: •, -, *, –, ·, ▪ or o at its start. because: keeper (the site checks only by marks a person can read) */
const MARK_BULLET = /^\s*(?:[•\-*–·▪]|o\s)\s*/;
/* THE SCHEME'S LEVEL HEADINGS: "Level 4", "Band 3", "L2", then a mark range. because: keeper (the site checks only by marks a person can read) */
const MARK_LEVEL = /\b(?:level|band|lvl|l)\s*(\d)\b[^\n\d]{0,24}?(\d+)\s*[-–—]\s*(\d+)/gi;
const MARK_POINTS = /indicative content|(?:may|could|might|should|can) (?:include|refer to|be credited)|(?:any|one|two|three|four) of(?: the following)?|for (?:each|any) of/i;
/* WHAT A DESCRIPTOR ASKS OF FORM: its own words name it. because: keeper (the site checks only by marks a person can read) */
const MARK_ASK = { quote: /quot|textual (?:detail|reference|evidence)|references? to the text|evidence from the text/i,
  paras: /paragraph|organis|organiz|structur/i, long: /develop|extended|sustain|detailed|thorough|full/i };

/* A SCHEME READ: { levels: [{ lo, hi, says }], points: [[[stem…]…]…], said: [text…], of } or null when it gives nothing to mark by. because: keeper (the site checks only by marks a person can read) */
function markScheme_(answerHtml, marks) {
  const text = markLines_(answerHtml), heads = [];
  let m; MARK_LEVEL.lastIndex = 0;
  while ((m = MARK_LEVEL.exec(text))) { const lo = +m[2], hi = +m[3]; if (hi >= lo) heads.push({ n: +m[1], lo, hi, at: m.index, end: MARK_LEVEL.lastIndex }); } /* because: keeper (the site checks only by marks a person can read) */
  const pm = MARK_POINTS.exec(text), pAt = pm ? pm.index : -1;
  const levels = heads.map((h, i) => ({ lo: h.lo, hi: h.hi, says: text.slice(h.end, Math.min(i + 1 < heads.length ? heads[i + 1].at : text.length, pAt > h.end ? pAt : text.length)) }))
    .sort((a, b) => a.lo - b.lo); /* because: keeper */
  /* THE POINTS: the bullets after the points heading; with no levels, every bullet the scheme prints */
  const from = pAt >= 0 ? text.slice(pAt) : levels.length ? '' : text;
  const said = from.split('\n').filter(l => MARK_BULLET.test(l)).map(l => l.replace(MARK_BULLET, '').trim()).filter(l => markWords_(l).length);
  /* GENERIC WORDS are the descriptors' own and those in more than half the points: what is left in a point is what it asks for */
  const generic = new Set(markWords_(levels.map(l => l.says).join(' ')).map(markStem_)), seen = {};
  said.forEach(p => new Set(markWords_(p).map(markStem_)).forEach(s => { seen[s] = (seen[s] || 0) + 1; }));
  Object.keys(seen).forEach(s => { if (said.length > 2 && seen[s] * 2 > said.length) generic.add(s); }); /* because: keeper (the site checks only by marks a person can read) */
  const points = said.map(p => p.split(/\s*\/\s*|\s+or\s+|;\s*/i).map(alt => { const all = markWords_(alt).map(markStem_).filter(s => s.length > 2); /* because: keeper */
    const key = all.filter(s => !generic.has(s)); return key.length ? key : all; }).filter(a => a.length));
  const asks = levels.some(l => Object.keys(MARK_ASK).some(k => MARK_ASK[k].test(l.says)));
  const of = levels.length ? Math.max(...levels.map(l => l.hi)) : Number(marks) || 0;
  if (levels.length ? !points.length && !asks : points.length < 2 || !of) return null; /* because: keeper (the site checks only by marks a person can read) */
  return { levels, points, said, of };
}

/* AN ANSWER MARKED: { marks, of, level, met: [point…], missed: [point…] }. `source` is the question's own words, where a quotation must be found. because: keeper */
function markByScheme_(S, typed, source) {
  const t = String(typed || ''), have = new Set(markWords_(t).map(markStem_));
  const hit = alt => { const n = alt.filter(s => have.has(s)).length; return n * 2 >= alt.length && n > 0; }; /* because: keeper (the site checks only by marks a person can read) */
  const metAt = S.points.map(p => p.some(hit)), met = S.said.filter((p, i) => metAt[i]), missed = S.said.filter((p, i) => !metAt[i]);
  const P = met.length, words = markWords_(t).length;
  if (!words) return { marks: 0, of: S.of, level: 0, met, missed };
  if (!S.levels.length) return { marks: Math.min(S.of, P), of: S.of, level: 0, met, missed };
  /* QUOTED: words in quotation marks, two or more, found in the source where the source is held */
  const src = markWords_(source).join(' ');
  const quoted = (t.match(/["“‘'][^"“”‘’']+["”’']/g) || []).map(q => markWords_(q).join(' ')).filter(q => q.split(' ').length > 1 && (!src || src.indexOf(q) !== -1)).length > 0;
  const paras = t.split(/\n\s*\n|\n/).filter(p => markWords_(p).length).length > 1; /* because: keeper (the site checks only by marks a person can read) */
  const L = S.levels, n = L.length, room = Math.min(S.points.length, n);
  const need = k => S.points.length ? Math.ceil(k * room / n) : 0; /* level k (1…n) asks for k shares of the points. because: keeper (the site checks only by marks a person can read) */
  const form = l => (!MARK_ASK.quote.test(l.says) || quoted) && (!MARK_ASK.paras.test(l.says) || paras) && (!MARK_ASK.long.test(l.says) || words >= markWords_(l.says).length);
  let k = 0;
  for (let i = 1; i <= n; i++) if (P >= need(i) && form(L[i - 1])) k = i; else break;
  if (!k) return { marks: 0, of: S.of, level: 0, met, missed };
  const l = L[k - 1], up = k < n ? need(k + 1) : S.points.length, over = up > need(k) ? (P - need(k)) / (up - need(k)) : 1;
  return { marks: l.lo + Math.floor((l.hi - l.lo) * Math.min(1, Math.max(0, over))), of: S.of, level: k, met, missed }; /* because: keeper */
}
if (typeof module !== 'undefined') module.exports = { markScheme_, markByScheme_ };
