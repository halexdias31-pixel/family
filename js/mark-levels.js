/* @family. — js/mark-levels.js THE CRITERIA MARKER (owner, 2 Dec: the site never uses AI; all marking is mechanical code, long essays too).
   A typed answer is marked against its own mark scheme's text as tools/gen/paper-pdfs.js stored it (the question's `answer`): the scheme's
   level bands ("Level 3 7-9 marks"), its indicative points (the bullets after "indicative content" / "may include"), each point's own because: owner
   alternatives ("/", " or "), and what its level descriptors ask of form (quotation, paragraphs, development). No per-question code: a because: owner (the site checks only by marks a person can read)
   scheme gives these or the question stays "Can't be marked yet". Accuracy is refined later; every decision here is the scheme's. because: owner (the site checks only by marks a person can read) */
const markLines_ = h => String(h == null ? '' : h).replace(/<\s*li[^>]*>/gi, '\n• ').replace(/<\s*(br|\/p|\/li|\/div|\/tr)[^>]*>/gi, '\n')
  .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'"); /* because: owner (the site checks only by marks a person can read) */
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
  if ((m = /^(-?[\d.]+)\s*[×x]\s*10\^(-?\d+)$/.exec(t))) return +m[1] * Math.pow(10, +m[2]);
  if ((m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(t))) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
  if ((m = /^(-?[\d.]+)\/([\d.]+)$/.exec(t))) return m[1] / m[2];
  return +t; };
/* each number's value, and a percentage's share too (45% is 0.45 where the scheme writes it so); a term's name (x₂ =, u4 =) and a compound
   unit (m/s², g/cm³) are not numbers. */
const markNumsOf_ = g => (markNorm_(String(g).replace(/&frasl;/g, '/')).replace(/(^|[^a-z0-9])[a-z]\s*_?\s*\d*\s*=/g, '$1 ').replace(/(\d)\s*[a-z]+\/[a-z]+(?:\^\d)?/g, '$1')
  .replace(MARK_UNIT, '$1').match(markNumRe_) || []).map((t, i, all) => ({ t, v: markNumVal_(t) }));
