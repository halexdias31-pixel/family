/* @family. — js/shared-mark-one.js MARKING HAPPENS IN ONE PLACE, ON THE SERVER (owner, 24 Dec, data/settings/owner.json: "the phone sends the
   answer and gets back the mark, so no card needs its answer on the phone and every card's words load the same way"). This file is the one
   mark: the backend runs it (backend/files.json copies js/shared*.js in at deploy, never by hand; backend/post-marks.gs), the phone never marks.
   markOne_ is what js/learn.js learnMarkOf_, learnGot_ and learnCriteria_ were, joined: the verdict and the marks got of the paper's.
   markPublic_ is a question's words as they may leave the server: every detail that answers or marks taken out (markKeyParts_), and in their
   place what the phone needs of them, worked out here (`asks`: the number keypad, the drawing pad, "Can not be marked yet").
   tools/checks/server-marks.js. because: owner */
/* EVERY PARTS THAT ANSWERS OR MARKS A QUESTION (schema.json activities.question.answer): its key, accept, what is never shown, the drawn key,
   and the details it names `hidden`. */
function markKeyParts_(A) {
  if (!A) return [];
  return [A.key, A.accept].concat(A.unseen || [], (A.form || {}).drawn || [], A.hidden || []).filter(Boolean);
}
/* A MARK SCHEME CARD (answer.side): read, never asked; its words are the scheme's own. */
function markIsScheme_(x, A) { return !!(A && A.side && x && x[A.side.detail] === A.side.scheme); }
/* A KEY WITH LOST MATHS MARKS NOTHING (owner, 20 Dec): "Can not be marked yet", the question still shown. */
function markKeyLost_(x, A) { return !!(A && A.key && x && LOST_GLYPH_.test(String(x[A.key] == null ? '' : x[A.key]))); }
/* WHAT THE PHONE NEEDS OF THE KEY, NEVER THE KEY: a number key opens the decimal keypad; a drawn key opens the drawing pad; a lost key says so. */
function markAsks_(x, A, judge) { const D = judge && typeof judge === 'object' ? judge : judge && typeof sheetMarkData_ === 'function' ? sheetMarkData_() : undefined; /* the marking data, made once a request by its caller (backend/post-marks.gs marksPublicTasks_) */ /* `judge`: the build's fetch alone (tools/public-words.js `flags`) has the marker judge the key; a student's get never runs it */
  if (!A || !x || markIsScheme_(x, A)) return null;
  const o = {}, k = A.key && x[A.key] != null ? markBare_(String(x[A.key]).replace(/<[^>]*>/g, ' ')) : '', drawn = (A.form || {}).drawn;
  if (/^[-+]?\d[\d,]*(\.\d+)?$/.test(k)) o.keypad = 'decimal';
  if (drawn && x[drawn]) { o.pad = 1;
    /* THE GRID A DRAWING SNAPS TO, and the figure drawn on where the key alone makes it (js/mark-draw.js padSnapGrid_, padFigOf_): worked out here, so the phone needs no key */
    if (typeof padSnapGrid_ === 'function') { const F = A.form || {}, own = F.figure && x[F.figure], fig = own || padFigOf_(x[drawn]), g = fig ? padSnapGrid_(fig, x[drawn]) : null;
      if (g) o.snap = g; if (!own && fig) o.fig = fig; } }
  /* WHY IT CAN NOT BE MARKED, said with the flag (1 Jan: 453 withheld with one cause, none telling which fault): its key lost to a glyph; no key
     the marker can read (no key, rule or type rule: markKeyed_); or a key it reads that judges nothing. (A key column left blank is no key: 1 Jan, Edexcel 1GK0's 60 rows with no scheme read, said to judge nothing.) tools/checks/unmarked-why.js */
  if (markKeyLost_(x, A)) o.unmarked = 'key lost'; else if (judge && markNone_(x, A, drawn, D)) o.unmarked = typeof markKeyed_ === 'function' && !markKeyed_(k || !A.key ? x : Object.assign({}, x, { [A.key]: undefined }), A, D) ? 'no key' : 'key judges nothing'; /* the server can not mark it: withheld at the build (tools/split-library.js) */
  if (judge && markSelf_(x, A, D) === false) o.selfWrong = 1; /* its key scores nothing on its own answer: withheld at the build (tools/split-library.js) */
  return Object.keys(o).length ? o : null;
}
/* THE SERVER CAN NOT MARK IT (owner: nothing half-made shows; live, 31 Dec: Greek 1906-1F and 2011-1H answered "Can not be marked yet" to
   anything typed): an answer no key could hold gets null, not wrong. A drawing is marked by its pad and a scheme by the child, by design. A
   marker that throws says nothing. tools/checks/unmarkable-withheld.js */
