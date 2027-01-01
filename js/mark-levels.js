/* @family. — js/mark-levels.js THE CRITERIA MARKER (owner, 2 Dec: the site never uses AI; all marking is mechanical code, long essays too).
   A typed answer is marked against its own mark scheme's text as tools/gen/paper-pdfs.js stored it (the question's `answer`): the scheme's
   level bands ("Level 3 7-9 marks"), its indicative points (the bullets after "indicative content" / "may include"), each point's own because: owner
   alternatives ("/", " or "), and what its level descriptors ask of form (quotation, paragraphs, development). No per-question code: a because: owner (the site checks only by marks a person can read)
   scheme gives these or the question stays "Can't be marked yet". Accuracy is refined later; every decision here is the scheme's. because: owner (the site checks only by marks a person can read) */
/* THE LEVELS MARKER'S OWN NUMBERS, ONE TABLE (owner, 14 Dec: a module's numbers named once): how much of "varied" is sentence length (the
   rest openers, `variedLength`), the word frequency rank past which a word is rare (`rareRank`), the words under which an answer is short
   (`shortWords`), a level's share kept just below the next (`below1`) and its narrowest band (`minBand`), the digits a number is held
   exactly in (`digitsExact`), and a point's words said (`saysMax`). */
const LEVELS_ = { variedLength: 0.6, rareRank: 3000, shortWords: 40, below1: 0.999, minBand: 0.01, digitsExact: 15, saysMax: 80, probe: 'An answer.', signals: ['analysis', 'evaluate', 'compare', 'imagery'], numberTypes: ['count', 'lowest', 'mixed', 'standard'], million: 1e6 };
const HTML_ENTITY_RE = /&[a-z]+;|&#\d+;/g; /* a named or numbered HTML entity, said once (tools read it: tools/lib/site-re.js) */
const STD_FORM_RE = /^(-?[\d.]+)\s*[×x]\s*10\^(-?\d+)$/; /* a number in standard form (a × 10^n), said once */
const markLines_ = h => String(h == null ? '' : h).replace(/<\s*li[^>]*>/gi, '\n• ').replace(/<\s*(br|\/p|\/li|\/div|\/tr)[^>]*>/gi, '\n')
  .replace(/<[^>]*>/g, ' ').replace(markEntityRe_('text'), markEntity_); /* its entities by the one decoder (js/shared-marking.js) */ /* because: owner (the site checks only by marks a person can read) */
/* A WORD'S STEM: its common English endings dropped, so "persuades", "persuading", "persuasive" meet. because: owner (the site checks only by marks a person can read) */
const markStem_ = w => String(w).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ations?|ments?|nesses|ness|ingly|ings?|ively|ive|ions?|ies|ied|ers?|edly|ed|ly|es|s)$/, '')
  .replace(/(.)\1$/, '$1');
