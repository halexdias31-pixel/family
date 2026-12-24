/* @family. — js/mark-words.js THE WRITTEN-ANSWER MARKER (owner, 24 Dec, owner.json: every answer is marked automatically by code, never AI:
   essays, long explanations and describe questions too, from what can be measured against the mark scheme). Pure and self-contained (no
   other file's names; the server build copies it whole): a scheme's text is read into checkable points, each point its key terms (stems, and
   a lexicon's synonyms where one is given), its numbers, its required quotes; its weight a printed "(1)" / "[2]" / "1 mark", else 1. Level
   bands ("Level 3 7-9 marks") place an answer by what can be measured: the share of points met, its length against the top band, its
   connectives (because, therefore, however...), its evidence (quotes, numbers, named examples) and its paragraphs. Marks are capped at the
   question's. Not 100% accurate, accepted; the weights in MW_ are refined against real marked examples (tools/checks/mark-words.js keeps a
   calibration table, tools/mark-coverage.js measures against held examiner exemplars). because: owner */
/* THE WRITTEN MARKER'S OWN NUMBERS, ONE TABLE: `share` of a point's key terms an answer must say, all of them up to `allUpTo` terms;
   `quoteShare` of a required quote's words; a number within `numTol` (1%); a term met by a word sharing its first `prefix` letters; a level
   answer's words per mark at which length counts in full (`wordsPerMark`); the level score's parts (`wPoints`, `wLength`, `wLinks`,
   `wEvidence`, sum 1) and the counts at which each is full; a score under `floor` is no level, nor a short answer (`shortShare` of full
   length) meeting no point; a point said in `saysMax` letters. */
const MW_ = { share: 0.6, allUpTo: 3, quoteShare: 0.75, numTol: 0.01, prefix: 5, wordsPerMark: 12, wPoints: 0.5, wLength: 0.2, wLinks: 0.15, wEvidence: 0.15, linksFull: 4, evidenceFull: 3, parasFull: 3, floor: 0.08, level: 0, shortShare: 0.25, saysMax: 80, parasHalf: 0.5 };
const MW_STOP = new Set(('a an the of to in on at for with by from and or but nor as is are was were be been being it its this that these those he she they his her hers '
  + 'their theirs him them i we you me my our your there here has have had do does did done will would can could may might must should shall so because which who whom '
  + 'whose when while then than also very just not no into out up down over under about all some any more most less if what where why how such each other own same too '
  + 'only both either neither etc eg ie e.g i.e via per vs one two three four five six first second third yes ok').split(' '));
/* THE SCHEME'S OWN INSTRUCTIONS, never a term asked for */
const MW_MARKING = new Set(('award awarded accept accepted allow allowed credit credited ignore reject rejected mark marks marking max maximum answer answers '
  + 'candidate candidates student students learner learners response responses reference references refer refers point points level levels band bands valid '
  + 'appropriate relevant suitable correct incorrect correctly answer indicative content include includes including could might likely example examples e.g. '
  + 'ao1 ao2 ao3 ao4 explanation explain explains describe describes description stated state states named name names need needs required require any idea ideas '
  + 'eg similar equivalent alternative alternatives wording words owtte mentioned mention mentions statement statements given give gives identify identifies identified quotation quotations quote quotes').split(' '));
const MW_LINKS = /\b(?:because|therefore|thus|hence|so that|as a result|consequently|this means|which means|this shows|this suggests|suggests|however|whereas|although|on the other hand|in contrast|similarly|furthermore|moreover|in addition|this leads to|leads to|due to|resulting in|for example|for instance|such as|in conclusion|overall)\b/g;
const MW_LEVEL = /\b(?:level|band|lvl)\s*(\d)\b\s*[:(\-–—]?\s*\(?\s*(\d+)\s*[-–—]\s*(\d+)/gi;
const MW_ENT = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: '–', mdash: '—', minus: '-', times: '×', divide: '÷', deg: '°', pound: '£', hellip: '...' };
/* PLAIN TEXT: tags to line breaks or spaces, entities decoded, curly quotes straight */
const mwText_ = h => String(h == null ? '' : h).replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\s*(?:br|\/p|\/li|\/div|\/tr|\/h\d)[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')
  .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&([a-z]+);/gi, (m, n) => MW_ENT[n.toLowerCase()] != null ? MW_ENT[n.toLowerCase()] : ' ')
  .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/−/g, '-');