function markNone_(x, A, drawn, D) {
  if (drawn && x[drawn]) return false;
  /* (the probe an answer a student could type, printable only: 1 Jan, "\u0001zzqx 987" judged null on 1MA1 1906 2F 7's "7y" key, which marks
     "zzqx 987" wrong; the marker's own word marks are \u0001, so a probe holding one reads as its pieces. tools/checks/unmarked-why.js) */
  try { return markOne_(x, 'zzqx 987', 'sent', A, D).ok === null; } catch (e) { return false; }
}
/* THE KEY MARKS ITS OWN ANSWER (17 Nov tools/validate-questions.js, gone 1 Dec, back 31 Dec: 474 questions it had withheld were never judged
   again): false when a question with a typed key scores right on none of its own forms (the key, an accepted alternative not a rule, the
   right choice); null where nothing can be tried (a scheme, a drawing, a key lost to a font's glyph, a key that is a rule). tools/checks/key-self-withheld.js */
function markSelf_(x, A, D) {
  if (!x || !A || markIsScheme_(x, A) || markKeyLost_(x, A) || ((A.form || {}).drawn && x[(A.form || {}).drawn])) return null;
  const one = v => String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), plain = t => t && !/^rule:/i.test(t);
  const tries = [one(A.key && x[A.key])].concat(A.accept ? String(x[A.accept] == null ? '' : x[A.accept]).split('|').map(one) : [], one(x.choice_right)).filter(plain);
  if (!tries.length) return null;
  const oks = tries.map(t => { try { return markOne_(x, t, 'sent', A, D).ok; } catch (e) { return null; } });
  return oks.indexOf(true) !== -1 ? true : oks.every(v => v === false) ? false : null; /* (a marker that could not judge says nothing: never withheld on its silence) */
}
/* A QUESTION'S WORDS AS THEY LEAVE THE SERVER: a copy without one detail that answers or marks; a mark scheme card keeps its body (answer.side
   shows: the boards' own scheme, read as its own card). */
function markPublic_(x, A, judge) {
  if (!x || typeof x !== 'object' || !A || markIsScheme_(x, A)) return x;
  const o = {}, drop = markKeyParts_(A), asks = markAsks_(x, A, judge);
  Object.keys(x).forEach(f => { if (drop.indexOf(f) === -1) o[f] = x[f]; });
  if (asks) o.asks = asks;
  return o;
}
/* A MARK SCHEME'S WORDS: only the details it shows (answer.side shows), from the question's row. */
/* NEVER THE QUESTION AGAIN (live, 27 Dec: AQA 7191 June 2024 Paper 2's Mark scheme opened with "Outline two characteristics of field
   experiments… 4", the question's own words and its marks, as the boards print them above their guidance): a leading paragraph that is the
   question's own words (what it shows that is not the scheme's) is left out. tools/checks/scheme-not-stem.js */