const markPct_ = g => { const o = []; String(markNorm_(g)).replace(/(-?\d+(?:\.\d+)?)\s*%/g, (m, n) => { o.push(+n); return m; }); return o; };
const markSame_ = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
const markGcd_ = (a, b) => b ? markGcd_(b, a % b) : a;
const markPrime_ = n => Number.isInteger(n) && n > 1 && [...Array(Math.max(0, Math.floor(Math.sqrt(n)) - 1))].every((_, i) => n % (i + 2));
const markPow_ = (n, k) => { const r = Math.round(Math.pow(Math.abs(n), 1 / k)); return Number.isInteger(n) && Math.pow(r, k) === Math.abs(n); };
/* ONE NUMBER'S TESTS (`over 2 under 3 eq 5/2 ne 7 prime square cube`); unknown words are not tests. */
function markTests_(n, words) {
  const w = words.trim().split(/\s+/); let ok = true;
  for (let i = 0; i < w.length; i++) { const k = w[i], a = w[i + 1] != null ? markNumVal_(w[i + 1]) : NaN;
    if (k === 'over') { ok = ok && n >= a - 1e-12; i++; } else if (k === 'under') { ok = ok && n <= a + 1e-12; i++; }
    else if (k === 'eq') { ok = ok && markSame_(n, a); i++; } else if (k === 'ne') { ok = ok && !markSame_(n, a); i++; }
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
  let ok = nums.length > 0;
  C.forEach(c => { let m;
    if ((m = /^count (\d+)$/.exec(c))) { ok = ok && nums.length === +m[1]; say.push(c); }
    else if (c === 'distinct') ok = ok && new Set(nums.map(n => n.v.toPrecision(12))).size === nums.length;
    else if ((m = /^sum (.+)$/.exec(c))) ok = ok && markSumOk_(nums.reduce((s, n) => s + n.v, 0), m[1]);
    else if ((m = /^each (.+)$/.exec(c))) ok = ok && nums.every(n => markTests_(n.v, m[1]) || (pct.indexOf(n.v) !== -1 && markTests_(n.v / 100, m[1])));
    else if ((m = /^at (\d+) (.+)$/.exec(c))) at[m[1] - 1] = (at[m[1] - 1] || '') + ' ' + m[2];
    else if (/^from /.test(c)) return;
    else if (c === 'lowest') ok = ok && nums.every(n => { const f = /(\d+)\/(\d+)$/.exec(n.t); return f ? markGcd_(+f[1], +f[2]) === 1 && +f[2] > 1 : Number.isInteger(n.v); });
    else if (c === 'mixed') ok = ok && nums.every(n => { const f = /^-?(\d+) (\d+)\/(\d+)$/.exec(n.t); return f ? +f[2] < +f[3] : !/\//.test(n.t); });
    else if (/^standard/.test(c)) { const v = /^standard (-?[\d.]+)$/.exec(c), want = v ? +v[1] : null;
      ok = ok && nums.length === 1 && (() => { const s = /^(-?[\d.]+)\s*[×x]\s*10\^(-?\d+)$/.exec(nums[0].t); if (!s || Math.abs(+s[1]) < 1 || Math.abs(+s[1]) >= 10) return false;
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
/* SET and ORDERED: the answer's items (split at commas, new lines and arrows), each spelt one way (`spell h~heads t~tails`); a set is every listed
   item once and nothing more, an ordered list is one accept's items in its order. */
function markItems_(body, given, x, kind, or) {
  const cl = body.split(/\s*,\s*/), spell = {};
  cl.slice(1).forEach(c => { const m = /^\s*spell\s+(.*)$/i.exec(c); if (m) m[1].split(/\s+/).forEach(g => { const s = g.toLowerCase().split('~'); s.forEach(t => { spell[t] = s[0]; }); }); });
  const item = s => String(s).toLowerCase().replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, '$1$2 ').split(/[^a-z0-9.]+/).filter(t => t && t !== 'and').map(t => spell[t] || t);
  const items = s => markLines_(s).split(kind === 'set' ? /\s*(?:,|;|\n)\s*/ : /\s*(?:,|;|:|\n|→|->|>|<|≤|≥|\band\b)\s*/i).map(item).filter(i => i.length && !(kind === 'ordered' && i.length === 1 && /^[a-z]$/.test(i[0]) && /[<≤≥]/.test(s)));
  const g = items(given);
  if (kind === 'ordered') { const keys = [x && x.answer].concat(String(x && x.accept || '').split(or || '|')).filter(k => k && !/^\s*rule:/i.test(k)).map(items).filter(k => k.length > 1);
    const ok = keys.some(k => k.length === g.length && k.every((t, i) => t.join(' ') === g[i].join(' ')));
    return keys.length ? { marks: ok ? null : 0, ok, met: [], missed: [] } : null; }
  const want = cl[0].trim().split(/\s*\/\s*/).map(w => w.split('~').map(a => item(a.replace(/\+/g, ' ')).join(' ')));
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
/* THE TYPES READ, by their first word. `levels` and `peel` are marked by type (marking.json) once that engine lands; until then null. */
function markRule_(rule, given, x, or) {
  const m = /^\s*rule:\s*([a-z]+)\b\s*(.*)$/i.exec(String(rule || '')); if (!m) return null;
  const type = m[1].toLowerCase(), body = m[2], of = Math.max(1, Number(x && x.marks) || 1);
  if (type === 'points') return markPoints_(body, given, of);
  if (['count', 'lowest', 'mixed', 'standard'].indexOf(type) !== -1) return markNumbers_(type === 'count' || type === 'standard' ? type + ' ' + body : type + (body ? ', ' + body.replace(/^,\s*/, '') : ''), given, x, of);
  if (type === 'count' && /,\s*sum [\d./]+\s*,\s*from /i.test(body)) { const n = /^(\d+)/.exec(body), r = markSumFrom_(body.replace(/^\d+\s*,\s*sum\s*/i, ''), given, of);
    return r && n && markNumsOf_(given).length !== +n[1] ? Object.assign(r, { marks: 0 }) : r; }
  if (type === 'sum') return /\bfrom\b/i.test(body) ? markSumFrom_(body, given, of) : markNumbers_('sum ' + body, given, x, of);
  if (type === 'set' || type === 'ordered') { const r = markItems_(body, given, x, type, or); return r && Object.assign(r, { marks: r.ok ? of : 0, of }); }
  return null;
}
/* THE RULES OF A QUESTION read by the engine: its accept's `rule:` parts other than expr/eqn (shared-marking.js reads those). */
const markRulesOf_ = (x, A) => String(x && x[A ? A.accept : 'accept'] || '').split(A ? A.or : '|').map(s => s.trim()).filter(s => /^rule:/i.test(s) && !/^rule:\s*(?:expr|eqn)\b/i.test(s));
if (typeof module !== 'undefined') module.exports = { markScheme_, markByScheme_, markRule_, markRulesOf_ };
