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
const MW_ = { share: 0.6, allUpTo: 3, quoteShare: 0.75, numTol: 0.01, prefix: 5, wordsPerMark: 12, wPoints: 0.5, wLength: 0.2, wLinks: 0.15, wEvidence: 0.15, linksFull: 4, evidenceFull: 3, parasFull: 3, floor: 0.08, level: 0, shortShare: 0.25, saysMax: 80, parasHalf: 0.5, topLength: 0.4, needMax: 12, spagShare: 0.7, varietyWords: 150, taskShare: 0.3, relFloor: 0.05, relFull: 0.5, minWords: 8, longWord: 8 };
/* A WRITING TASK'S MEASURES: variety (distinct words from `ttrLow` over `ttrSpan`, long words to `longFull`, sentence lengths varying to
   `sdFull`, each weighted), a quotation found in the held source worth `foundQuote`, and the writing score's parts (sum 1) */
const MW_V = { wWords: 0.4, ttrLow: 0.35, ttrSpan: 0.3, wLong: 0.3, longFull: 0.12, wSents: 0.3, sdFull: 0.45, foundQuote: 1.5, wrLength: 0.3, wrParas: 0.2, wrLinks: 0.2, wrVariety: 0.3 };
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
const MW_LEVEL = /\b(?:level|band|lvl)\s*(\d)\b[^\n\d]{0,80}?\(?\s*(\d+)\s*[-–—]\s*(\d+)/gi; /* "Level 3 (5-6)", "Level 4 — Perceptive, detailed (7–8 marks)" */
/* A LEVELS TABLE'S HEADER: "Level   Marks   Descriptors" */
const MW_TABLE = /\bLevel[ \t]+Marks\b/i;
/* A LEVELLED SCHEME THAT GIVES ONLY ITS TOTAL ("Level-marked out of 6", the boards' 6-mark science): the boards' even bands, three, two for 4 or fewer */
const mwBands_ = of => { const n = of <= 4 ? 2 : 3, o = []; for (let i = 0; i < n; i++) o.push({ n: i + 1, lo: Math.floor(i * of / n) + 1, hi: Math.floor((i + 1) * of / n) }); return o; };
/* A SCHEME'S ASSESSMENT OBJECTIVES, each its own ladder ("AO5 — content and organisation (24 marks)" then its levels): marked apart, summed */
const MW_AO = /\bAO(\d)\b[^\n(]{0,60}\(\s*(\d+)\s*marks?\s*\)/gi;
/* A BLOCK MARKED BY ACCURACY ALONE: its own words name spelling, punctuation, grammar or technical accuracy */
const MW_SPAG = /spelling|punctuation|\bspag\b|technical accuracy|grammar|vocabulary and sentence/i;
/* WHAT AN ANALYSIS SAYS OF ITS EVIDENCE: the effect it names */
const MW_EFFECT = /\b(?:suggests?|implies|conveys?|emphasi[sz]es|creates?|evokes?|highlights?|reveals?|connotes?|portrays?|presents?|makes the reader|the reader feels|shows? that|symboli[sz]es)\b/g;
const MW_ENT = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: '–', mdash: '—', minus: '-', times: '×', divide: '÷', deg: '°', pound: '£', hellip: '...' };
/* PLAIN TEXT: tags to line breaks or spaces, entities decoded, curly quotes straight */
const mwText_ = h => String(h == null ? '' : h).replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\s*(?:br|\/?p|\/li|\/?div|\/tr|\/h\d)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')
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
/* A LADDER WHOSE MARKS STAND APART FROM ITS HEADS (a board's two-column grid: "Level 4 Perceptive… 16–20 marks", "L5: Answers will… 21-25"),
   or bands with no head at all ("8–10 Answers in this band…"): each head's first range before the next head, else each line opening on a
   range, ranked; only a ladder of two or more, each level once, within the question's marks, higher levels higher marks */
function mwLadder_(text, of) {
  /* (a scheme of two objectives' ladders, "AO1 (10 marks)" and "AO2 (15 marks)", a level number again starting the next: each its own) */
  const heads = [...text.matchAll(/\b(?:level|band|lvl)\s*(\d)\b|\bL(\d)\s*:/gi)], two = [...text.matchAll(MW_AO)].length > 1, G = [[]];
  let seen = new Set();
  heads.forEach((h, i) => { const n = +(h[1] || h[2]), end = i + 1 < heads.length ? heads[i + 1].index : text.length,
    r = /(\d+)\s*[-–—]\s*(\d+)/.exec(text.slice(h.index + h[0].length, end)); if (!r || +r[2] < +r[1] || (of && +r[2] > of)) return;
    if (seen.has(n)) { if (!two) return; seen = new Set(); G.push([]); }
    seen.add(n); G[G.length - 1].push({ n, lo: +r[1], hi: +r[2], at: h.index }); });
  const rising = L => L.length > 1 && L.slice().sort((a, b) => a.n - b.n).every((l, i, a) => !i || l.lo > a[i - 1].hi);
  if (G.every(rising)) return [].concat(...G);
  /* (a "Level | Marks | Descriptors" table, each row its level's number, a name perhaps, then its marks: AQA politics' "3   7–9   • detailed
     knowledge…", AQA geography's "1 (Basic)   1–2   AO2 – …") */
  if (MW_TABLE.test(text)) { const T = [...text.matchAll(/(?:^|\n)[ \t]*([1-9])(?:[ \t]*\([A-Za-z ]+\))?[ \t]+(\d+)[ \t]*[-–—][ \t]*(\d+)[ \t]+\S/g)].map(m => ({ n: +m[1], lo: +m[2], hi: +m[3], at: m.index }))
    .filter(l => l.hi >= l.lo && (!of || l.hi <= of)); if (new Set(T.map(l => l.n)).size === T.length && rising(T)) return T; }
  const bare = [...text.matchAll(/(?:^|\n)\s*(\d+)\s*[-–—]\s*(\d+)\s*(?:marks?)?\s+(?=[A-Z])/g)].map(m => ({ lo: +m[1], hi: +m[2], at: m.index }))
    .filter(b => b.hi >= b.lo && (!of || b.hi <= of)).sort((a, b) => a.lo - b.lo);
  const L = bare.map((b, i) => Object.assign(b, { n: i + 1 }));
  return rising(L) ? L : [];
}
/* THE SCHEME READ: { points: [{ says, weight, alts }], levels: [{ n, lo, hi }], of } or null where it gives nothing to check */
function mwScheme_(scheme, of) {
  const text = mwText_(scheme), levels = []; let m;
  MW_LEVEL.lastIndex = 0;
  while ((m = MW_LEVEL.exec(text))) if (+m[3] >= +m[2]) levels.push({ n: +m[1], lo: +m[2], hi: +m[3], at: m.index });
  { const far = mwLadder_(text, of); if (far.length > levels.length) levels.splice(0, levels.length, ...far); } /* the fuller ladder */
  const tot = /level-marked out of (\d+)/i.exec(text); if (!levels.length && tot) mwBands_(+tot[1]).forEach(l => levels.push(Object.assign(l, { at: 0 })));
  /* ITS OBJECTIVES: each heading and the levels after it, up to the next; one ladder or none is the scheme's own */
  const aos = [...text.matchAll(MW_AO)].map(a => ({ ao: +a[1], marks: +a[2], at: a.index, says: a[0] })), blocks = aos.length > 1 ? aos.map((a, i) => {
    const end = i + 1 < aos.length ? aos[i + 1].at : Infinity, L = levels.filter(l => l.at > a.at && l.at < end).sort((p, q) => p.lo - q.lo);
    return { ao: a.ao, of: a.marks, levels: L, spag: MW_SPAG.test(text.slice(a.at, Math.min(end, text.length)).split(/\n/).slice(0, 2 + L.length).join(' ')) }; }).filter(b => b.levels.length) : [];
  levels.sort((a, b) => a.lo - b.lo);
  const lines = text.split(/\n|;|(?<=[a-z0-9)])\.\s+(?=[A-Z•])|•/).map(l => l.replace(/^\s*(?:[-*–·▪o]\s+|\(?[a-z0-9]{1,2}[.)]\s+)/i, '').trim()).filter(Boolean);
  const points = [];
  lines.forEach(l => {
    if (/^(?:level|band|lvl)\s*\d/i.test(l) || /^AO\d\b/.test(l) || /\b(?:stays? in|needs?|caps? at|limited to) level\b|\blevel[-\s]marked\b|\bearns nothing\b/i.test(l) || /^(?:do not|don't|reject|ignore|no marks?|not\b)/i.test(l) || /\bmarks?\s*$/i.test(l) && mwTerms_(l).length < 2) return;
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
  const lv = blocks.length > 1 ? blocks.reduce((L, b) => b.levels.length > L.length ? b.levels : L, []) : levels;
  return { points: uniq, levels: lv, blocks: blocks.length > 1 ? blocks : null, of: Math.max(1, Number(of) || (blocks.length > 1 ? blocks.reduce((n, b) => n + b.of, 0) : levels.length ? levels[levels.length - 1].hi : uniq.reduce((s, p) => s + p.weight, 0))) };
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
/* QUOTATIONS FROM THE EXTRACT (owner.json: use of quotation and evidence from the extract): words between quotation marks count where
   the extract is not held; where it is, a quotation counts when most of its word pairs stand in the extract (case, punctuation, line
   breaks, hyphen breaks and ellipses aside: a near match counts), and a run of words the extract holds counts unquoted. A word pair is the
   least sequence; a quotation's share is the scheme's own quoteShare; an unquoted run is the extract's own quotation length (the median of
   the quotations the answer marks, else two pairs). */
const mwFlat_ = t => mwWords_(mwText_(t).replace(/(\w)\s*-\s*(\w)/g, '$1 $2').replace(/\.{3}|…/g, ' ')); /* mouse-like, mouse-⏎like and mouse...like alike */
const mwPairs_ = w => w.slice(1).map((x, i) => w[i] + ' ' + x);
function mwQuoted_(raw, source) {
  const marked = (String(mwText_(raw)).match(/"[^"]{3,}"|'[^']{6,}'/g) || []).map(mwFlat_).filter(w => w.length);
  if (!source) return marked.length;
  const sw = mwFlat_(source), sp = new Set(mwPairs_(sw)), ss = new Set(sw);
  const found = marked.filter(w => w.length === 1 ? ss.has(w[0]) : mwPairs_(w).filter(p => sp.has(p)).length >= Math.ceil((w.length - 1) * MW_.quoteShare)).length;
  const lens = marked.map(w => w.length).sort((a, b) => a - b), run = Math.max(3, lens.length ? lens[lens.length >> 1] : 3);
  const aw = mwFlat_(String(raw).replace(/"[^"]*"|'[^']{6,}'/g, ' | ')); let loose = 0, i = 0;
  while (i + run <= aw.length) { if (mwPairs_(aw.slice(i, i + run)).every(p => sp.has(p)) && aw.slice(i, i + run).some(x => !MW_STOP.has(x))) { loose++; i += run; while (i < aw.length && sp.has(aw[i - 1] + ' ' + aw[i])) i++; } /* one run, however long */ else i++; }
  return found + loose;
}
/* WHAT CAN BE MEASURED OF A LONG ANSWER, each 0..1: its length against the marks; its links (because, however…) and the effects it names
   (suggests, conveys…), for an analysis; its evidence: quotations (where the source is held, only those found in it), numbers, named
   examples; its paragraphs; its accuracy: sentences begun with a capital and ended with a stop, "i" written I, no letter three times running. */
function mwFeatures_(A, raw, of, source) {
  const links = (A.low.match(MW_LINKS) || []).length + (A.low.match(MW_EFFECT) || []).length, src = source ? ' ' + mwWords_(mwText_(source)).join(' ') + ' ' : '';
  const qs = mwQuoted_(raw, source);
  const named = (String(mwText_(raw)).match(/(?<![.!?]\s|^)\b[A-Z][a-z]{2,}/g) || []).length, paras = String(raw).split(/\n+/).filter(p => mwWords_(p).length >= 8).length;
  const sents = String(mwText_(raw)).split(/(?<=[.!?])\s+/).map(t => t.trim()).filter(t => mwWords_(t).length >= 3);
  const tidy = sents.length ? sents.filter(t => /^["'(]?[A-Z0-9]/.test(t) && /[.!?]["')]?$/.test(t)).length / sents.length : 0;
  const slips = (String(raw).match(/(?:^|\s)i(?=[\s',.])/g) || []).length + (String(raw).match(/([a-z])\1\1/gi) || []).length;
  const lens = sents.map(t => mwWords_(t).length), mean = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length), sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, lens.length));
  const content = A.words.filter(w => !MW_STOP.has(w)), ttr = content.length ? new Set(content).size / content.length : 0, long = content.length ? content.filter(w => w.length >= 8).length / content.length : 0;
  const enough = Math.min(1, A.words.length / MW_.varietyWords);
  return { length: Math.min(1, A.words.length / (MW_.wordsPerMark * Math.max(1, of))),
    variety: enough * (MW_V.wWords * Math.max(0, Math.min(1, (ttr - MW_V.ttrLow) / MW_V.ttrSpan)) + MW_V.wLong * Math.min(1, long / MW_V.longFull) + MW_V.wSents * Math.min(1, mean ? sd / mean / MW_V.sdFull : 0)), links: Math.min(1, links / MW_.linksFull),
    evidence: Math.min(1, (qs * (src ? MW_V.foundQuote : 1) + A.nums.length + Math.min(named, 3)) / MW_.evidenceFull), paras: Math.min(1, paras / MW_.parasFull),
    accuracy: Math.max(0, tidy - slips / Math.max(4, sents.length)) * Math.min(1, A.words.length / (MW_.wordsPerMark * 2)) };
}
/* ONE LADDER PLACED: the measured score to a level, then within it; never above what the measures reach: a level above the share of points
   met reaches (no grace) or the top level on a short answer is not given. */
function mwPlace_(L, score, share, F, of) { /* called only for a relevant attempt: the lowest level's lowest mark at least */
  if (!L.length) return { marks: 0, level: 0 };
  if (score < MW_.floor) return { marks: Math.min(of, L[0].lo), level: L[0].n };
  /* THE SCHEME'S OWN BAND EDGES are the cuts: a level is reached at the share of the marks below it (Level 3 of 5–6 out of 8 at 4/8), so a
     scheme with uneven bands cuts unevenly; the measures (score) and the points met (share) must each reach it */
  const top = L[L.length - 1].hi || of, cut = l => (l.lo - 1) / top, lvl = v => { let k = 0; L.forEach((l, i) => { if (v >= cut(l) - 1e-9) k = i; }); return k; };
  let at = lvl(score); const reach = lvl(share); if (at > reach) at = reach;
  if (at === L.length - 1 && L.length > 1 && F.length < MW_.topLength) at--;
  const band = L[at], span = (band.hi - band.lo + 1) / top, into = at < lvl(score) ? 1 : (score - cut(band)) / span;
  return { marks: Math.min(of, band.lo + Math.floor((band.hi - band.lo + 1) * Math.max(0, Math.min(1 - 1e-9, into)))), level: band.n };
}
/* THE ENTRY: { marks, of, level, met, missed } (a blank answer 0), or null where the scheme gives nothing to check. `lex` optional; `source`
   the extract a quotation must come from, where held; `task` the question's own words, for a writing task's relevance. */
function markWordsMark_(scheme, answer, of, lex, source, task, extra, model) {
  const S = mwScheme_(scheme, of); if (!S) return null;
  const A = mwSays_(answer, lex), met = [], missed = [];
  if (!A.words.length && !A.nums.length) return { marks: 0, of: S.of, level: 0, met, missed: S.points.map(p => p.says) };
  /* WHAT THE ANSWER SAYS OF ITS OWN (owner, 1 Jan: never gamed): the question's own words copied back meet no point and show no relevance,
     so a point or the scheme's terms are met only by words the question did not give */
  const Q = task ? new Set(mwWords_(mwText_(task)).map(mwStem_)) : null, AC = Q ? mwSays_(A.words.filter(w => !Q.has(mwStem_(w))).join(' '), lex) : A;
  let got = 0;
  S.points.forEach(p => { if (p.alts.some(a => mwMeets_(a, AC))) { got += p.weight; met.push(p.says); } else missed.push(p.says); });
  /* EXTRAS (mark words, the scheme's points, an essay rule's indicative points): each met adds credit up to the bar, never raises it */
  const E = extra ? mwScheme_(extra, S.of) : null, bar = S.levels.length ? Math.max(1, Math.min(S.points.length, Math.ceil(Math.min(S.of, MW_.needMax) / 2))) : S.of;
  if (E) E.points.forEach(p => { if (got < bar && p.alts.some(a => mwMeets_(a, AC))) { got = Math.min(bar, got + p.weight); met.push(p.says); } });
  if (!S.levels.length) return { marks: Math.min(S.of, got), of: S.of, level: 0, met, missed };
  /* LEVELS: the share of points met (as many as the top level's marks need, at most every point), then the measured form */
  const need = bar, share = Math.min(1, got / need), F = mwFeatures_(A, answer, S.of, source);
  /* RELEVANCE: the scheme's terms said (an attempt meeting no whole point still earns the lowest level only if it says some); a writing task
     (a scheme with no content points of its own) by the task's own terms said, and its form: length, paragraphs, links, variety */
  const said = (ts, X) => { const u = [...new Set(ts)]; return u.length ? u.filter(t => mwHasTerm_(X || A, t)).length / u.length : 0; };
  const rel = said([].concat(...S.points.map(p => [].concat(...p.alts.map(a => a.terms)))), AC), thin = S.points.length <= 2, taskRel = Math.min(1, said(mwTerms_(mwText_(task || ''))) / MW_.taskShare);
  if (!got && (rel < MW_.relFloor || A.words.length < MW_.minWords) && !(thin && taskRel > 0 && A.words.length >= MW_.minWords)) return { marks: 0, of: S.of, level: 0, met, missed };
  const form = MW_.wLength * F.length + MW_.wLinks * Math.max(F.links, F.paras * MW_.parasHalf) + MW_.wEvidence * F.evidence;
  const write = MW_V.wrLength * F.length + MW_V.wrParas * F.paras + MW_V.wrLinks * F.links + MW_V.wrVariety * F.variety, shareW = thin && task ? taskRel : share;
  const score0 = MW_.wPoints * Math.max(share, Math.min(1, rel / MW_.relFull)) + form;
  if (S.blocks) { /* each objective its own ladder: accuracy blocks by accuracy and length, the rest by the score; summed, within the question's marks */
    let marks = 0, level = 0;
    S.blocks.forEach(b => { const F2 = Object.assign({}, F, { length: Math.min(1, A.words.length / (MW_.wordsPerMark * Math.max(1, S.of))) }),
      P = mwPlace_(b.levels, b.spag ? (F.accuracy * MW_.spagShare + F.variety * (1 - MW_.spagShare)) * Math.min(1, F2.length * 2) : thin ? write * (0.5 + 0.5 * shareW) : score0, b.spag ? 1 : shareW, F2, b.of); marks += P.marks; level = Math.max(level, P.level); });
    return { marks: Math.min(S.of, marks), of: S.of, level, met, missed };
  }
  const P = mwPlace_(S.levels, thin && task ? write * (0.5 + 0.5 * shareW) : score0, Math.max(shareW, Math.min(1, rel / MW_.relFull)), F, S.of);
  /* THE BOARD'S OWN EXEMPLARS PLACE THE LEVEL (owner, 1 Jan: essays marked from the boards' own words, never students'): where the scheme is
     of the kind the model was fit on (its `applies`, AQA's indicative-standard grids), the level is the nearest of the model's levels by
     the answer's rates (mwRates_, no length: an answer longer than an exemplar is not raised for it); the mark, the measured one kept in
     that level's band. The model: settings.json essayModel, fit by tools/mark-exemplars.js --write, tested a paper held out at a time. */
  const M = model && model.centroids && new RegExp(model.applies, 'i').test(mwText_(scheme)) ? model : null;
  if (M) { const x = mwRates_(answer).map((v, k) => (v - M.mu[k]) / (M.sd[k] || 1)); let n = 0, best = Infinity;
    Object.keys(M.centroids).forEach(l => { if (!S.levels.some(b => b.n === +l)) return; const d = M.centroids[l].reduce((a, c, k) => a + (c - x[k]) * (c - x[k]), 0); if (d < best) { best = d; n = +l; } });
    /* (the content bounds it: never above the level the points met and the scheme's terms said reach, so rates alone, long words, an
       answer on another text, are never enough) */
    const cap = mwReach_(S.levels, Math.max(shareW, Math.min(1, rel / MW_.relFull))); if (n > cap) n = cap;
    const band = S.levels.find(b => b.n === n); if (band) return { marks: Math.max(band.lo, Math.min(band.hi, P.marks)), of: S.of, level: n, met, missed }; }
  return { marks: P.marks, of: S.of, level: P.level, met, missed };
}
/* THE HIGHEST LEVEL A CONTENT SHARE REACHES, by the scheme's own band edges (as mwPlace_ cuts), the lowest at least */
function mwReach_(L, share) { const S = L.slice().sort((a, b) => a.lo - b.lo), top = S[S.length - 1].hi || 1; let n = S[0].n; S.forEach(l => { if (share >= (l.lo - 1) / top - 1e-9) n = l.n; }); return n; }
/* AN ANSWER'S RATES, per word: its quotations, the effects it names, its links, and its share of long words */
function mwRates_(answer) { const t = mwText_(answer), w = Math.max(1, mwWords_(t).length), ws = t.toLowerCase().match(/[a-z]+/g) || [];
  return [(t.match(/"[^"]{2,}"|'[^']{2,}'/g) || []).length / w, (t.toLowerCase().match(MW_EFFECT) || []).length / w, (t.toLowerCase().match(MW_LINKS) || []).length / w, ws.filter(x => x.length >= MW_.longWord).length / Math.max(1, ws.length)]; }
if (typeof module !== 'undefined') module.exports = { markWordsMark_, mwScheme_, mwStem_, mwFeatures_, mwRates_, MW_, MW_TABLE };