function markSchemeWords_(x, A) {
  if (!x || typeof x !== 'object' || !A || !A.side) return {};
  const has = x.lib_has != null ? x.lib_has : (() => { try { return (typeof x.card === 'object' ? x.card : JSON.parse(x.card || '{}') || {}).lib_has; } catch (e) { return ''; } })() || 'html'; /* the Ledger's words hold it in their `card` (live, 27 Dec: no lib_has of their own, so nothing was left out); with neither, its words are its `html` (live, 28 Dec: AQA 8145 June 2022 1A/A's words carry no card, and its scheme opened with its question) */
  const shows = A.side.shows || [], asked = String(has || '').split(/\s+/).filter(f => f && shows.indexOf(f) === -1 && typeof x[f] === 'string').map(f => markPlain_(x[f])).join(' ');
  /* (by its letters and figures alone, any script: live, 31 Dec, AQA 7672 June 2024 Paper 2's Hebrew question came back in its scheme as
     ". בספר…", its full stop read first and its lines joined otherwise) */
  const core = t => [...t].filter(c => LETTER_.test(c)).join(''), askedCore = core(asked);
  const echo = (p, on) => { const t = core(markPlain_(p).replace(/\s*\d+$/, '')); return t.length >= (on ? 1 : 10) && askedCore.indexOf(t) !== -1; }; /* (once it opens with the question, a short line of it too: "Plains?", live 28 Dec, AQA 8145) */
  /* AND NOT AS THE HEAD OF ITS FIRST LINE (paper walk, 31 Dec: OCR J125 June 2022 01 "Outline what Christians mean when they describe God as a
     judge. 3 Marks should be awarded for…", the question and its marks run on into the guidance in one paragraph): the question's whole words,
     then its marks number, are cut off the head of the scheme where guidance follows; the markup around them kept. */
  /* (dots, ellipses and quotes are not its words: live, 31 Dec, OCR H408 June 2025 34's scheme quoted "‘……oligarchic" where its question has "‘…") */
  const SKIP = /[\s.\u2026'"\u2018\u2019\u201c\u201d]/;
  const lead = h => { const want = asked.replace(/[\s.\u2026'"\u2018\u2019\u201c\u201d]+/g, ''); if (want.length < 12) return h; let i = 0, j = 0, end = -1, mid = false;
    for (; i < h.length && j < want.length; i++) { const c = h[i]; if (c === '<') { const k = h.indexOf('>', i); if (k < 0) return h; i = k; continue; }
      if (h.startsWith('&nbsp;', i)) { i += 5; continue; } if (SKIP.test(c)) continue;
      /* (its marks printed beside its first line, the rest of the question under them: AQA 8035 Nov 2020 1.5 "…primary and secondary   6 / effects.") */
      if (/\d/.test(c) && !/\d/.test(want[j]) && !mid && j) { mid = true; while (i + 1 < h.length && /\d/.test(h[i + 1])) i++; continue; }
      if (c.toLowerCase() !== want[j]) return h; j++; if (j === want.length) end = i + 1; }
    if (end < 0) return h; let rest = h.slice(end).replace(/^(?:[.?!:\s\u2026'"\u2018\u2019\u201c\u201d]|<br\s*\/?>)+/i, ''); const m = /^((?:\s|&nbsp;|<[^>]*>)*\(?\d{1,2}\)?(?:\s*marks?\b)?)(?=\s|<|[A-Z]|$)/.exec(rest); if (m) rest = rest.slice(m[1].length).replace(/^(\s|&nbsp;)+/, '');
    return markPlain_(rest) ? (/^</.test(h) ? /* the tags opened before the question's words, kept */ (h.slice(0, end).match(/<[^>]*>/g) || []).filter(t => !/^<(?:\/|br\b)/i.test(t)).join('') + rest : rest) : h; };
  const o = {}; shows.forEach(f => { if (x[f] == null || x[f] === '') return; let v = x[f];
    if (typeof v === 'string' && asked) { const ps = v.split(/(?=<p[\s>])/); let on = false; while (ps.length > 1 && echo(ps[0], on)) { ps.shift(); on = true; } v = ps.join(''); v = lead(v); }
    o[f] = v; });
  return o;
}
/* A DRAWN ANSWER (js/mark-draw.js, the one geometric marker): its strokes are the last lines of what was given; a key whose own example does
   not score (markDrawnSound_) marks nothing. */
function markDrawnOf_(x, given, F) {
  const raw = x[F.drawn]; let sound = false;
  try { sound = !!markDrawnSound_(raw, x[F.figure], x.marks); } catch (e) { sound = false; }
  if (!sound) return { sound: false, C: null };
  /* one line of strokes per surface drawn on (givenInks_: the figure, the Draw tool's pad); the best of them stands (owner, 26 Dec) */
  const inks = givenInks_(given).inks, all = (inks.length ? inks : ['']).map(ink => markDrawn_(ink, raw, x[F.figure], x.marks));
  return { sound: true, C: all.reduce((b, c) => (c && (!b || c.marks > b.marks) ? c : b), all[0]) };
}
/* A STORED VERDICT IS MARKED AGAIN (owner, 14 Dec): right or wrong as stored, else sent; the phone keys its asked marks by it as the server does. */
const markVerdict_ = v => (/^(right|wrong)$/.test(String(v == null ? '' : v)) ? String(v) : 'sent');
/* THE ONE MARK: `x` the question (its row and its words, the key among them), `given` what was typed then any strokes (`typed\nink`),
   `verdict` what was stored ('sent', 'right', 'wrong': a stored one is marked again by the marker as it is now), `A` the question's answer
   definition, `D` the marking data (rows and word frequencies). { ok: true | false | null, got, of } — got/of absent where no marks apply;
   ok null is "Can not be marked yet". */
const markLeadKey_ = (key, of) => { const m = /^\s*(\S+)\s+(\d{1,2})(?=[A-Za-z]|\s|$)/.exec(String(key == null ? '' : key).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' '));
  return m && of && +m[2] === of && /\d/.test(m[1]) ? m[1] : null; };
/* WHICH OPTIONS A TYPED ANSWER NAMES, against choice_right: true, false, or null (no choices to mark by) */
function markChoiceTyped_(x, g, strict) { /* strict: null unless what is typed names options */
  const opts = String(x.choices == null ? '' : x.choices).split('|').map(o => o.trim()).filter(Boolean), raw = String(x.choice_right == null ? '' : x.choice_right);
  if (opts.length < 2 || !raw.trim()) return null;
  const ways = raw.split('|').map(w => w.split(/\s*(?:,|→|->|>|\s)\s*/).map(t => (t = t.trim().toUpperCase(), /^[A-Z]$/.test(t) ? t.charCodeAt(0) - 'A'.charCodeAt(0) + 1 : /^\d+$/.test(t) ? +t : 0)).filter(n => n > 0 && n <= opts.length)).filter(w => w.length);
  if (!ways.length) return null;
  const bare = t => String(t).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ' ').trim(), said = bare(g);
  /* AN OPTION'S WORDS AS TYPED (31 Dec: "P = I^2R" or "P = I²R" for the printed <i>P</i> = <i>I</i><sup>2</sup><i>R</i>, a sentence with its
     printed quotes): markup, entities, spacing and the quotes' shapes are not read; then a sentence's punctuation is not either (a sign, a bar or a bracket always is); two options that read alike are both named, so neither alone is right */
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', ENT = { minus: '-', times: '×', divide: '÷', gt: '>', lt: '<', amp: '&', hellip: '...', deg: '°', pound: '£', radic: '√', ndash: '-', mdash: '—', pi: 'π', theta: 'θ', ldquo: "'", rdquo: "'", lsquo: "'", rsquo: "'", quot: "'" };
  const firm = t => String(t).replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&([a-z]+);/gi, (m, n) => ENT[n] || ' ')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => String(SUP.indexOf(c))).replace(/[−–]/g, '-').replace(/["‘’“”«»`]/g, "'").replace(/…/g, '...').replace(/\^/g, '').replace(/\s+/g, '');
  const tight = t => firm(t).toLowerCase().replace(/[',;:!?]+|\.+$/g, '').replace(/\.{3}/g, '');
  /* the option typed as printed, its punctuation and capitals read (a punctuation question's options differ by it alone); else loosely */
  const named = f => { const ow = opts.map(f), sw = f(g); return ow.map((o, i) => (o && o === sw ? i + 1 : 0)).filter(Boolean); };
  let got = named(firm); if (!got.length) got = named(tight); /* the whole words of one option */
  if (!got.length) { const ls = said.split(/\s+|and/).map(t => t.trim()).filter(Boolean), lettered = opts.every(o => /^[a-z]$/.test(bare(o)));
    /* its letters; where the options are themselves letters (C | D | E | G), a letter typed is the option it prints */
    if (ls.length && ls.every(t => /^[a-z]$/.test(t))) got = [...new Set(ls.map(t => lettered ? opts.map(bare).indexOf(t) + 1 : t.charCodeAt(0) - 'a'.charCodeAt(0) + 1))].filter(n => n > 0); }
  /* OPTIONS TYPED IN A ROW (live walk, 1 Jan: AQA 8464B 2H Q1 "algae → limpets → crabs", the scheme's own chain, scored 0): what is typed
     split at arrows, commas, semicolons, "then" or "and", each piece one option's words (a plural or singular of it read alike: alga(e),
     limpet(s)), is those options in that order; a question with ends to order (its `order_ends` detail) is right only in the key's order. tools/checks/order-typed.js */
  if (!got.length) { const stem = t => tight(t).replace(/(es|e|s)$/, ''), parts = String(g).split(/\s*(?:→|->|=>|>|,|;|\n|\bthen\b|\band\b)\s*/i).map(t => t.trim()).filter(Boolean);
    const seq = parts.length > 1 ? parts.map(t => { const i = opts.map(stem).indexOf(stem(t)); return i + 1; }) : [];
    if (seq.length && seq.every(n => n > 0) && new Set(seq).size === seq.length) got = seq; }
  if (!got.length) return strict ? null : false;
  if (x.order_ends != null || String(x.lib_has || '').split(/\s+/).indexOf('order_ends') !== -1) return ways.some(w => w.length === got.length && w.every((n, i) => got[i] === n));
  return ways.some(w => w.length === got.length && w.every(n => got.indexOf(n) !== -1));
}
function markOne_(x, given, verdict, A, D, earlier) { /* earlier: the student's latest answers to the same question's earlier parts, by part (markFollow_) */
  if (!x || !A || markIsScheme_(x, A) || markKeyLost_(x, A)) return { ok: null };
  const F = A.form || {}, g = String(given == null ? '' : given), of = Number(x.marks) || 0;
  let ok, C;
  if (F.drawn && x[F.drawn]) {
    const d = markDrawnOf_(x, g, F); C = d.C;
    if (verdict === 'right' && !g.trim()) ok = true;
    else if (!d.sound) ok = null;
    else if (verdict === 'wrong' && !g.trim()) ok = false;
    else ok = C ? C.marks * 2 >= C.of : null;
    /* TYPED CORNERS OF A DRAWN SHAPE (29 Dec): the corners rule marks a typed list of the key's corners, any order; right on either path */
    const typed = givenInks_(g).typed, ck = ok !== true && typed.trim() && typeof markCornersKey_ === 'function' ? markCornersKey_(x, true) : null;
    const cr = ck ? markCorners_(ck.replace(/^rule: corners /, ''), typed, of || 1) : null;
    if (cr) { if (cr.marks > 0) { ok = true; C = cr; } else if (ok == null) { ok = false; C = cr; } }
  } else {
    ok = markAnswer_(x, g, verdict, A, D);
    C = g ? markCriteria_(x, g, A, D) : undefined;
  }
  ok = ok == null ? null : !!ok;
  /* ONE SCORE, SAID ON THE PAPER'S MARKS (14 Dec): the points met over the scheme's, on the question's own marks, never rounded up. */
  let G = null;
  if (g && C && (C.marks > 0 || ok === false)) G = of > 0 && C.of > 0 && C.of !== of ? { got: Math.floor(C.marks * of / C.of + 1e-9), of } : { got: C.marks, of: C.of };
  else if (ok != null && of) G = { got: ok ? of : 0, of };
  /* FOLLOW-THROUGH (owner, 25 Dec): marked on their own earlier answer where the scheme says ft; only ever more, never above the scheme's */
  const ft = ok !== true && g.trim() && typeof markFollow_ === 'function' ? markFollow_(x, g, A, earlier) : null;
  if (ft && (!G || ft.marks > G.got)) { G = { got: ft.marks, of: ft.of }; if (ft.marks >= ft.of) ok = true; }
  /* THE SCHEME LINE'S OWN VALUE (25 Dec: OCR's key cells hold the whole line, "–3 1FT FT (–their (b) ÷ 10)", "30 5 B1 for 1350 …", so a plain
     right answer never matched it): the one value before the line's marks figure, where that figure is the question's own marks, is a key */
  const lead = ok !== true && g.trim() ? markLeadKey_(x[A.key], of) : null;
  if (lead && markAnswer_(Object.assign({}, x, { [A.key]: lead }), g, verdict, A, D) === true) { ok = true; G = { got: of, of }; }
  /* A CHOICE TYPED (owner, 29 Dec: "Multiple choice: type the answer; options shown as text"): a question with `choices` and `choice_right`
     ("B", "A,C", "2") is right when what is typed names exactly the right options, by their letters ("b", "(B)", "A and C") or their words */
  /* A MATCHING TABLE'S KEY (js/mark-levels.js markMatchTable_): the letters typed against the items, scored by the scheme's bands */
  const mt = ok !== true && g.trim() && typeof markMatchTable_ === 'function' ? markMatchTable_(x[A.key], g, of) : null;
  if (mt) { ok = mt.marks >= mt.of; G = { got: mt.marks, of: mt.of }; }
  const pick = ok !== true && g.trim() ? markChoiceTyped_(x, g) : null;
  /* ANOTHER OPTION NAMED IS WRONG (31 Dec: AQA 7408 "M/R", an option not the key's, scored right by its value against the key's words):
     what names options exactly is marked by them alone, never above them */
  const named = ok === true && g.trim() ? markChoiceTyped_(x, g, true) : null;
  if (named === false) { ok = false; G = of ? { got: 0, of } : null; }
  if (pick != null && (pick || ok == null)) { ok = pick; G = of ? { got: pick ? of : 0, of } : null; }
  return G ? { ok, got: G.got, of: G.of } : { ok };
}
if (typeof module !== 'undefined') module.exports = Object.assign(module.exports || {}, { markVerdict_, markKeyParts_, markIsScheme_, markAsks_, markPublic_, markSchemeWords_, markOne_ });