const markWords_ = s => (String(s).toLowerCase().match(/[a-z0-9][a-z0-9'-]*[a-z0-9]|[a-z0-9]/g) || []);
/* A BULLET LINE of the scheme: •, -, *, –, ·, ▪ or o at its start. because: owner (the site checks only by marks a person can read) */
const MARK_BULLET = /^\s*(?:[•\-*–·▪]|o\s)\s*/;
/* THE SCHEME'S LEVEL HEADINGS: "Level 4", "Band 3", "L2", then a mark range. because: owner (the site checks only by marks a person can read) */
const MARK_LEVEL = /\b(?:level|band|lvl|l)\s*(\d)\b[^\n\d]{0,24}?(\d+)\s*[-–—]\s*(\d+)/gi;
const MARK_POINTS = /indicative content|(?:may|could|might|should|can) (?:include|refer to|be credited)|(?:any|one|two|three|four) of(?: the following)?|for (?:each|any) of/i;
/* WHAT A DESCRIPTOR ASKS OF FORM: its own words name it. because: owner (the site checks only by marks a person can read) */
const MARK_ASK = { quote: /quot|textual (?:detail|reference|evidence)|references? to the text|evidence from the text/i,
  paras: /paragraph|organis|organiz|structur/i, long: /develop|extended|sustain|detailed|thorough|full/i };

/* A SCHEME READ: { levels: [{ lo, hi, says }], points: [[[stem…]…]…], said: [text…], of } or null when it gives nothing to mark by. because: owner (the site checks only by marks a person can read) */
function markScheme_(answerHtml, marks) {
  const text = markLines_(answerHtml), heads = [];
  let m; MARK_LEVEL.lastIndex = 0;
  while ((m = MARK_LEVEL.exec(text))) { const lo = +m[2], hi = +m[3]; if (hi >= lo) heads.push({ n: +m[1], lo, hi, at: m.index, end: MARK_LEVEL.lastIndex }); } /* because: owner (the site checks only by marks a person can read) */
  const pm = MARK_POINTS.exec(text), pAt = pm ? pm.index : -1;
  const levels = heads.map((h, i) => ({ lo: h.lo, hi: h.hi, says: text.slice(h.end, Math.min(i + 1 < heads.length ? heads[i + 1].at : text.length, pAt > h.end ? pAt : text.length)) }))
    .sort((a, b) => a.lo - b.lo); /* because: owner */
  /* THE POINTS: the bullets after the points heading; with no levels, every bullet the scheme prints */
  const from = pAt >= 0 ? text.slice(pAt) : levels.length ? '' : text;
  const said = from.split('\n').filter(l => MARK_BULLET.test(l)).map(l => l.replace(MARK_BULLET, '').trim()).filter(l => markWords_(l).length);
  /* GENERIC WORDS are the descriptors' own and those in more than half the points: what is left in a point is what it asks for */
  const generic = new Set(markWords_(levels.map(l => l.says).join(' ')).map(markStem_)), seen = {};
  said.forEach(p => new Set(markWords_(p).map(markStem_)).forEach(s => { seen[s] = (seen[s] || 0) + 1; }));
  Object.keys(seen).forEach(s => { if (said.length > 2 && seen[s] * 2 > said.length) generic.add(s); }); /* because: owner (the site checks only by marks a person can read) */
  const points = said.map(p => p.split(/\s*\/\s*|\s+or\s+|;\s*/i).map(alt => { const all = markWords_(alt).map(markStem_).filter(s => s.length > 2); /* because: owner */
    const key = all.filter(s => !generic.has(s)); return key.length ? key : all; }).filter(a => a.length));
  const asks = levels.some(l => Object.keys(MARK_ASK).some(k => MARK_ASK[k].test(l.says)));
  const of = levels.length ? Math.max(...levels.map(l => l.hi)) : Number(marks) || 0;
  if (levels.length ? !points.length && !asks : points.length < 2 || !of) return null; /* because: owner (the site checks only by marks a person can read) */
  return { levels, points, said, of };
}

/* AN ANSWER MARKED: { marks, of, level, met: [point…], missed: [point…] }. `source` is the question's own words, where a quotation must be found. because: owner */
function markByScheme_(S, typed, source) {
  const t = String(typed || ''), have = new Set(markWords_(t).map(markStem_));
  const hit = alt => { const n = alt.filter(s => have.has(s)).length; return n * 2 >= alt.length && n > 0; }; /* because: owner (the site checks only by marks a person can read) */
  const metAt = S.points.map(p => p.some(hit)), met = S.said.filter((p, i) => metAt[i]), missed = S.said.filter((p, i) => !metAt[i]);
  const P = met.length, words = markWords_(t).length;
  if (!words) return { marks: 0, of: S.of, level: 0, met, missed };
  if (!S.levels.length) return { marks: Math.min(S.of, P), of: S.of, level: 0, met, missed };
  /* QUOTED: words in quotation marks, two or more, found in the source where the source is held */
  const src = markWords_(source).join(' ');
  const quoted = (t.match(/["“‘'][^"“”‘’']+["”’']/g) || []).map(q => markWords_(q).join(' ')).filter(q => q.split(' ').length > 1 && (!src || src.indexOf(q) !== -1)).length > 0;
  const paras = t.split(/\n\s*\n|\n/).filter(p => markWords_(p).length).length > 1; /* because: owner (the site checks only by marks a person can read) */
  const L = S.levels, n = L.length, room = Math.min(S.points.length, n);
  const need = k => S.points.length ? Math.ceil(k * room / n) : 0; /* level k (1…n) asks for k shares of the points. because: owner (the site checks only by marks a person can read) */
  const form = l => (!MARK_ASK.quote.test(l.says) || quoted) && (!MARK_ASK.paras.test(l.says) || paras) && (!MARK_ASK.long.test(l.says) || words >= markWords_(l.says).length);
  let k = 0;
  for (let i = 1; i <= n; i++) if (P >= need(i) && form(L[i - 1])) k = i; else break;
  if (!k) return { marks: 0, of: S.of, level: 0, met, missed };
  const l = L[k - 1], up = k < n ? need(k + 1) : S.points.length, over = up > need(k) ? (P - need(k)) / (up - need(k)) : 1;
  return { marks: l.lo + Math.floor((l.hi - l.lo) * Math.min(1, Math.max(0, over))), of: S.of, level: k, met, missed }; /* because: owner */
}
/* ---------- THE ONE MARKER'S RULES (docs/derive.md "One marker"; owner, 7 Dec: all marking mechanical, no AI): each `rule: <type> …` in a
   question's accept is data one engine reads. markRule_ gives { marks, of, met, missed } or null where the rule's type is not read yet (the
   question then says it can not be marked yet, never a made-up score). because: owner */
/* AN ANSWER'S WORDS for points: lower case, each run of letters and digits (a decimal point kept inside a number). */
const markToks_ = s => (markLines_(s).toLowerCase().replace(/[‘’]/g, "'").replace(/'s\b/g, 's').replace(/'/g, '')
  .match(/\d+(?:\.\d+)+|[a-z0-9]+/g) || []);
/* a word is in the answer as written, or with the same stem (retains, retained; markStem_ above), a short word only as written. */
const markTokIs_ = (have, w) => have.has(w) || have.has(w + 's') || have.has(w + 'es') || (w.length > 3 && /^[a-z]+$/.test(w) && have.has('\u0001' + markStem_(w)));
const markHave_ = toks => new Set(toks.concat(toks.filter(t => t.length > 3 && /^[a-z]+$/.test(t)).map(t => '\u0001' + markStem_(t))));
/* A NUMBER AS AN ANSWER WRITES IT: 3, -2.5, 61/40, 2 1/3, 8.9 × 10^8. */
const markNumRe_ = /-?\d+(?:\.\d+)?\s*[×x]\s*10\^-?\d+|-?\d+ \d+\/\d+|-?\d+(?:\.\d+)?\/\d+(?:\.\d+)?|-?\d+(?:\.\d+)?/g;
const markNumVal_ = t => { let m;
  if ((m = STD_FORM_RE.exec(t))) return +m[1] * Math.pow(10, +m[2]);
  if ((m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(t))) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
  if ((m = /^(-?[\d.]+)\/([\d.]+)$/.exec(t))) return m[1] / m[2];
  return +t; };
/* each number's value, and a percentage's share too (45% is 0.45 where the scheme writes it so); a term's name (x₂ =, u4 =) and a compound
   unit (m/s², g/cm³) are not numbers, nor a length unit's power a page dropped to the line (10 cm 3, 24 dm 3, 5 m 2: MARK_UNIT_POW). */
const MARK_UNIT_POW = /(\d)\s*(mm|cm|dm|km|m)\s+([23])(?![\d.,\/])(?!\s*[×x]\s*10)/g;
const markNumsOf_ = g => (markNorm_(String(g).replace(/&frasl;/g, '/')).replace(MARK_UNIT_POW, '$1 $2^$3').replace(/(^|[^a-z0-9])[a-z]\s*_?\s*\d*\s*=/g, '$1 ').replace(/(\d)\s*[a-z]+\/[a-z]+(?:\^\d)?/g, '$1')
  .replace(MARK_UNIT, '$1').match(markNumRe_) || []).map((t, i, all) => ({ t, v: markNumVal_(t) }));
const markPct_ = g => { const o = []; String(markNorm_(g)).replace(/(-?\d+(?:\.\d+)?)\s*%/g, (m, n) => { o.push(+n); return m; }); return o; };
const markSame_ = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
const markGcd_ = (a, b) => b ? markGcd_(b, a % b) : a;
const markPrime_ = n => Number.isInteger(n) && n > 1 && [...Array(Math.max(0, Math.floor(Math.sqrt(n)) - 1))].every((_, i) => n % (i + 2));
const markPow_ = (n, k) => { const r = Math.round(Math.pow(Math.abs(n), 1 / k)); return Number.isInteger(n) && Math.pow(r, k) === Math.abs(n); };
/* NEAR A LONG DECIMAL (`near 0.7577088`, a key the writer cut short, as a handwritten iteration's): the answer is the same number to the places
   it gives itself, at least three significant figures (0.758, 0.7577, 0.75770880), or more places than the key that come back to it, rounded or
   cut; never fewer than three figures (0.76 is not taken: too rough to say it is right). */
const markNear_ = (n, a) => { const s = String(Math.abs(n)); if (/e/i.test(s) || !isFinite(a)) return false;
  const d = (s.split('.')[1] || '').length, k = (String(Math.abs(a)).split('.')[1] || '').length, sig = s.replace('.', '').replace(/^0+/, '').length;
  if (sig < 3) return false;
  if (d <= k) return markSame_(n, +a.toFixed(d));
  return markSame_(+n.toFixed(k), a) || markSame_(Math.trunc(n * Math.pow(10, k)) / Math.pow(10, k), a); };
/* ONE NUMBER'S TESTS (`over 2 under 3 eq 5/2 near 0.7577088 ne 7 prime square cube`); unknown words are not tests. */
function markTests_(n, words) {
  const w = words.trim().split(/\s+/); let ok = true;
  for (let i = 0; i < w.length; i++) { const k = w[i], a = w[i + 1] != null ? markNumVal_(w[i + 1]) : NaN;
    if (k === 'over') { ok = ok && n >= a - 1e-12; i++; } else if (k === 'under') { ok = ok && n <= a + 1e-12; i++; }
    else if (k === 'eq') { ok = ok && markSame_(n, a); i++; } else if (k === 'near') { ok = ok && markNear_(n, a); i++; } else if (k === 'ne') { ok = ok && !markSame_(n, a); i++; }
    else if (k === 'prime') ok = ok && markPrime_(n); else if (k === 'square') ok = ok && markPow_(n, 2); else if (k === 'cube') ok = ok && markPow_(n, 3);
    else if (k === 'integer') ok = ok && Number.isInteger(n);
    else if (k === 'factor') { ok = ok && Number.isInteger(n) && n > 0 && a % n === 0; i++; } else if (k === 'multiple' || k === 'mult') { ok = ok && Number.isInteger(n / a); i++; } }
  return ok; }
/* A SUM: `sum 3.2..4` a range, `sum 61/40` a value. */
const markSumOk_ = (v, s) => { const r = /^(-?[\d./]+)\.\.(-?[\d./]+)$/.exec(s.trim()); return r ? v >= markNumVal_(r[1]) - 1e-12 && v <= markNumVal_(r[2]) + 1e-12 : markSame_(v, markNumVal_(s.trim())); };
/* COUNT, LOWEST, MIXED, STANDARD: the numbers an answer gives against the clauses (`count N`, `distinct`, `sum S`, `each …`, `at i …`), and the
   form each must be written in. */
function markNumbers_(body, given, x, of) {
  const C = body.split(/\s*,\s*/).map(c => c.trim().toLowerCase()).filter(Boolean), nums = markNumsOf_(given), pct = markPct_(given), say = [], at = [];
  /* every minus written before a number or a bracket is a number's own sign: -(6 1/6) is not 6 1/6 (wrong-awards); the printed minus − is one (audit, 30 Dec: "4 and −1") */
  let ok = nums.length > 0 && (String(given).match(/(?<!\^\s*\(?)[-−–](?=\s*[\d(.])/g) || []).length === nums.filter(n => n.v < 0).length;
  const same = C.some(c => /^each eq /.test(c));
  C.forEach(c => { let m;
    if ((m = /^count (\d+)$/.exec(c))) { ok = ok && nums.length === +m[1]; say.push(c); }
    else if (c === 'distinct') ok = ok && new Set(nums.map(n => same ? n.t : n.v.toPrecision(12))).size === nums.length; /* all of one value (`each eq`): distinct as written, 6/10 and 9/15 */
    else if ((m = /^sum (.+)$/.exec(c))) ok = ok && markSumOk_(nums.reduce((s, n) => s + n.v, 0), m[1]);
    else if ((m = /^each (.+)$/.exec(c))) ok = ok && nums.every(n => markTests_(n.v, m[1]) || (pct.indexOf(n.v) !== -1 && markTests_(n.v / 100, m[1])));
    else if ((m = /^at (\d+) (.+)$/.exec(c))) at[m[1] - 1] = (at[m[1] - 1] || '') + ' ' + m[2];
    else if (/^from /.test(c)) return;
    else if (c === 'lowest') ok = ok && nums.every(n => { const f = /(\d+)\/(\d+)$/.exec(n.t); return f ? markGcd_(+f[1], +f[2]) === 1 && +f[2] > 1 : Number.isInteger(n.v); });
    else if (c === 'mixed') ok = ok && nums.every(n => { const f = /^-?(\d+) (\d+)\/(\d+)$/.exec(n.t); return f ? +f[2] < +f[3] : !/\//.test(n.t); });
    else if (/^standard/.test(c)) { const v = /^standard (-?[\d.]+)$/.exec(c), want = v ? +v[1] : null;
      ok = ok && nums.length === 1 && (() => { const s = STD_FORM_RE.exec(nums[0].t); if (!s || Math.abs(+s[1]) < 1 || Math.abs(+s[1]) >= 10) return false;
        if (want != null) return markSame_(nums[0].v, want);
        const keys = [x && x.answer].concat(String(x && x.accept || '').split('|')).filter(k => k && !/^\s*rule:/i.test(k)).map(k => markNumsOf_(k)[0]).filter(Boolean);
        return keys.some(k => markSame_(k.v, nums[0].v)); })(); }
    else return; });
  /* `at i` names one number each, in any order the answer gives them (the scheme's order is not the question's). */
  const ats = at.filter(Boolean), fit = (i, used) => i === ats.length || nums.some((n, j) => !used.has(j) && (markTests_(n.v, ats[i]) || (pct.indexOf(n.v) !== -1 && markTests_(n.v / 100, ats[i]))) && fit(i + 1, new Set(used).add(j)));
  ok = ok && fit(0, new Set());
  return { marks: ok ? of : 0, of, met: ok ? say : [], missed: ok ? [] : say.concat(body) };
}
/* POINTS: `points max N[ phrases]; [w] alt / alt; …`: a point is met when every word of one alternative is in the answer (a word's synonyms
   joined by ~; with `phrases`, an alternative's words side by side in its order); each met point earns its weight, up to N. */
function markPoints_(body, given, of) {
  const parts = body.split(';'), head = /^\s*max (\d+)(\s+phrases)?/i.exec(parts[0]) || [], max = Math.min(of, +head[1] || of), phrases = !!head[2];
  const toks = markToks_(given), have = markHave_(toks), joined = ' ' + toks.join(' ') + ' ', met = [], missed = []; let got = 0;
  parts.slice(1).map(p => p.trim()).filter(Boolean).forEach(p => { const w = /^\[(\d+)\]\s*/.exec(p), pt = w ? p.slice(w[0].length) : p, weight = w ? +w[1] : 1;
    const alts = pt.split(/\s*\/\s*/).map(a => a.trim().toLowerCase().split(/\s+/).filter(Boolean).map(t => t.split('~'))).filter(a => a.length);
    const hit = alts.some(a => phrases ? a.length === 1 ? a[0].some(s => joined.indexOf(' ' + s + ' ') !== -1 || markTokIs_(have, s)) :
      a[0].some(s => a.slice(1).reduce((alts2, syn) => alts2.flatMap(pre => syn.map(t => pre + ' ' + t)), [s]).some(ph => joined.indexOf(' ' + ph + ' ') !== -1))
      : a.every(syn => syn.some(s => markTokIs_(have, s))));
    if (hit) { got += weight; met.push(pt); } else missed.push(pt); });
  return { marks: Math.min(max, got), of: max, met, missed };
}
/* SET and ORDERED: the answer's tasks (split at commas, new lines and arrows), each spelt one way (`spell h~heads t~tails`); a set is every listed
   task once and nothing more, an ordered list is one accept's tasks in its order. */
function markTasks_(body, given, x, kind, or) {
  const cl = body.split(/\s*,\s*/), spell = {};
  cl.slice(1).forEach(c => { const m = /^\s*spell\s+(.*)$/i.exec(c); if (m) m[1].split(/\s+/).forEach(g => { const s = g.toLowerCase().split('~'); s.forEach(t => { spell[t] = s[0]; }); }); });
  /* a set's entry's words joined by +, each word its spellings by ~ (`head~h~heads+1`); a word's spellings given once hold in every entry
     (`head~h~heads+1/head+2`: h2 is head 2) */
  if (kind === 'set') (cl[0].match(/[a-z0-9]+(?:~[a-z0-9]+)+/gi) || []).forEach(g => { const s = g.toLowerCase().split('~'); s.forEach(t => { spell[t] = spell[t] || s[0]; }); });
  const task = s => String(s).toLowerCase().replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, '$1$2 ').split(/[^a-z0-9.]+/).filter(t => t && t !== 'and').map(t => spell[t] || t);
  const tasks = s => markLines_(s).split(kind === 'set' ? /\s*(?:,|;|\n)\s*/ : /\s*(?:,|;|:|\n|→|->|>|<|≤|≥|\band\b)\s*/i).map(task).filter(i => i.length && !(kind === 'ordered' && i.length === 1 && /^[a-z]$/.test(i[0]) && /[<≤≥]/.test(s)));
  const g = tasks(given);
  if (kind === 'ordered') { const keys = [x && x.answer].concat(String(x && x.accept || '').split(or || '|')).filter(k => k && !/^\s*rule:/i.test(k)).map(tasks).filter(k => k.length > 1);
    const ok = keys.some(k => k.length === g.length && k.every((t, i) => t.join(' ') === g[i].join(' ')));
    return keys.length ? { marks: ok ? null : 0, ok, met: [], missed: [] } : null; }
  /* every spelling of every word of an entry */
  const want = cl[0].trim().split(/\s*\/\s*/).map(w => w.split('+').map(p => p.split('~')).reduce((all, alt) => all.flatMap(pre => alt.map(t => (pre + ' ' + t).trim())), ['']).map(a => task(a).join(' ')));
  const got = g.map(i => i.join(' ')), used = new Set();
  const ok = got.length === want.length && got.every(t => { const j = want.findIndex((w, k) => !used.has(k) && (w.indexOf(t) !== -1 || w.some(a => a.replace(/ /g, '') === t.replace(/ /g, '')))); if (j < 0) return false; used.add(j); return true; });
  return { marks: ok ? null : 0, ok, met: [], missed: [] };
}
/* SUM FROM: coins or values from a given stock (`sum 3.21, from 2/1/50p/…`), each used no more often than the stock holds, making the total. */
function markSumFrom_(body, given, of) {
  const m = /^\s*([\d./]+)\s*,\s*from\s+(.*)$/i.exec(body); if (!m) return null;
  const val = t => { const p = /^(\d+(?:\.\d+)?)p$/.exec(t); return p ? +p[1] / 100 : +t.replace(/^£/, ''); };
  const stock = m[2].split('/').map(s => val(s.trim().toLowerCase())), have = markLines_(given).toLowerCase().match(/£?\d+(?:\.\d+)?p?/g) || [];
  const left = stock.slice(); let ok = have.length > 0, sum = 0;
  have.forEach(t => { const v = val(t), i = left.findIndex(s => markSame_(s, v)); if (i < 0) ok = false; else { left.splice(i, 1); sum += v; } });
  ok = ok && markSame_(sum, +m[1]);
  return { marks: ok ? of : 0, of, met: [], missed: ok ? [] : [body] };
}
/* ---------- LEVELS, BY QUESTION TYPE (docs/derive.md "One marker"; owner, 7 Dec: AQA 8700 Paper 1 Q4 is the same task every series): `rule:
   levels p1q4; <indicative points>` names the type; its rows of kind `levels` in settings.json markRows (one per objective) are the rule set,
   written once for every series' Q4. Each row weighs signals code counts in the answer (`quote 3 @2`: weight 3, full at 2); the weighted share
   is a level through the row's `cuts`, and the mark sits in the level by how far the share runs into it. Only the source text (the insert)
   and the indicative points come from the paper. An approximation of an examiner, deterministic and explained: the result lists each
   signal and whether it was met. `D` is { rows, freq: Map word -> rank or null }: without the rows nothing is marked (null). because: owner */
const LEVELS_GLUE = new Set(('a an the of to in on at for with by from and or but as is are was were be been being it its this that these those he she they his her '
  + 'their him them i we you me my our your there here has have had do does did will would can could may might must should so because which who when while then '
  + 'than also very just not no into out up down over under about all some any more most less if what where why how').split(' '));
const levelsPlain_ = s => markLines_(s).replace(/&(rsquo|lsquo|#8217|#8216|apos);/g, "'").replace(/&(rdquo|ldquo|#8220|#8221);/g, '"').replace(HTML_ENTITY_RE, ' ')
  .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').toLowerCase().replace(/n't\b/g, ' not').replace(/'s\b/g, '');
const levelsWords_ = s => String(s).replace(/[-–—\/]/g, ' ').match(/[a-z0-9]+/g) || [];
const levelsList_ = (rows, name) => { const r = rows.find(r => r.kind === 'levels-words' && r.name === name); return r ? String(r.words).split('/').map(w => w.trim().toLowerCase()).filter(Boolean) : []; };
/* A WORD IS SPELT RIGHT when it, or a regular form of it, is in the word list (data/word-freq.json). */
function levelsKnown_(w, F) {
  if (F.has(w) || /^\d/.test(w)) return true;
  return [/'s$/, /s$/, /es$/, /ed$/, /d$/, /ing$/, /ly$/, /er$/, /est$/, /ness$/, /ful$/, /less$/, /^un/, /^re/, /ment$/].some(r => { const t = w.replace(r, ''); return t !== w && t.length > 2 && F.has(t); })
    || [[/ies$/, 'y'], [/ed$/, 'e'], [/ing$/, 'e'], [/([a-z])\1ing$/, '$1'], [/([a-z])\1ed$/, '$1'], [/ily$/, 'y'], [/ier$/, 'y'], [/iest$/, 'y'], [/ise$/, 'ize'], [/ised$/, 'ized'], [/our$/, 'or']]
      .some(([r, b]) => { const t = w.replace(r, b); return t !== w && t.length > 2 && F.has(t); });
}
const levelsQuotes_ = raw => { const out = []; String(raw).replace(/(^|[^a-z0-9])(["“‘'])([^"“”‘’\n]{1,200}?)(["”’'])(?![a-z])/gi, (m, pre, o, body) => { if (/[a-z]/i.test(body)) out.push(body); return m; }); return out; };
/* EVERY SIGNAL, counted once off the answer: quotations found in the source, subject terms, analysing, evaluating and comparing sentences,
   indicative points covered, words, paragraphs, sentence variety, punctuation range, sentence demarcation, spelling and ambitious words. */
function levelsSignals_(raw, key, rows, F, source) {
  const text = String(raw).replace(/<[^>]*>/g, ' '), low = ' ' + levelsWords_(levelsPlain_(raw)).join(' ') + ' ';
  const sents = (text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*["”’']?/g) || []).map(s => s.trim()).filter(s => /[a-z]/i.test(s));
  const words = text.match(/[A-Za-z][A-Za-z'’-]*/g) || [];
  const has = (t, list) => { const w = ' ' + levelsWords_(levelsPlain_(t)).join(' ') + ' '; return list.filter(x => w.indexOf(' ' + x + ' ') >= 0 || (x.length > 5 && w.indexOf(' ' + x) >= 0)); };
  /* a quotation counts where it stands word for word in the source; with no numbered source held, every quotation counts */
  const src = /\[\d{1,3}\]/.test(String(source || '')) ? ' ' + levelsWords_(levelsPlain_(String(source).replace(/\[\d{1,3}\]/g, ' '))).join(' ') + ' ' : '';
  const qs = levelsQuotes_(raw).map(q => levelsWords_(levelsPlain_(q)).join(' ')).filter(Boolean), qIn = src ? qs.filter(q => src.indexOf(' ' + q + ' ') >= 0) : qs;
  const s = {};
  s.quote = s.inlines = new Set(qIn).size;
  s.term = new Set(has(text, levelsList_(rows, key.terms || 'language'))).size;
  LEVELS_.signals.forEach(n => { const L = levelsList_(rows, n); s[n] = sents.filter(t => has(t, L).length).length; });
  /* an indicative point is covered when half its content words (four letters up) stand in the answer; with no points there is nothing to
     measure, so no content signal (its weight then counts for nothing, as a signal never measured) */
  if (key.points.length) s.content = key.points.filter(p => p.some(w => { const cw = levelsWords_(levelsPlain_(w)).filter(t => t.length >= 4 && !LEVELS_GLUE.has(t));
    return cw.length && cw.filter(t => low.indexOf(' ' + t) >= 0).length >= Math.ceil(cw.length / 2); })).length;
  s.points = key.points.length;
  s.words = words.length;
  s.paras = String(raw).split(/\n\s*\n|\n(?=\s*\S)/).filter(p => (p.match(/[A-Za-z]+/g) || []).length >= 8).length;
  const lens = sents.map(t => (t.match(/[A-Za-z']+/g) || []).length).filter(n => n), mean = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, lens.length)), openers = new Set(sents.map(t => (t.match(/[A-Za-z']+/) || [''])[0].toLowerCase()));
  s.varied = lens.length >= 3 ? Math.min(1, sd / Math.max(1, mean)) * LEVELS_.variedLength + Math.min(1, openers.size / lens.length) * (1 - LEVELS_.variedLength) : 0;
  s.punct = [/;/, /:/, /[—–]|\s-\s/, /\?/, /!/, /["“”]/, /\(/, /\.\.\.|…/, /,/].filter(r => r.test(text)).length;
  s.demarc = sents.length ? sents.filter(t => /^["“‘']?[A-Z0-9]/.test(t)).length / sents.length - (text.match(/(^|\s)i(?=[\s',.])/g) || []).length / Math.max(1, sents.length) : 0;
  if (F) { const lw = words.filter((w, i) => !(/^[A-Z]/.test(w) && i > 0)).map(w => w.toLowerCase().replace(/[’']s?$/, '').replace(/[’'-]/g, '')), known = lw.filter(w => levelsKnown_(w, F));
    s.spell = lw.length ? known.length / lw.length : 0;
    const content = [...new Set(known.filter(w => w.length > 3 && !LEVELS_GLUE.has(w)))]; s.rare = content.length ? content.filter(w => (F.get(w) || 0) > LEVELS_.rareRank).length / content.length : 0; }
  return s;
}
const levelsWeights_ = spec => String(spec || '').split(';').map(t => /^\s*([a-z]+)\s+([\d.]+)\s*@\s*([\d.]+)\s*$/i.exec(t)).filter(Boolean).map(m => ({ sig: m[1], w: +m[2], at: +m[3] }));
const levelsShare_ = (sig, wt) => { const v = sig[wt.sig]; if (v === undefined) return null;
  return wt.sig === 'spell' || wt.sig === 'demarc' ? Math.max(0, Math.min(1, (v - wt.at) / (1 - wt.at))) : Math.max(0, Math.min(1, v / wt.at)); };
/* ONE OBJECTIVE'S LEVEL AND MARK, and each criterion met or not. */
function levelsScore_(sig, row) {
  const wts = levelsWeights_(row.weights), met = [], missed = [];
  let got = 0, tot = 0;
  wts.forEach(w => { const sh = levelsShare_(sig, w); if (sh === null) return; got += w.w * sh; tot += w.w; (sh >= 1 ? met : missed).push(w.sig); });
  const share = tot ? got / tot : 0, cuts = String(row.cuts || '0.1 0.3 0.5 0.7').split(/\s+/).map(Number), n = cuts.length;
  /* the descriptors' caps: too short to show the skill is the lowest level; no quotation from the source is the second at most */
  let cap = 4; if (sig.words < (+row.short || LEVELS_.shortWords)) cap = 1; if (/quote|inlines/.test(row.weights) && !sig.quote) cap = Math.min(cap, 2); if (n > 4 && cap < 4) cap = Math.round(cap * n / 4);
  let level = 0; cuts.forEach((c, i) => { if (share >= c) level = i + 1; }); if (!sig.words) level = 0; level = Math.min(level, cap);
  const of = +row.of || 0, band = of / n; let mark = 0;
  if (level) { const lo = cuts[level - 1], hi = level < n ? cuts[level] : 1, into = Math.max(0, Math.min(LEVELS_.below1, (share - lo) / Math.max(LEVELS_.minBand, hi - lo)));
    mark = Math.min(of, Math.floor((level - 1) * band) + 1 + Math.floor(into * (Math.round(level * band) - Math.floor((level - 1) * band))));
    if (level < n && share >= hi) mark = Math.round(level * band); }
  return { ao: row.ao, of, level, mark, met, missed };
}
function markLevels_(body, given, D, source) {
  const rowsAll = D && D.rows || [], parts = String(body).split(';').map(p => p.trim()), head = (parts.shift() || '').split(/\s+/).filter(Boolean);
  const key = { type: (head[0] || '').toLowerCase(), terms: head[1] || '', points: parts.filter(Boolean).map(p => p.split('/').map(w => w.trim()).filter(Boolean)) };
  const rows = rowsAll.filter(r => r.kind === 'levels' && r.name === key.type); if (!rows.length) return null;
  if (/spell|rare/.test(rows.map(r => r.weights).join(' ')) && !D.freq) return null;
  if (!key.terms) key.terms = rows[0].terms || 'language';
  const sig = levelsSignals_(given, key, rowsAll, D.freq, source), each = rows.map(r => levelsScore_(sig, r));
  return { marks: each.reduce((a, e) => a + e.mark, 0), of: each.reduce((a, e) => a + e.of, 0), level: Math.min(...each.map(e => e.level)), each,
    met: [].concat(...each.map(e => e.met)), missed: [].concat(...each.map(e => e.missed)) };
}
/* PEEL: the levels of kind `level` in markRows, by the PEEL elements found in each paragraph (boxes of kind `box`): Point (the focus in its
   first sentence), Evidence (a quotation found in the source), Explain (a technique word and an explaining word), Link (the focus in its last). */
function markPeel_(body, given, of, D, source) {
  const rows = D && D.rows || []; if (!rows.length) return null;
  const focus = String(body).replace(/^\s*;?/, '').trim().split(/\s*\/\s*|\s+/).map(w => w.split('~')).filter(w => w[0]);
  const hasAny = (t, list) => { const w = new Set(levelsWords_(levelsPlain_(t))); return list.some(x => x.split(/\s+/).every(y => w.has(y))); };
  const hasFocus = t => { const w = new Set(levelsWords_(levelsPlain_(t))); return focus.some(f => f.some(y => w.has(y))); };
  const tech = [].concat(...rows.filter(r => r.kind === 'technique').map(r => String(r.words).split('/').map(x => x.trim().split('~')))).flat().map(x => x.trim().toLowerCase());
  const expl = [].concat(...rows.filter(r => r.kind === 'explain').map(r => String(r.words).split('/').map(x => x.trim().split('~')))).flat().map(x => x.trim().toLowerCase());
  const boxes = rows.filter(r => r.kind === 'box').map(r => String(r.marks || '').split(/\s+/)), levels = rows.filter(r => r.kind === 'level').map(r => ({ from: +r.from })).sort((a, b) => a.from - b.from);
  const src = ' ' + levelsWords_(levelsPlain_(String(source || '').replace(/\[\d{1,3}\]/g, ' '))).join(' ') + ' ';
  const raw = String(given || ''), paras = /\n\s*\n/.test(raw) ? raw.split(/\n\s*\n/) : raw.split(/\n+/), met = [], missed = [];
  let count = 0, made = 0;
  boxes.forEach((b, i) => { const t = String(paras[i] || '').trim(), s = t.match(/[^.!?]+[.!?]*/g) || [];
    const q = levelsQuotes_(t).map(x => levelsWords_(levelsPlain_(x)).join(' ')).filter(x => x && (!source || src.indexOf(' ' + x + ' ') >= 0)).length > 0;
    const got = { point: !!s[0] && hasFocus(s[0]), evidence: q, explain: q && hasAny(t, tech) && hasAny(t, expl), link: q && s.length >= 2 && hasFocus(s[s.length - 1]) };
    b.forEach(m => { made++; if (got[m]) { count++; met.push((i + 1) + ' ' + m); } else missed.push((i + 1) + ' ' + m); }); });
  const k = levels.filter(l => count >= l.from).length, n = Math.max(1, levels.length);
  let marks = 0; if (k) { const lv = levels[k - 1], lo = Math.round((k - 1) * of / n) + 1, hi = Math.round(k * of / n), top = k < n ? levels[k].from - 1 : made;
    marks = Math.min(hi, lo + Math.floor((count - lv.from) * (hi - lo + 1) / Math.max(1, top - lv.from + 1))); }
  return { marks, of, level: k, met, missed };
}
/* QUOTE, LENGTH, ACCURACY: the English criteria a level counts, as rules of their own, counted by the same signals (levelsSignals_).
   `quote N`: a mark for each quotation found word for word in the source (the insert or set text), up to N.
   `length 100..199:1; 200..399:2`: the band the word count falls in gives its marks.
   `accuracy spell 0.95, demarc 0.9, punct 3`: a mark for each criterion met (the share of words spelt as the word list has them, of sentences
   opened with a capital, the number of kinds of punctuation used). because: owner */
function markEnglish_(type, body, given, of, D, source) {
  if (!String(given || '').trim()) return { marks: 0, of, met: [], missed: [type] };
  const sig = levelsSignals_(given, { terms: 'language', points: [] }, D && D.rows || [], D && D.freq, source);
  if (type === 'quote') { const n = Math.min(of, +(/\d+/.exec(body) || [of])[0]); return { marks: Math.min(n, sig.quote), of: n, met: ['quote ' + sig.quote], missed: sig.quote < n ? ['quote ' + n] : [] }; }
  if (type === 'length') { const bands = String(body).split(';').map(b => /^\s*(\d+)\s*\.\.\s*(\d+)\s*:\s*(\d+)\s*$/.exec(b)).filter(Boolean).map(m => ({ lo: +m[1], hi: +m[2], m: +m[3] }));
    if (!bands.length) return null; const top = Math.max(...bands.map(b => b.m)), b = bands.find(b => sig.words >= b.lo && sig.words <= b.hi);
    return { marks: b ? b.m : 0, of: top, met: ['words ' + sig.words], missed: b && b.m === top ? [] : ['length'] }; }
  if (!D || !D.freq) return null;
  const C = String(body).split(',').map(c => /^\s*(spell|demarc|punct)\s+([\d.]+)\s*$/.exec(c)).filter(Boolean);
  if (!C.length) return null; const met = C.filter(c => sig[c[1]] >= +c[2]).map(c => c[1]);
  return { marks: Math.min(of, met.length), of: Math.min(of, C.length), met, missed: C.map(c => c[1]).filter(c => met.indexOf(c) < 0) };
}
/* THE TYPES READ, by their first word; `levels` and `peel` need `D` (markRows's rows, the word list), else null. */
function markRule_(rule, given, x, or, D, source) {
  if (/^\s*rule:\s*(?:count|set|ordered|sum|lowest)\b/i.test(rule) && /-\s*[(\[]/.test(markNorm_(given))) return null; /* a sign before a bracket (-(112)): its numbers or entries are not read with it, so not sure */
  const m = /^\s*rule:\s*([a-z]+)\b\s*(.*)$/i.exec(String(rule || '')); if (!m) return null;
  const type = m[1].toLowerCase(), body = m[2], of = Math.max(1, Number(x && x.marks) || 1);
  if (type === 'points') return markPoints_(body, given, of);
  if (type === 'levels') return markLevels_(body, given, D, source);
  if (type === 'peel') return markPeel_(body, given, of, D, source);
  if (type === 'quote' || type === 'length' || type === 'accuracy') return markEnglish_(type, body, given, of, D, source);
  /* a count of coins from a purse (`count N, sum S, from …`) before the plain number types, which would read it as numbers alone */
  if (type === 'count' && /,\s*sum [\d./]+\s*,\s*from /i.test(body)) { const n = /^(\d+)/.exec(body), r = markSumFrom_(body.replace(/^\d+\s*,\s*sum\s*/i, ''), given, of);
    return r && n && markNumsOf_(given).length !== +n[1] ? Object.assign(r, { marks: 0 }) : r; }
  if (LEVELS_.numberTypes.indexOf(type) !== -1) return markNumbers_(type === 'count' || type === 'standard' ? type + ' ' + body : type + (body ? ', ' + body.replace(/^,\s*/, '') : ''), given, x, of);
  if (type === 'sum') return /\bfrom\b/i.test(body) ? markSumFrom_(body, given, of) : markNumbers_('sum ' + body, given, x, of);
  if (type === 'equiv' || type === 'simplest') return markAlgebra_(type, body, given, of); /* js/shared-marking.js: exact normal form and values both, else null */
  if (type === 'corners') return markCorners_(body, given, of);
  if (type === 'set' || type === 'ordered') { const r = markTasks_(body, given, x, type, or); return r && Object.assign(r, { marks: r.ok ? of : 0, of }); }
  return null;
}
/* THE QUESTION'S TYPE GIVES ITS RULE (docs/derive.md "One wood chipper"): the first row of kind `type` in markRows whose `row` pattern
   matches the question's id (board, spec, series, paper, position) names the rule every question of that type is marked by, scheme or none.
   A held scheme's own rule only refines it. because: owner */
const markTypeRule_ = (x, D) => { const al = markAlgebraKey_(x, D) || markExprKey_(x, D) || markCornersKey_(x); if (al) return al; const v = x && x.answer == null ? markComputed_(x.html, D) : null; /* computed only where no scheme gives the key: the scheme wins */ if (v != null) return Array.isArray(v) ? 'rule: count ' + v.length + ', ' + v.map((n, i) => 'at ' + (i + 1) + ' eq ' + n).join(', ') : 'rule: count 1, each eq ' + v; const id = String(x && (x.row_id || x.id) || '').split('|')[0];
  const r = id && (D && D.rows || []).find(r => r.kind === 'type' && new RegExp(r.row).test(id)); return r ? 'rule: ' + r.rule : null; };
/* AN EXPRESSION KEY IN ANY EQUAL, SIMPLIFIED FORM (markRows `compute` rows of op expression: "find an expression for", "the nth term"):
   the scheme's key, where it is algebra in the question's own letters and simplified itself, gives `rule: simplest tidy K`: an equal answer
   in a simplified form (3 + 3n, 3(n + 1)) is full, an unequal one 0, an equal one left unsimplified can not be marked (never a wrong score).
   No key, a letter that could be a unit or a vector (g, m, s, l, p, h, i, j) the question does not name, two letters running (cm), an = or words in the key: null, and the key marks alone. because: owner */
function markExprKey_(x, D) {
  if (!x || x.answer == null || /\bnobracket\b/i.test(String(x.accept || ''))) return null; /* a scheme that wants no bracket keeps its own rule */ const t = markPlain_(x.html);
  if (!(D && D.rows || []).some(r => r.kind === 'compute' && r.op === 'expression' && new RegExp(r.pattern, 'i').test(t))) return null;
  const k = markAlgText_(String(x.answer).split(/&mdash;|—/)[0]); if (!k || /[a-z]{2}/i.test(k.replace(/\s+/g, ''))) return null;
  const e = algParse_(k); if (!e) return null; const vs = [...algVars_(e)]; if (!vs.length || vs.some(v => /[gmslphij]/.test(v) && !new RegExp('(^|[^a-z])' + v + '(?![a-z])').test(t))) return null;
  const R = markAlgebra_('simplest', 'tidy ' + k, k, 1); return R && R.marks === 1 ? 'rule: simplest tidy ' + k : null;
}
/* A SHAPE GIVEN BY ITS CORNERS (owner.json "Marking coverage": a rotated, enlarged, reflected or translated shape, a region, keyed by its
   vertices): the key's own words before its explanation name a shape and three or more corners (x, y), every bracket in them a pair read
   exactly (whole, decimal or a/b numbers), no plotted points, curve or joined line (their order or path matters). It gives `rule: corners`:
   a typed answer naming the same corners, in any order, is full; any other set of pairs is 0; no pair typed can not be marked yet. because: owner */
const markPairText_ = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&minus;|[\u2212\u2013]/g, '-').replace(MARK_SLASH, '/');
const MARK_PAIR = /\(\s*(-?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)\s*,\s*(-?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)\s*\)/g;
const markPairNum_ = t => { const m = /^(-?)(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(t.replace(/\s+/g, '')); return m && (m[3] == null || +m[3]) ? (m[1] ? -1 : 1) * m[2] / (m[3] == null ? 1 : +m[3]) : null; };
const markPairsOf_ = s => [...markPairText_(s).matchAll(MARK_PAIR)].map(m => [markPairNum_(m[1]), markPairNum_(m[2])]);
function markCornersKey_(x, drawn) { /* drawn: a drawn-key question's typed corners are read too (markOne_), else the drawing marker decides */
  if (!x || x.answer == null || (x.draw_answer && !drawn)) return null; const h = markPairText_(markKeyHead_(x.answer));
  if (!/\b(?:vertices|corners|triangle|quadrilateral|square|rectangle|trapezium|kite|parallelogram|shape|region)\b/i.test(h) || /\b(?:plot\w*|curve|through|joine?d?|joining|lines?|points?|arrow|graph)\b/i.test(h)) return null;
  const P = markPairsOf_(h); if (P.length < 3 || (h.match(/\(/g) || []).length !== P.length || P.some(p => p[0] == null || p[1] == null)) return null;
  const k = P.map(p => p.join(',')); return new Set(k).size === k.length ? 'rule: corners ' + k.join('/') : null;
}
function markCorners_(body, given, of) {
  const K = String(body).trim().split('/').map(p => p.split(',').map(Number)); if (K.length < 3 || K.some(p => p.length !== 2 || p.some(isNaN))) return null;
  const G = markPairsOf_(given); if (!G.length) return null; if (G.some(p => p[0] == null || p[1] == null)) return null; /* a pair not read exactly: not sure */
  const left = K.slice(), same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  const ok = G.length === K.length && G.every(g => { const i = left.findIndex(k => same(k, g)); if (i < 0) return false; left.splice(i, 1); return true; });
  return { marks: ok ? of : 0, of, met: ok ? ['the corners ' + K.map(p => '(' + p.join(', ') + ')').join(', ')] : [], missed: ok ? [] : ['the corners ' + K.map(p => '(' + p.join(', ') + ')').join(', ')] };
}
/* AN EQUAL ANSWER TO AN ALGEBRA KEY GETS THE MARK (owner, 14 Dec: 2(x + 1) for 2x + 2; no AI; never a wrong score): where a question has a
   plain key in algebra and no rule, each letter of the key a variable the question writes in italics (<i>x</i>: never a unit, J or m) and the
   key one expression (no =, no words), a typed answer is marked by the exact algebra (js/shared-marking.js markAlgebra_):
   - the question asks for no form: equal is right; one the algebra can not decide can not be marked yet;
   - it asks to simplify: equal and itself simplified is right (`simplest tidy`, the key simplified itself), else the plain key decides;
   - it asks for another form (factorise, expand, complete the square, a form, standard form, surds, indices, exact): only the key's own
     form, spelt another way (x^(2) as x^2, x², spaces), is right; an equal answer in another form may be worth nothing, so the plain key decides.
   An answer the algebra finds unequal is wrong in every case. true, false, null, or undefined (not this: the plain key decides as before). */
/* THE KEY'S OR AN ACCEPT'S OWN WORDS, TYPED (m4 for m<sup>4</sup>, 80 x y): the scheme said them, so the algebra's reading of them never overrules it. */
const markOwnWords_ = (x, given, A) => { const t = markAlgSpelt_(String(given).split('\n')[0]); return [markKeyHead_(x[A ? A.key : 'answer'])].concat(String(x[A ? A.accept : 'accept'] || '').split(A ? A.or : '|')).some(f => markAlgSpelt_(markPlain_(f)) === t); };
const MARK_FORM_ASK = /factori[sz]|expand|complet\w* the square|\bform\b|single fraction|\bsurds?\b|\bind(?:ex|ices)\b|\bpowers?\b|\bexact\b/i;
const markAlgSpelt_ = s => String(s).replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '').replace(/\^\((-?\d+)\)/g, '^$1').replace(/[−–]/g, '-').toLowerCase();
/* THE ONE FORM A QUESTION ASKS, where it is factorise or expand alone (no "in the form", surds, indices, completing the square): else null */
const markFormAsked_ = w => { if (/complet\w* the square|\bform\b|single fraction|\bsurds?\b|\bind(?:ex|ices)\b|\bpowers?\b|\bexact\b/i.test(w)) return null;
  const fa = /factori[sz]/i.test(w), ex = /expand|multiply out/i.test(w); return fa && !ex ? 'factorise' : ex && !fa ? 'expand' : null; };
/* the answer wholly in the other form: no bracket at all under factorise; a bracket times something under expand */
const markFormOpposite_ = (f, g) => f === 'factorise' ? !/[()]/.test(g) && !/^\s*-?[\d.]*\s*[a-z]+(\^\d+)?\s*$/i.test(g) : /\)\s*[(a-z\d]|[a-z\d]\s*\(/i.test(g);
function markEquivKey_(x, given) {
  if (!x || x.answer == null || !String(given || '').trim() || markRulesOf_(x).length) return undefined;
  const h = String(x.html || ''), w = markPlain_(h), k = markAlgText_(markKeyHead_(x.answer)); if (!k || /=|[a-z]{2}/i.test(k.replace(/\s+/g, ''))) return undefined;
  const e = algParse_(k); if (!e) return undefined; const vs = [...algVars_(e)]; if (!vs.length || vs.some(v => !new RegExp('<i>\\s*' + v + '\\s*</i>', 'i').test(h))) return undefined;
  const g = markAlgText_(String(given).split('\n')[0]); if (!g || !algParse_(g)) return undefined; /* not algebra: the plain key decides */
  if (markOwnWords_(x, given)) return true; /* the key's or an accept's own words, spelt another way (x ^2 for x^2, spaces): right */
  const Q = markAlgebra_('equiv', k, g, 1); if (Q && Q.marks === 0) return false; /* not equal: wrong whatever the words around it (3(2x − 5) + 1 holds the key's words, not its value) */
  if (MARK_FORM_ASK.test(w)) { if (markAlgSpelt_(g) === markAlgSpelt_(k)) return true; const f = markFormAsked_(w); if (!f) return undefined;
    const K = markAlgebra_('simplest', f + ' ' + k, k, 1); if (!K || K.marks !== 1) return undefined; /* the key itself in the form asked, or the plain key decides */
    const R = markAlgebra_('simplest', f + ' ' + k, g, 1); if (R && R.marks === 1) return true; /* equal and in the form asked: (x + 3)(x − 3) for (x − 3)(x + 3) */
    return R && R.marks === 0 && markFormOpposite_(f, g) ? false : undefined; } /* the opposite form (expanded under factorise, bracketed under expand) is a sure 0; part-way is left to the scheme */
  if (/simplif/.test(w)) { const K = markAlgebra_('simplest', 'tidy ' + k, k, 1); if (!K || K.marks !== 1) return undefined; const R = markAlgebra_('simplest', 'tidy ' + k, g, 1); return R && R.marks === 1 ? true : undefined; }
  return Q === null ? null : true;
}
/* A MATHS KEY COMPUTED FROM THE QUESTION'S OWN NUMBERS (docs/derive.md "One wood chipper"): rows of kind `compute` in markRows, each
   a pattern over the question's words and an operation (value, percent-of, percent-change, as-percent, fraction-of, solve, quadratic, simultaneous, common, round, root, reciprocal, share, rectangle, interest, average, convert). Only a question whose words carry no markup the pattern
   could lose (a root, a power or a fraction drawn other than a plain a/b) is computed; otherwise null, and it waits for a scheme. because: owner */
/* AN EQUATION IN ONE LETTER ("2x + 3 = 11"), as the difference of its two sides at a value of that letter; null where it is not one (solve, quadratic). */
const markOneLetter_ = q => { const p = q.split('='); if (p.length !== 2) return null; const L = markExprRead_(p[0]), R = markExprRead_(p[1]); if (!L || !R) return null;
  const v = [...new Set(L.vars.concat(R.vars))]; if (v.length !== 1) return null; return t => L.f({ [v[0]]: t }) - R.f({ [v[0]]: t }); };
const MARK_OPS = {
  value: m => { const e = markExprRead_(m[1]); return e && !e.vars.length ? e.f({}) : null; },
  'percent-of': m => +m[1] * +m[2] / 100,
  'percent-change': m => +m[2] * (1 + (/^in/i.test(m[1]) ? 1 : -1) * +m[3] / 100),
  'as-percent': m => +m[2] ? +m[1] / +m[2] * 100 : null,
  'fraction-of': m => { const a = +(m[1] || m[3]), b = +(m[2] || m[4]); return b ? a / b * +m[5] : null; },
  solve: m => { const f = markOneLetter_(m[1]); if (!f) return null; const f0 = f(0), f1 = f(1);
    return Math.abs(f(2) - 2 * f1 + f0) > 1e-9 || f1 === f0 ? null : -f0 / (f1 - f0); },
  /* a quadratic in one letter: both real roots (a repeated root once), read off its values at three points */
  quadratic: m => { const f = markOneLetter_(m[1]); if (!f) return null;
    const c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2; if (Math.abs(f(2) - (4 * a + 2 * b + c)) > 1e-9 || !a) return null;
    const D = b * b - 4 * a * c; if (D < 0) return null; const r = [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)]; return D ? r : [r[0]]; },
  /* two linear equations in x and y (one to a line of the question): x, then y */
  simultaneous: (m, lines) => { const E = lines.filter(l => /=/.test(l) && /[a-z]/.test(l)).map(l => l.split('=')).filter(p => p.length === 2)
      .map(p => ({ L: markExprRead_(p[0]), R: markExprRead_(p[1]) })); if (E.length !== 2 || E.some(e => !e.L || !e.R)) return null;
    const vs = [...new Set([].concat(...E.map(e => e.L.vars.concat(e.R.vars))))].sort(); if (vs.length !== 2) return null;
    const g = (e, X, Y) => e.L.f({ [vs[0]]: X, [vs[1]]: Y }) - e.R.f({ [vs[0]]: X, [vs[1]]: Y });
    const co = E.map(e => { const c = g(e, 0, 0), a = g(e, 1, 0) - c, b = g(e, 0, 1) - c; return Math.abs(g(e, 2, 3) - (2 * a + 3 * b + c)) > 1e-9 ? null : [a, b, c]; });
    if (co.some(c => !c)) return null; const [[a1, b1, c1], [a2, b2, c2]] = co, d = a1 * b2 - a2 * b1; if (!d) return null;
    return [(-c1 * b2 + c2 * b1) / d, (-a1 * c2 + a2 * c1) / d]; },
  /* a metric amount changed to another metric unit, by the unit rows (`unit` in markRows) */
  /* HCF or LCM of whole numbers listed (12, 18 and 21) */
  common: m => { const ns = String(m[2]).split(/\s*,\s*|\s+and\s+/).map(Number); if (ns.length < 2 || ns.some(n => !Number.isSafeInteger(n) || n < 1)) return null;
    const g = ns.reduce(markGcd_); return /^highest/i.test(m[1]) ? g : ns.reduce((a, b) => { const l = a / markGcd_(a, b) * b; return Number.isSafeInteger(l) ? l : NaN; }); },
  /* a number rounded, half up, worked on its digits (3.65 to 1 d.p. is 3.7: no binary fraction in the way) */
  round: m => { const s = String(m[1]).replace(/,/g, ''), W = { one: 1, two: 2, three: 3, four: 4 }, P = { ten: 10, hundred: 100, thousand: 1000, million: LEVELS_.million, 'whole number': 1, integer: 1 };
    const [ip, fp = ''] = s.split('.'), mag = /[1-9]/.test(ip) ? ip.replace(/^0+/, '').length - 1 : -((/^0*/.exec(fp) || [''])[0].length + 1);
    let k; if (m[2]) { const step = P[m[2].toLowerCase()] || +m[2].replace(/,/g, ''); if (!(step >= 1) || !/^10*$/.test(String(step))) return null; k = -(String(step).length - 1); }
    else { const n = W[String(m[3]).toLowerCase()] || +m[3]; k = /^dec/i.test(m[4]) ? n : n - 1 - mag; }
    if (k >= fp.length) return +s; const D = +(ip + fp), drop = Math.pow(10, fp.length - k); if ((ip + fp).length > LEVELS_.digitsExact || !Number.isSafeInteger(D * 2)) return null; /* whole numbers, held exactly */
    let q = Math.floor(D / drop); if (2 * (D - q * drop) >= drop) q += 1; return +(q + 'e' + (-k)); },
  /* an exact root only (the square root of 64 is 8; of 50, no key: its rounding is the scheme's) */
  root: m => { const k = /^cube/i.test(m[1]) ? 3 : 2, n = +m[2], r = Math.round(Math.pow(n, 1 / k)); return Math.pow(r, k) === n ? r : null; },
  /* a reciprocal that is a short exact decimal (1/1.6 = 0.625; 1/3: no key) */
  reciprocal: m => { const n = +m[1]; if (!n) return null; const v = +(1 / n).toPrecision(12); return v * n === 1 ? v : null; }, /* exact: 1/3 held to 12 figures times 3 is not 1 */
  /* an amount shared in a ratio: every share (in order), the larger or smaller, or the share of the one named as receiving it */
  share: m => { const R = [m[5], m[6], m[7]].filter(Boolean).map(Number), T = R.reduce((a, b) => a + b, 0), amt = +m[4], rest = String(m[8] || '').toLowerCase();
    if (!T) return null; const S = R.map(r => amt * r / T), names = [m[1], m[2], m[3]].filter(Boolean).map(n => n.toLowerCase());
    if (!rest) return S; if (/^work out the value of the larger share\.?$/.test(rest)) return Math.max(...S); if (/^work out the value of the smaller share\.?$/.test(rest)) return Math.min(...S);
    const w = /^(?:work out )?how (?:much(?: money)?|many sweets) (?:does )?([a-z]+) (?:receives?|gets?|have|has)\??\.?$/.exec(rest); if (!w || names.length !== R.length) return null;
    const i = names.indexOf(w[1]); return i < 0 ? null : S[i]; },
  /* a rectangle's area or perimeter, both sides in one unit (a mixed pair: no key) */
  rectangle: m => (m[2] !== m[4] ? null : /^area/i.test(m[5]) ? +m[1] * +m[3] : 2 * (+m[1] + +m[3])),
  /* money invested: its value or the interest, to the penny (half up on the pence, as a bank rounds) */
  interest: m => { const P = +(m[2] || m[6]), n = +(m[3] || m[7]), r = +(m[4] || m[9]) / 100, simple = /simple/i.test(m[5] || m[8] || ''), whole = /value of/i.test(m[0]);
    const v = simple ? P * (1 + r * n) : P * Math.pow(1 + r, n), pence = Math.round(+(v * 100).toPrecision(12)) / 100; return whole ? pence : +(pence - P).toFixed(2); },
  /* the mean, median or range of the numbers a question lists (62, 55, 40, 59); a mean that does not end within two places: no key (its rounding is the scheme's) */
  average: m => { const ns = String(m[1]).split(/\s*,\s*(?:and\s+)?|\s+and\s+/).map(Number).filter(n => isFinite(n)); if (ns.length < 3) return null; const s = ns.slice().sort((a, b) => a - b);
    if (/^range/i.test(m[2])) return s[s.length - 1] - s[0]; if (/^median/i.test(m[2])) return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    const v = ns.reduce((a, b) => a + b, 0) / ns.length; return Math.round(v * 100) === +(v * 100).toPrecision(12) ? v : null; },
  convert: (m, lines, D) => { const U = {}; (D && D.rows || []).filter(r => r.kind === 'unit').forEach(r => String(r.names).split('/').forEach(n => { U[n.trim()] = r; }));
    const a = U[m[2].toLowerCase()], b = U[m[3].toLowerCase()]; return a && b && a.of === b.of ? +m[1] * a.size / b.size : null; } };
function markComputed_(html, D) {
  const H = String(html || ''), FR = /<sup>\s*([^<]+?)\s*<\/sup>\s*(?:&frasl;|\/|\u2044)\s*<sub>\s*([^<]+?)\s*<\/sub>/g;
  if (/[<&√∛]/.test(H.replace(FR, '').replace(MARK_TAGS, '').replace(/&(?:times|divide|minus|nbsp|pound|sup2|rsquo|apos|#39);/g, ''))) return null;
  const lines = markLines_(H.replace(FR, ' (($1)/($2)) ').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&minus;/g, '-').replace(/&pound;/g, '£').replace(/&(?:rsquo|apos|#39);/g, "'").replace(/&sup2;|²/g, '^2'))
    .split('\n').map(l => l.replace(/\s+/g, ' ').trim().replace(/(\d+)\s+\(\((\d+)\)\/\((\d+)\)\)/g, '($1+$2/$3)')).filter(Boolean), t = lines.join(' ');
  for (const r of (D && D.rows || []).filter(r => r.kind === 'compute')) { const m = new RegExp(r.pattern, 'i').exec(t), op = m && MARK_OPS[r.op];
    if (!op) continue; const v = op(m, lines, D), list = [].concat(v == null ? [] : v); if (list.length && list.every(n => isFinite(n))) return Array.isArray(v) ? list.map(n => +n.toPrecision(12)) : +v.toPrecision(12); }
  return null;
}
/* AN ALGEBRA KEY FROM THE QUESTION'S OWN EXPRESSION (rows of kind `compute` with op simplify, expand or factorise; js/shared-marking.js
   algKeyOf_): the expression in the form asked, as `rule: simplest <form> E`, which takes any equal answer in that form. Where the scheme
   gives a key, the rule is given only where the key is equal to it and in that form too (two sources, one mechanical); otherwise null and
   the scheme's key marks alone. Words, a root or a power the page drew in a way not read here leave it null. because: owner */
const ALG_OPS = { simplify: 1, expand: 1, factorise: 1 };
function markAlgebraKey_(x, D) {
  const t = markAlgText_(x && x.html); if (!t) return null;
  for (const r of (D && D.rows || []).filter(r => r.kind === 'compute' && ALG_OPS[r.op])) { const m = new RegExp(r.pattern, 'i').exec(t); if (!m) continue;
    const e = m[1].trim(); /* words are no algebra: a run of four letters, or a short word, ends it (x(x+2) where x is…) */
    if (/[a-z]{4,}/i.test(e) || /\b(?:is|in|of|to|and|the|for|by|as|an|at|if|or|on|be|it|so|use|you|then|give|show|where|when|hence|form|its)\b/i.test(e)) return null;
    const s = algKeyOf_(r.op, e); if (!s) return null; const rule = 'rule: simplest ' + r.op + ' ' + s;
    if (x.answer == null) return rule;
    const k0 = String(x.answer).split(/&mdash;|—/)[0], k = markAlgText_(k0) || k0, R = markAlgebra_('simplest', r.op + ' ' + s, k, 1);
    return R && R.marks === 1 ? rule : null; }
  return null;
}
/* A RULE MARKS ONLY WHERE IT SCORES ITS OWN KEY (owner, 7 Dec: a scheme the engine can not yet read says "Can not be marked yet", never a
   wrong score): the key's words before its explanation, the key, or a plain accept must get full marks by the rule. An essay's rule (levels,
   PEEL) marks an essay, not a key, and stands when its type's rule set is held. because: owner */
function markRuleSelf_(rule, x, A, D) {
  if (/^\s*rule:\s*(?:levels|peel|quote|length|accuracy)\b/i.test(rule)) return !!markRule_(rule, LEVELS_.probe, x, A ? A.or : '|', D, '');
  const key = x && x[A ? A.key : 'answer'], forms = [String(key || '').split(/&mdash;|—/)[0], key].concat(
    /* a key computed from the question's own numbers (markTypeRule_, tools/lib/mark-import.js) with no scheme key: its own values are its key */
    key == null && /^\s*rule:\s*count \d+,\s*(?:each|at 1) eq /i.test(rule) ? [[...String(rule).matchAll(/\beq (-?[\d.]+(?:e-?\d+)?)/g)].map(m => m[1]).join(', ')] : key == null && /^\s*rule:\s*(?:equiv|simplest)\s/i.test(rule) ? [String(rule).replace(/^\s*rule:\s*(?:equiv|simplest(?:\s+(?:simplify|expand|factori[sz]e))?)\s+/i, '')] : []).concat(String(x && x[A ? A.accept : 'accept'] || '').split(A ? A.or : '|').filter(a => !/^\s*rule:/i.test(a)))
    .filter(f => f && String(f).trim());
  return forms.some(f => { const r = markRule_(rule, f, x, A ? A.or : '|', D, ''); return r && r.marks >= r.of; });
}
/* THE RULES OF A QUESTION read by the engine: its accept's `rule:` parts other than expr/eqn (shared-marking.js reads those). */
const markRulesOf_ = (x, A) => String(x && x[A ? A.accept : 'accept'] || '').split(A ? A.or : '|').map(s => s.trim()).filter(s => /^rule:/i.test(s) && !/^rule:\s*(?:expr|eqn|ft)\b/i.test(s)); /* `rule: ft` is read with the earlier parts' answers alone (markFollow_) */
/* CAN THE CODE MARK IT (ONE DECISION, owner 9 Dec: one path per job): a typed key, a rule the engine reads, or the rule its question type gives.
   The site (js/learn.js learnMarkable_, which adds drawn keys) and the importer (tools/lib/mark-import.js markable) both ask here; held by
   tools/checks/one-markable.js. `A`: the question's ask (its key and accept details); none: answer and accept. */
const markKeyed_ = (x, A, D) => !!x && (x[A ? A.key : 'answer'] != null || !!markRulesOf_(x, A).length || !!markTypeRule_(x, D));
/* THE ONE MARKER'S ENTRY FOR A TYPED ANSWER (owner, 9 Dec: one marker; no AI in marking; never a wrong score): the site (js/learn.js
   learnMarkOf_) and an emailed sheet's entry (js/shared-print.js sheetMarkPure_) both mark here. `A` the question's ask (key, accept, or);
   `D` the marking data (null until loaded, or where none is held: levels and PEEL rules are then not read). markAnswer_ gives true (right),
   false (wrong) or null ("Can not be marked yet"). because: owner */
function markCheck_(x, given, A, line) { /* `line`: one line of a longer answer, its working not read as the answer */ /* the question's words: is a letter on a number algebra or a unit */
  const g = String(given == null ? '' : given), is = t => markTyped_(t, x[A.key], x[A.accept], A.or, x.html) || markEqualForm_(x, t, A);
  if (markDenies_(g, is)) return false;
  if (/^\s*[-−]?\d+\s*(?:\.{3}|…)\s*$/.test(g)) return false; /* "2..." is 2 and more, cut short: never the whole number 2 (a decimal cut short, 46.98..., is read by markFormsOf_) */ /* "not 12" says the key is not the answer */
  if (is(g)) return true;
  if (markEntriesSame_(x, g, A) || markInRange_(x, g, A)) return true;
  if (markUnitLeft_(x, g, A) || markAcceptRange_(x, g, A)) return true; /* 5 for "5 litres"; 67° for "65 to 69" */ /* ticks, pairs, labels, sequences and cells, as the owner's typed forms */
  const said = g.replace(MARK_SAID_, ''); if (said !== g && said.trim() && [said.trim(), markArticleless_(said)].some(is)) return true; /* "the answer is -5" */
  const h = markReasonHead_(g); if (h && [h, markArticleless_(h)].some(is)) return true;
  if (markArticleless_(g) !== g.trim() && is(markArticleless_(g))) return true; /* "the mitochondria" */
  if (!line && markChainLast_(g, is)) return true; /* "24/36 = 2/3": working, then the answer */
  if (markFormsOf_(g).some(is)) return true; /* the same answer written another way: m s⁻¹, "about", "x =" on a value */
  if (!line && markBoth_(g, is)) return true; /* "13/20 (0.65)": an answer and its other form */
  const kept = g.replace(MARK_DENY_, '').trim(); return kept !== g.trim() && !!kept && is(kept); } /* "12, not 15": what is left once the denied is gone 
/* THE SAME ANSWER WRITTEN ANOTHER WAY (audit, 29 Dec, each a key's own answer typed as printed and scored wrong): a unit with a negative power
   (3.09 m s⁻¹, ms^-1, mol dm^-3) is that unit over its base (m/s, mol/dm^3); a lead word of estimate (about, approx., roughly, ≈) costs
   nothing; a letter set equal to a value of numbers alone (u = 7 1/2, x = −5 ± √10, = 8/19) is that value; a decimal cut short (46.98...) is its
   figures (2... is not 2); ÷ in algebra is a fraction bar; "f⁻¹(x) =" before an inverse is its name; two values joined by "or" are the two the key lists (x = 2.5, x = −1). A value with a letter keeps its
   "n =" (n = 4n − 3 stays wrong). Each form is marked as typed; none is a new answer. tools/checks/key-self.js */
const markFormsOf_ = (g, deep) => { const t = String(g == null ? '' : g).trim(), out = [];
  const si = t.replace(/\s*([a-zμ]+)\s*(?:\^\s*)?[-−–]\s*([1-3])(?![\d.])/gi, (m, u, n) => '/' + u + (n === '1' ? '' : '^' + n)).replace(/(\d)\s*([a-zμ]+)\//i, '$1 $2/');
  if (si !== t) out.push(si);
  const ab = t.replace(/^(?:about|approx(?:imately|\.)?|roughly|around|≈|~)\s*/i, ''); if (ab !== t && ab) out.push(ab);
  const cut = t.replace(/(\d\.\d+)(?:\.{3}|…)/g, '$1'); if (cut !== t) out.push(cut); /* 46.98...° is 46.98° */
  const dv = t.replace(/÷/g, '/'); if (dv !== t && /[a-z]/i.test(t)) out.push(dv); /* (y − a) ÷ 7 is (y − a)/7, marked as typed */
  const inv = t.replace(/^\s*f\s*\^?\s*[-−]\s*1\s*\(\s*x\s*\)\s*=\s*/i, ''); if (inv !== t && inv) out.push(inv); /* f⁻¹(x) = (x + 1)/3 is its expression */
  const ors = t.split(/\s+or\s+/i); if (ors.length > 1 && ors.every(o => /\d/.test(o))) out.push(ors.join(', ')); /* x = 2.5 or x = −1: the two values the key lists */
  const P = t.split(/\s*(?:,|\band\b|\bor\b)\s*/i), pv = P.map(p => (/^(?:[a-z]\s*(?:=|≈)\s*)?([^=≈a-z]*\d[^=≈a-z]*)$/i.exec(p) || [])[1]);
  if (P.length > 1 && pv.every(Boolean) && /[=≈]/.test(t)) out.push(pv.map(v => v.trim()).join(', ')); /* y = 8 or y = −1/2, x ≈ 2.7 and x ≈ −0.7: the values */
  const eq = /^\s*(?:[a-zα-ω]\s*)?=\s*([^=a-zα-ω]+)$/i.exec(t); if (eq && /\d/.test(eq[1])) out.push(eq[1].trim());
  return deep ? out : out.concat(...out.map(f => markFormsOf_(f, true))); }; /* and one written two ways (about 2.5 m s⁻²) */
/* AN ANSWER WITH ITS OTHER FORM IN BRACKETS (13/20 (0.65), 9/15 (= 3/5), 2.8 m² (or 28,000 cm²)): right when both are right, or one right and
   the other of its value; a wrong form beside a right one is two answers, and stays wrong. The bracket stands apart (a space before it) and
   says something else: 2(2) is 2 × 2 (tools/checks/wrong-awards.js). */
const markBoth_ = (g, is) => { const m = /^([^()]*[^()\s])\s+\(\s*(?:=|or\s+)?\s*([^()]+?)\s*\)\s*$/i.exec(String(g == null ? '' : g)); if (!m) return false;
  const a = m[1].trim(), b = m[2].trim(); if (markPlain_(a) === markPlain_(b)) return false; /* 2 (2) may be 2 × 2: no second form */
  const A = is(a) || markFormsOf_(a).some(is), B = is(b) || markFormsOf_(b).some(is);
  if (A && B) return true; const va = markArith_(a), vb = markArith_(b);
  return (A || B) && va !== null && vb !== null && Math.abs(va - vb) <= 1e-9 * Math.max(1, Math.abs(va)); };
/* WORKING WRITTEN AS ONE LINE OF EQUAL SIDES (audit, 29 Dec: 5-a-day "24/36 = 2/3", 9MA0 "73/365 = 0.2", "7 × 36 = 252" all scored wrong
   against their own keys): the last side is the answer when it is right and every side before it is plain arithmetic of the same value; a
   side with a letter (n = 4n − 3) or of another value (5 = 2/3) is not working, and the line is marked as typed. tools/checks/key-self.js */
const markArith_ = t => { const r = /\d/.test(t) ? markExprRead_(t) : null; if (!r || r.vars.length) return null; const v = r.f({}); return isFinite(v) ? v : null; }; /* a side of numbers alone, its value */
/* (30 Dec) and with ≈, and where the calculation is the answer: 9MA0 "34/365 ≈ 0.0932", 5-a-day "6 × (7 + 3) − 8 = 52" */
const markChainLast_ = (g, is) => { const h = String(g).replace(/<[^>]*>/g, ' '), S = h.split(/=|≈/).map(t => t.trim()); if (S.length < 2 || /[,;\n]/.test(g) || S.some(t => !t)) return false;
  /* the answer is the last side, or the first where the question asks for the calculation itself (6 × (7 + 3) − 8 = 52); ≈ allows the last
     side's own rounding (34/365 ≈ 0.0932) */
  const last = S[S.length - 1], v = markArith_(last), d = (/\.(\d+)\s*$/.exec(last) || ['', ''])[1].length; if (v === null || !(is(last) || is(S[0]))) return false;
  const tol = /≈/.test(h) ? 0.5 * Math.pow(10, -d) + 1e-12 : 1e-9 * Math.max(1, Math.abs(v));
  return S.slice(0, -1).every(t => { const u = markArith_(t); return u !== null && Math.abs(u - v) <= tol; }); };
/* EXTRA WORDS AND TWO ANSWERS (owner.json "Questions, answers and marking": words around an answer cost nothing unless they contradict it;
   two answers where one is asked score nothing for that mark; equal values always count). tools/checks/mark-steps.js. because: owner */
/* A KEY DENIED: "not", "isn't", "never" or ≠ just before what would be right on its own */
/* TYPED FORMS OF MANY-PART ANSWERS (owner.json "Questions, answers and marking"): ticked or circled boxes typed in any order; matching typed
   as pairs (A-3, B-1) in any order; labels typed with their letters (A nucleus, B membrane) in any order; an ordering typed as a sequence
   and table cells typed in reading order, where order is the answer. Entries are split at commas, semicolons, "and", slashes between words
   and line breaks; each entry compared as plain words (markPlain_), a number by value. The key's head names the entries. */
const markEntries_ = t => String(t == null ? '' : t).replace(/<[^>]+>/g, ' ').split(/\s*[,;\n]\s*|\s+and\s+|\s+\/\s+/i).map(i => i.trim()).filter(Boolean);
const markPair_ = i => { const m = /^\(?([a-z]|\d{1,2})\)?\s*(?:[-–—→:=]|\s)\s*(.+)$/i.exec(i) || /^([a-z])(\d{1,2})$/i.exec(String(i).trim()); return m ? m[1].toLowerCase() + '\u0001' + markEntryNorm_(m[2]) : null; };
const markEntryNorm_ = i => { const n = markLineNums_(i); return n.length === 1 && /^[-−]?[\d.,\s/]+$/.test(String(i).trim()) ? 'n' + n[0] : markPlain_(i); };
function markEntriesSame_(x, g, A) {
  if (x._ruled || markRulesOf_(x, A).length) return false; /* a rule the scheme gives (ordered, set, count…) marks it */
  if (/[()[\]{}]/.test(markPlain_(markKeyHead_(x[A.key])) + g)) return false; /* coordinates, vectors, intervals: their own order, marked as typed */
  const K = markEntries_(markKeyHead_(x[A.key])), G = markEntries_(g); if (K.length < 2 || G.length !== K.length) return false;
  const kp = K.map(markPair_), gp = G.map(markPair_);
  if (kp.every(Boolean) && gp.every(Boolean)) return kp.slice().sort().join('\u0002') === gp.slice().sort().join('\u0002'); /* pairs and labels: any order */
  const k = K.map(markEntryNorm_), v = G.map(markEntryNorm_);
  if (/\b(?:order|sequence|rank|arrange|complete the table|table)\b/i.test(markPlain_(x.html || ''))) return k.join('\u0002') === v.join('\u0002'); /* an order, or cells in reading order */
  if (k.some(i => /^n/.test(i))) return k.join('\u0002') === v.join('\u0002'); /* numbers listed keep their order: cells, values in turn */
  return k.slice().sort().join('\u0002') === v.slice().sort().join('\u0002'); /* ticks and circles: any order */
}
/* A NUMBER TYPED WITHOUT ITS UNIT WORD (audit, 30 Dec: 1MA1 2F "5" for "5 litres", 1F "64" for "64 minutes", the unit printed on the answer
   line, scored wrong): a lone number, no letter typed, is the key's "N unit" where the unit is a word (two or more letters: one letter may be
   algebra) or a symbol (°, %). A READ-OFF RANGE AS AN ACCEPT ("65 to 69"): one number typed inside it, its unit aside, where the
   key's own number lies inside. tools/checks/key-self.js */
const markUnitLeft_ = (x, g, A) => { const t = markBare_(g); if (!t || /[a-z]/i.test(String(g).replace(/[°%]/g, ''))) return false; const n = markOneNum_(t); if (n === null) return false;
  return [markKeyHead_(x[A.key])].concat(String(x[A.accept] == null ? '' : x[A.accept]).split(A.or || '|')).map(a => markPlain_(a))
    .some(a => { const m = /^(-?\d+(?:\.\d+)?)\s*([a-z]{2,}(?:\s+[a-z]{2,})?|°|%)$/.exec(a.replace(/−/g, '-')); return m && Math.abs(+m[1] - n) < 1e-9; }); };
const markAcceptRange_ = (x, g, A) => { const k = markLineNums_(markStepText_(markKeyHead_(x[A.key]))), t = String(g).replace(/[°%]|\s*[a-z]+(?:\s*\^?\s*[-−]\s*\d)?\s*$/gi, '').trim(), n = /[a-z]/i.test(t) ? null : markOneNum_(markBare_(t));
  if (n === null) return false; return String(x[A.accept] == null ? '' : x[A.accept]).split(A.or || '|').some(a => { const r = /^\s*(-?\d+(?:\.\d+)?)\s*to\s*(-?\d+(?:\.\d+)?)\s*$/.exec(a.replace(/−/g, '-')); if (!r) return false;
    const lo = Math.min(+r[1], +r[2]), hi = Math.max(+r[1], +r[2]); return (!k.length || k.some(v => v >= lo && v <= hi)) && n >= lo - 1e-9 && n <= hi + 1e-9; }); };
/* A READ-OFF WITHIN THE SCHEME'S RANGE (owner.json: a value read from a figure accepts the scheme's range): the scheme's own words "accept
   4.1 to 4.3", "allow 4.1–4.3", "range 4.1 to 4.3", "accepts a range of roughly 12 to 14", one number typed inside it, ends included; only where the key is one number inside that range (a range of facts is no tolerance). */
const MARK_RANGE_ = /\b(?:(?:accepts?|allows?)\s+(?:a\s+range\s+of\s+(?:roughly\s+)?)?|range\s+(?:of\s+(?:roughly\s+)?)?)(?:any\s+)?(?:(?:answers?|values?)\s+)?(?:(?:in\s+the\s+range|between|from)\s+)?(-?\d+(?:\.\d+)?)\s*(?:to|–|—|-|and)\s*(-?\d+(?:\.\d+)?)(?![\d.×÷*\/^])/i;
const markInRange_ = (x, g, A) => { const r = MARK_RANGE_.exec(markStepText_(String(x[A.key] == null ? '' : x[A.key]).split(/&mdash;|—/).slice(1).join(' ')));
  const k = markLineNums_(markStepText_(markKeyHead_(x[A.key]))), lo = r && Math.min(+r[1], +r[2]), hi = r && Math.max(+r[1], +r[2]);
  if (!r || k.length !== 1 || k[0] < lo || k[0] > hi) return false; /* the range is the key's own tolerance only where it holds the key's one number */
  const n = markOneNum_(markBare_(g)); return n != null && n >= Math.min(+r[1], +r[2]) - 1e-9 && n <= Math.max(+r[1], +r[2]) + 1e-9; };
/* A BRACKET LEFT OPEN: "2(x = 9)" cut at its = or its "because" leaves "2(x", no answer of its own */
const markOpen_ = t => (String(t).match(/\(/g) || []).length - (String(t).match(/\)/g) || []).length;
/* WORDS THAT ONLY INTRODUCE AN ANSWER */
const MARK_SAID_ = /^\s*(?:(?:so|therefore)\s+)?(?:(?:the|my)\s+)?(?:final\s+)?(?:answer|result|value)\s*(?:is|=|:)\s*|^\s*(?:it|that)(?:'s|\s+is)\s+/i;
const MARK_DENY_ = /,?\s*(?:\bnot\b|\bisn'?t\b|\bnever\b|≠)\s*(?:equal(?:s)?(?:\s+to)?\s*|=\s*)?([^\s,;]+)/gi;
const MARK_DENY_ALL_ = /(?:\bnot\b|\bisn'?t\b|\bnever\b|≠)\s*(?:equal(?:s)?(?:\s+to)?\s*|=\s*)?([^,;]+)/gi; /* all it denies, to the clause's end: "not miss henderson" denies Henderson too */
const markDenies_ = (g, is) => [...String(g).matchAll(MARK_DENY_)].some(m => is(m[1].replace(/[.!?]+$/, '')))
  || [...String(g).matchAll(MARK_DENY_ALL_)].some(m => { const w = m[1].trim().replace(/[.!?]+$/, '').split(/\s+/); return w.some((_, i) => i && is(w.slice(i).join(' '))) || is(w.join(' ')); });
/* THE ANSWER BEFORE ITS REASON: "12 because 3 × 4 = 12", "12, since …": the words before the reason, where the reason does not offer another */
const markReasonHead_ = g => { const m = /^\s*(.+?)\s*,?\s+(?:because|since|as|as shown by|from|using|by)\b(.*)$/i.exec(String(g)); return m && !/\bor\b/i.test(m[2]) && markOpen_(m[1]) <= 0 ? m[1].replace(/^(?:the answer is|answer\s*[:=]?|it is|it's)\s*/i, '') : null; };
/* THE ANSWER INSIDE ITS WORDS (owner: extra words around an answer cost no marks unless they contradict it): the words said before it
   ("the answer is", "it is"), its reason after it (markReasonHead_) and an article before a named noun ("the mitochondria") taken off.
   A denial or a second answer is still read on the whole (markDenies_, markHedge_). tools/checks/mark-said.js */
const markArticleless_ = t => String(t).trim().replace(/^(?:the|an?)\s+(?=[A-Za-z]{2})/i, '').replace(/[.!]+$/, '').trim(); /* an article before a named noun */
const markCore_ = g => { let t = String(g == null ? '' : g).trim(); t = t.replace(MARK_SAID_, '').trim(); t = markReasonHead_(t) || t; return markArticleless_(t); };
/* THE FINAL ANSWER OF A WORKING: its last line's value after its last "=" (a single line too, "80 − 12 = 68, 68 − 5 = 63"), null for one plain line */
const markFinal_ = t => { const L = String(t == null ? '' : t).split('\n').map(l => l.trim()).filter(Boolean); if (!L.length) return null; const l = L[L.length - 1], i = l.lastIndexOf('=');
  return i >= 0 ? (markOpen_(l.slice(0, i)) > 0 ? null : l.slice(i + 1).replace(/^[\s,]+|[\s.]+$/g, '') || null) : L.length > 1 ? l : null; };
/* RIGHT AS WRITTEN: its first line, or its working's final answer */
const markCheckAny_ = (x, t, A) => markCheck_(x, String(t == null ? '' : t).split('\n')[0], A, /\n/.test(String(t == null ? '' : t))) || (f => !!f && markCheck_(x, f, A))(markFinal_(t));
/* THE NUMBERS A LINE SAYS (a thousands comma, a decimal point; − as minus) */
const markLineNums_ = t => markNums_(String(t).replace(/[−–]/g, '-').replace(MARK_THOU_, '$1'));
/* TWO ANSWERS WHERE ONE IS ASKED: a line offering two or more different values as alternatives ("12 or 15", "12 maybe 15"; with `list`, where the whole answer is one value, "12, 15" and "12 and 15" too); a calculation is working, never alternatives */
const markHedge_ = (t, list) => { const T = String(t == null ? '' : t); if (/[=×÷+]|\d\s*[-−]\s*\d/.test(T)) return false; /* a calculation is working, not alternatives */
  const parts = T.split(list ? /\s+or\s+|\s+and\s+|,\s+|;\s*|\s+maybe\s+|\s+possibly\s+|\s*\/\s+/i : /\s+or\s+|\s+maybe\s+|\s+possibly\s+/i).map(p => markLineNums_(p)).filter(n => n.length);
  if (parts.length < 2) return false; const v = parts.map(n => n[n.length - 1]); return v.some(a => !markSame_(a, v[0])); };
/* ONE KEY NUMBER ASKED: the key's head says one number */
const markOneAsked_ = k => markLineNums_(markKeyHead_(k) || '').length === 1;
/* EACH MARK ITS OWN STEP (owner.json: multi-mark maths and science award each mark for its own checkable step as the scheme lists it): a key
   whose worked line names its marks (M1 for 80 × 0.15 = 12, M1 80 − 12 = 68, A1 63, B1 …) is read one line a mark. An M (method, P process,
   C communication) line is met by its calculation shown, on the scheme's numbers or on the student's own from an earlier step, or by its
   value shown in the working; an A (accuracy) line by its value as the final answer (or shown), only once the M lines before it are met, its
   own figures followed through where it says ft; a B line on its own, anywhere. Only a scheme set out one short line a mark (no prose,
   no alternatives); one told in prose is read by its worked values (markWorkSteps_). A final line offering two answers ("63 or 68") earns no A mark
   and its values no step. Null where the scheme names no marks, or its lines do not add up to the question's. tools/checks/mark-steps.js. because: owner */
/* THE STEP READER'S OWN NUMBERS: the longest line a mark that is still one step; a value's rounding slack; a second point to tell an identity; a step's words said */
const MARK_STEP_ = { line: 48, slack: 0.005, probe: 1.37, says: 80 };
const MARK_CODE_ = /\b([MPCAB])(\d)\b(\s*(?:ft|dep|oe|cao)\b)?/g;
const MARK_TIMES_X_ = /(\d)\s*x\s*(?=\d)/g; /* 3 x 4 typed for 3 × 4 */
const markCalcNorm_ = t => markStepText_(t).replace(/\*/g, '×').replace(/\//g, '÷').replace(MARK_TIMES_X_, '$1×').replace(MARK_THOU_, '$1');
const MARK_CALC_ = /(-?\d+(?:\.\d+)?)\s*([+\-×÷])\s*(-?\d+(?:\.\d+)?)(?:\s*=\s*(-?\d+(?:\.\d+)?))?/g;
const markCalcs_ = t => [...markCalcNorm_(t).matchAll(MARK_CALC_)].map(m => ({ a: +m[1], op: m[2], b: +m[3], r: m[4] != null ? +m[4] : null }));
const markCalcVal_ = c => c.op === '+' ? c.a + c.b : c.op === '-' ? c.a - c.b : c.op === '×' ? c.a * c.b : c.b ? c.a / c.b : NaN;
const markNear2_ = (a, b) => a != null && b != null && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)) + MARK_STEP_.slack * (Math.abs(b) >= 1 && !Number.isInteger(b) ? 1 : 0);
/* A SOLVED EQUATION'S WORKING (owner.json: method shown in typed working is counted): where the question asks to solve one equation in one
   letter and the key is that letter's value, each line of the working that is a new equation still true at the key's value (not an identity,
   not the question's own equation again) is a step shown, at most one fewer than the marks; a line false at the value, and the lines built on
   it, show nothing. Null where the question is not such a solve. tools/checks/mark-steps.js. because: owner */
function markSolveSteps_(x, typed, of) {
  if (!(Number(of) > 1) || x == null || x.answer == null || !/\bsolve\b/i.test(markStepText_(x.html || ''))) return null;
  const k = /^\s*([a-z])\s*=\s*(-?\d+(?:\.\d+)?)\s*$/i.exec(markStepText_(markKeyHead_(x.answer)).replace(/\s+/g, ' ')); if (!k) return null;
  const c = k[1].toLowerCase(), v = +k[2], at = (r, t) => { const o = {}; o[c] = t; return r.L.f(o) - r.R.f(o); };
  const asked = markAlgRels_(x.html || '').filter(r => r.vars.length === 1 && r.vars[0] === c), seen = [], met = [];
  String(typed == null ? '' : typed).split('\n').forEach(line => markAlgRels_(line).forEach(r => {
    if (r.rel !== '=' || r.vars.length !== 1 || r.vars[0] !== c) return;
    if (Math.abs(at(r, v)) > 1e-6 * Math.max(1, Math.abs(r.R.f({ [c]: v })))) return; /* false at the answer */
    if (Math.abs(at(r, v + MARK_STEP_.probe)) < 1e-9) return; /* true everywhere: no step */
    const sp = markAlgSpelt_(r.says); if (asked.some(q => markAlgSpelt_(q.says) === sp) || seen.indexOf(sp) !== -1) return;
    if (new RegExp('^' + c + '=-?[\\d.]+$').test(sp)) return; /* the answer itself is the final line, not a step */
    seen.push(sp); met.push(r.says); }));
  return met.length ? { marks: Math.min(Number(of) - 1, met.length), of: Number(of), level: 0, met, missed: [] } : null;
}
function markCodesOf_(scheme, of) {
  const t = markCalcNorm_(String(scheme == null ? '' : scheme).split(/&mdash;|—/).slice(1).join(' ')), at = [...t.matchAll(MARK_CODE_)];
  if (!at.length || markWords_(t.slice(0, at[0].index)).length > 2) return null; /* a scheme told in prose is read by its worked values instead (markWorkSteps_) */
  const bodies = at.map((m, i) => t.slice(m.index + m[0].length, i + 1 < at.length ? at[i + 1].index : t.length).replace(/^\s*(?:for|:)?\s*/i, '').replace(/[\s,;.]+$/, ''));
  if (bodies.some(b => b.length > MARK_STEP_.line || markCalcs_(b).length > 1 || /\bor\b/i.test(b))) return null; /* one short line a mark, one calculation, no alternatives */
  const steps = at.map((m, i) => { const body = bodies[i], c = markCalcs_(body)[0] || null;
    const ns = markLineNums_(body.replace(MARK_CALC_, ' ')), r = c ? (c.r != null ? c.r : markCalcVal_(c)) : ns.length ? ns[ns.length - 1] : null;
    return { code: m[1], w: +m[2], ft: /ft/.test(m[3] || '') || /\bft\b/.test(body), calc: c, r, says: (m[0] + ' ' + body).trim().replace(/[,;.]+$/, '').slice(0, MARK_STEP_.says) }; });
  if (steps.reduce((n, s) => n + s.w, 0) !== Number(of) || steps.some(s => s.r == null || !isFinite(s.r))) return null;
  return steps;
}
function markCodes_(scheme, typed, of) {
  const steps = markCodesOf_(scheme, of); if (!steps) return null;
  const L = String(typed == null ? '' : typed).split('\n').map(l => l.trim()).filter(Boolean), last = L.length ? L[L.length - 1] : '';
  const hedged = markHedge_(markFinal_(typed) || last), work = (hedged ? L.slice(0, -1).concat(last.slice(0, Math.max(0, last.lastIndexOf('=')))) : L).join('\n'), /* a hedged final line keeps only its working */ calcs = markCalcs_(work), vals = markLineNums_(work);
  const fin = hedged ? null : (f => { const n = markLineNums_(f || ''); return n.length ? n[n.length - 1] : null; })(markFinal_(typed) || last);
  const said = v => vals.some(n => markNear2_(n, v)), own = []; /* own[i]: the student's value for step i, where their working gives one */
  const same = (c, d) => c.op === d.op && (markNear2_(c.a, d.a) && markNear2_(c.b, d.b) || /[+×]/.test(c.op) && markNear2_(c.a, d.b) && markNear2_(c.b, d.a));
  const met = [], missed = []; let got = 0, mOk = true;
  steps.forEach((s, i) => {
    let ok = false, mine = null;
    if (s.calc) { const hit = calcs.find(c => same(c, s.calc)); if (hit) { ok = true; mine = hit.r != null ? hit.r : markCalcVal_(hit); } }
    if (!ok && (s.code !== 'A' || s.ft) && s.calc) { /* on their own figures: a scheme number that is an earlier step's value, the student's value for it in its place */
      const subs = [s.calc.a, s.calc.b].map(n => { const j = steps.findIndex((p, k) => k < i && markNear2_(p.r, n)); return j >= 0 && own[j] != null ? own[j] : n; });
      const mineC = { a: subs[0], op: s.calc.op, b: subs[1] }, hit = (subs[0] !== s.calc.a || subs[1] !== s.calc.b) && calcs.find(c => same(c, mineC));
      if (hit) { ok = true; mine = hit.r != null ? hit.r : markCalcVal_(hit); }
      else if (s.code === 'A' && s.ft && fin != null && markNear2_(fin, markCalcVal_(mineC))) { ok = true; mine = fin; } }
    if (!ok && s.code !== 'A' && said(s.r)) { ok = true; mine = s.r; }
    if (!ok && s.code === 'A' && (markNear2_(fin, s.r) || said(s.r))) { ok = true; mine = s.r; }
    if (ok && s.code === 'A' && !mOk && !s.ft) ok = false; /* an accuracy mark rests on the method before it */
    if (s.code === 'M' || s.code === 'P') mOk = mOk && ok;
    own[i] = mine; if (ok) { got += s.w; met.push(s.says); } else missed.push(s.says); });
  return { marks: Math.min(Number(of), got), of: Number(of), level: 0, met, missed };
}
/* EVERY ANSWER MARKED BY CODE (owner, 24 Dec, owner.json): where nothing above is sure, the scheme's own words mark it (js/mark-words.js
   markWordsMark_: its points' key terms, numbers, quotes; level bands by measured form), capped at the question's marks; null only where the
   scheme gives nothing to check or that module is not loaded. `D.lex` an open lexicon (word -> synonyms), where held. because: owner */
/* THE SCHEME AND ITS EXTRAS, EACH IN ITS ROLE (owner, 25 Dec: marking derives from the published scheme, never hand-set weights): the key is
   the scheme (its levels and points set the bar); the scheme's points, its mark words, the examiner's notes, what its examiner report says the best answers did (tools/gen/paper-reports.js) and an essay rule's indicative
   points are extras that can add credit, never raise the bar. */
const markExtras_ = (x, A) => [x.scheme_points, x.mark_words, x.examiner_note, x.examiner_report].filter(s => typeof s === 'string' && s.trim())
  .concat(markRulesOf_(x, A).filter(r => /^\s*rule:\s*(?:levels|peel)\b/i.test(r)).map(r => r.split(';').slice(1).map(p => '• ' + p.replace(/\s*\/\s*/g, ' / ')).join('\n'))).join('\n');
const markWordsOr_ = (x, A, typed, D) => typeof markWordsMark_ !== 'function' || x[A.key] == null ? null : markWordsMark_(x[A.key], typed, Number(x.marks) || 0, D && D.lex, x.source_text || null, x.html || '', markExtras_(x, A), (typeof SHARED_SETTINGS !== 'undefined' && SHARED_SETTINGS.essayModel) || null) || null;
/* A LEVELLED SCHEME IS MARKED FROM ITSELF: where the key prints its levels, the written marker places the answer (an essay rule's own
   hand-weighted rows stand only where the key prints none). */
const markLevelled_ = (x, A) => typeof mwScheme_ === 'function' && x[A.key] != null && !!(mwScheme_(x[A.key], Number(x.marks) || 0) || { levels: [] }).levels.length;
/* A LONG ANSWER MARKED BY ITS SCHEME'S CRITERIA: undefined for a key marked by matching; null where nothing sure marks it; else the marks and the points met. */
function markCriteria_(x, given, A, D) {
  const key = x[A.key];
  if (key == null && !markRulesOf_(x, A).length && !markTypeRule_(x, D)) return undefined; /* no scheme: the rule its import gave, or its type, may mark it */
  /* a last line of strokes is two or more pen points (x,y x,y …); a typed 60,000 is words. */
  const typed = givenInks_(given, true).typed; /* every surface's strokes (js/shared-marking.js givenInks_) */
  /* THE ONE MARKER (docs/derive.md "One marker"): each `rule:` the accept holds, read by js/mark-levels.js markRule_; the best of them
     stands, and what the key or an accept names is full marks. because: owner */
  const src = String(x.lib_has || '').split(/\s+/).filter(f => f && f !== A.key).map(f => markLines_(x[f])).join(' ');
  const held = markRulesOf_(x, A), typed_ = !held.length && markTypeRule_(x, D), rules = typed_ ? [typed_] : held, /* a question with no scheme rule is marked by its type */ sound = rules.filter(r => markRuleSelf_(r, x, A, D));
  if (rules.length && !sound.length && D) return markWordsOr_(x, A, typed, D); /* no rule scores its own key: the scheme's words mark it (js/mark-words.js) */
  if (sound.length && sound.every(r => /^\s*rule:\s*(?:levels|peel|quote|length|accuracy)\b/i.test(r)) && markLevelled_(x, A)) return markWordsOr_(x, A, typed, D);
  const R = sound.map(r => markRule_(r, typed, x, A.or, D, src)).filter(Boolean);
  /* ALGEBRA (js/shared-marking.js markAlgebra_): the key or an accept as typed is full marks; a shape it can not decide can not be marked yet,
     never a wrong score; a 0 from it leaves a held scheme's method marks to be read below. because: owner */
  const alg = sound.length && sound.every(r => /^\s*rule:\s*(?:equiv|simplest)\s/i.test(r)), b = R.length ? R.reduce((p, r) => r.marks / r.of > p.marks / p.of ? r : p) : null;
  const plain = Object.assign({}, x, { _ruled: held.length > 0, [A.accept]: String(x[A.accept] || '').split(A.or).filter(a => !/^\s*rule:/i.test(a)).join(A.or) }); /* the rules are the engine's alone */
  const unequal = alg && R.length && !markOwnWords_(x, typed, A) && R.every(r => !r.marks && !r.met.length && /^equal to /.test(r.missed[0] || '')); /* the algebra found it unequal: the key's words inside it (3(2x − 5) + 1) are no answer */
  const asKey = !unequal && typed.trim() && key != null && markCheckAny_(plain, typed, A);
  if (alg && typed.trim() && (!b || !b.marks)) { if (asKey) { const of = Number(x.marks) || 1; return { marks: of, of, level: 0, met: [], missed: [] }; } if (!b) return null; }
  /* AN OPEN ANSWER MEETING NO POINT (owner: never a wrong score): a points rule's 0 is not sure, so can not be marked yet; a closed answer (a number, a set, an order) keeps its 0. */
  if (b && !b.marks && !asKey && sound.length && sound.every(r => /^\s*rule:\s*points\b/i.test(r))) return markWordsOr_(x, A, typed, D);
  if (b && !(alg && !b.marks && key != null)) return asKey ? { marks: b.of, of: b.of, level: 0, met: b.met.concat(b.missed), missed: [] } : Object.assign({ level: 0 }, b);
  const S = markScheme_(key, x.marks);
  MARK_LEVEL.lastIndex = 0;
  if (!S) { if (MARK_LEVEL.test(markLines_(key)) || /level-marked out of \d/i.test(markLines_(key))) return markWordsOr_(x, A, typed, D); /* a levelled scheme, by its bands or its total alone */
    /* METHOD MARKS (js/mark-levels.js markMethod_): a wrong final answer whose working shows the scheme's written-out M1 calculations earns them */
    const of = Number(x.marks) || 0, K = of > 1 && typed.trim() && !markCheckAny_(x, typed, A) ? markCodes_(key, typed, of) : null, M = K || (of > 1 && typed.trim() && !markCheckAny_(x, typed, A) ? [markSteps_(key, typed, of, x.html), markMethod_(key, typed, of), markSolveSteps_(x, typed, of)].filter(Boolean).sort((p, q) => q.marks - p.marks)[0] || null : null); /* each mark one step where the scheme splits (markSteps_); a scheme naming its marks line by line, by them alone (markCodes_) */
    return K || (M && M.marks > 0) ? M : unequal ? Object.assign({ level: 0 }, b) : undefined; } /* an unequal algebra answer is a sure 0, not left to the key's words */
  /* WHAT THE KEY OR AN ACCEPT ALREADY NAMES IS FULL MARKS (owner, 7 Dec: a key must score itself; "100" against a worked answer's bullets
     scored 0): a scheme's points can only add marks to a typed answer, never take away what matches. because: owner */
  if (!unequal && typed.trim() && markCheckAny_(x, typed, A)) return { marks: S.of, of: S.of, level: 0, met: S.said, missed: [] };
  /* A SCHEME'S POINTS ONLY ADD (owner: never a wrong score): an answer meeting none of its listed points can not be marked yet, never a confident 0. */
  const P = markByScheme_(S, typed, src); return P && P.marks > 0 ? P : markWordsOr_(x, A, typed, D);
}
/* A NUMBER AS ANY LANGUAGE WRITES IT (owner, 22 Dec: any country): a typed answer read as typed, then with its numbers read the comma way
   (1.234,5 and 3,5: a point groups thousands, a comma marks the decimal) and the point way (1,234.5: a comma groups thousands); it is right when
   any reading is. A wrong verdict still rests on the answer as typed. because: world:cldr */
function markReadings_(g) {
  const s = String(g), group = mark => new RegExp('(\\d)\\' + mark + '(?=\\d{3}(?!\\d))', 'g');
  /* a point groups thousands only beside a decimal comma or as two groups (1.234,5; 1.234.567): 19.435 alone stays nineteen point four three five */
  const comma = s.replace(/\d[\d.]*\.\d{3}(?:,\d+|\.\d{3})[\d.,]*|\d+,\d+/g, n => n.replace(group('.'), '$1').replace(/(\d),(\d)/, '$1.$2')), point = s.replace(group(','), '$1');
  return [...new Set([s, comma, point])];
}
/* A NUMBER SAID IN WORDS, AN AMOUNT IN ANOTHER UNIT (owner, 31 Dec: "twelve" scores for 12, "three point five" for 3.5, "3500 cm" for 35 m
   where equal; never a hand-typed table): more readings of an answer, each right only where the marker says so as typed. The words are each
   language's own spell-out words and the units' sizes are Unicode CLDR's (data/number-units.json, tools/number-units-records.js, shipped as
   SHARED_SETTINGS.numberUnits). A run of number words is read as its number (a hundred and a thousand multiply, the joining words are
   skipped, the point word starts the digits); an answer's amount in a unit of the key's kind is read in the key's unit. tools/checks/mark-said.js */
const markNU_ = () => (typeof SHARED_SETTINGS !== 'undefined' && SHARED_SETTINGS.numberUnits) || { words: {}, units: {} };
function markWordNum_(toks, W) { let sign = 1, i = 0, total = 0, cur = 0, any = false, dec = '';
  if (toks[0] === W.minus) { sign = -1; i = 1; }
  for (; i < toks.length; i++) { const t = toks[i];
    if (t === W.point) { const d = toks.slice(i + 1).map(w => W.n[w]); if (!d.length || d.some(v => !(v >= 0 && v <= 9))) return null; dec = d.join(''); break; }
    if (t in W.n) { cur += W.n[t]; any = true; } else if (t in (W.scale || {})) { const v = W.scale[t]; if (v === 100) cur = (cur || 1) * v; else { total += (cur || 1) * v; cur = 0; } any = true; }
    else if (!(W.join || []).includes(t) || i === toks.length - 1) return null; }
  return any ? sign * +(String(total + cur) + (dec ? '.' + dec : '')) : null; }
/* a unit written out (metres, kilometres) as its symbol, so it is the unit it names: "2 metres" is 2 m, never 2 km */
const markUnitSym_ = t => { const UN = markNU_().unitNames || {}; return String(t == null ? '' : t).replace(/(\d)\s*(\p{L}+)/gu, (m, d, w) => (w.toLowerCase() in UN ? d + ' ' + UN[w.toLowerCase()] : m)); };
function markSaidAs_(g, key) { const NU = markNU_(), out = [], s = String(g == null ? '' : g).toLowerCase();
  Object.keys(NU.words || {}).forEach(l => { const W = NU.words[l], is = t => t in W.n || t in (W.scale || {}) || (W.join || []).includes(t) || t === W.point || t === W.minus;
    let hit = false; const r = s.replace(/\p{L}+(?:[\s-]+\p{L}+)*/gu, run => { const T = run.split(/([\s-]+)/), w = T.filter((x, i) => !(i % 2)); let o = '', at = 0;
      while (at < w.length) { let j = at; while (j < w.length && is(w[j])) j++; let e = j, v = null; for (; e > at; e--) { v = markWordNum_(w.slice(at, e), W); if (v != null) break; }
        if (v != null) { o += (o ? ' ' : '') + v; at = e; hit = true; } else { o += (o ? ' ' : '') + w[at]; at++; } } return o; });
    if (hit && r !== s) out.push(r); });
  out.forEach((t, i) => { out[i] = markUnitSym_(t); });
  /* the amount in the key's unit, where both units are of one kind (their CLDR base) */
  const U = NU.units || {}, amt = t => { const m = /(-?\d+(?:\.\d+)?)\s*([a-z]+(?:\/[a-z]+)?)\s*\.?\s*$/.exec(String(t).toLowerCase().replace(/<[^>]*>/g, ' ').trim()); return m && U[m[2]] ? { v: +m[1], u: m[2], at: m.index } : null; };
  const k0 = String(markKeyHead_(key)).toLowerCase().replace(/<[^>]*>/g, ' ').trim(), K = amt(k0) || markSaidAs_.inner || !k0 ? amt(k0) : (markSaidAs_.inner = true, (() => { try { return markSaidAs_(k0, '').map(amt).find(Boolean) || null; } finally { markSaidAs_.inner = false; } })()); if (K) [s].concat(out).forEach(t => { const G = amt(t); if (G && G.u !== K.u && U[G.u][0] === U[K.u][0]) out.push(t.slice(0, G.at) + (+(G.v * U[G.u][1] / U[K.u][1]).toPrecision(12)) + ' ' + K.u); });
  return out; }
function markAnswer_(x, given, verdict, A, D) { /* 3,5 and 3.5 alike: right when any reading is (markReadings_), else as typed */
  /* THE KEY'S UNIT NAMED AS THE ANSWER'S IS (sweep, 1 Jan: the key "3 minutes" scored nothing on "3 minutes": the answer's unit word became
     its symbol, "3 min", the key's stayed a word): the key's unit words read as symbols too (markUnitSym_). tools/checks/key-units-self.js */
  /* (and the accepted answers' too, "64 minutes" in `accept` with the key "<b>64</b> minutes — …": 1 Jan, server-marks) */
  if (x && A) [A.key, A.accept].forEach(f => { if (f && typeof x[f] === 'string') { const k = markUnitSym_(x[f]); if (k !== x[f]) x = Object.assign({}, x, { [f]: k }); } });
  /* A KEY THAT IS A RANGE ("12 to 13 hours", "between 12 and 13", "12–13"): one number typed inside it is right, its unit the key's or none */
  { const R = x && A && A.key ? /^\s*(between\s+)?(-?\d+(?:\.\d+)?)\s*(to|and|–|-)\s*(-?\d+(?:\.\d+)?)\s*(\p{L}*)\s*$/u.exec(String(x[A.key] || '').replace(/<[^>]*>/g, ' ')) : null,
      G = R && /^\s*(-?\d+(?:\.\d+)?)\s*(\p{L}*)\s*$/u.exec(markUnitSym_(given));
    if (R && G && (R[3] !== 'and' || R[1]) /* "a and b" is two answers, only "between a and b" a range (maths audit, 1 Jan: 2411-1H-21b "101.31 and 281.31" gave 180 full marks) */ && +R[2] < +R[4] && (!G[2] || G[2] === R[5]) && +G[1] >= +R[2] && +G[1] <= +R[4]) return true; }
  const g1 = markUnitSym_(given), rs = [...new Set(markReadings_(g1).concat(markSaidAs_(g1, x && A ? x[A.key] : '')))], first = markAnswerAs_(x, rs[0], verdict, A, D);
  return first === true || rs.slice(1).some(r => markAnswerAs_(x, r, verdict, A, D) === true) ? true : first;
}
/* A CHOICE NAMED EITHER WAY (owner: never a wrong score; "(D)" and "7" were marked wrong where the key is D and D is 7): where the key is one
   choice's letter, the answer names a choice by its letter in any common wrapping ("D", "(D)", "D)", "D.", "option D", "alternativa D",
   "(D) 7") or by that choice's exact value as the question prints it ("7", "2 400,00"). The choice named is right where it is the key's and
   wrong where it is another's; an answer naming two choices ("A or D", "(A) (D)") is wrong. Anything else is left to the marker below.
   The choices are the question's own lines that start with a letter, "(A) …", "A) …", "A. …". tools/checks/mark-choice.js. because: owner */
const MARK_CHOICE_WRAP_ = /^(?:(?:the\s+)?(?:answer|option|choice|alternativ[ea]|letra|resposta)\s*(?:is|é|:|=)?\s*)?\(?([A-H])\)?[.):]?$/i;
const markChoiceVal_ = t => String(t == null ? '' : t).replace(/&nbsp;/g, ' ').replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1').replace(/\s+/g, ' ').replace(/[\s.;]+$/, '').trim().toLowerCase();
function markChoices_(html) { /* the question's choices: letter -> its value as printed */
  const lines = String(html == null ? '' : html).replace(/<br\s*\/?>|<\/(?:p|li|div|tr)>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
    .split('\n').flatMap(l => l.split(/\s+(?=\([A-H]\)\s)/)), C = {};
  lines.forEach(l => { const m = /^\s*(?:\(([A-H])\)|([A-H])[).])(?:\s+(\S.*))?\s*$/.exec(l); if (m && (m[3] || m[1])) { const k = m[1] || m[2]; if (!(k in C)) C[k] = m[3] || ''; } }); /* (a choice printed as a picture is its letter alone, "(C)": its value the picture's, its letter still a choice; ENEM 2024 Q139) */
  return C;
}
function markChoice_(x, g, A) {
  const key = (MARK_CHOICE_WRAP_.exec(String(markKeyHead_(x[A.key]) || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim()) || [])[1];
  if (!key || key !== key.toUpperCase()) return undefined; /* a choice's letter is a capital: a key of "a" is algebra */
  const K = key, C = markChoices_(x.html), t = String(g == null ? '' : g).trim(), named = new Set();
  /* by letter: the whole answer one letter wrapped, or each of its pieces one (two named) */
  const one = (MARK_CHOICE_WRAP_.exec(t) || [])[1];
  if (one) named.add(one.toUpperCase());
  else { const P = t.split(/\s*(?:[,;/&]|\b(?:and|or|ou|e)\b)\s*|\s+(?=\()/i).filter(Boolean);
    if (P.length > 1 && P.every(p => MARK_CHOICE_WRAP_.test(p.trim()))) P.forEach(p => named.add(MARK_CHOICE_WRAP_.exec(p.trim())[1].toUpperCase())); }
  /* by letter then its value: "(D) 7" names D where D's value is 7 */
  const lv = !named.size && /^\(?([A-H])\)?[.):]?\s+(\S.*)$/i.exec(t);
  if (lv && C[lv[1].toUpperCase()] != null && markChoiceVal_(C[lv[1].toUpperCase()]) === markChoiceVal_(lv[2])) named.add(lv[1].toUpperCase());
  /* by value: the answer is exactly one choice's value */
  if (!named.size && t) { const v = markChoiceVal_(t), hit = Object.keys(C).filter(k => markChoiceVal_(C[k]) === v); if (hit.length === 1) named.add(hit[0]); }
  if (!named.size) return undefined;
  return named.size === 1 && named.has(K);
}
function markAnswerAs_(x, given, verdict, A, D) {
  /* A STORED "RIGHT" IS MARKED AGAIN TOO (owner, 14 Dec: answers "don't always work out"): it shows right only while the marker today says so;
     one whose words have not come yet stands as stored. tools/checks/answer-path.js */
  if (verdict === 'right') { if (!String(given || '').trim()) return true; verdict = 'sent'; }
  /* A STORED "WRONG" IS MARKED AGAIN (owner: never a wrong score; AQA 8525 June 2022 1A Q7 and others, keyed by a whole scheme page, kept 0 of 5):
     it stands only while the marker today is sure it is wrong; where it can not be marked yet, it says so. because: owner */
  if (!markKeyed_(x, A, D)) return null;
  const g = String(given || ''), C = markCriteria_(x, g, A, D);
  if (verdict === 'wrong' && !g.trim()) return false;
  const ch = g.trim() ? markChoice_(x, g, A) : undefined; if (ch !== undefined) return ch; /* a choice named by its letter or its value */
  /* the answer inside its words, marked as itself ("the answer is 2x + 2"): one line, no denial and no second answer in the words */
  if (g.trim()) { const k = markCore_(g); if (k && k !== g.trim() && !/\n/.test(g) && !/\b(?:not|or|never|isn't|maybe)\b|n't\b/i.test(g) && (c => c && c.marks * 2 >= c.of)(markCriteria_(x, k, A, D))) return true; } /* (algebra, marked by its criteria) */
  if (C !== undefined) return C && C.marks * 2 >= C.of; /* half the marks or more is right. because: owner */
  if (!g.trim()) return false;
  const eq = A.key === 'answer' ? markEquivKey_(x, g) : undefined; if (eq !== undefined) return eq; /* an algebra answer: equal, unequal, or one it can not decide */
  if (markCheckAny_(x, g, A)) return true;
  if ([g.split('\n')[0], markFinal_(g)].some(t => markHedge_(t, markOneAsked_(x[A.key])))) return false; /* "or" always; a bare list only where one number is asked */ /* two answers where one is asked: nothing for it */
  if (markNumAmong_(g.split('\n')[0], x[A.key], x[A.accept], A.or)) return null; /* the key's number among others (35 + 1, 35 or 36): can not be marked yet, never a wrong score */
  if (markKeyFirm_(x[A.key], x[A.accept], A.or)) return false;
  const W = markWordsOr_(x, A, g, D); return W ? W.marks * 2 >= W.of : null; /* a written scheme, not a firm key: marked by its words (js/mark-words.js) */
}
if (typeof module !== 'undefined') module.exports = { markCore_, markChoice_, markCornersKey_, markCorners_, markChoices_, markReadings_, markAnswer_, markEquivKey_, markCriteria_, markCheck_, markKeyed_, markAlgebraKey_, markExprKey_, markScheme_, markByScheme_, markRule_, markRulesOf_, markRuleSelf_, markTypeRule_, markComputed_, markLevels_ };
/* A CALCULATION SHOWN in typed working: its numbers and operation (either order where the operation allows), or its result written as `= r`. */
function markShows_(typed) {
  const g = String(typed || '').replace(/−/g, '-').replace(/\*/g, '×').replace(MARK_TIMES_X_, '$1×').replace(/\//g, '÷').replace(/\s+/g, '');
  const esc = n => String(n).replace('.', '\\.');
  return k => { const sym = k.op === '×' ? '×' : k.op === '÷' ? '÷' : k.op === '+' ? '\\+' : '-';
    const one = (a, b) => new RegExp('(^|[^\\d.])' + esc(a) + sym + esc(b) + '(?![\\d.])').test(g);
    return one(k.a, k.b) || ((k.op === '+' || k.op === '×') && one(k.b, k.a)) || (k.r != null && new RegExp('=' + esc(k.r) + '(?![\\d.])').test(g)); };
}
/* METHOD MARKS FROM THE SCHEME'S OWN NOTES (docs/derive.md "One marker": M1/A1/B1 read by rule, no hand-typing): each `M<n> for …` clause
   of the key's notes that writes a calculation out (`28 + 10`, `81 − 45 (= 36)`) is a method point, met when the typed working shows that
   calculation (its numbers and operation, either order where the operation allows) or its result written as `= r`. The accuracy mark is the
   key's: method alone earns at most the marks less one. Clauses in words only (`any start`) are not read: they add nothing. because: owner */
const MARK_CALC = /(-?\d+(?:\.\d+)?)\s*([+×÷*\/-]|−|&minus;|&times;|&divide;|\bx\b)\s*(-?\d+(?:\.\d+)?)(?:\s*\(?\s*=\s*(-?\d+(?:\.\d+)?)\)?)?/g;
function markMethod_(scheme, typed, of) {
  const text = markLines_(scheme).replace(/&minus;|−/g, '-').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(HTML_ENTITY_RE, ' '), pts = [];
  const re = /\bM(\d)\b(?:\s*,?\s*dependent)?\s+for\s+([\s\S]*?)(?=;|\.\s|\b[MAB]\d\b|$)/g; let m;
  while ((m = re.exec(text))) { const calcs = []; let c; MARK_CALC.lastIndex = 0;
    while ((c = MARK_CALC.exec(m[2]))) calcs.push({ a: +c[1], op: c[2] === 'x' || c[2] === '*' ? '×' : c[2] === '/' ? '÷' : c[2], b: +c[3], r: c[4] != null ? +c[4] : null });
    if (calcs.length) pts.push({ m: +m[1], calcs, says: m[2].trim().slice(0, LEVELS_.saysMax) }); }
  if (!pts.length) return null;
  const shows = markShows_(typed), met = pts.filter(p => p.calcs.some(shows)), got = met.reduce((s, p) => s + p.m, 0);
  return { marks: Math.min(Math.max(0, of - 1), got), of, level: 0, met: met.map(p => p.says), missed: pts.filter(p => met.indexOf(p) < 0).map(p => p.says) };
}
if (typeof module !== 'undefined') module.exports.markMethod_ = markMethod_;
/* EACH MARK ONE CHECKABLE STEP (owner, data/settings/owner.json: "a 3-mark question has 3 steps; borrowed mark schemes are split into steps
   the same way"): a scheme whose codes are method and accuracy marks only (`M1 A1`, `P1 P1 P1 A1`) and whose worked solution writes out one
   calculation per mark (`24 ÷ 0.16 = 150`), the last giving the key, is split mechanically: each method mark is the calculation in its place,
   met when the typed working shows it (its numbers and operation, either order where the operation allows) or its result as `= r`; the
   accuracy marks are the key's. A scheme with any other code (B, C), or whose calculations do not number one per mark, is not split: it stays
   whole-answer marked. Partial marks fall out: a wrong final answer earns the steps its working shows. because: owner */
const MARK_STEP_CALC = /(?<![\d.]|[+×÷*\/-]\s*)(-?\d+(?:\.\d+)?)\s*([+×÷*\/-]|−)\s*(-?\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)(?!\d|\.\d|\s*[+×÷*\/⁄-]\s*\d)/g; /* a whole two-number calculation: no chain either side, no fraction after */
function markStepsOf_(scheme, of) {
  const text = markLines_(scheme).replace(/&minus;|−/g, '-').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&mdash;/g, '—').replace(/&frasl;/g, '⁄').replace(HTML_ENTITY_RE, ' '), parts = text.split(/\s—\s/);
  const head = parts.length > 1 ? parts[1].split(/\.\s/)[0] : '', codes = head.match(/\b[A-Z]\d\b/g) || [];
  if (!codes.length || codes.some(c => !/^[MPA]/.test(c))) return null;
  const n = codes.reduce((s, c) => s + +c[1], 0), method = codes.filter(c => c[0] !== 'A').reduce((s, c) => s + +c[1], 0);
  if (n !== Number(of) || n < 2 || !method || method === n) return null;
  const calcs = []; let c; MARK_STEP_CALC.lastIndex = 0;
  const body = parts.slice(1).join(' — ').slice(head.length);
  while ((c = MARK_STEP_CALC.exec(body))) calcs.push({ a: +c[1], op: c[2] === '*' ? '×' : c[2] === '/' ? '÷' : c[2], b: +c[3], r: +c[4] });
  const key = markNums_(markLines_(String(scheme).split(/&mdash;|—/)[0]));
  /* one calculation per method mark, then the key's; or one per method mark, the last giving the key (its result is then the accuracy mark's, not the step's) */
  const last = calcs.length && key.indexOf(calcs[calcs.length - 1].r) >= 0, steps = calcs.length === method + 1 ? calcs.slice(0, method) : calcs.length === method ? calcs.map((k, i) => i === method - 1 ? Object.assign({}, k, { r: null }) : k) : null;
  if (!last || !steps) return null;
  return steps.map(k => ({ m: 1, calcs: [k], says: k.a + ' ' + k.op + ' ' + k.b + (k.r == null ? '' : ' = ' + k.r) }));
}
function markSteps_(scheme, typed, of, html) {
  const pts = markStepsOf_(scheme, of);
  if (!pts) { const W = markWorkSteps_(scheme, of, html); if (!W) return null; /* every other worked scheme: its written-out values (markWorkedOf_), its algebra steps and exact values (markAlgStepsOf_) */
    const has = markHasValue_(typed), alg = markAlgHas_(typed, html), form = markCalcForm_(typed), used = new Set(), met = W.filter(w => w.alg || w.exact != null ? alg(w) : w.calc ? form.indexOf(w.calc) >= 0 : has(w.r, used)); /* a number typed once meets one value */
    return { marks: Math.min(met.length, Number(of) - 1), of: Number(of), level: 0, met: met.map(w => w.says), missed: W.filter(w => met.indexOf(w) < 0).map(w => w.says) }; }
  const shows = markShows_(typed); const met = pts.filter(p => p.calcs.some(shows));
  return { marks: met.length, of: Number(of), level: 0, met: met.map(p => p.says), missed: pts.filter(p => met.indexOf(p) < 0).map(p => p.says) };
}
/* EVERY OTHER WORKED SCHEME, ONE STEP A VALUE (owner.json: "each correct step earns one"; borrowed schemes split the same way): where the codes do
   not number one calculation per mark (B marks, prose, a generated set's worked line), each value the worked solution reaches — a result written
   `= r` (`12² + 5² = 169`, `BD = 12`, `M1 for 81 − 45 (= 36)`) — is a checkable step, met when the typed working holds that value. A value the
   question already gives is no step (copied, not worked); the key's own values are the accuracy mark's; lines naming a special case, an answer
   not accepted or an alternative method are not read. The steps earn at most the marks less one: full marks are the key's alone, so a wrong
   final answer earns only what its working shows, never a wrong full score. because: owner */
/* how far back a value put in is looked for; the largest value read; a calculation's rounding slack */
const WORKED_ = { look: 20, most: 1e9, slack: 0.006 };
const MARK_SUP_ = /<sup>\s*([^<]*?)\s*<\/sup>/gi, MARK_SENT_ = /(?<=[.;])\s+/; /* a raised power's markup; a sentence's end */
const MARK_THOU_ = /(\d),(?=\d{3}(?!\d))/g; /* a comma grouping thousands (340,000) */
const MARK_NUM_ = '(-?\\d+(?:\\.\\d+)?)(?:\\s*⁄\\s*(\\d+(?:\\.\\d+)?))?';
function markWorkedOf_(scheme, of, html) {
  if (!(Number(of) > 1) || scheme == null) return null;
  const clean = h => markLines_(String(h == null ? '' : h).replace(/<sup>\s*([^<]*?)\s*<\/sup>\s*(?=&frasl;|⁄)/gi, ' $1').replace(MARK_SUP_, '^$1').replace(/&sup([23]);|([²³])/g, (a, n, c) => '^' + (n || (c === '²' ? 2 : 3)))).replace(/&minus;|−/g, '-').replace(/&frasl;/g, '⁄').replace(/&mdash;/g, '—').replace(/&hellip;|…/g, '').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&radic;/g, '√').replace(/&#8731;/g, '∛').replace(HTML_ENTITY_RE, ' ').replace(MARK_THOU_, '$1');
  const text = clean(scheme), cut = text.indexOf(' — '); if (cut < 0) return null;
  const val = (a, b) => b ? +a / +b : +a, near = (p, q) => Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(q));
  const key = [], keyRe = new RegExp(MARK_NUM_, 'g'); let m; while ((m = keyRe.exec(text.slice(0, cut)))) key.push({ v: val(m[1], m[2]), dp: m[2] ? 12 : ((/\.(\d+)/.exec(m[1]) || ['', ''])[1]).length });
  const isKey = r => key.some(k => near(r, k.v) || (k.dp < 12 && Math.abs(r - k.v) <= 0.5 * Math.pow(10, -k.dp) + 1e-12 && !Number.isInteger(r))); /* the key unrounded (2144.660… for 2144.7) is the key's */
  const given = markNums_(clean(html).replace(MARK_THOU_, '$1')).map(n => Math.abs(n));
  const body = text.slice(cut + 3).split(MARK_SENT_).filter(l => !/special case|\bSC\d|not accept|do not|\bnot\b.*\bscores?\b|alternative|\bor\b.*\bmethod|^check\b/i.test(l)).join(' ');
  const out = [], re = new RegExp('=\\s*\\(?\\s*' + MARK_NUM_ + '(?!\\d|\\.\\d|\\s*[+×÷*\\/^:±⁄-]|\\s\\d{3}(?!\\d)|[a-zπ√(]|\\s[a-z](?![a-z])|\\s*[π√(])', 'gi'); /* a value, not the start of an expression or a ratio */
  while ((m = re.exec(body))) { const r = val(m[1], m[2]); if (/\b(?:at|when|if|let|put|substitut\w*|with)\s+\w\s*$/i.test(body.slice(Math.max(0, m.index - WORKED_.look), m.index))) continue; /* a value put in (at x = 0), not one reached */
    if (!isFinite(r) || !r || isKey(r) || given.some(g => near(Math.abs(r), g)) || out.some(o => near(o.r, r))) continue;
    out.push({ r, says: '= ' + m[1] + (m[2] ? '/' + m[2] : '') }); }
  /* A WRITTEN-OUT CALCULATION'S OWN PARTS (4200 × 1.05 × 1.02³ = 4679.93: 4200 × 1.05 = 4410 is a step; (180 − 78) ÷ 2: 102 is one): where
     numbers and + − × ÷ ^ ( ) on both sides of an `=` read as calculations that come to the same value (so they were read right), each
     operation's result inside them is a value a student works out on the way. */
  const ok = r => isFinite(r) && r && Math.abs(r) < WORKED_.most && !isKey(r) && !given.some(g => near(Math.abs(r), g)) && !out.some(o => near(o.r, r)) && (String(+r.toFixed(6)).split('.')[1] || '').length <= 3;
  const chain = /(?:[-(\dπ][\d.⁄^()+×÷\sπ-]*?)(?:\s*=\s*[-(\d][\d.⁄^()+×÷\s-]*?)+(?=\s*(?:$|[^\d.⁄^()+×÷=\sπ-]))/g;
  const calc = str => { const T = str.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|[-+×÷^()⁄π]/g) || [], parts = []; let i = 0;
    const atom = () => { if (T[i] === '-') { i++; return -atom(); } if (T[i] === '(') { i++; const v = sum(); if (T[i++] !== ')') throw 0; return v; } if (T[i] === 'π') { i++; return Math.PI; } if (!/^\d/.test(T[i] || '')) throw 0; let v = +T[i++];
      if (T[i] === '⁄') { i++; if (!/^\d/.test(T[i] || '')) throw 0; v /= +T[i++]; } if (T[i] === '^') { i++; if (!/^\d/.test(T[i] || '')) throw 0; v = Math.pow(v, +T[i++]); parts.push(v); } return v; };
    const prod = () => { let v = atom(); while (T[i] === '×' || T[i] === '÷') { const o = T[i++], w = atom(); v = o === '×' ? v * w : v / w; parts.push(v); } return v; };
    const sum = () => { let v = prod(); while (T[i] === '+' || T[i] === '-') { const o = T[i++], w = prod(); v = o === '+' ? v + w : v - w; parts.push(v); } return v; };
    try { const v = sum(); return i === T.length && T.length ? { v, parts } : null; } catch (e) { return null; } };
  while ((m = chain.exec(body))) { if (/(?:[a-z√∛]\(?|\b[a-z]\s|[×÷*\/^]\s*)$/i.test(body.slice(Math.max(0, m.index - 3), m.index)) || /^\s*[a-zπ√∛]|^[a-zπ√∛]/i.test(body.slice(m.index + m[0].length).replace(/^\s*(?:cm|mm|km|kg|ml|m|g|s|p)\b/, ''))) continue; /* a letter's coefficient, a root's inside, the tail of a longer product, or a multiple of π: not a plain calculation */
    const E = m[0].split('=').map(calc); if (E.some(e => !e)) continue;
    const v0 = E[E.length - 1].v; if (!E.every(e => Math.abs(e.v - v0) <= Math.max(1e-9, WORKED_.slack * Math.abs(v0)))) continue;
    E.forEach(e => e.parts.concat(e.v).forEach(v => { if (ok(v)) out.push({ r: +v.toFixed(6), says: '= ' + +v.toFixed(6) }); }));
    /* THE CALCULATION ITSELF (the scheme's M1 "for a correct method"): its first side written out, met when the typed working writes it the same */
    const lhs = m[0].split('=')[0].trim(), c = markCalcForm_(lhs); if (/[+×÷^-]/.test(c.replace(/^-/, '')) && c.length >= 3 && !out.some(o => o.calc === c)) out.push({ calc: c, says: lhs }); }
  return out.length ? out : null;
}
/* A CALCULATION'S WRITTEN FORM: digits and operations only, × and ÷ however typed (x * / ⁄), a fraction bar a ÷, no spaces or brackets' padding. */
const markCalcForm_ = t => String(t || '').replace(/−|&minus;/g, '-').replace(/(\d)\s*[x*]\s*(?=\d)/g, '$1×').replace(/[\/⁄]/g, '÷').replace(MARK_THOU_, '$1').replace(/\s+/g, '');
/* A VALUE IN TYPED WORKING: a number (or a fraction's value) equal to r, or r rounded to the typed figures where three or more are typed. */
function markHasValue_(typed) {
  const g = String(typed || '').replace(/−/g, '-').replace(MARK_THOU_, '$1'), vs = []; let m; const re = /(-?\d+(?:\.(\d+))?)(?:\s*[\/⁄]\s*(\d+(?:\.\d+)?))?/g;
  while ((m = re.exec(g))) { vs.push({ at: m.index, v: +m[1], dp: (m[2] || '').length, sf: m[1].replace(/[-.]/g, '').replace(/^0+/, '').length }); if (m[3]) vs.push({ at: m.index, v: +m[1] / +m[3], dp: 12, sf: 12 }); }
  return (r, used) => vs.some((t, i) => !(used && used.has(t.at)) && (Math.abs(t.v - r) <= 1e-9 * Math.max(1, Math.abs(r)) || (t.sf >= 3 && t.dp < 12 && Math.abs(t.v - r) <= 0.5 * Math.pow(10, -t.dp) + 1e-12)) && (!used || used.add(t.at)));
}
if (typeof module !== 'undefined') Object.assign(module.exports, { markSteps_, markStepsOf_, markWorkedOf_ });
/* ALGEBRA STEPS, EXACT VALUES (owner, 25 Dec: "every mark is one checkable step"): a worked line that writes a relation with a letter in it
   (`3x = 21`, `2x + 22 ≤ 10 − x`, `7 − 2x = 2(1 + x)`) is a step, met when the typed working writes a relation of the same kind whose two sides
   differ by the same expression (3x − 21 = 0 meets 3x = 21; x = 7 does not: it is the key's, the accuracy mark), any order, any equal form; an
   identity (`(√a + 1)(√a − 1) = a − 1`) is met by its last side written the same. A line with no letter but a surd, π, a root or a trig or log
   value (`√50 = 5√2`, `= 2π`, `sin 30 = 0.5`) is an exact value, met by any typed expression of the same value (to 1e-9), or that value rounded
   to three or more figures. Relations the question gives and the key's own are no step; the steps earn at most the marks less one. because: owner */
const ALG_STEP_ = { tol: 1e-9, least: 3, half: 180, fn: { sin: Math.sin, cos: Math.cos, tan: Math.tan }, rel: /≤|≥|<|>|=/g };
const markStepText_ = h => String(h == null ? '' : h).replace(/<sup>\s*([^<]*?)\s*<\/sup>\s*(?:&frasl;|⁄|\/)\s*<sub>\s*([^<]*?)\s*<\/sub>/gi, '(($1)/($2))').replace(MARK_SUP_, '^($1)').replace(/<sub>[^<]*<\/sub>/gi, '').replace(/<[^>]+>/g, ' ')
  .replace(/&minus;|[−–]/g, '-').replace(/&le;|⩽/g, '≤').replace(/&ge;|⩾/g, '≥').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&times;/g, '×').replace(/&divide;/g, '÷')
  .replace(/&radic;/g, '√').replace(/&pi;/g, 'π').replace(/&frac12;|½/g, '(1/2)').replace(/&frac14;|¼/g, '(1/4)').replace(/&frac34;|¾/g, '(3/4)').replace(/&sup2;|²/g, '^2').replace(/&sup3;|³/g, '^3')
  .replace(/&frasl;/g, '⁄').replace(/(\d+(?:\.\d+)?)\s*⁄\s*(\d+(?:\.\d+)?)/g, '($1/$2)').replace(/&nbsp;/g, ' ').replace(HTML_ENTITY_RE, ' ').replace(/\*/g, '×');
/* a trig value in degrees, a log or ln of a number, read as its number; an n-th root ∛ as a power */
const markAlgFns_ = s => s.replace(/\b(sin|cos|tan)\s*\(?\s*(-?\d+(?:\.\d+)?)\s*°?\s*\)?/gi, (m, f, n) => '(' + ALG_STEP_.fn[f.toLowerCase()](+n * Math.PI / ALG_STEP_.half) + ')')
  .replace(/\blog\s*_?\s*10\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?|\blog\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, (m, a, b) => '(' + Math.log10(+(a || b)) + ')').replace(/\bln\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, (m, a) => '(' + Math.log(+a) + ')')
  .replace(/∛\s*(\d+(?:\.\d+)?|\([^()]*\))/g, '($1)^(1/3)');
/* each relation written: its pieces split at words, commas, colons, semicolons and full stops; one relation sign, both sides read as algebra */
const markAlgPieces_ = h => markAlgFns_(markStepText_(h)).replace(/\b[a-z]{2,}\b/gi, w => /^(sin|cos|tan|log|ln)$/i.test(w) ? '\u0002' : '\u0001').split(/[\u0001,;:\n]|\.(?=\s|$)/);
function markAlgRels_(h) {
  const out = [];
  markAlgPieces_(h).forEach(p => { p = p.trim().replace(/^[=<>≤≥]\s*/, ''); if (/\u0002|⁄/.test(p)) return; const signs = p.match(ALG_STEP_.rel) || []; if (!signs.length) return;
    const sides = p.split(ALG_STEP_.rel).map(s => s.trim()); if (sides.some(s => !s)) return;
    const E = sides.map(s => markExprRead_(s)); if (E.some(e => !e)) return;
    for (let i = 0; i + 1 < sides.length; i++) out.push({ rel: signs[i], L: E[i], R: E[i + 1], says: sides[i] + ' ' + signs[i] + ' ' + sides[i + 1], rhs: sides[i + 1],
      vars: [...new Set(E[i].vars.concat(E[i + 1].vars))] }); });
  return out;
}
/* two functions the same at every probe (a probe where neither has a value is passed by) */
const markAlgVal_ = c => Math.abs(MARKING_.algProbes[(c.charCodeAt(0) * 7) % MARKING_.algProbes.length]) + MARKING_.skew; /* above 0: a root of a letter has a value */
function markAlgEq_(f, g, vars) {
  let n = 0; for (let p = 0; p < 5; p++) { const v = {}; vars.forEach(c => { v[c] = markAlgVal_(c) + p * MARKING_.skew; }); const a = f(v), b = g(v);
    if (!isFinite(a) && !isFinite(b)) continue; if (!isFinite(a) || !isFinite(b) || Math.abs(a - b) > ALG_STEP_.tol * Math.max(1, Math.abs(a))) return false; n++; }
  return n >= ALG_STEP_.least;
}
const ALG_FLIP_ = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '=': '=' };
/* the same relation: the same kind, each side equal to its own (or the sides swapped, the sign turned) */
function markAlgSameRel_(s, t) {
  const vars = [...new Set(s.vars.concat(t.vars))];
  return (t.rel === s.rel && markAlgEq_(s.L.f, t.L.f, vars) && markAlgEq_(s.R.f, t.R.f, vars)) || (t.rel === ALG_FLIP_[s.rel] && markAlgEq_(s.L.f, t.R.f, vars) && markAlgEq_(s.R.f, t.L.f, vars));
}
const markAlgSpelt2_ = s => markAlgSpelt_(s).replace(/[×()]/g, '');
const markAlgZero_ = r => markAlgEq_(r.L.f, r.R.f, r.vars);
function markAlgStepsOf_(scheme, of, html) {
  if (!(Number(of) > 1) || scheme == null) return null;
  const text = String(scheme), cut = text.search(/&mdash;|—/); if (cut < 0) return null;
  const key = markAlgRels_(text.slice(0, cut)), given = markAlgRels_(html), keyVals = [], out = []; let m; const kre = /-?\d+(?:\.(\d+))?/g, kt = markStepText_(text.slice(0, cut));
  while ((m = kre.exec(kt))) keyVals.push({ v: +m[0], dp: (m[1] || '').length });
  const keyExact = key.filter(k => !k.vars.length).map(k => k.R.f({})).concat(markAlgRels_('= ' + text.slice(0, cut).replace(/^[^=]*=/, '')).filter(k => !k.vars.length).map(k => k.R.f({})));
  const isKeyVal = r => keyExact.some(k => Math.abs(k - r) <= ALG_STEP_.tol * Math.max(1, Math.abs(r))) || keyVals.some(k => Math.abs(k.v - r) <= Math.max(ALG_STEP_.tol * Math.max(1, Math.abs(r)), k.dp ? 0.5 * Math.pow(10, -k.dp) + 1e-12 : 0)); /* the key, or the key unrounded (8.485… for 8.49) */
  const body = text.slice(cut).replace(/^&mdash;|^—/, '').split(MARK_SENT_).filter(l => !/special case|\bSC\d|not accept|do not|alternative|^check\b/i.test(markStepText_(l))).join(' ');
  markAlgRels_(body).forEach(r => {
    if (r.vars.length) { /* a relation with a letter: a step unless the question or the key writes it */
      if (key.some(k => k.vars.length && markAlgSameRel_(r, k)) || given.some(k => markAlgSpelt2_(k.says) === markAlgSpelt2_(r.says))) return; /* the key's in any form; the question's as written (its expansion is a step) */
      const zero = r.rel === '=' && markAlgZero_(r);
      if (zero && given.some(k => markAlgSpelt2_(k.rhs) === markAlgSpelt2_(r.rhs) || markAlgSpelt2_(k.says).indexOf(markAlgSpelt2_(r.rhs)) >= 0)) return;
      if (out.some(o => o.alg && (zero ? o.zero && markAlgSpelt2_(o.alg.rhs) === markAlgSpelt2_(r.rhs) : !o.zero && markAlgSameRel_(o.alg, r)))) return;
      out.push({ alg: r, zero, says: r.says }); return; }
    /* no letter: an exact value (a surd, π, a root, a trig or log value) the working reaches */
    if (r.rel !== '=' || !/[√π^(]|\d\s*\(/.test(r.rhs) || (r.rhs.trim() !== '' && isFinite(+r.rhs.trim()))) return;
    const v = r.R.f({}); if (!isFinite(v) || !v || isKeyVal(v) || out.some(o => o.exact != null && Math.abs(o.exact - v) <= ALG_STEP_.tol * Math.max(1, Math.abs(v)))) return;
    if (!/[√π]|\^\(?\s*-?\d*\.?\d+\s*\/|\^\(?-|\^\(\d+\/\d+\)/.test(r.rhs) && !/[√π]/.test(r.says)) return; /* a plain calculation is markWorkedOf_'s */
    out.push({ exact: v, says: r.rhs }); });
  return out.length ? out : null;
}
/* WHAT TYPED WORKING MEETS: each of its relations against an algebra step; each of its expressions, and its numbers, against an exact value */
function markAlgHas_(typed, html) {
  const asked = markAlgRels_(html).map(k => markAlgSpelt2_(k.says)), rels = markAlgRels_(String(typed || '').replace(/\n/g, ' ; ')).filter(r => asked.indexOf(markAlgSpelt2_(r.says)) < 0), vals = []; /* the question's own relation copied is no step */
  rels.forEach(r => { if (!r.vars.length) [r.L, r.R].forEach(e => vals.push(e.f({}))); });
  markAlgPieces_(typed).forEach(p => { const e = /[=<>≤≥\u0002]/.test(p) || !p.trim() ? null : markExprRead_(p.trim()); if (e && !e.vars.length) vals.push(e.f({})); });
  const num = markHasValue_(typed);
  return w => w.alg ? rels.some(r => r.vars.length && (w.zero ? markAlgSpelt2_(r.rhs) === markAlgSpelt2_(w.alg.rhs) || markAlgSpelt2_(r.says).indexOf(markAlgSpelt2_(w.alg.rhs)) >= 0 : markAlgSameRel_(w.alg, r)))
    : w.exact != null ? vals.some(v => isFinite(v) && Math.abs(v - w.exact) <= ALG_STEP_.tol * Math.max(1, Math.abs(w.exact))) || num(+w.exact.toPrecision(12)) : false;
}
/* ALL A WORKED SCHEME'S STEPS: its values and calculations (markWorkedOf_), then its algebra steps and exact values (markAlgStepsOf_), an algebra
   step whose number side is a value already read (3x = 21 beside = 21) counted once */
function markWorkSteps_(scheme, of, html) {
  const W = markWorkedOf_(scheme, of, html) || [], near = (p, q) => Math.abs(p - q) <= ALG_STEP_.tol * Math.max(1, Math.abs(q));
  const A = (markAlgStepsOf_(scheme, of, html) || []).filter(a => !a.alg || ![a.alg.L, a.alg.R].some(e => !e.vars.length && W.some(w => w.r != null && near(e.f({}), w.r))));
  const out = W.concat(A); return out.length ? out : null;
}
if (typeof module !== 'undefined') Object.assign(module.exports, { markAlgStepsOf_, markAlgHas_, markAlgRels_, markWorkSteps_ });
/* ANY EQUAL VALUE, ANY LABELLED ORDER (owner, 25 Dec: "equivalent answers always count", even where the question asks for a form; labelled
   answers in any order): where the key or an accept is one number — a fraction, a decimal, a percentage, a mixed number (1/2, 0.5, 50%, 2/4) —
   a typed number of the same value is right; where it is labelled values (x = 3, y = 5), the same labels with equal values are right in any
   order. Only ever adds a right: what is not equal is left to the rest of the marker. because: owner */
const EQ_NUM_ = /^([-+]?)\s*(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?)\s*(%?)$/;
function markEqValue_(s) {
  const m = EQ_NUM_.exec(String(s).replace(MARK_THOU_, '$1').trim()); if (!m) return null;
  const v = m[2] != null ? +m[2] + +m[3] / +m[4] : m[6] != null ? +m[5] / +m[6] : +m[5];
  return isFinite(v) ? (m[1] === '-' ? -v : v) / (m[7] ? 100 : 1) : null;
}
function markEqLabels_(s) {
  const t = String(s).replace(/\band\b/gi, ',').split(/[,;\n]/).map(p => p.trim()).filter(Boolean), o = {};
  for (const p of t) { const m = /^([a-z])\s*=\s*(.+)$/i.exec(p); if (!m) return null; const v = markEqValue_(m[2]); if (v == null || m[1].toLowerCase() in o) return null; o[m[1].toLowerCase()] = v; }
  return Object.keys(o).length > 1 ? o : null;
}
function markEqualForm_(x, given, A) {
  const g = markStepText_(String(given == null ? '' : given).split('\n')[0]).trim(); if (!g || !x) return false;
  const forms = [markKeyHead_(x[A.key])].concat(String(x[A.accept] == null ? '' : x[A.accept]).split(A.or || '|').filter(a => !/^\s*rule:/i.test(a))).map(f => markStepText_(f).trim()).filter(Boolean);
  const near = (p, q) => Math.abs(p - q) <= ALG_STEP_.tol * Math.max(1, Math.abs(q)), gv = markEqValue_(g), gl = gv == null ? markEqLabels_(g) : null;
  /* no exception where a form is asked (simplify, lowest terms): an equal value always counts (owner, 25 Dec) */
  return forms.some(f => { if (gv != null) { const k = markEqValue_(f); return k != null && near(gv, k); }
    const k = gl && markEqLabels_(f); return !!k && Object.keys(k).length === Object.keys(gl).length && Object.keys(k).every(c => c in gl && near(gl[c], k[c])); });
}
if (typeof module !== 'undefined') Object.assign(module.exports, { markEqualForm_ });
/* FOLLOW-THROUGH (owner, 25 Dec, data/settings/owner.json: "a part that uses an earlier part's answer is marked using the student's own earlier
   answer wherever the scheme allows follow-through (ft)"): a scheme line `rule: ft their (a) × 3` (optionally `, N` the marks it may give, never
   above the question's) is worked out from the student's own latest answer to that part (`earlier`: { a: '14', bii: '3/4' }); a typed number
   equal to it scores. Only numbers: an earlier answer or a line that is not one plain sum is not followed (left to the rest of the marker).
   Only ever adds marks. tools/checks/mark-follow.js */
const FT_PART_ = /(?:their\s*)?["“”]?\(\s*([a-h])\s*\)(?:\s*\(\s*(i{1,3}|iv|vi{0,3})\s*\))?["“”]?/gi;
function markSum_(t) { /* + - × ÷ * / ^ and brackets over plain numbers; null where anything else is there */
  const s = String(t).replace(/×/g, '*').replace(/÷/g, '/').replace(/\u2212|\u2013/g, '-').replace(/\s+/g, ''); if (!s || /[^0-9.+\-*/^()]/.test(s)) return null;
  let i = 0; const peek = () => s[i], num = () => { const m = /^(\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const atom = () => { if (peek() === '-') { i++; return -atom(); } if (peek() === '(') { i++; const v = add(); if (s[i++] !== ')') throw 0; return v; } return num(); };
  const pow = () => { const b = atom(); if (peek() === '^') { i++; return Math.pow(b, pow()); } return b; };
  const mul = () => { let v = pow(); while (peek() === '*' || peek() === '/') { const o = s[i++], r = pow(); v = o === '*' ? v * r : v / r; } return v; };
  const add = () => { let v = mul(); while (peek() === '+' || peek() === '-') { const o = s[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; };
  try { const v = add(); return i === s.length && isFinite(v) ? v : null; } catch (e) { return null; }
}
function markFollow_(x, given, A, earlier) {
  if (!x || !earlier || typeof earlier !== 'object') return null;
  const of = Number(x.marks) || 0, g = markStepText_(String(given == null ? '' : given).split('\n')[0]).trim(), gv = markEqValue_(g); if (gv == null || !of) return null;
  const dp = (/\.(\d+)\s*%?$/.exec(g) || ['', ''])[1].length, tol = dp >= 2 ? 0.5 * Math.pow(10, -dp) + 1e-12 : ALG_STEP_.tol * Math.max(1, Math.abs(gv)); /* their value rounded to the places typed (2 or more) */
  let best = null;
  String(x[A.accept] == null ? '' : x[A.accept]).split(A.or || '|').map(r => /^\s*rule:\s*ft\b\s*(.*)$/i.exec(r)).filter(Boolean).forEach(m => {
    const c = /,\s*(\d+)\s*$/.exec(m[1]), body = c ? m[1].slice(0, c.index) : m[1]; let ok = true, used = 0;
    const sum = body.replace(FT_PART_, (w, p, r) => { used++; const e = earlier[(p + (r || '')).toLowerCase()], v = e == null ? null : markEqValue_(markStepText_(String(e).split('\n')[0]).trim()); if (v == null) { ok = false; return '0'; } return '(' + v + ')'; });
    if (!ok || !used) return; const v = markSum_(sum); if (v == null || Math.abs(gv - v) > tol) return;
    const n = Math.min(of, c ? +c[1] : of); if (!best || n > best.marks) best = { marks: n, of }; });
  return best;
}
if (typeof module !== 'undefined') Object.assign(module.exports, { markFollow_, markSum_ });
/* A MATCHING TABLE'S KEY (1 Jan: OCR H020 June 2019 Q22a, "C / B / G / F / D" down the scheme's column with its bands "Five correct answers 3
   marks", "Four … 2 marks", "Three or two correct answers 1 mark", said to judge nothing): a key whose lines open with one letter each, from its first, the
   items' answers in the question's order, and whose bands name a count of correct answers and its marks, marks a typed run of letters
   ("C B G F D", "c, b, g, f, d") by how many stand in their item's place, at the band that count reaches. A band's count in words is read by
   the marker's own number words (markWordNum_); "three or two" is the least. null where the key is none such. tools/checks/match-table.js */
function markMatchTable_(key, given, of) {
  const L = String(key == null ? '' : key).replace(/<[^>]*>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean), NU = markNU_();
  const letters = []; for (const l of L) { const m = /^([A-Z])(?:\s|$)/.exec(l); if (!m) break; letters.push(m[1]); } /* (the key's own opening lines, each a letter: never a whole page's stray letters) */
  const count = w => { const n = Number(w); if (Number.isFinite(n)) return n; for (const l of Object.keys(NU.words || {})) { const v = markWordNum_([w.toLowerCase()], NU.words[l]); if (v != null) return v; } return null; };
  const bands = []; L.forEach(l => { const m = /((?:\p{L}+|\d+)(?:\s+or\s+(?:\p{L}+|\d+))*)\s+correct\s+(?:answers?|responses?)\s+(?:scores?\s+)?(\d+)\s+marks?\b/iu.exec(l);
    if (!m) return; const ns = m[1].split(/\s+or\s+/i).map(count); if (ns.some(n => n == null)) return; bands.push({ n: Math.min(...ns), marks: +m[2] }); });
  if (letters.length < 2 || !bands.length) return null;
  const typed = (String(given == null ? '' : given).match(/\b[A-Za-z]\b/g) || []).map(t => t.toUpperCase());
  const right = letters.filter((c, i) => typed[i] === c).length, best = bands.filter(b => right >= b.n).reduce((a, b) => (b.marks > a ? b.marks : a), 0), top = Math.max(...bands.map(b => b.marks));
  return { marks: Math.min(best, of || top), of: of || top };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { markMatchTable_ });