const mwWords_ = s => String(s).toLowerCase().replace(/'s\b/g, '').match(/[a-z][a-z'-]*[a-z]|[a-z]/g) || [];
/* A WORD'S STEM: its common English endings dropped, so "evaporates", "evaporating", "evaporation" meet */
const mwStem_ = w => { let s = String(w).toLowerCase().replace(/[^a-z]/g, '');
  if (s.length <= 3) return s;
  s = s.replace(/(?:ational|ations?|isations?|izations?|ments?|nesses|ness|ingly|ings?|ively|ive|ions?|ies|ied|ers?|edly|ed|ly|es|s|al|ic|ity)$/, m => s.length - m.length >= 4 ? '' : m);
  return s.replace(/(.)\1$/, '$1').replace(/e$/, ''); };
const mwNums_ = s => (String(s).replace(/(\d),(?=\d{3}\b)/g, '$1').match(/-?\d*\.?\d+/g) || []).map(Number);
/* A REQUIRED QUOTE: words the scheme prints between quotation marks, two words or more */
const mwQuotes_ = s => [...String(s).matchAll(/"([^"]{3,160})"|(?:^|[\s(])'([^']{3,160})'(?=[\s.,;:)!?]|$)/g)].map(m => m[1] || m[2]).filter(q => mwWords_(q).length >= 2);
const mwTerms_ = s => [...new Set(mwWords_(String(s).replace(/"[^"]*"/g, ' ')).filter(w => w.length > 1 && !MW_STOP.has(w) && !MW_MARKING.has(w)).map(mwStem_).filter(t => t.length > 1))];
/* ONE POINT'S ALTERNATIVES: "a / b", "a or b" between short sides */
function mwAlts_(t) {
  const raw = t.split(/\s*\/\s*/), parts = raw.length < 2 ? raw : raw.slice(1).every(p => mwWords_(p).length <= 1) && mwWords_(raw[0]).length > 1
    ? [raw[0]].concat(raw.slice(1).map(p => raw[0].replace(/[a-z'-]+\W*$/i, p))) : raw; /* "falls as rain / snow": the last word's choices */
  const alts = parts.length > 1 ? parts : (() => { const o = t.split(/\s+or\s+/i); return o.length > 1 && o.every(p => mwWords_(p).length <= 6) ? o : [t]; })();
  return alts.map(a => ({ terms: mwTerms_(a), nums: mwNums_(a.replace(/\(\s*\d+\s*(?:marks?)?\s*\)|\[\s*\d+\s*\]/gi, '')), quotes: mwQuotes_(a) })).filter(a => a.terms.length || a.nums.length || a.quotes.length);
}
/* THE SCHEME READ: { points: [{ says, weight, alts }], levels: [{ n, lo, hi }], of } or null where it gives nothing to check */
function mwScheme_(scheme, of) {
  const text = mwText_(scheme), levels = []; let m;
  MW_LEVEL.lastIndex = 0;
  while ((m = MW_LEVEL.exec(text))) if (+m[3] >= +m[2]) levels.push({ n: +m[1], lo: +m[2], hi: +m[3] });
  levels.sort((a, b) => a.lo - b.lo);
  const lines = text.split(/\n|;|(?<=[a-z0-9)])\.\s+(?=[A-Z•])|•/).map(l => l.replace(/^\s*(?:[-*–·▪o]\s+|\(?[a-z0-9]{1,2}[.)]\s+)/i, '').trim()).filter(Boolean);
  const points = [];
  lines.forEach(l => {
    if (/^(?:level|band|lvl)\s*\d/i.test(l) || /^(?:do not|don't|reject|ignore|no marks?|not\b)/i.test(l) || /\bmarks?\s*$/i.test(l) && mwTerms_(l).length < 2) return;
    const acc = /^(?:accept|allow|credit|also accept)\s+(.*)$/i.exec(l);
    const w = /\((\d)\)\s*$|\[(\d)\]\s*$|\b(\d)\s*marks?\b/i.exec(l), weight = w ? +(w[1] || w[2] || w[3]) : 1;
    const body = (acc ? acc[1] : l).replace(/\((\d)\)\s*$|\[(\d)\]\s*$|\(?\b\d\s*marks?\)?/gi, ' ').replace(/^.*?\b(?:such as|e\.g\.?|for example)\s*:?/i, s => /^(?:such as|e\.g|for example)/i.test(s.trim()) ? '' : s);
    const alts = mwAlts_(body); if (!alts.length) return;
    if (acc && points.length) points[points.length - 1].alts.push(...alts); /* "accept X": another way to meet the point before */
    else points.push({ says: l.slice(0, MW_.saysMax), weight, alts });
  });
  /* the same point twice is one */
  const seen = new Set(), uniq = points.filter(p => { const k = p.alts.map(a => a.terms.join(' ') + a.nums.join(' ')).join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  if (!uniq.length) return null;
  return { points: uniq, levels, of: Math.max(1, Number(of) || (levels.length ? levels[levels.length - 1].hi : uniq.reduce((s, p) => s + p.weight, 0))) };
}
/* WHAT THE ANSWER SAYS: its stems, its words' synonyms' stems (`lex`: word -> [synonym…], an open lexicon such as WordNet), its numbers */
function mwSays_(answer, lex) {
  const text = mwText_(answer), words = mwWords_(text), stems = new Set(words.map(mwStem_));
  if (lex) words.forEach(w => { const s = typeof lex === 'function' ? lex(w) : lex.get ? lex.get(w) : lex[w]; (s || []).forEach(y => mwWords_(y).forEach(v => stems.add(mwStem_(v)))); });
  return { text, words, stems, nums: mwNums_(text), low: ' ' + words.join(' ') + ' ' };
}
const mwHasTerm_ = (A, t) => A.stems.has(t) || (t.length >= MW_.prefix && [...A.stems].some(s => s.length >= MW_.prefix && (s.startsWith(t.slice(0, MW_.prefix)) && Math.abs(s.length - t.length) <= 3)));
function mwMeets_(alt, A) {
  if (!alt.nums.every(n => A.nums.some(v => Math.abs(v - n) <= Math.abs(n) * MW_.numTol + 1e-9))) return false;
  if (!alt.quotes.every(q => { const w = mwWords_(q); return w.filter(x => A.low.indexOf(' ' + x + ' ') !== -1).length >= Math.ceil(w.length * MW_.quoteShare); })) return false;
  const n = alt.terms.length; if (!n || alt.quotes.length) return alt.nums.length + alt.quotes.length > 0 || !n; /* a quote given is the point */
  const got = alt.terms.filter(t => mwHasTerm_(A, t)).length;
  return got >= (n <= MW_.allUpTo ? n : Math.ceil(n * MW_.share));
}
/* WHAT CAN BE MEASURED OF A LONG ANSWER, each 0..1 */
function mwFeatures_(A, raw, of) {
  const links = (A.low.match(MW_LINKS) || []).length, quotes = (String(raw).match(/"[^"]{3,}"|'[^']{6,}'/g) || []).length;
  const named = (String(mwText_(raw)).match(/(?<![.!?]\s|^)\b[A-Z][a-z]{2,}/g) || []).length, paras = String(raw).split(/\n+/).filter(p => mwWords_(p).length >= 8).length;
  return { length: Math.min(1, A.words.length / (MW_.wordsPerMark * Math.max(1, of))), links: Math.min(1, links / MW_.linksFull),
    evidence: Math.min(1, (quotes + A.nums.length + Math.min(named, 3)) / MW_.evidenceFull), paras: Math.min(1, paras / MW_.parasFull) };
}
/* THE ENTRY: { marks, of, level, met, missed } (a blank answer 0), or null where the scheme gives nothing to check. `lex` optional. */
function markWordsMark_(scheme, answer, of, lex) {
  const S = mwScheme_(scheme, of); if (!S) return null;
  const A = mwSays_(answer, lex), met = [], missed = [];
  if (!A.words.length && !A.nums.length) return { marks: 0, of: S.of, level: 0, met, missed: S.points.map(p => p.says) };
  let got = 0;
  S.points.forEach(p => { if (p.alts.some(a => mwMeets_(a, A))) { got += p.weight; met.push(p.says); } else missed.push(p.says); });
  if (!S.levels.length) return { marks: Math.min(S.of, got), of: S.of, level: 0, met, missed };
  /* LEVELS: the share of points met (as many as the top level's marks need, at most every point), then the measured form */
  const need = Math.max(1, Math.min(S.points.length, Math.ceil(S.of / 2))), F = mwFeatures_(A, answer, S.of);
  const score = MW_.wPoints * Math.min(1, got / need) + MW_.wLength * F.length + MW_.wLinks * Math.max(F.links, F.paras * MW_.parasHalf) + MW_.wEvidence * F.evidence;
  if (score < MW_.floor || !got && F.length < MW_.shortShare) return { marks: 0, of: S.of, level: 0, met, missed };
  const L = S.levels, at = Math.min(L.length - 1, Math.floor(score * L.length - 1e-9)), band = L[at], into = score * L.length - at;
  const marks = Math.min(S.of, band.lo + Math.round((band.hi - band.lo) * Math.max(0, Math.min(1, into))));
  return { marks, of: S.of, level: band.n, met, missed };
}
if (typeof module !== 'undefined') module.exports = { markWordsMark_, mwScheme_, mwStem_, MW_ };
