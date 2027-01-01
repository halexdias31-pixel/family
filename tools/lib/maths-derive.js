/* @family. — tools/lib/maths-derive.js THE MATHS WEB, DERIVED FROM ONE PREMISE (owner, 22 Dec: "one premise only": there is a first number and
   every number has a next one; settings.json webDefinitions maths `premise`, the one hand-written statement). Everything else here is worked
   out by code, never typed per topic:
   - THE IDEAS. Three rules, applied to every idea the web has so far, generation by generation (BFS), each new idea recording the rule and the
     idea it came from (its derivation):
       repeat  — do an idea again and again: the next number repeated from the first number is counting, from any number adding; a two-number
                 idea with a number that changes nothing (its identity, found by search) repeated from that number is the next idea up
                 (adding repeated is multiplying, multiplying repeated is a power);
       undo    — ask an idea backwards: which number goes in to give this result (once per input that is not the same as another by symmetry,
                 symmetry found by trying the idea both ways); where the answer is not always one of the numbers so far, the undo also
       extend  — makes new numbers so it always has one (the number before the first: negative numbers; a share that is not a whole: fractions);
       compare — an idea that moves numbers on (adding) gives an order: a comes before b when something can be added to a to reach b.
     How far: `generations` (settings.json mathsWeb), the one number saying where phase 1 stops; the rules themselves have no limit.
   - ITS ANSWERS: each idea's value is its definition run (repeat: iterate; undo: search the forward idea for the input), so every answer is
     worked out by the site, never typed; the fast exact path (rational arithmetic) is checked equal to the definition (tools/checks/maths-web.js).
   - ITS KINDS of question (owner, 22 Dec: one question per genuinely different kind): which quantity of its relation is unknown (the result,
     or an input, one per input that symmetry does not make the same) x how it is shown (symbols where the idea has a written sign, words
     always, a picture of things where the idea is counting things). One question per kind.
   - DIFFICULTY and MARKS (owner, 22 Dec): the steps to solve it, one mark a step: the derivation steps from the premise to the idea, plus one
     when the unknown is an input (it must be undone).
   - ITS NAME AND SIGN: the language's word and written sign for the derived path (settings.json mathsWeb `names`, `signs`: vocabulary, how a
     derived idea is said, never what it is); a path with no word is named by its rule ("Undo adding").
   Read as one more curriculum file (country web, subject maths) by tools/lib/curriculum.js and its question templates by tools/lib/qgen-store.js
   (part mathsWeb), so tools/gen-questions.js, the one card, the one marker and the info cards (tools/lib/web-cards.js) treat it like any web. */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
function settings() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')); }

/* ---------- EXACT NUMBERS: [n, d], d > 0, lowest terms ---------- */
let QGL = null; const qgl = () => QGL || (QGL = require('./qgen.js'));
const gcd = (a, b) => qgl().HELP.gcd(a, b);
const Q = (n, d = 1) => { if (!d) return null; if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
const whole = q => q && q[1] === 1;
const natural = q => whole(q) && q[0] >= 0;
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const show = q => (q[1] === 1 ? String(q[0]) : q[0] + '/' + q[1]);
/* A NUMBER WRITTEN WITH A POINT (place value: each place DIGITS times the one after it): a share whose bottom divides a power of DIGITS; null
   for one that does not (1/3) */
const placesOf = q => { let d = q[1], k = 0; while (d % 2 === 0 || d % 5 === 0) { d /= d % 2 === 0 ? 2 : 5; } if (d !== 1) return null; let p = 1; while (p % q[1]) { p *= 10; k++; } return k; };
const dec = q => { const k = placesOf(q); if (k == null) return null; if (!k) return String(q[0]); const n = Math.abs(q[0]) * (10 ** k / q[1]), s = String(n).padStart(k + 1, '0');
  return (q[0] < 0 ? '-' : '') + s.slice(0, -k) + '.' + s.slice(-k); };

/* THE SMALL NUMBERS a definition is tried on (symmetry, identity, the fast path): the premise's first number and the next ones while they stay
   one written digit (the numbers a child writes with one sign). */
const DIGITS = 10, SMALL = Array.from({ length: DIGITS }, (_, i) => i);

/* ---------- THE RULES ---------- */
/* an idea: { id (its derived path), rule, from (the idea it came from), gen, arity, run(args) -> exact number or null (no answer among the
   numbers so far), fast(args) (exact arithmetic on any numbers, for extended numbers), identity, symmetric, unknowns, extends } */
function premise(P) {
  return { id: 'next', rule: 'premise', from: null, gen: 0, arity: 1, statement: P.statement, premiseId: P.id,
    run: ([a]) => (natural(a) ? Q(a[0] + 1) : null), fast: ([a]) => Q(a[0] + a[1], a[1]) };
}
const qadd = (a, b) => Q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), qmul = (a, b) => Q(a[0] * b[0], a[1] * b[1]);
/* the number that changes nothing in a two-number idea (op(a, e) = a for every small a), found by search */
const identityOf = op => SMALL.find(e => SMALL.every(a => same(op.run([Q(a), Q(e)]), Q(a))));
const symmetricOf = op => SMALL.every(a => SMALL.every(b => same(op.run([Q(a), Q(b)]), op.run([Q(b), Q(a)]))));

/* ONE STEP OF A REPEAT: the idea it repeats, by its exact fast path (checked equal to its own definition on the small numbers,
   tools/checks/maths-web.js), so a repeat is its definition without re-counting every step below it; a number too big to hold exactly has no answer */
const step = (op, args) => { const r = op.fast(args); return r && natural(r) && r[0] < 1e9 ? r : null; };
function repeat(op) {
  const out = [];
  if (op.arity === 1) {
    /* from the first number: counting (how many times the next number was taken); from any number: adding */
    const it = (a, b) => { let x = a; for (let i = 0; i < b[0]; i++) { x = step(op, [x]); if (!x) return null; } return x; };
    out.push({ id: op.id + '.repeat-first', rule: 'repeat', from: op.id, arity: 1, counts: true,
      run: ([b]) => (natural(b) ? it(Q(0), b) : null), fast: ([b]) => b });
    out.push({ id: op.id + '.repeat', rule: 'repeat', from: op.id, arity: 2,
      run: ([a, b]) => (natural(a) && natural(b) ? it(a, b) : null), fast: ([a, b]) => qadd(a, b) });
  } else if (op.arity === 2 && op.rule !== 'undo' && op.identity != null) {
    const e = Q(op.identity);
    const it = (a, b) => { let x = e; for (let i = 0; i < b[0]; i++) { x = step(op, [x, a]); if (!x) return null; } return x; };
    const fastOf = { 0: (a, b) => qmul(a, b), 1: (a, b) => (whole(b) && b[0] >= 0 ? Q(a[0] ** b[0], a[1] ** b[0]) : null) };
    out.push({ id: op.id + '.repeat', rule: 'repeat', from: op.id, arity: 2, base: op.identity,
      run: ([a, b]) => (natural(a) && natural(b) ? it(a, b) : null), fast: ([a, b]) => (fastOf[op.identity] || (() => null))(a, b) });
  }
  return out;
}
/* ASK IT BACKWARDS: for input i, the number x with op(.., x, ..) = c, found by searching the numbers in order (the definition), the result
   kept within the numbers the forward idea reaches from small inputs. */
function undo(op) {
  const pos = op.arity === 1 ? [0] : op.symmetric ? [0] : [0, 1];
  return pos.map(i => {
    const at = (rest, x) => (op.arity === 1 ? [x] : i === 0 ? [x, rest] : [rest, x]);
    const run = args => {
      const c = args[args.length - 1], rest = args[0];
      if (!natural(c) || (op.arity === 2 && !natural(rest))) return null;
      /* the one number that does it: none, or more than one (0 ÷ 0), and the question has no answer */
      const hits = []; for (let x = 0; x <= Math.max(c[0], 1) + 1 && hits.length < 2; x++) if (same(op.run(at(rest, Q(x))), c)) hits.push(Q(x));
      return hits.length === 1 ? hits[0] : null;
    };
    /* the fast exact answer for numbers outside the forward idea's own (extended numbers): solve by the inverse of its fast path */
    const fast = args => { const c = args[args.length - 1], rest = args[0];
      if (op.id === 'next') return qadd(c, Q(-1));
      if (op.rule === 'repeat' && op.arity === 2 && op.base == null) return qadd(c, [-rest[0], rest[1]]);
      if (op.base === 0) return rest[0] ? qmul(c, [rest[1], rest[0]]) : null;
      /* a power undone on any numbers: the base by whole roots of top and bottom (an odd power keeps a sign), the power by trying -9..9 */
      if (op.base === 1 && i === 0 && whole(rest) && rest[0] > 0) { const b = rest[0], rt = n => { const r = Math.round(Math.abs(n) ** (1 / b)); return r ** b === Math.abs(n) ? r : null; };
        const n = rt(c[0]), d = rt(c[1]); if (n == null || d == null || (c[0] < 0 && b % 2 === 0)) return null; return Q(c[0] < 0 ? -n : n, d); }
      if (op.base === 1 && i === 1) { for (let e = -9; e <= 9; e++) { const p = e >= 0 ? Q(rest[0] ** e, rest[1] ** e) : Q(rest[1] ** -e, rest[0] ** -e); if (p && same(p, c)) return Q(e); } return null; }
      return run(args); };
    return { id: op.id + '.undo' + (pos.length > 1 ? '-' + (i + 1) : ''), rule: 'undo', from: op.id, arity: op.arity, input: i, run, fast, over: op };
  });
}
/* NEW NUMBERS where an undo has no answer among the numbers so far: found by trying it on the small numbers, the new number being the fast
   path's answer (negative: below the first number; a share: not whole). Its kind is what the new numbers are, found from them. */
function extend(u) {
  let miss = null;
  SMALL.forEach(a => SMALL.forEach(c => { if (miss) return; const args = u.arity === 1 ? [Q(c)] : [Q(a), Q(c)];
    if (!u.run(args)) { const f = u.fast(args); if (f) miss = f; } }));
  if (!miss) return null;
  const kind = miss[1] !== 1 ? 'share' : 'below';
  return { id: u.id + '.extend', rule: 'extend', from: u.id, arity: u.arity, kind, run: args => u.fast(args), fast: args => u.fast(args), over: u };
}
/* THE SIMPLEST WRITING (from equality: a/b = c/d when a × d = b × c): new numbers that are shares can be written many ways; the simplest
   is the equal writing with the smallest bottom, found by search. Its question gives a writing and asks for that one. */
/* SPACE FROM NUMBERS (one premise still): a point is a pair of numbers in order (across, up). Two points on one line across are as far
   apart as the difference of their first numbers, by subtracting the smaller from the larger. Its question gives the two points. */
function pair(sub) {
  return { id: sub.id + '.pair', rule: 'pair', from: sub.id, arity: 3, kind: 'point2',
    run: ([a, b, y]) => (natural(a) && natural(b) && natural(y) && a[0] !== b[0] ? sub.run(a[0] < b[0] ? [a, b] : [b, a]) : null),
    fast: ([a, b]) => Q(Math.abs(b[0] - a[0])) };
}
function shape(pr, op, measure) {
  const side = (a, b) => pr.fast([a, b]);
  return { id: pr.id + '.rect-' + measure, rule: 'shape', from: pr.id, arity: 4, measure, op,
    run: t => { if (t.length !== 4 || !t.every(natural)) return null; const w = side(t[0], t[2]), h = side(t[1], t[3]); if (!w[0] || !h[0]) return null;
      return measure === 'area' ? op.fast([w, h]) : op.fast([op.fast([w, h]), op.fast([w, h])]); },
    fast: t => { const w = side(t[0], t[2]), h = side(t[1], t[3]); return measure === 'area' ? op.fast([w, h]) : op.fast([op.fast([w, h]), op.fast([w, h])]); } };
}
function lineOf(c, t, W) {
  const sf = (W.signs || {})[c.f.id], sg = (W.signs || {})[c.g.id], [a, b, d] = t.map(show), op = (p, sgn, q) => (sgn === '^' ? p + '^' + q : p + ' ' + sgn + ' ' + q), br = e => '(' + e + ')';
  return [() => op(a, sf, op(b, sg, d)), () => op(op(a, sg, b), sf, d), () => op(br(op(a, sf, b)), sg, d), () => op(a, sg, br(op(b, sf, d)))][c.side]();
}
function tri(c, h, all, W) {
  const text = t => lineOf(c, t.slice(0, 3), W) + ' ' + W.signs[h.id] + ' ' + show(t[3]);
  const val = t => { if (t.length !== 4 || !t.every(natural)) return null; const L = lineValue(text(t), all, W); return L && natural(L.value) ? L.value : null; };
  return { id: c.id + '.and-' + h.id.split('.').pop(), rule: 'tri', from: c.id, arity: 4, c, h, text,
    run: val, fast: t => { const L = lineValue(text(t), all, W); return L && L.value; },
    /* the slip: worked left to right as written, brackets kept */
    slip: t => { if (/\(/.test(text(t))) { const L = lineValue(text(t).replace(/[()]/g, ''), all, W); return L && L.value; }   /* brackets: the slip leaves them out */
      const toks = text(t).replace(/\((\d+) ([^\d\s]) (\d+)\)/, (m, p, g, q) => show(lineValue(p + ' ' + g + ' ' + q, all, W).value)).split(' ');
      let v = Q(+toks[0]); for (let i = 1; i < toks.length; i += 2) { const L = lineValue(show(v) + ' ' + toks[i] + ' ' + toks[i + 1], all, W); if (!L) return null; v = L.value; } return v; } };
}
function half(area, div) {
  return { id: area.id + '.half', rule: 'shape', from: area.id, arity: 4, measure: 'triangle',
    run: t => { const a = area.run(t); if (!a) return null; return div.fast([Q(2), a]); }, fast: t => div.fast([Q(2), area.fast(t)]) };
}
function cut(area, minus) {
  /* t: the whole rectangle's corners (a, b, c, d) and the corner cut from its top right, down to (e, f) */
  return { id: area.id + '.cut', rule: 'shape', from: area.id, arity: 6, measure: 'compound',
    run: t => { if (t.length !== 6 || !t.every(natural)) return null; const [a, b, c, d, e, f] = t.map(v => v[0]); if (!(a < e && e < c && b < f && f < d)) return null;
      return minus.fast([area.fast([Q(e), Q(f), Q(c), Q(d)]), area.fast([Q(a), Q(b), Q(c), Q(d)])]); },
    fast: t => minus.fast([area.fast([t[4], t[5], t[2], t[3]]), area.fast(t.slice(0, 4))]) };
}
/* acc: { places: p } (p places after the point) or { sf: n } (n figures from the first that is not 0): the root found by search among
   units of 10^-p (for figures, p from how many digits its whole part has), the nearer unit taken, in whole-number arithmetic */
const ACCS = [{ id: 'tenth', places: 1 }, { id: 'hundredth', places: 2 }, { id: 'sf2', sf: 2 }];
const rootTo = (s, acc) => { const isq = v => { let n = 0; while ((n + 1) * (n + 1) <= v) n++; return n; };
  const p = acc.places != null ? acc.places : acc.sf - String(isq(s)).length, sc = 10 ** (2 * p), n = isq(s * sc);
  return Q(4 * s * sc >= (2 * n + 1) * (2 * n + 1) ? n + 1 : n, 10 ** p); };
/* ANY NUMBER TO A PLACE: the nearer unit of 10^-p (for figures, p from the digits before the point), in whole-number arithmetic */
const roundTo = (q, acc) => { const p = acc.places != null ? acc.places : acc.sf - String(Math.floor(Math.abs(q[0]) / q[1]) || '').replace(/^$/, '').length - (Math.floor(Math.abs(q[0]) / q[1]) ? 0 : 0);
  const u = 10 ** p, n = q[0] * u, d = q[1]; return Q(Math.floor((2 * n + d) / (2 * d)), u); };
/* the ideas asked once, in symbols, their numbers drawn by search: the highest common factor and what stands on it, and the power laws */
const NUMBER_THEORY = new Set(['hcf', 'factorise', 'ratio', 'law']);
/* A TRIANGLE ON GRID POINTS: the rectangle round it, less the right triangles (and any corner rectangle) between them; worked out, that is
   half of across-times-up of two sides crossed: |(c − a)(f − b) − (e − a)(d − b)| ÷ 2 */
const boxLess = ([a, b, c, d, e, f]) => Q(Math.abs((c - a) * (f - b) - (e - a) * (d - b)), 2);
const statOf = (st, v) => { const o = v.slice().sort((a, b) => a - b), c = new Map(); v.forEach(x => c.set(x, (c.get(x) || 0) + 1));
  if (st === 'mean') { const s = v.reduce((a, b) => a + b, 0); return s % v.length ? null : Q(s / v.length); }
  if (st === 'median') return Q(o[2]); if (st === 'range') return Q(o[4] - o[0]);
  const top = Math.max(...c.values()), modes = [...c].filter(([, n]) => n === top); return top > 1 && modes.length === 1 ? Q(modes[0][0]) : null; };
/* π TO p PLACES BY ARCHIMEDES' DOUBLING, in whole numbers (BigInt): radius 10^(p+6), the square's side² 2r², each doubling's new side² from
   Pythagoras; the whole root by search (halving the range). Stops when two polygons agree to p places; that agreement is the answer. */
const isqrtBig = n => { if (n < 2n) return n; let lo = 1n, hi = n; while (lo < hi) { const m = (lo + hi + 1n) >> 1n; if (m * m <= n) lo = m; else hi = m - 1n; } return lo; };
const PI_MEMO = new Map();
const piTo = p => { if (PI_MEMO.has(p)) return PI_MEMO.get(p);
  const r = 10n ** BigInt(p + 6), r2 = r * r, toP = v => { const u = 10n ** 6n; return (v + u / 2n) / u; };   /* v is π × 10^(p+6); rounded to p places */
  let n = 4n, s2 = 2n * r2, last = null;
  for (let i = 0; i < 60; i++) { const est = toP(n * isqrtBig(s2 * r2) / (2n * r)); if (last !== null && est === last) break; last = est; s2 = 2n * r2 - r * isqrtBig(4n * r2 - s2); n *= 2n; }
  const q = Q(Number(last), 10 ** p); PI_MEMO.set(p, q); return q; };
const hcfOf = (a, b) => { for (let g = Math.min(a, b); g > 1; g--) if (a % g === 0 && b % g === 0) return g; return 1; };
const accSay = acc => (acc.places ? ' Give your answer to ' + acc.places + ' decimal place' + (acc.places > 1 ? 's' : '') + '.' : ' Give your answer to ' + acc.sf + ' significant figures.');
function approx(sl, pr, pw, plus, acc) {
  const sq = t => { const w = pr.fast([t[0], t[2]]), h = pr.fast([t[1], t[3]]); return plus.fast([pw.fast([w, Q(2)]), pw.fast([h, Q(2)])]); };
  return { id: sl.id + '.' + acc.id, rule: 'slant', from: sl.id, arity: 4, approx: true, acc, kind: 'point',
    run: t => { if (t.length !== 4 || !t.every(natural)) return null; const w = pr.fast([t[0], t[2]]), h = pr.fast([t[1], t[3]]); if (!w[0] || !h[0]) return null; if (sl.run(t)) return null;
      return rootTo(sq(t)[0], acc); },
    fast: t => rootTo(sq(t)[0], acc) };
}
function triPerimApprox(ap, pr, plus) {
  return { id: ap.id + '.triangle-perimeter', rule: 'shape', from: ap.id, arity: 4, measure: 'triangle-perimeter', approx: true, kind: 'point',
    run: t => { const d = ap.run(t); if (!d) return null; return plus.fast([plus.fast([pr.fast([t[0], t[2]]), pr.fast([t[1], t[3]])]), d]); },
    fast: t => plus.fast([plus.fast([pr.fast([t[0], t[2]]), pr.fast([t[1], t[3]])]), ap.fast(t)]) };
}
function triPerim(sl, pr, plus) {
  return { id: sl.id + '.triangle-perimeter', rule: 'shape', from: sl.id, arity: 4, measure: 'triangle-perimeter',
    run: t => { const d = sl.run(t); if (!d) return null; return plus.fast([plus.fast([pr.fast([t[0], t[2]]), pr.fast([t[1], t[3]])]), d]); },
    fast: t => plus.fast([plus.fast([pr.fast([t[0], t[2]]), pr.fast([t[1], t[3]])]), sl.fast(t)]) };
}
function lPerim(ct, pr, plus) {
  return { id: ct.id + '.perimeter', rule: 'shape', from: ct.id, arity: 6, measure: 'compound-perimeter',
    run: t => (ct.run(t) ? lPerim.of(t, pr, plus) : null), fast: t => lPerim.of(t, pr, plus) };
}
/* the six sides of the L, walked round and added */
lPerim.of = (t, pr, plus) => { const [a, b, c, d, e, f] = t, pts = [[a, b], [c, b], [c, f], [e, f], [e, d], [a, d]];
  return pts.reduce((s, p, i) => { const q = pts[(i + 1) % 6]; return plus.fast([s, plus.fast([pr.fast([p[0], q[0]]), pr.fast([p[1], q[1]])])]); }, Q(0)); };
function slant(pr, pw, rt, plus) {
  return { id: pr.id + '.slant', rule: 'slant', from: pr.id, arity: 4,
    run: t => { if (t.length !== 4 || !t.every(natural)) return null; const w = pr.fast([t[0], t[2]]), h = pr.fast([t[1], t[3]]); if (!w[0] || !h[0]) return null;
      const s2 = plus.fast([pw.fast([w, Q(2)]), pw.fast([h, Q(2)])]), r = rt.fast([Q(2), s2]); return r && whole(r) ? r : null; },
    fast: t => { const w = pr.fast([t[0], t[2]]), h = pr.fast([t[1], t[3]]); return rt.fast([Q(2), plus.fast([pw.fast([w, Q(2)]), pw.fast([h, Q(2)])])]); } };
}
/* THE NTH TERM: n times the step, and what is left to reach the first term (4n - 1 for 3, 7, 11, ...) */
const nthGeo = (a, d) => (a === 1 ? '' : a + ' × ') + d + '^(n - 1)';
const nthSq = a => { const k = a - 1; return 'n^2 + ' + 2 * k + 'n + ' + k * k; };
const nthOf = (a, d) => { const c = a - d; return d + 'n' + (c ? (c > 0 ? ' + ' + c : ' - ' + -c) : ''); };
/* PLACE VALUE (from powers): a whole number is written in digits, each worth itself times DIGITS to the power of its place counted from the
   right (3482: the 4 is worth 4 × 10^2 = 400). The question gives a number of DIGITS-ish size (four places, its digits all different, so a
   digit names one place) and a place, and asks what that digit is worth. */
function place(pw) {
  const digitAt = (n, k) => Math.floor(n / DIGITS ** k) % DIGITS;
  return { id: pw.id + '.place', rule: 'place', from: pw.id, arity: 2,
    run: ([n, k]) => (natural(n) && natural(k) && n[0] >= DIGITS ** k[0] && n[0] < DIGITS ** 4 && n[0] >= DIGITS ** 3 && new Set(String(n[0])).size === 4 && digitAt(n[0], k[0]) > 1 ? Q(digitAt(n[0], k[0]) * DIGITS ** k[0]) : null),
    fast: ([n, k]) => Q(digitAt(n[0], k[0]) * DIGITS ** k[0]) };
}
/* WRITING WITH A POINT (place value): a share whose bottom is DIGITS, DIGITS × DIGITS, ... is written by places after a point (345/100 is
   3.45). Its question gives a share over a power of DIGITS and asks for the pointed writing, or the other way. Its new writings are the
   pointed numbers below DIGITS with one or two places. */
function write(x) {
  if (x.kind !== 'share') return null;
  const raw = []; for (let k = 1; k <= 2; k++) for (let n = 1; n < DIGITS * 10 ** k; n++) if (n % 10 && n % 7 === 0) raw.push([n, k]);
  return { id: x.id + '.write', rule: 'write', from: x.id, arity: 2, kind: 'point', raw, made: raw.map(([n, k]) => Q(n, 10 ** k)), isNew: q => q[1] !== 1 && placesOf(q) != null,
    run: ([a, b]) => (natural(a) && natural(b) && b[0] >= 1 && b[0] <= 2 && a[0] % 10 ? Q(a[0], 10 ** b[0]) : null), fast: ([a, b]) => Q(a[0], 10 ** b[0]) };
}
function least(x) {
  if (x.kind !== 'share') return null;
  return { id: x.id + '.least', rule: 'least', from: x.id, arity: 2, kind: x.kind,
    run: ([a, b]) => { if (!natural(a) || !natural(b) || !b[0]) return null;
      for (let d = 1; d <= b[0]; d++) for (let n = 0; n <= a[0]; n++) if (n * b[0] === a[0] * d) return d === b[0] || d === 1 ? null : Q(n, d); return null; },
    fast: ([a, b]) => Q(a[0], b[0]) };
}
/* side: 0 a f (b g c), 1 (a g b) f c — the repeat first, no brackets needed; 2 (a f b) g c, 3 a g (b f c) — the idea first, so bracketed */
const COMPOSED = [(f, g, t) => f.fast([t[0], g.fast([t[1], t[2]])]), (f, g, t) => f.fast([g.fast([t[0], t[1]]), t[2]]),
  (f, g, t) => g.fast([f.fast([t[0], t[1]]), t[2]]), (f, g, t) => g.fast([t[0], f.fast([t[1], t[2]])])];
function compose(f, gx, side) {
  const ok = t => t.length === 3 && t.every(natural), v = t => COMPOSED[side](f, gx, t);
  return { id: f.id + '.then-' + gx.id.split('.').pop() + '-' + ['right', 'left', 'brackets-left', 'brackets-right'][side], rule: 'compose', from: gx.id, arity: 3, f, g: gx, side,
    run: t => (ok(t) ? v(t) : null),
    /* the slip it guards against: without brackets, done left to right; with them, the brackets left out */
    slip: t => [() => gx.fast([f.fast([t[0], t[1]]), t[2]]), () => null, () => COMPOSED[0](f, gx, t), () => COMPOSED[1](f, gx, t)][side](),
    fast: t => v(t) };
}
/* CARRY AN IDEA TO NEW NUMBERS: once an undo has made new numbers, every two-number idea before them (adding, subtracting, multiplying,
   dividing) works on them too, by its exact path: a question of it has at least one new number in it (adding fractions, subtracting into
   negatives). The new numbers a question uses are the extension's own answers on the small numbers. */
function carry(f, x) {
  const isNew = x.isNew || (q => (x.kind === 'share' ? q[1] !== 1 : q[0] < 0));
  if (x.made) return { id: x.id + '.carry-' + f.id.replace(/\./g, '-'), rule: 'carry', from: x.id, arity: 2, over: f, kind: x.kind, made: x.made,
    run: args => (args.some(isNew) ? f.fast(args) : null), fast: args => f.fast(args), isNew };
  const made = []; SMALL.forEach(a => SMALL.forEach(c => { const args = x.arity === 1 ? [Q(c)] : [Q(a), Q(c)]; if (x.over.run(args)) return; const r = x.fast(args);
    if (r && isNew(r) && !made.some(m => same(m, r)) && Math.abs(r[0]) < DIGITS && r[1] < DIGITS) made.push(r); }));
  /* and on from them: a one-number extension done again to its own new numbers (before -1 is -2, ...), while they stay one written digit */
  if (x.arity === 1) for (let i = 0; i < made.length; i++) { const r = x.fast([made[i]]); if (r && isNew(r) && !made.some(m => same(m, r)) && Math.abs(r[0]) < DIGITS) made.push(r); }
  return { id: x.id + '.carry-' + f.id.replace(/\./g, '-'), rule: 'carry', from: x.id, arity: 2, over: f, kind: x.kind, made,
    run: args => (args.some(isNew) ? f.fast(args) : null), fast: args => f.fast(args), isNew };
}
/* AN ORDER from an idea that moves numbers on from any number (adding): a before b when some c other than its identity reaches b from a */
function compare(op) {
  if (op.rule !== 'repeat' || op.arity !== 2 || op.base != null) return null;
  return { id: op.id + '.compare', rule: 'compare', from: op.id, arity: 2,
    run: ([a, b]) => { if (!natural(a) || !natural(b)) return null; if (same(a, b)) return Q(0);
      for (let c = 1; c <= Math.max(a[0], b[0]); c++) { if (same(op.run([a, Q(c)]), b)) return Q(-1); if (same(op.run([b, Q(c)]), a)) return Q(1); } return null; },
    fast: ([a, b]) => { const d = a[0] * b[1] - b[0] * a[1]; return Q(Math.sign(d)); } };
}

/* ---------- THE WEB ---------- */
/* THE PREMISE: its id and name from settings.json webDefinitions maths; what it SAYS only from the one tree (data/web: the start maths.json
   rests on, tools/lib/web-core.js start), so the root is stated once and deepening it beneath (data/web/starts.json) changes nothing here
   (tools/checks/maths-start.js). `read` is for the check's planted trees. */
function premiseOf(S, read) {
  const WC = require('./web-core.js'), rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const files = fs.readdirSync(path.join(ROOT, WC.DIR)).filter(f => f.endsWith('.json')).map(f => WC.DIR + f);
  return Object.assign({}, S.webDefinitions.value.subjects.maths.premise, { statement: WC.start(WC.load(rd, files), WC.DIR + 'maths.json') });
}
function ideas(S, read) {
  S = S || settings();
  const W = (S.mathsWeb || {}).value || {}, P = premiseOf(S, read), G = W.generations;
  /* A NEW IDEA ONLY (derived, nothing per idea): one that does something (not the same number for every input; a two-number idea not always
     one of its inputs), behaves unlike every idea so far (its answers on the small numbers, either order of inputs), and, for new numbers, of
     a kind not made yet. */
  const sig = (x, swap) => SMALL.map(a => (x.arity === 1 ? [[a]] : SMALL.map(b => (swap ? [b, a] : [a, b]))).map(t => { const r = x.run(t.map(n => Q(n))); return r ? show(r) : '-'; }).join(' ')).join('|');
  const seenSig = new Set(), kinds = new Set();
  const doesSomething = x => { const outs = [];
    SMALL.forEach(a => (x.arity === 1 ? [[a]] : SMALL.map(b => [a, b])).forEach(t => { const r = x.run(t.map(n => Q(n))); if (r) outs.push([t, show(r)]); }));
    if (!outs.length || new Set(outs.map(o => o[1])).size < 2) return false;
    if (x.arity === 2 && [0, 1].some(i => outs.every(o => o[1] === String(o[0][i])))) return false;
    return true; };
  const all = [], byId = new Map(), add = (x, gen) => { if (!x || byId.has(x.id)) return;
    if (x.rule === 'extend') { if (kinds.has(x.kind)) return; kinds.add(x.kind); }
    else if (['carry', 'compose', 'write', 'place', 'pair', 'shape', 'tri', 'slant', 'solve', 'sequence', 'nth', 'expand', 'round', 'collect', 'hcf', 'factorise', 'ratio', 'law', 'graph', 'simul', 'quad', 'inequality', 'chance', 'stat', 'circle', 'unit', 'angle', 'trig', 'iterate', 'fn', 'chance2', 'scale', 'transform', 'vector', 'locus'].includes(x.rule)) { /* the same idea on the new numbers: new by what it carries and to which numbers */ }
    else { if (!doesSomething(x)) return; const s1 = x.arity + ':' + sig(x), s2 = x.arity + ':' + sig(x, true);
      if (seenSig.has(s1) || seenSig.has(s2)) return; seenSig.add(s1); }
    x.gen = gen;
    if (x.arity === 2 && x.rule !== 'compare') { x.identity = identityOf(x); x.symmetric = symmetricOf(x); }
    all.push(x); byId.set(x.id, x); };
  add(premise(P), 0);
  for (let g = 1; g <= G; g++) {
    all.filter(x => x.gen === g - 1).forEach(x => {
      if (x.rule === 'extend') { add(least(x), g); add(write(x), g); return; }
      if (x.rule === 'compare' || x.rule === 'carry') return;
      repeat(x).forEach(y => add(y, g));
      if (x.rule === 'repeat' && x.base === 1) add(place(x), g);
      if (x.rule === 'undo' && x.over.rule === 'repeat' && x.over.base == null) add(pair(x), g + 1 <= G ? g + 1 : g);
      if (x.rule !== 'undo' && !x.counts) undo(x).forEach(u => { add(u, g); if (g < G) add(extend(u), g + 1); });
      add(compare(x), g);
    });
    /* TWO IDEAS IN ONE QUESTION: an idea and the idea that repeats it, the repeat done first wherever it stands (a repeat is made of its
       idea, so it is one number to it: written without brackets, a + b × c is a + (b × c)) */
    all.filter(gx => gx.rule === 'repeat' && gx.arity === 2 && gx.base != null).forEach(gx => { const fx = byId.get(gx.from);
      /* only where both are written with a sign: two ideas in one written line */
      if (fx && fx.rule === 'repeat' && fx.arity === 2 && (W.signs || {})[fx.id] && (W.signs || {})[gx.id] && Math.max(fx.gen, gx.gen) === g - 1) [0, 1, 2, 3].filter(sd => sd !== 3 || (W.signs || {})[gx.id] !== '^').forEach(side => add(compose(fx, gx, side), g)); });
    /* every idea of two numbers so far, carried to every set of new numbers so far, a generation after the later of the two */
    all.filter(x => x.rule === 'extend' || x.rule === 'write').forEach(x => all.filter(f => f.arity === 2 && (f.rule === 'repeat' || f.rule === 'undo') && Math.max(f.gen, x.gen) === g - 1)
      .forEach(f => add(carry(f, x), g)));
  }
  /* SHAPES FROM POINTS: a rectangle is two points as opposite corners; its sides are the distances across and up (the pair idea), its area
     the sides multiplied, its perimeter the four sides added. Made once the points and multiplying are there, a generation after the points. */
  const pr = all.find(x => x.rule === 'pair'), mul = all.find(x => x.rule === 'repeat' && x.base === 0), plus = all.find(x => x.rule === 'repeat' && x.arity === 2 && x.base == null);
  /* THREE IDEAS IN ONE LINE: a line of two (compose) with the undo of its first idea after it (2 + 3 × 7 − 4), read by the derived binding */
  const minus = all.find(x => x.rule === 'undo' && x.over === plus);
  /* AN EQUATION: two ideas in a line with the letter inside (3x + 2 = 17), solved by undoing them in turn */
  all.filter(c => c.rule === 'compose' && c.side === 1 && c.f === plus && c.g.base === 0 && c.gen + 1 <= G).forEach(c => add({ id: c.id + '.solve', rule: 'solve', from: c.id, arity: 3, c,
    run: t => c.run(t), fast: t => c.fast(t) }, c.gen + 1));
  /* A SEQUENCE: adding the same number again and again from a first term; its next term, and its rule for the nth term (n times the step,
     and what is left to reach the first term) */
  if (plus && plus.gen + 2 <= G) { const sq = { id: plus.id + '.sequence', rule: 'sequence', from: plus.id, arity: 2, run: ([a, d]) => (natural(a) && natural(d) ? Q(a[0] + 4 * d[0]) : null), fast: ([a, d]) => Q(a[0] + 4 * d[0]) };
    add(sq, plus.gen + 2); add({ id: sq.id + '.nth', rule: 'nth', from: sq.id, arity: 2, run: ([a, d]) => (natural(a) && natural(d) && d[0] > 1 ? Q(d[0]) : null), fast: ([a, d]) => Q(d[0]) }, plus.gen + 3 <= G ? plus.gen + 3 : plus.gen + 2); }
  if (minus && (W.signs || {})[minus.id]) all.filter(c => c.rule === 'compose' && (c.side === 0 || c.side === 2) && c.gen + 1 <= G && c.f === plus).forEach(c => add(tri(c, minus, all, W), c.gen + 1));
  if (pr && mul && plus && pr.gen + 1 <= G) ['area', 'perimeter'].forEach(m => add(shape(pr, m === 'area' ? mul : plus, m), pr.gen + 1));
  /* A RIGHT TRIANGLE is half the rectangle on its two short sides (the rectangle's area, divided by 2); AN L-SHAPE is a rectangle with a corner
     rectangle taken away (one area subtracted from another) */
  const div = all.find(x => x.rule === 'undo' && x.over === mul), area = all.find(x => x.rule === 'shape' && x.measure === 'area');
  if (area && div && area.gen + 1 <= G) { add(half(area, div), area.gen + 1); if (minus) add(cut(area, minus), area.gen + 1); }
  /* DISTANCE OFF ONE LINE (Pythagoras, from squares and roots): the square on the slant is the squares on across and up added, so the
     distance is the root of their sum; asked where it is whole */
  const pw = all.find(x => x.rule === 'repeat' && x.base === 1), rt = all.find(x => x.rule === 'undo' && x.over === pw && x.input === 0);
  if (pr && pw && rt && Math.max(pr.gen, rt.gen) + 1 <= G) add(slant(pr, pw, rt, plus), Math.max(pr.gen, rt.gen) + 1);
  /* A DISTANCE THAT IS NO WHOLE NUMBER, to one place after the point (place value: the decimals' first place): the root found by search
     among tenths, rounded to the nearer tenth */
  const sl = all.find(x => x.rule === 'slant'), wr = all.find(x => x.rule === 'write');
  if (sl && wr && sl.gen + 1 <= G) ACCS.forEach(acc => add(approx(sl, pr, pw, plus, acc), sl.gen + 1));
  /* a right triangle's perimeter where its slant is no whole number: the slant to 1 place, the sides added */
  const ap = all.find(x => x.rule === 'slant' && x.approx && x.acc.places === 1);
  if (ap && plus && ap.gen + 1 <= G) add(triPerimApprox(ap, pr, plus), ap.gen + 1);
  /* PERIMETERS OF THE OTHER SHAPES: a right triangle's two short sides and its slant added; an L-shape's sides added (the same as the
     rectangle it was cut from) */
  const ha = all.find(x => x.rule === 'shape' && x.measure === 'triangle'), ct = all.find(x => x.rule === 'shape' && x.measure === 'compound');
  if (ha && sl && Math.max(ha.gen, sl.gen) + 1 <= G) add(triPerim(sl, pr, plus), Math.max(ha.gen, sl.gen) + 1);
  if (ct && ct.gen + 1 <= G) add(lPerim(ct, pr, plus), ct.gen + 1);
  /* EQUATIONS ON ANY NUMBERS: once numbers below the first and shares exist, an equation's answer may be either (2x + 9 = 4: x = -5/2); the
     letter on both sides (5x + 3 = 2x + 12): take the smaller letter-side from both, then solve as before */
  const sv0 = all.find(x => x.rule === 'solve'), below = all.find(x => x.rule === 'extend' && x.kind === 'below'), share = all.find(x => x.rule === 'extend' && x.kind === 'share');
  if (sv0 && div && minus && sv0.gen + 1 <= G) {
    const xOf = ([a, c, r]) => (a && c && r && a[0] >= 2 ? div.fast([a, minus.fast([c, r])]) : null);   /* a letter times 1 is the letter: a number of x's from 2 */
    if (below) add({ id: sv0.id + '-below', rule: 'solve', from: sv0.id, arity: 3, solveKind: 'below', run: t => { const x = xOf(t); return x && whole(x) && x[0] < 0 ? x : null; }, fast: xOf }, sv0.gen + 1);
    if (share) add({ id: sv0.id + '-share', rule: 'solve', from: sv0.id, arity: 3, solveKind: 'share', run: t => { const x = xOf(t); return x && !whole(x) ? x : null; }, fast: xOf }, sv0.gen + 1);
    add({ id: sv0.id + '-both', rule: 'solve', from: sv0.id, arity: 4, solveKind: 'both', run: ([a, c, b, d]) => { if (!d || !(a[0] - b[0] >= 2)) return null; const x = div.fast([minus.fast([b, a]), minus.fast([c, d])]); return x && natural(x) && x[0] > 1 ? x : null; },
      fast: ([a, c, b, d]) => div.fast([minus.fast([b, a]), minus.fast([c, d])]) }, sv0.gen + 1);
  }
  /* EXPANDING: multiplying a bracket is multiplying each part (a(bx + c) = abx + ac, from a × (b + c) = a × b + a × c) */
  const cm = all.find(x => x.rule === 'compose' && x.side === 3 && x.f === plus);
  if (cm && cm.gen + 1 <= G) add({ id: cm.id + '.expand', rule: 'expand', from: cm.id, arity: 3, run: ([a, b, c]) => (c && natural(a) && natural(b) && natural(c) ? Q(a[0] * b[0]) : null), fast: ([a, b]) => Q(a[0] * b[0]) }, cm.gen + 1);
  /* COLLECTING TERMS: x + x + x is x taken 3 times, 3x (multiplying is repeated adding); like letters add their numbers (3x + 4x = 7x),
     unlike letters stay apart */
  if (mul && mul.gen + 1 <= G) { add({ id: mul.id + '.collect', rule: 'collect', from: mul.id, arity: 1, run: ([k]) => (k && natural(k) && k[0] >= 2 ? k : null), fast: ([k]) => k }, mul.gen + 1);
    add({ id: mul.id + '.collect-two', rule: 'collect', two: true, from: mul.id, arity: 4, run: t => (t.length === 4 && t.every(natural) ? Q(t[0][0] + t[2][0]) : null), fast: t => Q(t[0][0] + t[2][0]) }, mul.gen + 1); }
  /* DOUBLE BRACKETS: each part of one bracket times each part of the other, (x + a)(x + b) = x^2 + (a + b)x + ab, expanding twice */
  const exp1 = all.find(x => x.rule === 'expand');
  if (exp1 && pw && exp1.gen + 1 <= G) add({ id: exp1.id + '.double', rule: 'expand', double: true, from: exp1.id, arity: 2, run: ([a, b]) => (natural(a) && natural(b) && a[0] && b[0] ? Q(a[0] + b[0]) : null), fast: ([a, b]) => Q(a[0] + b[0]) }, exp1.gen + 1);
  /* SHAPES WITH A SLANT: a parallelogram is a rectangle with one end's triangle moved to the other (base times height); a trapezium is half
     the parallelogram two copies make ((a + b) times the height, halved) */
  const ar = all.find(x => x.rule === 'shape' && x.measure === 'area');
  /* TRANSFORMATIONS OF A SHAPE ON THE GRID, FROM POINTS (no angles): each corner (x, y) moved by a rule on its two numbers. A translation adds
     a vector (a, b); a reflection in x = c makes x into 2c − x (in y = c, y into 2c − y; in y = x, the two swapped); an enlargement by k from a
     centre (p, q) multiplies each corner's distance from it (p + k(x − p), q + k(y − q)); a quarter turn clockwise about (p, q) takes the
     step from it (dx, dy) to (dy, −dx). The answer is a corner's new coordinates. */
  const pr1 = all.find(x => x.rule === 'pair');
  if (pr1 && mul && pr1.gen + 1 <= G) ['translate', 'reflect', 'enlarge', 'rotate'].forEach(w => add({ id: pr1.id + '.' + w, rule: 'transform', what: w, from: pr1.id, arity: 1, run: () => Q(0), fast: () => Q(0) }, pr1.gen + 1));
  /* VECTORS, FROM POINTS: a vector is a step (across, up), written as a column ⟮across, up⟯; two steps one after another add number by
     number; a multiple k repeats the step k times (each number multiplied) */
  if (pr1 && plus && pr1.gen + 1 <= G) add({ id: pr1.id + '.vector-add', rule: 'vector', what: 'add', from: pr1.id, arity: 2, run: () => Q(0), fast: () => Q(0) }, pr1.gen + 1);
  if (pr1 && mul && pr1.gen + 1 <= G) add({ id: pr1.id + '.vector-multiple', rule: 'vector', what: 'multiple', from: pr1.id, arity: 2, run: () => Q(0), fast: () => Q(0) }, pr1.gen + 1);
  /* A LOCUS ON THE GRID, FROM POINTS: the points the same distance from A and B, on one grid line, are the line halfway between them
     (the mean of their numbers), straight across the segment; its equation is the answer */
  if (pr1 && pr1.gen + 1 <= G) add({ id: pr1.id + '.locus', rule: 'locus', what: 'bisector', from: pr1.id, arity: 1, run: () => Q(0), fast: () => Q(0) }, pr1.gen + 1);
  /* PROPORTION AND PERCENTAGE CHANGE, FROM FRACTIONS: if a make b, c make b × c/a (multiplying by the fraction c/a); a change from o to n is
     (n − o)/o of o, written per hundred */
  if (div && div.gen + 1 <= G) { const pr = { id: div.id + '.proportion', rule: 'scale', what: 'proportion', from: div.id, arity: 3,
      run: t => (t.length === 3 && t.every(natural) && t[0][0] > 1 && t[0][0] !== t[2][0] && t[1][0] !== t[2][0] && (t[1][0] * t[2][0]) % t[0][0] === 0 ? Q(t[1][0] * t[2][0] / t[0][0]) : null), fast: t => Q(t[1][0] * t[2][0], t[0][0]) };
    add(pr, div.gen + 1);
    if (div.gen + 2 <= G) add({ id: pr.id + '.percent-change', rule: 'scale', what: 'percent', from: pr.id, arity: 2,
      run: t => (t.length === 2 && t.every(natural) && t[0][0] > 1 && t[0][0] !== t[1][0] && ((t[1][0] - t[0][0]) * 100) % t[0][0] === 0 ? Q((t[1][0] - t[0][0]) * 100 / t[0][0]) : null), fast: t => Q((t[1][0] - t[0][0]) * 100, t[0][0]) }, div.gen + 2); }
  /* A CUBOID: its base rectangle laid in layers, one for each unit of its height (the rectangle's area repeated: base area times height) */
  if (ar && ar.gen + 1 <= G) add({ id: ar.id + '.cuboid', rule: 'shape', measure: 'cuboid', from: ar.id, arity: 3, run: t => (t.length === 3 && t.every(natural) && t.every(v => v[0] > 1) ? Q(t[0][0] * t[1][0] * t[2][0]) : null), fast: t => Q(t[0][0] * t[1][0] * t[2][0]) }, ar.gen + 1);
  if (ar && div && ar.gen + 2 <= G) { add({ id: ar.id + '.parallelogram', rule: 'shape', measure: 'parallelogram', from: ar.id, arity: 3, run: ([b, h, s]) => (s && [b, h, s].every(natural) && b[0] > 1 && h[0] > 1 && s[0] > 0 ? Q(b[0] * h[0]) : null), fast: ([b, h]) => Q(b[0] * h[0]) }, ar.gen + 1);
    add({ id: ar.id + '.trapezium', rule: 'shape', measure: 'trapezium', from: ar.id, arity: 3, run: ([a, b, h]) => (h && [a, b, h].every(natural) && b[0] > a[0] && a[0] > 0 && h[0] > 1 && ((a[0] + b[0]) * h[0]) % 2 === 0 ? Q((a[0] + b[0]) * h[0] / 2) : null), fast: ([a, b, h]) => Q((a[0] + b[0]) * h[0], 2) }, ar.gen + 2); }
  /* THE HIGHEST COMMON FACTOR: the largest number dividing both with nothing left (dividing, searched downwards); from it, FACTORISING (expanding
     undone: 6x + 9 = 3(2x + 3)) and A RATIO IN ITS SIMPLEST FORM (both parts divided by it) */
  if (div && div.gen + 1 <= G) { const hcf = { id: div.id + '.hcf', rule: 'hcf', from: div.id, arity: 2, run: ([a, b]) => (b && natural(a) && natural(b) && a[0] > 1 && b[0] > 1 ? Q(hcfOf(a[0], b[0])) : null), fast: ([a, b]) => Q(hcfOf(a[0], b[0])) };
    add(hcf, div.gen + 1);
    const e1 = all.find(x => x.rule === 'expand' && !x.double);
    if (e1) add({ id: e1.id + '.factorise', rule: 'factorise', from: e1.id, arity: 3, run: ([g, a, b]) => (b && [g, a, b].every(natural) && g[0] > 1 && a[0] > 1 && hcfOf(a[0], b[0]) === 1 ? g : null), fast: ([g]) => g }, Math.max(e1.gen, div.gen) + 1);
    add({ id: hcf.id + '.ratio', rule: 'ratio', from: hcf.id, arity: 3, run: ([a, b, g]) => (g && [a, b, g].every(natural) && a[0] !== b[0] && hcfOf(a[0], b[0]) === 1 && g[0] > 1 ? a : null), fast: ([a]) => a }, div.gen + 2 <= G ? div.gen + 2 : div.gen + 1); }
  /* AN EQUATION WITH A BRACKET (3(x + 2) = 21): expand, then undo as before; and THE POWER LAWS: a power is repeated multiplying, so
     x^a × x^b counts a + b multiplications (x^(a+b)), x^a ÷ x^b takes b away, (x^a)^b is a taken b times (x^(ab)) */
  const sv1 = all.find(x => x.rule === 'solve' && !x.solveKind), e2 = all.find(x => x.rule === 'expand' && !x.double);
  if (sv1 && e2 && Math.max(sv1.gen, e2.gen) + 1 <= G) add({ id: sv1.id + '-bracket', rule: 'solve', solveKind: 'bracket', from: sv1.id, arity: 3, run: ([a, b, c]) => { if (!c || !(a[0] >= 2)) return null; const x = div.fast([a, minus.fast([minus.fast([Q(0), Q(0)]), c])]); const v = Q(c[0] - a[0] * b[0], a[0]); return v && natural(v) && v[0] > 0 && v[1] === 1 ? v : null; },
    fast: ([a, b, c]) => Q(c[0] - a[0] * b[0], a[0]) }, Math.max(sv1.gen, e2.gen) + 1);
  if (pw && pw.gen + 1 <= G) ['times', 'divide', 'power'].forEach(law => add({ id: pw.id + '.law-' + law, rule: 'law', law, from: pw.id, arity: 2,
    run: ([a, b]) => (b && natural(a) && natural(b) && a[0] > 1 && b[0] > 1 && (law !== 'divide' || a[0] > b[0] + 1) && (law !== 'times' || a[0] * b[0] !== a[0] + b[0]) ? Q(law === 'times' ? a[0] + b[0] : law === 'divide' ? a[0] - b[0] : a[0] * b[0]) : null),
    fast: ([a, b]) => Q(law === 'times' ? a[0] + b[0] : law === 'divide' ? a[0] - b[0] : a[0] * b[0]) }, pw.gen + 1));
  /* SEQUENCES THAT DO NOT ADD THE SAME NUMBER: the squares (n to the power 2) and multiplying by the same number (geometric) */
  /* the square sequence's nth term: its place number moved on to its first term's root, squared, expanded ((n + k)^2 = n^2 + 2kn + k^2) */
  if (pw && pw.gen + 2 <= G) add({ id: pw.id + '.sequence.nth', rule: 'nth', seq: 'square', from: pw.id, arity: 2, run: ([a]) => (natural(a) && a[0] >= 2 ? Q(2 * (a[0] - 1)) : null), fast: ([a]) => Q(2 * (a[0] - 1)) }, pw.gen + 2);
  if (pw && pw.gen + 1 <= G) add({ id: pw.id + '.sequence', rule: 'sequence', seq: 'square', from: pw.id, arity: 2, run: ([a]) => (natural(a) ? Q((a[0] + 4) ** 2) : null), fast: ([a]) => Q((a[0] + 4) ** 2) }, pw.gen + 1);
  /* the multiplying sequence's nth term: the first term times the step to the power of the places before it, a × r^(n − 1) */
  if (mul && mul.gen + 3 <= G) add({ id: mul.id + '.sequence.nth', rule: 'nth', seq: 'times', from: mul.id, arity: 2, run: ([a, d]) => (d && natural(a) && natural(d) && d[0] > 1 && a[0] >= 1 ? Q(d[0]) : null), fast: ([a, d]) => Q(d[0]) }, mul.gen + 3);
  if (mul && mul.gen + 2 <= G) add({ id: mul.id + '.sequence', rule: 'sequence', seq: 'times', from: mul.id, arity: 2, run: ([a, d]) => (natural(a) && natural(d) && d[0] > 1 ? Q(a[0] * d[0] ** 4) : null), fast: ([a, d]) => Q(a[0] * d[0] ** 4) }, mul.gen + 2);
  /* ROUNDING ANY WORKED-OUT NUMBER: a share that place value cannot write exactly (7 ÷ 3), to 1 place after the point, the nearer tenth */
  if (share && all.find(x => x.rule === 'write') && share.gen + 2 <= G) ACCS.forEach(acc => add({ id: share.id + '.round' + (acc.id === 'tenth' ? '' : '-' + acc.id), rule: 'round', acc, from: share.id, arity: 2, kind: 'point',
    run: ([b, c]) => (natural(b) && natural(c) && b[0] > 1 && placesOf(Q(c[0], b[0])) == null ? roundTo(Q(c[0], b[0]), acc) : null), fast: ([b, c]) => roundTo(Q(c[0], b[0]), acc) }, share.gen + 2));
  /* MORE SHAPES: a U-shape (a rectangle with a middle rectangle taken from its top: one area subtracted), and a triangle whose corners are
     any grid points (the rectangle round it, less the right triangles at its corners) */
  const ct0 = all.find(x => x.rule === 'shape' && x.measure === 'compound'), hf0 = all.find(x => x.rule === 'shape' && x.measure === 'triangle');
  if (ct0 && ct0.gen + 1 <= G) add({ id: ct0.id + '-u', rule: 'shape', measure: 'u-shape', from: ct0.id, arity: 4, run: ([w, h, g, d]) => (d && [w, h, g, d].every(natural) && w[0] > g[0] + 1 && h[0] > d[0] && g[0] > 0 && d[0] > 0 ? Q(w[0] * h[0] - g[0] * d[0]) : null), fast: ([w, h, g, d]) => Q(w[0] * h[0] - g[0] * d[0]) }, ct0.gen + 1);
  if (hf0 && hf0.gen + 1 <= G) add({ id: hf0.id + '-any', rule: 'shape', measure: 'triangle-any', from: hf0.id, arity: 6, run: t => { if (t.length !== 6 || !t.every(natural)) return null; const r = boxLess(t.map(v => v[0])); return r && r[0] > 0 ? r : null; }, fast: t => boxLess(t.map(v => v[0])) }, hf0.gen + 1);
  /* STRAIGHT-LINE GRAPHS FROM POINTS: the gradient (up over across, a share), the line through two points (y = mx + c, from the gradient and
     where it crosses the up axis), and two lines' crossing (simultaneous equations: take one from the other so one letter goes) */
  const pr0 = all.find(x => x.rule === 'pair');
  if (pr0 && div && share && pr0.gen + 1 <= G) { const gr = { id: pr0.id + '.gradient', rule: 'graph', what: 'gradient', from: pr0.id, arity: 4, run: ([a, b, c, d]) => (d && [a, b, c, d].every(natural) && c[0] > a[0] && d[0] !== b[0] ? Q(d[0] - b[0], c[0] - a[0]) : null), fast: ([a, b, c, d]) => Q(d[0] - b[0], c[0] - a[0]) };
    add(gr, pr0.gen + 1);
    add({ id: gr.id + '.line', rule: 'graph', what: 'line', from: gr.id, arity: 4, run: ([a, b, c, d]) => { if (!d || ![a, b, c, d].every(natural) || c[0] <= a[0]) return null; const m = Q(d[0] - b[0], c[0] - a[0]); return whole(m) && m[0] ? m : null; }, fast: ([a, b, c, d]) => Q(d[0] - b[0], c[0] - a[0]) }, pr0.gen + 2 <= G ? pr0.gen + 2 : pr0.gen + 1);
    const sv2 = all.find(x => x.rule === 'solve' && !x.solveKind);
    if (sv2) ['x', 'y'].forEach(v => add({ id: sv2.id + '.simultaneous-' + v, rule: 'simul', want: v, from: sv2.id, arity: 4, run: t => (t.length === 4 && t.every(natural) && t[0][0] !== t[2][0] && t[1][0] > 0 && t[3][0] > 0 ? (v === 'x' ? t[1] : t[3]) : null), fast: t => (v === 'x' ? t[1] : t[3]) }, sv2.gen + 1 <= G ? sv2.gen + 1 : sv2.gen)); }
  /* QUADRATICS: double brackets undone (x^2 + (p + q)x + pq = (x + p)(x + q): the two numbers that add to the middle and multiply to the
     last, found by search), and solved (a product is 0 only when a part is: x = −p or −q) */
  const dbl = all.find(x => x.rule === 'expand' && x.double);
  if (dbl && dbl.gen + 1 <= G) { const fq = { id: dbl.id + '.factorise', rule: 'quad', what: 'factorise', from: dbl.id, arity: 2, run: ([p, q]) => (q && natural(p) && natural(q) && p[0] >= 1 && q[0] > p[0] ? p : null), fast: ([p]) => p };
    add(fq, dbl.gen + 1); if (below) add({ id: fq.id + '.solve', rule: 'quad', what: 'solve', from: fq.id, arity: 2, run: ([p, q]) => (q && natural(p) && natural(q) && p[0] >= 1 && q[0] > p[0] ? Q(-p[0]) : null), fast: ([p]) => Q(-p[0]) }, dbl.gen + 2 <= G ? dbl.gen + 2 : dbl.gen + 1); }
  /* INEQUALITIES: order with a letter: x + a < b holds for every x below b − a (undo the adding on both sides; the order stays) */
  const ord = all.find(x => x.rule === 'compare');
  if (ord && sv0 && Math.max(ord.gen, sv0.gen) + 1 <= G) add({ id: ord.id + '.inequality', rule: 'inequality', from: ord.id, arity: 2, run: ([a, b]) => (b && natural(a) && natural(b) && b[0] > a[0] + 1 ? Q(b[0] - a[0]) : null), fast: ([a, b]) => Q(b[0] - a[0]) }, Math.max(ord.gen, sv0.gen) + 1);
  /* PROBABILITY FROM COUNTING: of things all as likely, the chance of one kind is how many of that kind over how many in all (a share) */
  const cnt = all.find(x => x.counts);
  if (cnt && share && share.gen + 1 <= G) add({ id: share.id + '.chance', rule: 'chance', from: share.id, arity: 2, run: ([r, b]) => (b && natural(r) && natural(b) && r[0] > 0 && b[0] > 0 ? Q(r[0], r[0] + b[0]) : null), fast: ([r, b]) => Q(r[0], r[0] + b[0]) }, share.gen + 1);
  /* AVERAGES AND SPREAD FROM ORDER, ADDING AND DIVIDING: the mean (all added, shared by how many), the median (the middle once in order), the
     mode (the one counted most), the range (the largest less the smallest) */
  if (div && ord && div.gen + 1 <= G) ['mean', 'median', 'mode', 'range'].forEach(st => add({ id: div.id + '.' + st, rule: 'stat', st, from: st === 'mean' ? div.id : st === 'range' ? minus.id : ord.id, arity: 5,
    run: t => { if (t.length !== 5 || !t.every(natural)) return null; const v = t.map(q => q[0]), r = statOf(st, v); return r == null ? null : r; }, fast: t => statOf(st, t.map(q => q[0])) }, div.gen + 1));
  /* PROBABILITY BEYOND ONE DRAW: all outcomes together are certain (1), so not happening is 1 less the chance; two independent things
     both happen in that share of that share (multiplying); in n tries a chance p is expected p × n times. THE MEAN FROM A FREQUENCY TABLE:
     each value times how often, added, shared by how many in all. */
  const ch0 = all.find(x => x.rule === 'chance'), wr0 = all.find(x => x.rule === 'write');
  if (ch0 && wr0 && mul && ch0.gen + 1 <= G) {
    add({ id: ch0.id + '-not', rule: 'chance2', what: 'not', from: ch0.id, arity: 1, kind: 'point', run: ([p]) => (p && natural(p) && p[0] > 0 && p[0] < 100 && p[0] % 10 ? Q(100 - p[0], 100) : null), fast: ([p]) => Q(100 - p[0], 100) }, ch0.gen + 1);
    add({ id: ch0.id + '-and', rule: 'chance2', what: 'and', from: ch0.id, arity: 2, kind: 'point', run: ([p, q]) => (q && natural(p) && natural(q) && p[0] > 0 && p[0] < 10 && q[0] > 0 && q[0] < 10 ? Q(p[0] * q[0], 100) : null), fast: ([p, q]) => Q(p[0] * q[0], 100) }, ch0.gen + 1);
    add({ id: ch0.id + '-expected', rule: 'chance2', what: 'expected', from: ch0.id, arity: 2, run: ([p, k]) => (k && natural(p) && natural(k) && p[0] > 0 && p[0] < 10 && k[0] > 0 ? Q(p[0] * k[0], 10) : null), fast: ([p, k]) => Q(p[0] * k[0], 10) }, ch0.gen + 1); }
  const mean0 = all.find(x => x.rule === 'stat' && x.st === 'mean');
  if (mean0 && mean0.gen + 1 <= G) add({ id: mean0.id + '-table', rule: 'stat', st: 'table', from: mean0.id, arity: 4, kind: 'point',
    run: t => { if (t.length !== 4 || !t.every(natural)) return null; const f = t.map(v => v[0]), n = f.reduce((a, b) => a + b, 0), s1 = f[1] + 2 * f[2] + 3 * f[3]; const m = Q(s1, n); return n && placesOf(m) != null && placesOf(m) <= 1 ? m : null; },
    fast: t => { const f = t.map(v => v[0]); return Q(f[1] + 2 * f[2] + 3 * f[3], f.reduce((a, b) => a + b, 0)); } }, mean0.gen + 1);
  /* π, DERIVED (Archimedes): a square in a circle of radius r has side² = 2r² (Pythagoras on two radii); halving each side again and again
     (the new side² = 2r² − r·√(4r² − side²), Pythagoras with the derived roots) gives polygons of 8, 16, 32, ... sides whose perimeter over
     the diameter closes on π; it is taken once two polygons agree to the place asked. CIRCLES from it: the circumference (π times the
     diameter) and the area (π times the radius squared), in terms of π or to a stated accuracy. */
  const sl0 = all.find(x => x.rule === 'slant');
  if (sl0 && sl0.gen + 1 <= G) { const pi = { id: sl0.id + '.pi', rule: 'circle', what: 'pi', from: sl0.id, arity: 1, kind: 'point', run: ([p]) => (p && natural(p) && p[0] >= 1 && p[0] <= 4 ? piTo(p[0]) : null), fast: ([p]) => piTo(p[0]) };
    add(pi, sl0.gen + 1);
    ['circumference', 'area'].forEach(m => add({ id: pi.id + '.' + m, rule: 'circle', what: m, from: pi.id, arity: 2, run: ([r, g]) => (g && natural(r) && natural(g) && r[0] >= 1 ? Q(m === 'area' ? r[0] * r[0] : 2 * r[0]) : null), fast: ([r]) => Q(m === 'area' ? r[0] * r[0] : 2 * r[0]) }, sl0.gen + 2 <= G ? sl0.gen + 2 : sl0.gen + 1)); }
  /* MEASURES FROM NUMBERS (owner, 1 Jan: the GCSE topics, each on one parent): standard form is place value's powers of ten read as one
     digit before the point (on place value); a compound unit is one measure shared by another (speed, density: on dividing); a bound is
     what a rounding could have come from, half a unit either side (on rounding to a whole). */
  const place0 = all.find(x => x.rule === 'place'), div0 = all.find(x => x.id === 'next.repeat.repeat.undo'), rnd0 = all.find(x => x.rule === 'round');
  if (place0 && place0.gen + 1 <= G) add({ id: place0.id + '.sform', rule: 'unit', what: 'sform', from: place0.id, arity: 2, kind: 'point',
    run: ([a, n]) => (n && natural(a) && natural(n) && a[0] >= 1 && a[0] <= 9 && n[0] >= 1 && n[0] <= 9 ? Q(a[0] * Math.pow(10, n[0])) : null), fast: ([a, n]) => Q(a[0] * Math.pow(10, n[0])) }, place0.gen + 1);
  if (div0 && div0.gen + 1 <= G) ['speed', 'density'].forEach(w => add({ id: div0.id + '.' + w, rule: 'unit', what: w, from: div0.id, arity: 2, kind: 'point',
    run: ([d, t]) => (t && natural(d) && natural(t) && t[0] >= 1 && d[0] % t[0] === 0 ? Q(d[0] / t[0]) : null), fast: ([d, t]) => Q(d[0], t[0]) }, div0.gen + 1));
  if (rnd0 && rnd0.gen + 1 <= G) ['lower', 'upper'].forEach(w => add({ id: rnd0.id + '.' + w, rule: 'unit', what: w, from: rnd0.id, arity: 1, kind: 'point',
    run: ([v]) => (v && natural(v) && v[0] >= 1 ? Q(2 * v[0] + (w === 'lower' ? -1 : 1), 2) : null), fast: ([v]) => Q(2 * v[0] + (w === 'lower' ? -1 : 1), 2) }, rnd0.gen + 1));
  /* TURNS AND ANGLES (owner, 1 Jan: one parent each): a rotation's turn measured in degrees, a whole turn six equilateral turns of 60
     (Babylonian counting in sixties), so TURN = 6 × 60; on it a straight line (half a turn), a triangle's angles (walking round it turns
     half a turn), a back bearing (half a turn on, from north) and the angle at a circle's centre (twice that at its edge). TRIGONOMETRY on the
     right triangle (Pythagoras' slant): the side opposite an angle is the slant times its sine; the sine and cosine rules on it. ITERATION on
     a sequence: a rule applied again and again from a start. */
  const TURN = 6 * 60, HALF = TURN / 2, rot0 = all.find(x => x.rule === 'transform' && x.what === 'rotate'), sl1 = all.find(x => x.rule === 'slant'), seq0 = all.find(x => x.rule === 'sequence');
  const deg = v => v * Math.PI / HALF, tenth = v => Q(Math.round(v * 10), 10);
  if (rot0 && rot0.gen + 1 <= G) { const turn = { id: rot0.id + '.angle', rule: 'angle', what: 'turn', from: rot0.id, arity: 1, kind: 'point', run: ([k]) => (k && natural(k) && k[0] >= 2 && TURN % k[0] === 0 ? Q(TURN / k[0]) : null), fast: ([k]) => Q(TURN, k[0]) };
    add(turn, rot0.gen + 1); const g2 = rot0.gen + 2 <= G ? rot0.gen + 2 : rot0.gen + 1;
    add({ id: turn.id + '.line', rule: 'angle', what: 'line', from: turn.id, arity: 1, kind: 'point', run: ([a]) => (a && natural(a) && a[0] > 0 && a[0] < HALF ? Q(HALF - a[0]) : null), fast: ([a]) => Q(HALF - a[0]) }, g2);
    add({ id: turn.id + '.triangle', rule: 'angle', what: 'triangle', from: turn.id, arity: 2, kind: 'point', run: ([a, b]) => (b && natural(a) && natural(b) && a[0] > 0 && b[0] > 0 && a[0] + b[0] < HALF ? Q(HALF - a[0] - b[0]) : null), fast: ([a, b]) => Q(HALF - a[0] - b[0]) }, g2);
    add({ id: turn.id + '.bearing', rule: 'angle', what: 'bearing', from: turn.id, arity: 1, kind: 'point', run: ([a]) => (a && natural(a) && a[0] < TURN ? Q((a[0] + HALF) % TURN) : null), fast: ([a]) => Q((a[0] + HALF) % TURN) }, g2);
    add({ id: turn.id + '.centre', rule: 'angle', what: 'centre', from: turn.id, arity: 1, kind: 'point', run: ([a]) => (a && natural(a) && a[0] > 0 && 2 * a[0] < HALF ? Q(2 * a[0]) : null), fast: ([a]) => Q(2 * a[0]) }, g2); }
  if (sl1 && sl1.gen + 1 <= G) { const sin = { id: sl1.id + '.sin', rule: 'trig', what: 'sin', from: sl1.id, arity: 2, kind: 'point', run: ([h, a]) => (a && natural(h) && natural(a) && a[0] > 0 && a[0] < HALF / 2 ? tenth(h[0] * Math.sin(deg(a[0]))) : null) };
    sin.fast = sin.run; add(sin, sl1.gen + 1); const g2 = sl1.gen + 2 <= G ? sl1.gen + 2 : sl1.gen + 1;
    const sr = { id: sin.id + '.rule', rule: 'trig', what: 'sinerule', from: sin.id, arity: 3, kind: 'point', run: ([b, A, B]) => (B && [b, A, B].every(natural) && A[0] > 0 && B[0] > 0 && A[0] + B[0] < HALF ? tenth(b[0] * Math.sin(deg(A[0])) / Math.sin(deg(B[0]))) : null) }; sr.fast = sr.run; add(sr, g2);
    const cr = { id: sin.id + '.cos', rule: 'trig', what: 'cosrule', from: sin.id, arity: 3, kind: 'point', run: ([a, b, C]) => (C && [a, b, C].every(natural) && C[0] > 0 && C[0] < HALF ? tenth(Math.sqrt(a[0] * a[0] + b[0] * b[0] - 2 * a[0] * b[0] * Math.cos(deg(C[0])))) : null) }; cr.fast = cr.run; add(cr, g2); }
  if (seq0 && seq0.gen + 1 <= G) { const it = { id: seq0.id + '.iterate', rule: 'iterate', from: seq0.id, arity: 2, kind: 'point', run: ([x, c]) => { if (!c || !natural(x) || !natural(c) || c[0] < 1) return null; let v = x[0]; for (let i = 0; i < 3; i++) v = Math.sqrt(v + c[0]); return Q(Math.round(v * 100), 100); } };
    it.fast = it.run; add(it, seq0.gen + 1); }
  /* FUNCTIONS AND THEIR GRAPHS (owner, 1 Jan: one parent each): a graph plots y worked out from x; on powers, y = x² + c, y = x³ and
     y = 2^x; on dividing, y = k ÷ x; on a straight line's gradient, a curve's gradient at a point (chords closing on it: 2a for y = x²); on
     angles, bisecting one (half of it, as ruler and compasses make it); on adding vectors, a vector's length (Pythagoras on its step). */
  const byIdF = id => all.find(x => x.id === id), fn = (parent, what, arity, f) => { const P = byIdF(parent); if (!P || P.gen + 1 > G) return; const x = { id: P.id + '.fn-' + what, rule: 'fn', what, from: P.id, arity, kind: 'point', run: f }; x.fast = f; add(x, P.gen + 1); };
  const nat = t => t.every(v => v && natural(v));
  fn('next.repeat.repeat.repeat', 'quad', 2, ([x, c]) => (c && nat([x, c]) ? Q(x[0] * x[0] + c[0]) : null));
  fn('next.repeat.repeat.repeat', 'cubic', 1, ([x]) => (x && nat([x]) ? Q(x[0] * x[0] * x[0]) : null));
  fn('next.repeat.repeat.repeat', 'expo', 1, ([x]) => (x && nat([x]) ? Q(Math.pow(2, x[0])) : null));
  fn('next.repeat.repeat.undo', 'recip', 2, ([k, x]) => (x && nat([k, x]) && x[0] > 0 && k[0] % x[0] === 0 ? Q(k[0] / x[0]) : null));
  fn('next.repeat.undo.pair.gradient', 'curve', 1, ([a]) => (a && nat([a]) ? Q(2 * a[0]) : null));
  const ang = all.find(x => x.rule === 'angle' && x.what === 'turn'); if (ang) fn(ang.id, 'bisect', 1, ([a]) => (a && nat([a]) && a[0] > 0 && a[0] % 2 === 0 ? Q(a[0] / 2) : null));
  fn('next.repeat.undo.pair.vector-add', 'vmag', 2, ([a, b]) => (b && nat([a, b]) ? Q(Math.round(Math.sqrt(a[0] * a[0] + b[0] * b[0]) * 10), 10) : null));
  /* CONSTRUCTIONS, COMBINED MOVES, TREES (owner, 1 Jan: one parent each): an angle constructed from the equilateral triangle's 60° bisected
     k times (on bisecting); a reflection in one axis then the other, one point's image (on the rotation: the two make a half turn); the
     chance of at least one of two independent events, one less the chance of neither, read off a tree (on the chance of both). */
  const bis = all.find(x => x.rule === 'fn' && x.what === 'bisect'); if (bis) fn(bis.id, 'construct', 1, ([k]) => (k && nat([k]) && k[0] <= 3 ? Q(60, Math.pow(2, k[0])) : null));
  fn('next.repeat.undo.pair.rotate', 'combine', 2, ([a, b]) => (b && nat([a, b]) && a[0] > 0 ? Q(-a[0]) : null));
  fn('next.repeat.repeat.undo.extend.chance-and', 'tree', 2, ([p, q]) => (q && nat([p, q]) && p[0] > 0 && p[0] < 10 && q[0] > 0 && q[0] < 10 ? Q(100 - (10 - p[0]) * (10 - q[0]), 100) : null));
  /* GROUPED DATA AND THE TANGENT (owner, 1 Jan: one parent each): on the mean from a frequency table, a histogram's bar height (frequency
     density: the class's frequency over its width) and the cumulative frequency (the frequencies added in order); on circle theorems (a
     tangent meets its radius at a right angle), the gradient of the tangent at a point (a, b) on x² + y² = r², −a ÷ b. */
  fn('next.repeat.repeat.undo.mean-table', 'hist', 2, ([f, w]) => (w && nat([f, w]) && w[0] > 0 && f[0] % w[0] === 0 ? Q(f[0] / w[0]) : null));
  fn('next.repeat.repeat.undo.mean-table', 'cumfreq', 3, ([a, b, c]) => (c && nat([a, b, c]) ? Q(a[0] + b[0] + c[0]) : null));
  const cen = all.find(x => x.rule === 'angle' && x.what === 'centre'); if (cen) fn(cen.id, 'tangent', 2, ([a, b]) => (b && nat([a, b]) && b[0] > 0 ? Q(-a[0], b[0]) : null));
  /* RATIO, SCALE, ARCS, COORDINATES (owner, 1 Jan: the next uncovered UK statements, one parent each): on a ratio in its simplest form,
     a quantity divided in a : b (the larger part, the quantity over a + b parts taken b times); on direct proportion, a map's scale (1 cm
     for n m: a cm on the map is a × n m); on the circumference, an arc (the angle's share of the turn of the circumference); on points,
     a point moved across the axes into any quadrant (its x less a shift). */
  fn('next.repeat.repeat.undo.hcf.ratio', 'share', 3, ([a, b, k]) => (k && nat([a, b, k]) && a[0] > 0 && b[0] > a[0] ? Q(b[0] * k[0]) : null));
  fn('next.repeat.repeat.undo.proportion', 'mapscale', 2, ([a, n]) => (n && nat([a, n]) ? Q(a[0] * n[0]) : null));
  fn('next.repeat.undo.pair.slant.pi.circumference', 'arc', 2, ([t, r]) => (r && nat([t, r]) && t[0] > 0 && t[0] < TURN ? tenth(t[0] / TURN * 2 * Math.PI * r[0]) : null));
  fn('next.repeat.undo.pair', 'quadrant', 2, ([x, d]) => (d && nat([x, d]) && d[0] > x[0] ? Q(x[0] - d[0]) : null));
  /* FORMULAE, INTERCEPTS, TRANSLATIONS AS VECTORS (owner, 1 Jan: the next uncovered UK statements, one parent each): on multiplying, a value
     worked out by putting numbers into v = u + at; on a straight line's gradient, the line y = mx + c read for where it crosses the y-axis
     (m rises a step from the point where x is 0, so c); on translation, the vector that moves one point onto another (its top number). */
  fn('next.repeat.repeat', 'subst', 3, ([u, a, t]) => (t && nat([u, a, t]) ? Q(u[0] + a[0] * t[0]) : null));
  fn('next.repeat.undo.pair.gradient', 'intercept', 2, ([m, c]) => (c && nat([m, c]) ? Q(c[0]) : null));
  fn('next.repeat.undo.pair.translate', 'transvec', 2, ([x, d]) => (d && nat([x, d]) ? Q(d[0] - x[0]) : null));
  /* EXACT RATIOS, PRISMS (owner, 1 Jan: the next uncovered UK statements, one parent each): on the trigonometric ratios, the angles whose sine
     is a whole number of halves (0°, 30°, 90° of the quarter turn), its value exact; on multiplying, a prism on an n-sided base: two n-gons
     joined by n side faces, so its edges are n round the top, n round the bottom and n up the sides. */
  const sinI = all.find(x => x.rule === 'trig' && x.what === 'sin'); if (sinI) fn(sinI.id, 'exact', 1, ([t]) => { if (!t || !nat([t]) || t[0] > HALF / 2) return null; const v = Math.sin(deg(t[0])) * 2; return Math.abs(v - Math.round(v)) < Number.EPSILON * 8 ? Q(Math.round(v), 2) : null; });
  fn('next.repeat.repeat', 'prism', 1, ([n]) => (n && nat([n]) && n[0] >= 3 ? Q(3 * n[0]) : null));
  IDS = new Set(all.filter(x => x.identity != null).map(x => String(x.identity)));
  LEAST = new Set(all.filter(x => x.rule === 'least').map(x => x.from));
  BELOW = all.some(x => x.rule === 'extend' && x.kind === 'below');
  return all;
}

/* the rules whose numbers and words are drawn in one branch each (turns, trigonometry, iteration) */
const TURNS_ = ['angle', 'trig', 'iterate', 'fn'];

/* ---------- NAMES, SIGNS, WORDS ---------- */
const RULE_WORD = { compose: 'Two at once:', repeat: 'Repeat', undo: 'Undo', extend: 'Numbers for', compare: 'Order from', carry: '', least: 'Simplest' };
function nameOf(x, byId, W) {
  const n = (W.names || {})[x.id]; if (n) return n;
  const f = byId.get(x.from);
  if (x.rule === 'compose') return nameOf(x.f, byId, W) + ' and ' + nameOf(x.g, byId, W).toLowerCase() + ['', ', the second first', ' in brackets', ' in brackets, after'][x.side];
  if (x.rule === 'place') return 'Place value';
  if (x.rule === 'pair') return 'Points and distance';
  if (x.rule === 'solve' && x.solveKind === 'bracket') return 'Equations with brackets';
  if (x.rule === 'solve') return { below: 'Equations with negative answers', share: 'Equations with fraction answers', both: 'Equations with the letter on both sides' }[x.solveKind] || 'Equations';
  if (x.rule === 'hcf') return 'The highest common factor';
  if (x.rule === 'factorise') return 'Factorising';
  if (x.rule === 'ratio') return 'Ratios in their simplest form';
  if (x.rule === 'law') return { times: 'Multiplying powers', divide: 'Dividing powers', power: 'A power of a power' }[x.law];
  if (x.rule === 'expand') return x.double ? 'Expanding double brackets' : 'Expanding brackets';
  if (NUMBER_THEORY.has(x.rule)) return [{ unknown: x.arity, shown: 'symbols' }];
  if (x.rule === 'collect') return x.two ? 'Collecting like terms' : 'Writing with letters';
  if (x.rule === 'round') return 'Rounding to ' + (x.acc.places ? x.acc.places + ' decimal place' + (x.acc.places > 1 ? 's' : '') : x.acc.sf + ' significant figures');
  if (x.rule === 'sequence' && x.seq) return x.seq === 'square' ? 'Square number sequences' : 'Multiplying sequences';
  if (x.rule === 'sequence') return 'Sequences';
  if (x.rule === 'nth') return x.seq === 'square' ? 'The nth term of a square sequence' : x.seq === 'times' ? 'The nth term of a multiplying sequence' : 'The nth term of a sequence';
  if (x.rule === 'tri') return 'Three in one line: ' + nameOf(x.c, byId, W).toLowerCase() + ' and ' + nameOf(x.h, byId, W).toLowerCase() + ' last';
  if (x.rule === 'slant') return x.approx ? 'Distance in a straight line, to ' + (x.acc.places ? x.acc.places + ' decimal place' + (x.acc.places > 1 ? 's' : '') : x.acc.sf + ' significant figures') : 'Distance in a straight line';
  if (x.rule === 'shape' && x.measure === 'triangle-perimeter' && x.approx) return 'Perimeter of a right triangle, to 1 decimal place';
  if (x.rule === 'shape' && x.measure === 'u-shape') return 'Area of a U-shape';
  if (x.rule === 'shape' && x.measure === 'triangle-any') return 'Area of a triangle on grid points';
  if (x.rule === 'graph') return x.what === 'gradient' ? 'Gradient of a straight line' : 'The equation of a straight line';
  if (x.rule === 'simul') return 'Simultaneous equations, finding ' + x.want;
  if (x.rule === 'quad') return x.what === 'factorise' ? 'Factorising quadratics' : 'Solving quadratics';
  if (x.rule === 'chance2') return { not: 'The probability of not happening', and: 'The probability of both', expected: 'Expected outcomes' }[x.what];
  if (x.rule === 'stat' && x.st === 'table') return 'The mean from a frequency table';
  if (x.rule === 'angle') return { turn: 'Angles in a turn', line: 'Angles on a straight line', triangle: 'Angles in a triangle', bearing: 'Bearings', centre: 'Circle theorems' }[x.what];
  if (x.rule === 'trig') return { sin: 'Trigonometric ratios', sinerule: 'The sine rule', cosrule: 'The cosine rule' }[x.what];
  if (x.rule === 'iterate') return 'Iteration';
  if (x.rule === 'fn') return { quad: 'Quadratic functions', cubic: 'Cubic functions', expo: 'Exponential graphs', recip: 'Reciprocal graphs', curve: 'Gradients of graphs', bisect: 'Bisecting an angle', vmag: 'The length of a vector', construct: 'Angle constructions', combine: 'Combinations of reflections', tree: 'Tree diagrams', hist: 'Histograms', share: 'Divide a quantity in a ratio', subst: 'Substitute values into formulae', exact: 'Exact values of sin and cos', prism: 'Faces, edges and vertices of prisms', intercept: 'Gradients and intercepts', transvec: 'Translations as vectors', mapscale: 'Scale diagrams and maps', arc: 'Arc lengths', quadrant: 'Coordinates in all four quadrants', cumfreq: 'Cumulative frequency', tangent: 'The tangent to a circle' }[x.what];
  if (x.rule === 'unit') return { sform: 'Standard form', speed: 'Speed', density: 'Density', lower: 'Lower bounds', upper: 'Upper bounds' }[x.what];
  if (x.rule === 'circle') return { pi: 'Pi', circumference: 'The circumference of a circle', area: 'The area of a circle' }[x.what];
  if (x.rule === 'inequality') return 'Inequalities';
  if (x.rule === 'chance') return 'Probability';
  if (x.rule === 'stat') return { mean: 'The mean', median: 'The median', mode: 'The mode', range: 'The range' }[x.st];
  if (x.rule === 'shape' && x.measure === 'parallelogram') return 'Area of a parallelogram';
  if (x.rule === 'shape' && x.measure === 'cuboid') return 'Volume of a cuboid';
  if (x.rule === 'scale') return x.what === 'proportion' ? 'Direct proportion' : 'Percentage change';
  if (x.rule === 'vector') return x.what === 'add' ? 'Adding vectors' : 'Multiples of a vector';
  if (x.rule === 'locus') return 'Points the same distance from two points';
  if (x.rule === 'transform') return { translate: 'Translation by a vector', reflect: 'Reflection in a line', enlarge: 'Enlargement from a centre', rotate: 'Rotation by quarter turns' }[x.what];
  if (x.rule === 'shape' && x.measure === 'trapezium') return 'Area of a trapezium';
  if (x.rule === 'shape') return { area: 'Area of a rectangle', perimeter: 'Perimeter of a rectangle', triangle: 'Area of a right triangle', compound: 'Area of an L-shape', 'triangle-perimeter': 'Perimeter of a right triangle', 'compound-perimeter': 'Perimeter of an L-shape' }[x.measure];
  if (x.rule === 'least') return 'The simplest form of ' + (f ? nameOf(f, byId, W).toLowerCase() : '');
  if (x.rule === 'carry') return nameOf(x.over, byId, W) + ' ' + (f ? nameOf(f, byId, W).toLowerCase() : '');   /* Adding fractions */
  return RULE_WORD[x.rule] + ' ' + (f ? nameOf(f, byId, W).toLowerCase() : x.id);
}
/* THE DEFINITION IN WORDS, from the rule and the idea it came from (the card's statement; nothing per idea) */
function defOf(x, byId, W, P) {
  const f = byId.get(x.from), fn = f ? nameOf(f, byId, W).toLowerCase() : '';
  if (x.rule === 'premise') return P.statement;
  if (x.rule === 'repeat' && x.counts) return 'Take the next number again and again, starting from the first number (0): how many times you took it is how many there are.';
  if (x.rule === 'repeat' && x.base == null) return 'Start at a number a and take the next number b times: where you reach is the answer.';
  if (x.rule === 'repeat') return 'Start at ' + x.base + ' (the number that changes nothing in ' + fn + ') and do ' + fn + ' with a, b times: where you reach is the answer.';
  if (x.rule === 'undo') return fn.charAt(0).toUpperCase() + fn.slice(1) + ' asked backwards: given the result' + (x.arity === 1 ? '' : ' and one number') + ', the number that ' + (x.arity === 1 ? '' : 'goes with it to ') + 'give that result.';
  if (x.rule === 'extend') return 'When ' + fn + ' has no answer among the numbers so far, new numbers are made so it always has one: ' + (x.kind === 'share' ? 'parts of a whole, a/b, one of b equal shares taken a times.' : 'numbers before the first number (0).');
  if (x.rule === 'compose') return nameOf(x.g, byId, W) + ' is made of ' + nameOf(x.f, byId, W).toLowerCase() + ', so it is done first wherever it stands: it is one number to ' + nameOf(x.f, byId, W).toLowerCase() + '.';
  if (x.rule === 'solve' && x.solveKind === 'both') return 'With the letter on both sides, take the smaller letter side from both; then undo as before.';
  if (x.rule === 'hcf') return 'The highest common factor of two numbers is the largest number that divides both with nothing left over.';
  if (x.rule === 'factorise') return 'Factorising undoes expanding: take the highest common factor of the terms outside a bracket.';
  if (x.rule === 'ratio') return 'A ratio is numbers in order; in its simplest form each is divided by their highest common factor.';
  if (x.rule === 'law') return 'A power is repeated multiplying: x^a × x^b is a + b multiplications, x^a ÷ x^b takes b away, (x^a)^b is a taken b times.';
  if (x.rule === 'solve' && x.solveKind === 'bracket') return 'An equation with a bracket: expand it, then undo as before.';
  if (x.rule === 'expand' && x.double) return 'Two brackets multiplied: each part of one times each part of the other, (x + a)(x + b) = x^2 + (a + b)x + ab.';
  if (x.rule === 'collect') return x.two ? 'Like letters add their numbers (3x + 4x = 7x); unlike letters stay apart.' : 'x added to itself n times is n times x, written nx: multiplying is repeated adding.';
  if (x.rule === 'shape' && x.measure === 'u-shape') return 'A U-shape is a rectangle with a middle rectangle taken from its top: the whole area minus the notch.';
  if (x.rule === 'shape' && x.measure === 'triangle-any') return 'A triangle on grid points is the rectangle round it, less the right triangles (and any corner rectangle) between them.';
  if (x.rule === 'graph' && x.what === 'gradient') return 'A straight line\'s gradient is how far it goes up for each one across: the difference up divided by the difference across.';
  if (x.rule === 'graph') return 'A straight line through two points is y = mx + c: m its gradient, c where it crosses the up axis (y when x is 0).';
  if (x.rule === 'chance2') return { not: 'All the outcomes together are certain (1), so the probability of something not happening is 1 less the probability that it does.', and: 'Two independent events both happen in that share of that share: their probabilities multiplied.', expected: 'In n tries, an event of probability p is expected p × n times.' }[x.what];
  if (x.rule === 'stat' && x.st === 'table') return 'The mean from a frequency table: each value times how often it occurs, all added, shared by how many there are in all.';
  if (x.rule === 'angle') return { turn: 'An angle measures a turn: a whole turn is 360 degrees (six turns of an equilateral triangle\'s corner, 60° each), so a share of a turn is 360° shared.', line: 'Angles on a straight line make half a turn: they add to 180°.', triangle: 'Walking round a triangle turns half a turn at its corners, so its angles add to 180°.', bearing: 'A bearing is a turn clockwise from north; the way back is half a turn on: add or take 180°.', centre: 'The angle at the centre of a circle is twice the angle at its edge standing on the same arc (two isosceles triangles on radii).' }[x.what];
  if (x.rule === 'trig') return { sin: 'In a right triangle, the side opposite an angle is the slant side times the angle\'s sine: the same angle makes the same ratio in every similar triangle.', sinerule: 'In any triangle, a side over the sine of its opposite angle is the same for every side (each height worked out two ways): a = b sin A ÷ sin B.', cosrule: 'In any triangle, c² = a² + b² − 2ab cos C: Pythagoras, corrected by the part of one side along the other.' }[x.what];
  if (x.rule === 'fn') return { quad: 'A quadratic function y = x² + c: each x gives y, its square with c added; plotted, a U-shaped curve.', cubic: 'A cubic function y = x³: each x gives its cube; plotted, an S-shaped curve.', expo: 'An exponential graph y = 2^x: each step of 1 in x doubles y.', recip: 'A reciprocal graph y = k ÷ x: y shrinks as x grows, their product always k.', curve: 'A curve\'s gradient at a point is the gradient its chords close on as they shrink to the point: for y = x² at x = a it is 2a.', bisect: 'Bisecting an angle (ruler and compasses: two equal arcs, the line through their crossing) splits it into two equal halves.', construct: 'Ruler and compasses make 60° (an equilateral triangle\'s corner) and, bisecting it again and again, 30°, 15°, 7.5°.', combine: 'A reflection in the x-axis then in the y-axis sends (a, b) to (−a, −b): together they make a half turn about the origin.', tree: 'On a tree diagram the chance of at least one of two independent events is one less the chance of neither: 1 − (1 − p)(1 − q).', exact: 'At 0°, 30° and 90° the sine is exactly 0, one half and 1 (half an equilateral triangle gives the half); the cosine of an angle is the sine of what it leaves of the right angle.', prism: 'A prism on an n-sided base has two n-sided faces and n rectangles: n + 2 faces, 3n edges and 2n vertices.', subst: 'A formula says how one quantity is worked out from others; putting their values in for the letters gives its value.', intercept: 'A straight line y = mx + c has gradient m and crosses the y-axis at (0, c): c is its intercept.', transvec: 'A translation moves every point by the same column vector: its top number the move across, its bottom number the move up.', share: 'A quantity divided in the ratio a : b is cut into a + b equal parts; one share takes a of them, the other b.', mapscale: 'On a map or scale diagram every length is the real one scaled down by the same factor: 1 cm stands for the same real distance everywhere.', arc: 'An arc is the part of a circle’s circumference its angle at the centre cuts off: the angle’s share of the whole turn of the circumference.', quadrant: 'The axes cross at the origin and split the plane into four quadrants; a point’s coordinates may be negative, left of or below the origin.', hist: 'A histogram draws each class as a bar whose area is its frequency: its height, the frequency density, is the frequency divided by the class width.', cumfreq: 'The cumulative frequency at the end of a class is the frequencies up to it added in order.', tangent: 'The tangent to a circle at a point meets the radius there at a right angle, so on x² + y² = r² its gradient at (a, b) is −a ÷ b.', vmag: 'A vector\'s length is the straight-line distance of its step: √(across² + up²), Pythagoras.' }[x.what];
  if (x.rule === 'iterate') return 'Iteration applies a rule again and again from a start, each answer the next input: x(n+1) = √(x(n) + c) closes on a root of x² = x + c.';
  if (x.rule === 'unit') return { sform: 'A number in standard form is A × 10^n, A at least 1 and less than 10: place value\'s powers of ten, one digit before the point.', speed: 'Speed is distance shared by time: how far is gone in each one unit of time (km/h).', density: 'Density is mass shared by volume: the mass of each one unit of volume (g/cm³).', lower: 'A measure rounded to the nearest unit could have been as little as half a unit below it: its lower bound.', upper: 'A measure rounded to the nearest unit could have been as much as half a unit above it: its upper bound.' }[x.what];
  if (x.rule === 'circle' && x.what === 'pi') return 'π is the circumference over the diameter of any circle: polygons in it, each with twice the sides of the last (Pythagoras halves each side), have perimeters that close on it.';
  if (x.rule === 'circle') return x.what === 'area' ? 'A circle\'s area is π times its radius squared.' : 'A circle\'s circumference is π times its diameter (2πr).';
  if (x.rule === 'quad' && x.what === 'factorise') return 'A quadratic x^2 + bx + c factorises as (x + p)(x + q) where p and q add to b and multiply to c (double brackets undone).';
  if (x.rule === 'quad') return 'A product is 0 only when one of its parts is: factorise, then each bracket equal to 0 gives an answer.';
  if (x.rule === 'inequality') return 'An inequality keeps its order when the same number is added to or taken from both sides: undo as in an equation.';
  if (x.rule === 'chance') return 'When every outcome is as likely, the probability of one kind is how many of that kind over how many in all.';
  if (x.rule === 'stat') return { mean: 'The mean: every value added, then shared by how many there are.', median: 'The median: the middle value once they are in order.', mode: 'The mode: the value that occurs most often.', range: 'The range: the largest value less the smallest.' }[x.st];
  if (x.rule === 'simul') return 'Two equations true together: make one letter\'s numbers match and take one equation from the other, so one letter goes; solve, then put it back.';
  if (x.rule === 'locus') return 'Every point the same distance from A and B lies on one straight line: halfway between them, straight across the line from A to B (the perpendicular bisector).';
  if (x.rule === 'vector') return x.what === 'add' ? 'A vector is a step (across, up), written as a column. Two steps one after the other add: the tops added, the bottoms added.' : 'A multiple of a vector repeats its step: each of its numbers multiplied by the same number.';
  if (x.rule === 'transform') return { translate: 'Every corner moves by the same vector (a, b): a across and b up.', reflect: 'Every corner goes to the same distance on the other side of the mirror line: in x = c, x becomes 2c − x; in y = c, y becomes 2c − y; in y = x, the two numbers swap.', enlarge: 'Every corner\'s distance from the centre is multiplied by the scale factor: (p + k(x − p), q + k(y − q)).', rotate: 'A quarter turn clockwise about a centre takes each step from it, (across, up), to (up, minus across).' }[x.what];
  if (x.rule === 'scale') return x.what === 'proportion' ? 'If a make b, then c make b × c ÷ a: b multiplied by the fraction c/a.' : 'A change from an old value to a new one, as a fraction of the old (new − old) ÷ old, written per hundred.';
  if (x.rule === 'shape' && x.measure === 'cuboid') return 'A cuboid is its base rectangle in layers, one for each unit of its height: its length times its width (the base area) times its height.';
  if (x.rule === 'shape' && x.measure === 'parallelogram') return 'A parallelogram is a rectangle with one end\'s triangle moved to the other: its base times its height.';
  if (x.rule === 'shape' && x.measure === 'trapezium') return 'Two copies of a trapezium make a parallelogram: the parallel sides added, times the height, halved.';
  if (x.rule === 'expand') return 'Multiplying a bracket multiplies each part of it: a(bx + c) = abx + ac, as a × (b + c) = a × b + a × c.';
  if (x.rule === 'round') return 'A share place value cannot write exactly is given to the place asked: the nearer tenth.';
  if (x.rule === 'sequence' && x.seq === 'square') return 'The square numbers: each term is its place number to the power 2.';
  if (x.rule === 'sequence' && x.seq === 'times') return 'A sequence that multiplies by the same number each time; the next term is the last one times that number.';
  if (x.rule === 'solve') return 'An equation is a line with a letter for a number not yet known; undo its ideas in turn, the last done first undone first, to find it.';
  if (x.rule === 'sequence') return 'A sequence adds the same number again and again from a first term; the next term is the last one with the step added.';
  if (x.rule === 'nth' && x.seq === 'times') return 'A sequence that multiplies by r each time from a has nth term a × r^(n − 1): r taken once for each place before the nth.';
  if (x.rule === 'nth' && x.seq === 'square') return 'A square sequence starting at a squared has nth term (n + a − 1) squared: n^2 + 2(a − 1)n + (a − 1)^2.';
  if (x.rule === 'nth') return 'The nth term of such a sequence is n times the step, and what is left to reach the first term.';
  if (x.rule === 'tri') return 'Several ideas in one line are done by their binding: brackets first, then the idea that stands on more repeats, then left to right.';
  if (x.rule === 'slant' && x.approx) return 'Where the root is no whole number, it is found among the units of the place asked (place value: tenths, hundredths; for significant figures, the place set by how many digits come before): the unit whose square is nearest.';
  if (x.rule === 'shape' && x.measure === 'triangle-perimeter') return 'A right triangle\'s perimeter is its two short sides and its slant side added.';
  if (x.rule === 'shape' && x.measure === 'compound-perimeter') return 'An L-shape\'s perimeter is its six sides added, walked all the way round.';
  if (x.rule === 'slant') return 'Between two points off one line, the square on the straight line is the square across added to the square up; the distance is its root.';
  if (x.rule === 'shape' && x.measure === 'triangle') return 'A right triangle is half the rectangle on its two short sides: that rectangle\'s area divided by 2.';
  if (x.rule === 'shape' && x.measure === 'compound') return 'An L-shape is a rectangle with a corner rectangle taken away: the whole area minus the corner\'s.';
  if (x.rule === 'shape') return 'A rectangle is two points as opposite corners; its sides are the distances across and up between them. ' + (x.measure === 'area' ? 'Its area is the sides multiplied: the squares it covers.' : 'Its perimeter is its four sides added: two across and two up.');
  if (x.rule === 'pair') return 'A point is a pair of numbers in order (across, up); two points on one line across are as far apart as their first numbers differ.';
  if (x.rule === 'place') return 'A whole number is written in digits; each digit is worth itself times ' + DIGITS + ' to the power of its place, counted from the right starting at 0.';
  if (x.rule === 'least') return 'Many writings a/b are the same number (a/b = c/d when a × d = b × c); the simplest is the one with the smallest bottom.';
  if (x.rule === 'carry') return nameOf(x.over, byId, W) + ' works on the new numbers too, done the same way: ' + defOf(x.over, byId, W, P).replace(/^./, c => c.toLowerCase());
  if (x.rule === 'compare') return 'a comes before b when ' + fn + ' some number to a reaches b; a equals b when they are the same number.';
  return '';
}

/* EACH KIND: { unknown (index into [inputs..., result]), shown } */
function kindsOf(x, W) {
  const sign = (W.signs || {})[x.id] || (x.rule === 'carry' ? (W.signs || {})[x.over.id] : null), unknowns = [x.arity], sym = x.rule === 'carry' ? x.over.symmetric : x.symmetric;      /* the result first */
  if (x.rule === 'least') return [{ unknown: 2, shown: 'symbols' }];
  if (x.rule === 'place') return [{ unknown: 2, shown: 'words' }];
  if (x.rule === 'pair') return [{ unknown: 3, shown: 'words' }, { unknown: 3, shown: 'grid' }];
  if (x.rule === 'tri') return [{ unknown: 4, shown: 'symbols' }];
  if (x.rule === 'solve') return [{ unknown: x.solveKind === 'both' ? 4 : x.solveKind ? 3 : 1, shown: 'letter' }];
  if (x.rule === 'expand' || x.rule === 'round') return [{ unknown: x.arity, shown: 'symbols' }];
  if (x.rule === 'unit' || TURNS_.includes(x.rule)) return [{ unknown: x.arity, shown: 'words' }];
  if (x.rule === 'collect') return x.two ? [{ unknown: 4, shown: 'symbols' }] : [{ unknown: 1, shown: 'symbols' }, { unknown: 1, shown: 'words' }];
  if (x.rule === 'shape' && (x.measure === 'parallelogram' || x.measure === 'trapezium')) return [{ unknown: 3, shown: 'grid' }];
  if (x.rule === 'shape' && x.measure === 'cuboid') return [{ unknown: 3, shown: 'words' }];
  if (x.rule === 'scale') return [{ unknown: x.arity, shown: 'words' }];
  if (x.rule === 'locus') return [{ unknown: 1, shown: 'grid' }];
  if (x.rule === 'vector') return x.what === 'add' ? [{ unknown: 2, shown: 'symbols' }, { unknown: 1, shown: 'symbols' }] : [{ unknown: 2, shown: 'symbols' }];
  if (x.rule === 'transform') return [{ unknown: 1, shown: 'grid' }, { unknown: 0, shown: 'grid' }, { unknown: 1, shown: 'words' }];
  if (x.rule === 'shape' && (x.measure === 'u-shape' || x.measure === 'triangle-any')) return [{ unknown: x.arity, shown: 'grid' }];
  if (x.rule === 'graph') return [{ unknown: 4, shown: 'words' }].concat(x.what === 'gradient' ? [{ unknown: 4, shown: 'grid' }] : []);
  if (x.rule === 'simul') return [{ unknown: 4, shown: 'symbols' }];
  if (['quad', 'inequality', 'chance', 'stat'].includes(x.rule)) return [{ unknown: x.arity, shown: 'symbols' }];
  if (x.rule === 'chance2') return [{ unknown: x.arity, shown: 'words' }];
  if (x.rule === 'circle') return x.what === 'pi' ? [{ unknown: 1, shown: 'symbols' }] : [{ unknown: 2, shown: 'symbols' }, { unknown: 2, shown: 'words' }];
  if (x.rule === 'sequence' || x.rule === 'nth') return [{ unknown: 2, shown: 'symbols' }];
  if (x.rule === 'shape' && /^compound/.test(x.measure)) return [{ unknown: 6, shown: 'grid' }];
  if (x.rule === 'shape' || x.rule === 'slant') return [{ unknown: 4, shown: 'words' }, { unknown: 4, shown: 'grid' }];
  if (x.rule === 'write') return [{ unknown: 2, shown: 'symbols' }, { unknown: 0, shown: 'symbols' }];
  if (x.rule === 'compose') return [{ unknown: 3, shown: 'symbols' }];
  /* a power undone has its own writing: the base asked is a root (√, ∛), the power asked a logarithm (log with the base below) */
  if ((x.rule === 'undo' && x.over.base === 1) || (x.rule === 'carry' && x.over.rule === 'undo' && x.over.over.base === 1)) return [{ unknown: 2, shown: 'symbols' }];
  /* a share is one of b equal parts taken a times: drawn, it is a bar cut into b, a parts shaded, and the share is read off it */
  const bar = x.rule === 'extend' && x.kind === 'share' ? [{ unknown: x.arity, shown: 'bar' }] : [];
  if (x.rule !== 'compare' && !x.counts) { if (x.arity === 1) unknowns.push(0); else { unknowns.push(0); if (!sym) unknowns.push(1); } }
  /* a carried idea in symbols only: its words count whole steps or times, and a new number is no count */
  /* a number line where the idea is jumps along the numbers: a repeat of the next number (steps of 1) or of adding (jumps of a, from 0) */
  const line = x.rule === 'repeat' && x.arity === 2 && (x.base == null || x.base === 0) ? ['line'] : [];
  const shown = x.counts ? ['picture', 'words'] : line.length ? (sign ? ['symbols', 'words', 'line'] : ['words', 'line']) : x.rule === 'carry' ? (sign ? ['symbols'] : []) : sign ? ['symbols', 'words'] : ['words'];
  const out = []; unknowns.forEach(u => shown.forEach(s => out.push({ unknown: u, shown: s })));
  /* A LETTER FOR THE UNKNOWN (algebra's start): an input asked is a number not yet known, written x: x + 6 = 11 */
  const letter = (x.rule === 'repeat' || x.rule === 'undo') && x.arity === 2 && sign && sign !== '^' ? unknowns.filter(u => u < x.arity).map(u => ({ unknown: u, shown: 'letter' })) : [];
  return out.concat(bar, letter);
}
/* steps to solve: the derivation steps from the premise to the idea (each idea one more than the one it came from), plus one to undo it when an input is unknown */
const stepsOf = (x, byId) => (x.from ? stepsOf(byId.get(x.from), byId) : 0) + 1;

/* THE NUMBERS OF ONE KIND: drawn from the small numbers by a hash of the idea and kind (the same every build), the first that makes the idea
   give an answer (for an extension, the first its undo alone cannot answer, so the question needs the new numbers) */
const hash = s => qgl().hash(s);
let IDS = new Set(['0', '1']), LEAST = new Set(), BELOW = false;
function numbersOf(x, k) {
  const tries = [];
  if (NUMBER_THEORY.has(x.rule) || (x.rule === 'solve' && x.solveKind === 'bracket')) { for (let j = 0; j < 20000; j++) { const h = hash(x.id + j), t = Array.from({ length: x.rule === 'hcf' ? 3 : x.arity }, (_, i) => 2 + ((h >>> (4 * i)) % 11));
    if (x.rule === 'hcf') { t[0] = t[0] * t[2]; t[1] = t[1] * t[2]; t.length = 2; }
    if (x.solveKind === 'bracket') t[2] = t[0] * (t[1] + t[2]);   /* the right side made from the answer, so x is whole */
    const T = t.map(v => Q(v)), r = x.run(T); if (r && !(x.rule === 'hcf' && (r[0] < 2 || r[0] >= Math.min(T[0][0], T[1][0])))) return { args: T, result: r }; } return null; }
  if (x.rule === 'solve' && x.solveKind) { for (let j = 0; j < 20000; j++) { const h = hash(x.id + j), n = x.arity, t = Array.from({ length: n }, (_, i) => 1 + ((h >>> (4 * i)) % 15)).map(v => Q(v)), r = x.run(t); if (r) return { args: t, result: r }; } return null; }
  if (x.rule === 'chance2') { for (let j = 0; j < 2000; j++) { const h = hash(x.id + j), T = x.what === 'not' ? [Q(1 + h % 99)] : x.what === 'and' ? [Q(1 + h % 9), Q(1 + (h >>> 4) % 9)] : [Q(1 + h % 9), Q(10 * (1 + (h >>> 4) % 20))]; const r = x.run(T); if (r && !IDS.has(show(r))) return { args: T, result: r }; } return null; }
  if (TURNS_.includes(x.rule)) { for (let j = 0; j < 100; j++) { const h = hash(x.id + j), a = 10 * (2 + h % 6), b = 10 * (1 + (h >>> 4) % 5), s1 = 3 + (h >>> 8) % 9, s2 = 3 + (h >>> 12) % 9;
    const T = (x.rule === 'fn' ? ({ quad: [1 + h % 9, 1 + (h >>> 4) % 9], cubic: [2 + h % 5], expo: [1 + h % 10], recip: [s1 * s2, s1], curve: [1 + h % 9], bisect: [a], vmag: [s1, s2], construct: [1 + h % 3], combine: [s1, s2], exact: [[0, 3 * 10, 9 * 10][h % 3]], prism: [3 + h % 7], subst: [s1, 1 + h % 9, 2 + (h >>> 4) % 9], intercept: [1 + h % 9, s1], transvec: [1 + h % 9, 2 + (h >>> 4) % 9], share: [1 + h % 4, 5 + (h >>> 4) % 4, 2 + (h >>> 8) % 9], mapscale: [1 + h % 9, [2, 4, 5, 10][(h >>> 4) % 4] * 10], arc: [a, s1], quadrant: [1 + h % 5, 6 + (h >>> 4) % 6], hist: [[2, 4, 5, 10][h % 4] * (1 + (h >>> 4) % 9), [2, 4, 5, 10][h % 4]], cumfreq: [s1, s2, 1 + (h >>> 10) % 9], tangent: [1 + (h >>> 4) % 9, [2, 4, 5, 10][h % 4]], tree: [1 + h % 9, 1 + (h >>> 4) % 9] })[x.what] : x.rule === 'iterate' ? [1 + h % 5, 2 + (h >>> 4) % 9] : x.what === 'turn' ? [[2, 3, 4, 5, 6, 8, 9, 10, 12][h % 9]] : x.what === 'bearing' ? [10 * (h % (3 * 12))] : x.what === 'triangle' ? [a, b] : x.arity === 1 ? [a] : x.what === 'sin' ? [s1, a] : x.what === 'sinerule' ? [s1, a, b] : [s1, s2, a + b]).map(v => Q(v)), r = x.run(T); if (r) return { args: T, result: r }; } return null; }
  if (x.rule === 'unit') { const h = hash(x.id + k.shown), a = 2 + h % 8, b = 2 + (h >>> 4) % 5, T = x.arity === 1 ? [Q(3 + h % (a * b))] : x.what === 'sform' ? [Q(a), Q(b + 1)] : [Q(a * b * 5), Q(b)]; return { args: T, result: x.run(T) }; }
  if (x.rule === 'circle') { const h = hash(x.id + k.shown), T = x.what === 'pi' ? [Q(3)] : [Q(2 + h % 9), Q(k.shown === 'words' ? 1 : 2)]; return { args: T, result: x.run(T) }; }
  if (x.rule === 'collect') { const h = hash(x.id + k.shown), t = x.two ? [2 + h % 6, 2 + (h >>> 3) % 6, 2 + (h >>> 6) % 6, 2 + (h >>> 9) % 6] : [2 + h % (k.shown === 'words' ? 8 : 3)]; const T = t.map(v => Q(v)); return { args: T, result: x.run(T) }; }
  if (x.rule === 'locus') { const h = hash(x.id), across = h % 2 === 0, p = 1 + (h >>> 2) % 4, d = 2 * (1 + (h >>> 5) % 3), o = 1 + (h >>> 8) % 8; return { args: [Q(0)], result: Q(0), L: { across, A: across ? [p, o] : [o, p], B: across ? [p + d, o] : [o, p + d] } }; }
  if (x.rule === 'vector') { for (let j = 0; j < 200; j++) { const h = hash(x.id + k.unknown + j), n = i => ((h >>> (4 * i)) % 13) - 6; const a = [n(0), n(1)], b = x.what === 'add' ? [n(2), n(3)] : [2 + (h >>> 16) % 4]; if (a.some(v => !v) || b.some(v => !v)) continue; return { args: [Q(0), Q(0)], result: Q(0), V: { a, b } }; } return null; }
  if (x.rule === 'transform') { const T = transformOf(x); return T ? { args: [Q(0)], result: Q(0), T } : null; }
  if (x.rule === 'scale') { for (let j = 0; j < 4000; j++) { const h = hash(x.id + j), T = (x.what === 'proportion' ? [2 + h % 9, 2 + (h >>> 4) % 30, 2 + (h >>> 9) % 20] : [10 * (1 + h % 10), 2 + (h >>> 5) % 150]).map(v => Q(v)), r = x.run(T); if (r && r[1] === 1) return { args: T, result: r }; } return null; }
  if (x.rule === 'shape' && (x.measure === 'parallelogram' || x.measure === 'trapezium' || x.measure === 'cuboid')) { for (let j = 0; j < 2000; j++) { const h = hash(x.id + j), T = [1 + h % 6, 2 + (h >>> 3) % 6, 1 + (h >>> 6) % 4].map(v => Q(v)), r = x.run(T); if (r) return { args: T, result: r }; } return null; }
  if (x.rule === 'expand' && x.double) { const h = hash(x.id), T = [1 + h % 7, 1 + (h >>> 3) % 7].map(v => Q(v)); return { args: T, result: x.run(T) }; }
  if (x.rule === 'expand') { const h = hash(x.id), t = [2 + h % 8, 2 + (h >>> 4) % 8, 1 + (h >>> 8) % 9].map(v => Q(v)); return { args: t, result: x.run(t) }; }
  if (x.rule === 'round') { for (let j = 0; j < 2000; j++) { const h = hash(x.id + j), t = [3 + h % 7, 10 + (h >>> 4) % 90].map(v => Q(v)), r = x.run(t); if (r) return { args: t, result: r }; } return null; }
  if (x.rule === 'solve' || x.rule === 'sequence' || x.rule === 'nth') { const h = hash(x.id), t = x.rule === 'solve' ? [2 + h % 7, 2 + (h >>> 3) % 8, 1 + (h >>> 6) % 9] : [1 + h % 9, 2 + (h >>> 4) % 7];
    const T = t.map(n => Q(n)); return { args: T, result: x.run(T) }; }
  if (x.rule === 'tri') { for (let j = 0; j < 4000; j++) { const h = hash(x.id + j), t = [2 + h % 8, 2 + (h >>> 3) % 8, 2 + (h >>> 6) % 8, 2 + (h >>> 9) % 8].map(n => Q(n)), r = x.run(t), sl = x.slip(t);
    if (r && !IDS.has(show(r)) && sl && !same(sl, r)) return { args: t, result: r, slip: sl }; } return null; }
  if (x.rule === 'shape' && (x.measure === 'u-shape' || x.measure === 'triangle-any') || ['graph', 'simul', 'quad', 'inequality', 'chance', 'stat'].includes(x.rule)) {
    for (let j = 0; j < 40000; j++) { const h = hash(x.id + k.shown + j), t = Array.from({ length: x.arity }, (_, i) => 1 + ((h >>> (3 * i)) % 8));
      if (x.rule === 'simul') { /* the equations made from their crossing (x, y): a x + b y and c x + d y, whole numbers */ }
      const T = t.map(v => Q(v)), r = x.run(T);
      if (x.rule === 'stat' && r && ((x.st === 'median' && t[2] === r[0]) || (x.st === 'mode' && t[0] === r[0]))) continue;   /* its slip must differ from it */
      if (x.measure === 'triangle-any' && r && (t[0] === t[2] || t[1] === t[3] || t[0] === t[4] || t[1] === t[5] || t[2] === t[4] || t[3] === t[5])) continue;   /* off the grid lines: no side across or up */
      if (x.rule === 'graph' && x.what === 'gradient' && r && (whole(r) === (k.shown === 'words'))) continue;   /* in words a share, drawn a whole */
      if (r && !IDS.has(show(r))) return { args: T, result: r }; } return null; }
  if (x.rule === 'slant' || (x.rule === 'shape' && !/^compound/.test(x.measure))) { for (let j = 0; j < 20000; j++) { const h = hash(x.id + k.shown + j), a = 1 + h % 3, b = 1 + (h >>> 3) % 3, c = a + 1 + (h >>> 6) % 8, d = b + 1 + (h >>> 10) % 8;
    const t = [a, b, c, d].map(n => Q(n)), r = x.run(t);
    /* a triangle's area in its two kinds: a whole number of squares drawn, a half in words (the half a rectangle of odd area leaves) */
    if (x.measure === 'triangle' && r && (k.shown === 'words') === whole(r)) continue;
    if (r && !IDS.has(show(r)) && c <= 12 && d <= 12) return { args: t, result: r }; } return null; }
  if (x.rule === 'shape' && /^compound/.test(x.measure)) { const h = hash(x.id), a = 1, b = 1, c = 5 + h % 3, d = 5 + (h >>> 3) % 3, e = 2 + (h >>> 6) % 2, f = 2 + (h >>> 9) % 2;
    const t = [a, b, c, d, e, f].map(n => Q(n)); return { args: t, result: x.run(t) }; }
  if (x.rule === 'shape') { const h = hash(x.id + k.shown), a = 1 + h % 3, b = 1 + (h >>> 3) % 3, c = a + 2 + (h >>> 6) % 4, d = b + 2 + (h >>> 9) % 3;
    const t = [a, b, c, d].map(n => Q(n)); return { args: t, result: x.run(t) }; }
  if (x.rule === 'pair' && k.shown === 'grid') { const h = hash(x.id + 'grid'), xx = 1 + h % 6, a = 1 + (h >>> 4) % 3, b = a + 2 + (h >>> 8) % 3; return { args: [Q(a), Q(b), Q(xx)], result: Q(b - a) }; }
  if (x.rule === 'pair') { const h = hash(x.id), a = 1 + h % 4, b = a + 2 + (h >>> 4) % 5, y = 1 + (h >>> 8) % 8; return { args: [Q(a), Q(b), Q(y)], result: Q(b - a) }; }
  if (x.rule === 'place') { for (let j = 0; j < 9000; j++) { const n = DIGITS ** 3 + (hash(x.id + j) % (9 * DIGITS ** 3)), kk = 1 + (j % 3), r = x.run([Q(n), Q(kk)]); if (r) return { args: [Q(n), Q(kk)], result: r }; } return null; }
  if (x.rule === 'write') { const [n, p] = x.raw[hash(x.id + '|' + k.unknown) % x.raw.length]; return { args: [Q(n), Q(p)], result: Q(n, 10 ** p) }; }
  if (x.rule === 'compose') {
    const list = []; for (let a = 2; a < DIGITS; a++) for (let b = 2; b < DIGITS; b++) for (let c = 2; c < DIGITS; c++) list.push([a, b, c].map(n => Q(n)));
    const start = hash(x.id) % list.length;
    for (let j = 0; j < list.length; j++) { const t = list[(start + j) % list.length], r = x.run(t), sl = x.slip(t);
      const gi = [[1, 2], [0, 1], [0, 2], [0, 1]][x.side]; if (x.g.base === 1 && (t[gi[0]][0] > 5 || t[gi[1]][0] > 4)) continue; /* a power kept as the power idea keeps it */ if (r && (!sl || !same(sl, r))) return { args: t, result: r, slip: sl }; }
    return null;
  }
  if (x.rule === 'carry') {
    const pool = x.made.concat(SMALL.slice(2).map(n => Q(n))), list = [];
    pool.forEach(a => pool.forEach(b => { if (x.isNew(a) || x.isNew(b)) list.push([a, b]); }));
    const start = hash(x.id + '|' + k.unknown + '|' + k.shown) % list.length;
    for (let j = 0; j < list.length; j++) { const t = list[(start + j) % list.length], r = x.run(t);
      /* a root or logarithm carried keeps its own writing: a whole power (2 or 3) or a whole base above 1 */
      if (x.over.rule === 'undo' && x.over.over.base === 1 && !(whole(t[0]) && t[0][0] >= 2 && (x.over.input === 1 || t[0][0] <= 3))) continue;
      if (!r || IDS.has(show(r)) || Math.abs(r[0]) >= (x.kind === 'point' ? 1e4 : 100) || r[1] >= (x.kind === 'point' ? 1e3 : 100)) continue;
      if (x.kind === 'point' && !t.concat([r]).every(v => dec(v))) continue;   /* every number of it written with a point */
      /* an unknown input has one answer only: no other number the question could use gives the same result ((-1)^1 and (-1)^3) */
      if (k.unknown < 2 && pool.some(o => !same(o, t[k.unknown]) && same(x.run(k.unknown ? [t[0], o] : [o, t[1]]) || [NaN, 1], r))) continue;
      return { args: t, result: r }; }
    return null;
  }
  /* never the numbers that change nothing (the identities the web found: 0 for adding, 1 for multiplying), in or out: a question that asks nothing;
     new numbers start from the first number, where the old ones run out */
  const lo = x.rule === 'extend' ? 0 : x.counts ? 1 : 2;
  for (let a = lo; a < DIGITS; a++) for (let b = lo; b < DIGITS; b++) tries.push(x.arity === 1 ? [a] : [a, b]);
  const seen = new Set(), list = tries.filter(t => { const s = t.join(); if (seen.has(s)) return false; seen.add(s); return true; });
  const start = hash(x.id + '|' + k.unknown + '|' + k.shown) % list.length;
  for (let j = 0; j < list.length; j++) {
    const t = list[(start + j) % list.length].map(n => Q(n)), r = x.run(t);
    if (!r) continue;
    if (x.rule !== 'compare' && x.rule !== 'extend' && !x.counts && (IDS.has(show(r)))) continue;
    if (x.rule === 'extend' && x.over.run(t)) continue;
    if (x.rule === 'compare' && same(t[0], t[1])) continue;
    if (x.base === 1 && (t[0][0] > 5 || t[1][0] > 4)) continue; /* a power kept to numbers a child can work out in its steps */
    if (x.rule === 'undo' && x.over.base === 1 && x.input === 0 && t[0][0] > 3) continue;   /* a root written with its own sign: square or cube */
    if (x.over && x.over.over && x.over.over.base === 1 && r[0] > 9) continue;
    return { args: t, result: r };
  }
  return null;
}

/* ONE QUESTION OF ONE KIND: { text, key, typed, wrong } — the words built from the rule, the key the evaluator's answer */
/* ONE TRANSFORMATION, DRAWN BY A HASH: a triangle ABC and its rule, the image inside the grid (0 to 10 each way), A's image and the slip */
/* the turns, said once */
const TURNS = ['a quarter turn', 'a half turn', 'three quarter turns'];   /* the turns, said once */
function transformOf(x) {
  for (let j = 0; j < 4000; j++) {
    const h = hash(x.id + j), n = i => (h >>> (3 * i)) % 8, w = x.what;
    const pts = [[1 + n(0), 1 + n(1)], [1 + n(0) + 1 + n(2) % 3, 1 + n(1)], [1 + n(0), 1 + n(1) + 1 + n(3) % 3]];
    let f, slip, text, mirror = null, centre = null, back, bslip, ask;
    if (w === 'translate') { const a = n(4) - 3, b = n(5) - 3; if (!a || !b) continue; f = ([p, q]) => [p + a, q + b]; slip = ([p, q]) => [p - a, q - b]; text = 'Translate triangle ABC by the vector (' + a + ', ' + b + ').';
      back = '(' + a + ', ' + b + ')'; bslip = '(' + -a + ', ' + -b + ')'; ask = 'Triangle ABC is translated to triangle DEF. What is the vector? Give it as (across, up).'; }
    else if (w === 'reflect') { const m = n(4) % 3, c = 1 + n(5); if (m === 0) { f = ([p, q]) => [2 * c - p, q]; slip = ([p, q]) => [p, 2 * c - q]; mirror = [c, 0, c, 10]; text = 'Reflect triangle ABC in the line x = ' + c + '.'; back = 'x = ' + c; bslip = 'y = ' + c; }
      else if (m === 1) { f = ([p, q]) => [p, 2 * c - q]; slip = ([p, q]) => [2 * c - p, q]; mirror = [0, c, 10, c]; text = 'Reflect triangle ABC in the line y = ' + c + '.'; back = 'y = ' + c; bslip = 'x = ' + c; }
      else { f = ([p, q]) => [q, p]; slip = ([p, q]) => [p, -q]; mirror = [0, 0, 10, 10]; text = 'Reflect triangle ABC in the line y = x.'; back = 'y = x'; bslip = 'y = -x'; }
      ask = 'Triangle ABC is reflected to triangle DEF. What is the equation of the mirror line?'; }
    else if (w === 'enlarge') { const k = 2 + n(4) % 2, c = [n(5) % 4, n(6) % 4]; centre = c; f = ([p, q]) => [c[0] + k * (p - c[0]), c[1] + k * (q - c[1])]; slip = ([p, q]) => [k * p, k * q]; text = 'Enlarge triangle ABC by scale factor ' + k + ' from the centre P (' + c[0] + ', ' + c[1] + ').'; back = String(k); bslip = String(k * k); ask = 'Triangle ABC is enlarged from the centre P to triangle DEF. What is the scale factor?'; }
    else { const t = 1 + n(4) % 3, c = [2 + n(5) % 6, 2 + n(6) % 6]; centre = c; const q1 = ([p, q]) => [c[0] + (q - c[1]), c[1] - (p - c[0])], qa = ([p, q]) => [c[0] - (q - c[1]), c[1] + (p - c[0])];
      f = v => { for (let i = 0; i < t; i++) v = q1(v); return v; }; slip = v => { for (let i = 0; i < t; i++) v = qa(v); return v; };
      text = 'Rotate triangle ABC ' + TURNS[t - 1] + ' clockwise about the centre P (' + c[0] + ', ' + c[1] + ').'; if (t === 2) slip = ([p, q]) => [p, 2 * c[1] - q];
      back = '(' + c[0] + ', ' + c[1] + ')'; bslip = '(' + pts[0][0] + ', ' + pts[0][1] + ')'; ask = 'Triangle ABC is turned ' + TURNS[t - 1] + ' clockwise to triangle DEF. Where is the centre of the turn? Give its coordinates (x, y).'; }
    const im = pts.map(f), all = pts.concat(im, centre ? [centre] : []), sl = slip(pts[0]);
    if (all.some(([p, q]) => p < 0 || q < 0 || p > 10 || q > 10) || (im[0][0] === pts[0][0] && im[0][1] === pts[0][1]) || (sl[0] === im[0][0] && sl[1] === im[0][1])) continue;
    if (centre && pts.some(([p, q]) => p === centre[0] && q === centre[1])) continue;
    if (im.some((v, i) => im.some((u, j) => i !== j && u[0] === v[0] && u[1] === v[1])) || im.some(v => pts.some(u => u[0] === v[0] && u[1] === v[1]))) continue;   /* the image apart from the shape */
    return { pts, ims: im, image: im[0], slip: sl, text, mirror, centre, back, bslip, ask, w: 10, h: 10 };
  }
  return null;
}
/* A KEY SAID TO THE PLACES ITS QUESTION ASKS (1 Jan: "to 2 decimal places" keyed 3.7): where the words ask for N decimal places, every
   number in the key and the typed answers is written with exactly N (3.70), its unit kept. tools/checks/maths-web.js */
function placesSaid(q) {
  const m = q && /to (\d+) decimal places?/.exec(q.text); if (!m) return q; const n = +m[1];
  const pad = t => String(t).replace(/^(\s*)(-?\d+(?:\.\d+)?)(?=\s|$|[^\d.])/, (all, sp, v) => sp + (+v).toFixed(n));
  return Object.assign({}, q, { key: String(q.key).split('|').map(pad).join('|'), typed: (q.typed || []).map(pad) });
}
function questionOf(x, k, byId, W) {
  const nm = numbersOf(x, k); if (!nm) return null;
  const vals = nm.args.concat([nm.result]), ans = vals[k.unknown], sign = (W.signs || {})[x.id] || (x.rule === 'carry' ? (W.signs || {})[x.over.id] : null);
  const cmpWord = v => (v[0] < 0 ? 'less than' : v[0] > 0 ? 'more than' : 'equal to');
  const cmpSign = v => (v[0] < 0 ? '<' : v[0] > 0 ? '>' : '=');
  /* a number below the first after a sign is bracketed, so two signs never touch: 7 + (-1) */
  const sv = v => (x.kind === 'point' ? dec(v) || show(v) : show(v));   /* pointed numbers written with their point */
  const fmt = (v, i, first) => (i === k.unknown ? '?' : v[0] < 0 && !first ? '(' + sv(v) + ')' : sv(v));
  let text, key = show(ans), typed = [show(ans)];
  if (x.rule === 'compare') {
    key = k.shown === 'symbols' ? cmpSign(ans) : cmpWord(ans); typed = [key];
    text = k.shown === 'symbols' ? 'Which sign goes in the gap: ' + show(vals[0]) + ' ? ' + show(vals[1]) + ' (<, = or >)?' : 'Is ' + show(vals[0]) + ' less than, equal to or more than ' + show(vals[1]) + '?';
    return { text, key, typed, wrong: k.shown === 'symbols' ? cmpSign([-ans[0]]) : cmpWord([-ans[0], 1]), nums: vals, args: argsOf(x, nm) };
  }
  const RT = x.rule === 'undo' ? x : x.rule === 'carry' && x.over.rule === 'undo' ? x.over : null;   /* a root or a logarithm, on any numbers */
  if (x.counts) {
    const dots = '●'.repeat(vals[0][0]).split('').join(' ');
    text = k.shown === 'picture' ? 'How many dots are there? ' + dots : 'Start at 0 and take ' + vals[0][0] + ' steps on. How many steps is that?';
  } else if (RT && RT.over.base === 1 && k.shown === 'symbols') {
    const b = vals[0], c = vals[1], sub = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]), wr = v => ((v[1] !== 1 && x.kind !== 'point') || v[0] < 0 ? '(' + sv(v) + ')' : sv(v));
    if (RT.input === 0 && !(whole(b) && b[0] >= 2 && b[0] <= 3)) return null;
    if (RT.input === 1 && !(whole(b) && b[0] > 1)) return null;
    text = 'Work out ' + (RT.input === 0 ? (b[0] === 2 ? '√' : '∛') + wr(c) : 'log' + sub(b[0]) + ' ' + wr(c));
  } else if (x.rule === 'compose') {
    const sf = (W.signs || {})[x.f.id], sg = (W.signs || {})[x.g.id], [a, b, c] = vals.map(show);
    const op = (p, sgn, q) => (sgn === '^' ? p + '^' + q : p + ' ' + sgn + ' ' + q);   /* a power written raised, as the typesetter draws ^n */
    const br = e => '(' + e + ')';
    text = 'Work out ' + [() => op(a, sf, op(b, sg, c)), () => op(op(a, sg, b), sf, c), () => op(br(op(a, sf, b)), sg, c), () => op(a, sg, br(op(b, sf, c)))][x.side]();
  } else if (k.shown === 'bar') {
    const [b, c] = vals.map(v => v[0]);    /* an undo's inputs are [b, c]: c shared into b */
    nm.diagram = { kind: 'fraction-bar', size: { parts: String(b), shaded: String(c) }, label: {} };
    text = 'Each bar is one whole, cut into equal parts. What fraction of a whole is shaded?';
  } else if (x.rule === 'solve' && x.solveKind === 'bracket') {
    const [a, b, c] = vals.map(v => v[0]); text = a + '(x + ' + b + ') = ' + c + '. What is x?'; nm.slip = Q(c / a | 0) ;   /* the slip: only the bracket's multiplying undone */
    if (same(nm.slip, ans)) nm.slip = Q(ans[0] + 1);
  } else if (x.rule === 'solve' && x.solveKind === 'both') {
    const [a, c, b, d] = vals.map(v => v[0]); text = a + 'x + ' + c + ' = ' + b + 'x + ' + d + '. What is x?'; nm.slip = Q(d - c);   /* the slip: the letters left on both sides */
  } else if (x.rule === 'solve' && x.solveKind) {
    const [a, c, r] = vals.map(v => v[0]); text = a + 'x + ' + c + ' = ' + r + '. What is x?'; nm.slip = Q(r - c, 1);
  } else if (x.rule === 'hcf') {
    const [a, b] = vals.map(v => v[0]); text = 'Find the highest common factor (HCF) of ' + a + ' and ' + b + '.'; nm.slip = Q(Math.min(a, b));
  } else if (x.rule === 'factorise') {
    const [g, a, b] = vals.map(v => v[0]), e = g + '(' + a + 'x + ' + b + ')'; text = 'Factorise fully ' + g * a + 'x + ' + g * b;
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: (g * a) + '(x + ' + b + ')', nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'ratio') {
    const [a, b, g] = vals.map(v => v[0]), e = a + ' : ' + b; text = 'Write the ratio ' + a * g + ' : ' + b * g + ' in its simplest form.';
    return { text, key: e + ' | rule: ordered', typed: [e], wrong: b + ' : ' + a, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'law') {
    const [a, b] = vals.map(v => v[0]), e = 'x^' + ans[0];
    text = 'Simplify ' + (x.law === 'times' ? 'x^' + a + ' × x^' + b : x.law === 'divide' ? 'x^' + a + ' ÷ x^' + b : '(x^' + a + ')^' + b);
    return { text, key: e, typed: [e], wrong: 'x^' + (x.law === 'times' ? a * b : x.law === 'divide' ? Math.floor(a / b) || a + b : a + b), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'graph' && x.what === 'gradient') {
    const [a, b, c, d] = vals.map(v => v[0]); nm.slip = Q(c - a, d - b);   /* the slip: across over up */
    if (k.shown === 'grid') { nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(Math.max(b, d) + 1), pts: [a, b, c, d].map(String), seg: '1' }, label: { names: 'AB' } }; text = 'What is the gradient of the line from A to B?'; }
    else text = 'What is the gradient of the straight line through (' + a + ', ' + b + ') and (' + c + ', ' + d + ')?';
  } else if (x.rule === 'graph' && x.what === 'line') {
    const [a, b, c, d] = vals.map(v => v[0]), m = ans[0], cc = b - m * a, e = 'y = ' + (m === 1 ? '' : m === -1 ? '-' : m) + 'x' + (cc ? (cc > 0 ? ' + ' + cc : ' - ' + -cc) : '');
    text = 'Find the equation of the straight line through (' + a + ', ' + b + ') and (' + c + ', ' + d + '). Write it as y = mx + c.';
    return { text, key: e + ' | rule: eqn ' + e, typed: [e], wrong: 'y = ' + m + 'x + ' + b, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'chance2') {
    if (x.what === 'not') { const p = vals[0][0]; text = 'The probability that a bus is late is ' + dec(Q(p, 100)) + '. What is the probability that it is not late?'; nm.slip = Q(p, 100); }
    else if (x.what === 'and') { const [p, q] = vals.map(v => v[0]); text = 'The probability that Sam wins a game is ' + dec(Q(p, 10)) + '. The probability that Ali wins a different game is ' + dec(Q(q, 10)) + '. The games are independent. Work out the probability that both win.'; nm.slip = Q(p + q, 10); }
    else { const [p, n] = vals.map(v => v[0]); text = 'The probability that a spinner lands on red is ' + dec(Q(p, 10)) + '. It is spun ' + n + ' times. How many times would you expect it to land on red?'; nm.slip = Q(p * n);
      if (!whole(ans)) return null; nm.slip = Q(ans[0] + p); }
  } else if (x.rule === 'stat' && x.st === 'table') {
    const [f, g, h, k2] = vals.map(v => v[0]); text = 'A frequency table shows the number of pets owned by some children: ' + f + ' own 0 pets, ' + g + ' own 1 pet, ' + h + ' own 2 pets and ' + k2 + ' own 3 pets. Work out the mean number of pets per child.';
    nm.slip = Q(g + 2 * h + 3 * k2, 4);   /* the slip: shared by the rows, not the children */
  } else if (TURNS_.includes(x.rule)) {
    const v = vals.map(t => t[0]), a = dec(ans), w = x.what, d = x.rule === 'iterate' ? '' : (x.rule === 'trig' ? ' cm' : '°');
    if (x.rule === 'fn') { const un = w === 'vmag' ? ' | ' + a + ' units' : w === 'bisect' || w === 'construct' ? ' | ' + a + '°' : '';
      text = w === 'quad' ? 'For y = x^2 + ' + v[1] + ', work out y when x = ' + v[0] + '.' : w === 'cubic' ? 'For y = x^3, work out y when x = ' + v[0] + '.' : w === 'expo' ? 'For y = 2^x, work out y when x = ' + v[0] + '.'
        : w === 'recip' ? 'For y = ' + v[0] + '/x, work out y when x = ' + v[1] + '.' : w === 'curve' ? 'Work out the gradient of the curve y = x^2 at the point where x = ' + v[0] + '.'
        : w === 'construct' ? 'An angle of 60° is constructed with ruler and compasses, then bisected ' + v[0] + ' time' + (v[0] > 1 ? 's' : '') + '. What size is the angle made?' : w === 'combine' ? 'The point (' + v[0] + ', ' + v[1] + ') is reflected in the x-axis, then in the y-axis. What is the x-coordinate of its image?'
        : w === 'tree' ? 'One spinner lands on red with probability ' + dec(Q(v[0], 10)) + '; a second, separate spinner lands on red with probability ' + dec(Q(v[1], 10)) + '. Use a tree diagram to work out the probability that at least one lands on red.'
        : w === 'exact' ? 'Write down the exact value of sin ' + v[0] + '°.'
        : w === 'prism' ? 'A prism has a base with ' + v[0] + ' sides. How many edges does it have?'
        : w === 'subst' ? 'Use the formula v = u + at to work out v when u = ' + v[0] + ', a = ' + v[1] + ' and t = ' + v[2] + '.'
        : w === 'intercept' ? 'A straight line has gradient ' + v[0] + ' and passes through the point (1, ' + (v[0] + v[1]) + '). Work out its y-intercept, the y-coordinate where it crosses the y-axis.'
        : w === 'transvec' ? 'A translation moves the point (' + v[0] + ', 2) to (' + v[1] + ', 5). What is the top number of its column vector?'
        : w === 'share' ? (v[0] + v[1]) * v[2] + ' sweets are shared in the ratio ' + v[0] + ' : ' + v[1] + '. How many sweets are in the larger share?'
        : w === 'mapscale' ? 'On a map, 1 cm stands for ' + v[1] + ' m. Two places are ' + v[0] + ' cm apart on the map. How far apart are they, in metres?'
        : w === 'arc' ? 'A sector of a circle of radius ' + v[1] + ' cm has an angle of ' + v[0] + '° at the centre. Work out the length of its arc, to 1 decimal place.'
        : w === 'quadrant' ? 'The point (' + v[0] + ', 3) is moved ' + v[1] + ' units to the left. What is its new x-coordinate?'
        : w === 'hist' ? 'In a histogram, the class 10 ≤ x < ' + (10 + v[1]) + ' has a frequency of ' + v[0] + '. Work out the frequency density of its bar.'
        : w === 'cumfreq' ? 'A grouped frequency table has frequencies ' + v[0] + ', ' + v[1] + ' and ' + v[2] + ' in its first three classes. Work out the cumulative frequency at the end of the third class.'
        : w === 'tangent' ? 'The point (' + v[0] + ', ' + v[1] + ') lies on the circle x^2 + y^2 = ' + (v[0] * v[0] + v[1] * v[1]) + '. Work out the gradient of the tangent to the circle at that point.'
        : w === 'bisect' ? 'An angle of ' + v[0] + '° is bisected. What size is each half?' : 'Work out the length of the vector (' + v[0] + ', ' + v[1] + '), to 1 decimal place.';
      return { text, key: a + un, typed: [a], wrong: w === 'curve' ? String(v[0] * v[0]) : String(v[0]), nums: vals, args: argsOf(x, nm) }; }
    text = x.rule === 'iterate' ? 'Use x(n+1) = √(x(n) + ' + v[1] + ') with x(0) = ' + v[0] + ' to find x(3), to 2 decimal places.'
      : w === 'turn' ? 'A turn is shared into ' + v[0] + ' equal angles. How many degrees is each?' : w === 'line' ? 'Two angles lie on a straight line. One is ' + v[0] + '°. Work out the other.'
      : w === 'triangle' ? 'Two angles of a triangle are ' + v[0] + '° and ' + v[1] + '°. Work out the third angle.' : w === 'bearing' ? 'The bearing of B from A is ' + String(v[0]).padStart(3, '0') + '°. Work out the bearing of A from B.'
      : w === 'centre' ? 'The angle at the edge of a circle is ' + v[0] + '°. Work out the angle at the centre standing on the same arc.'
      : w === 'sin' ? 'A right-angled triangle has a slant side of ' + v[0] + ' cm and an angle of ' + v[1] + '°. Work out the side opposite the angle, to 1 decimal place.'
      : w === 'sinerule' ? 'In triangle ABC, side b is ' + v[0] + ' cm, angle A is ' + v[1] + '° and angle B is ' + v[2] + '°. Use the sine rule to work out side a, to 1 decimal place.'
      : 'In triangle ABC, a = ' + v[0] + ' cm, b = ' + v[1] + ' cm and angle C is ' + v[2] + '°. Use the cosine rule to work out c, to 1 decimal place.';
    return { text, key: a + ' | ' + a + d, typed: [a], wrong: x.rule === 'angle' ? String(v[0]) : dec(Q(ans[0] + ans[1], ans[1])), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'unit') {
    const v = vals.map(t => t[0]), a = dec(ans);
    if (x.what === 'sform') { const e = v[0] + ' × 10^' + v[1]; text = 'Write ' + a + ' in standard form.';
      return { text, key: e + ' | ' + v[0] + 'x10^' + v[1] + ' | rule: expr ' + v[0] + '*10^' + v[1], typed: [e], wrong: v[0] + ' × 10^' + (v[1] + 1), nums: vals, args: argsOf(x, nm) }; }
    if (x.what === 'speed') { text = 'A car travels ' + v[0] + ' km in ' + v[1] + ' hours. Work out its average speed in km/h.'; return { text, key: a + ' | ' + a + ' km/h', typed: [a], wrong: String(v[0] * v[1]), nums: vals, args: argsOf(x, nm) }; }
    if (x.what === 'density') { text = 'A block has a mass of ' + v[0] + ' g and a volume of ' + v[1] + ' cm³. Work out its density in g/cm³.'; return { text, key: a + ' | ' + a + ' g/cm³', typed: [a], wrong: String(v[0] * v[1]), nums: vals, args: argsOf(x, nm) }; }
    text = 'A length is ' + v[0] + ' cm, rounded to the nearest cm. Write down its ' + x.what + ' bound.'; return { text, key: a + ' | ' + a + ' cm', typed: [a], wrong: dec(Q(2 * v[0] + (x.what === 'lower' ? 1 : -1), 2)), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'circle' && x.what === 'pi') {
    text = 'Work out π to ' + vals[0][0] + ' decimal places, as the perimeters of polygons in a circle close on it.'; nm.slip = Q(22, 7);
  } else if (x.rule === 'circle') {
    const r = vals[0][0], exact = k.shown === 'symbols', d = 2 * r, what = x.what === 'area' ? 'area' : 'circumference';
    /* in terms of π (symbols), or a number to 1 decimal place (words), worked out from the derived π */
    if (exact) { const e = ans[0] + 'π'; text = 'A circle has a radius of ' + r + ' cm. Work out its ' + what + '. Give your answer in terms of π.';
      return { text, key: e + ' | ' + ans[0] + 'π cm' + (what === 'area' ? '²' : '') + ' | rule: expr ' + ans[0] + 'π', typed: [e], wrong: (x.what === 'area' ? d : r * r) + 'π', nums: vals, args: argsOf(x, nm) }; }
    const v = roundTo(qmul(piTo(4), ans), { places: 1 }), dv = dec(v); text = 'A circle has a diameter of ' + d + ' cm. Work out its ' + what + '. Give your answer to 1 decimal place.';
    return { text, key: dv + ' | ' + dv + ' cm' + (what === 'area' ? '²' : ''), typed: [dv], wrong: dec(roundTo(qmul(piTo(4), Q(x.what === 'area' ? d * d : r)), { places: 1 })), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'quad' && x.what === 'factorise') {
    const [p, q] = vals.map(v => v[0]), e = '(x + ' + p + ')(x + ' + q + ')'; text = 'Factorise x^2 + ' + (p + q) + 'x + ' + p * q;
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: '(x + ' + (p + q) + ')(x + ' + p * q + ')', nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'quad') {
    const [p, q] = vals.map(v => v[0]), e = 'x = -' + p + ' or x = -' + q; text = 'Solve x^2 + ' + (p + q) + 'x + ' + p * q + ' = 0. Give both answers.';
    /* both answers, in either order and either writing (the set rule reads no signs, so each writing is listed) */
    const A2 = ['-' + p, '-' + q], forms = [A2, A2.slice().reverse()].flatMap(o => [o.join(', '), 'x = ' + o.join(', x = '), 'x = ' + o.join(' or x = ')]);
    return { text, key: [e].concat(forms.filter(f => f !== e)).join(' | '), typed: [A2.join(', ')], wrong: p + ', ' + q, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'inequality') {
    const [a, b] = vals.map(v => v[0]), e = 'x < ' + (b - a); text = 'Solve x + ' + a + ' < ' + b + '.';
    return { text, key: e, typed: [e], wrong: 'x > ' + (b - a), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'chance') {
    const [r, b] = vals.map(v => v[0]); text = 'A bag holds ' + r + ' red counters and ' + b + ' blue counters. One is taken without looking. What is the probability it is red?'; nm.slip = Q(r, b);   /* the slip: red over blue, not over all */
  } else if (x.rule === 'stat') {
    const v = vals.slice(0, 5).map(q => q[0]); text = 'Find the ' + x.st + ' of ' + v.join(', ') + '.';
    nm.slip = x.st === 'median' ? Q(v[2]) : x.st === 'range' ? Q(Math.max(...v)) : x.st === 'mean' ? Q(v.reduce((a, b) => a + b, 0)) : Q(v[0]);
    if (same(nm.slip, ans)) return null;
  } else if (x.rule === 'simul') {
    const [a, xx, c, yy] = vals.map(v => v[0]), b = 1, d = 2;   /* the second letter's numbers differ, so taking one equation from the other leaves one letter */
    text = 'Solve: ' + a + 'x + ' + (b === 1 ? '' : b) + 'y = ' + (a * xx + b * yy) + ' and ' + c + 'x + ' + d + 'y = ' + (c * xx + d * yy) + '. What is ' + x.want + '?';
    nm.slip = Q(x.want === 'x' ? yy : xx);   /* the slip: the other letter */
    if (same(nm.slip, ans)) return null;
  } else if (x.rule === 'collect' && x.two) {
    const [a, b, c, d] = vals.map(v => v[0]), e = (a + c) + 'x + ' + (b + d) + 'y'; text = 'Simplify ' + a + 'x + ' + b + 'y + ' + c + 'x + ' + d + 'y';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: (a + b + c + d) + 'xy', nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'collect') {
    const n = vals[0][0]; text = k.shown === 'symbols' ? 'Simplify ' + Array(n).fill('x').join(' + ') + '.' : 'Write ' + n + ' × x as simply as you can using algebraic notation.';
    return { text, key: n + 'x', typed: [n + 'x'], wrong: 'x' + n + 'x', nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'expand' && x.double) {
    const [a, b] = vals.map(v => v[0]), e = 'x^2 + ' + (a + b) + 'x + ' + a * b; text = 'Expand (x + ' + a + ')(x + ' + b + ')';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: 'x^2 + ' + a * b, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'locus') {
    const { across, A, B } = nm.L, key = across ? 'x = ' + (A[0] + B[0]) / 2 : 'y = ' + (A[1] + B[1]) / 2, slip = across ? 'y = ' + A[1] : 'x = ' + A[0];   /* the slip: the line through A and B */
    const d = { kind: 'grid-points', size: { w: '10', h: '10', pts: A.concat(B).map(String), seg: '1', axes: '1' }, label: { names: 'AB' } };
    return { text: 'Which line holds every point the same distance from A and B? Give its equation.', key: key + ' | ' + key.replace(/ /g, ''), typed: [key], wrong: slip, nums: A.concat(B).map(v => Q(v)), args: A.concat(B), diagram: d };
  } else if (x.rule === 'vector') {
    const { a, b } = nm.V, col = v => '⟮' + v[0] + ', ' + v[1] + '⟯', alt = v => ['(' + v[0] + ', ' + v[1] + ')', v[0] + ', ' + v[1]];
    const r = x.what === 'add' ? [a[0] + b[0], a[1] + b[1]] : [b[0] * a[0], b[0] * a[1]], ans = x.what === 'add' && k.unknown === 1 ? b : r;
    const text = x.what === 'multiple' ? 'a = ' + col(a) + '. Work out ' + b[0] + 'a as a column vector.' : k.unknown === 1 ? 'a = ' + col(a) + ' and a + b = ' + col(r) + '. Work out b as a column vector.' : 'a = ' + col(a) + ' and b = ' + col(b) + '. Work out a + b as a column vector.';
    const wrong = x.what === 'multiple' ? [b[0] * a[0], a[1]] : k.unknown === 1 ? [a[0] + r[0], a[1] + r[1]] : [a[0] - b[0], a[1] - b[1]];
    if (wrong[0] === ans[0] && wrong[1] === ans[1]) return null;
    return { text, key: [col(ans)].concat(alt(ans)).join(' | '), typed: [col(ans)], wrong: col(wrong), nums: a.concat(b, ans).map(v => Q(v)), args: a.concat(b) };
  } else if (x.rule === 'transform') {
    const T = nm.T, P = [].concat(...T.pts), pt = ([a, b]) => '(' + a + ', ' + b + ')', A = T.pts[0];
    if (k.shown === 'words') { /* a point alone, no drawing: the rule in words, its new coordinates asked */
      const t = T.text.replace('triangle ABC', 'the point (' + A[0] + ', ' + A[1] + ')').replace('the centre P (', 'the centre (');
      return { text: t + ' Where does the point go? Give its coordinates (x, y).', key: pt(T.image) + ' | ' + T.image.join(', '), typed: [pt(T.image)], wrong: pt(T.slip), nums: P.map(v => Q(v)), args: P }; }
    if (k.unknown === 0) { /* BACKWARDS: the shape and its image drawn, the rule asked (its vector, mirror line, scale factor or centre) */
      const d = { kind: 'grid-points', size: { w: String(T.w), h: String(T.h), pts: P.concat([].concat(...T.ims), T.centre && T.what !== 'rotate' && x.what === 'enlarge' ? T.centre : []).map(String), poly: '3,3', axes: '1' }, label: { names: 'ABCDEF' + (x.what === 'enlarge' ? 'P' : '') } };
      const alt = /^\(/.test(T.back) ? [T.back.replace(/[()]/g, '')] : /=/.test(T.back) ? [T.back.replace(/ /g, '')] : [];
      return { text: T.ask, key: [T.back].concat(alt).join(' | '), typed: [T.back], wrong: T.bslip, nums: P.map(v => Q(v)), args: P, diagram: d }; }
    const d = { kind: 'grid-points', size: { w: String(T.w), h: String(T.h), pts: P.concat(T.centre ? T.centre : []).map(String), poly: '3', axes: '1' }, label: { names: 'ABC' + (T.centre ? 'P' : '') } };
    if (T.mirror) d.size.mirror = T.mirror.map(String);
    return { text: T.text + ' Where does corner A go? Give its coordinates (x, y).', key: pt(T.image) + ' | ' + T.image.join(', '), typed: [pt(T.image)], wrong: pt(T.slip), nums: P.map(v => Q(v)), args: P, diagram: d };
  } else if (x.rule === 'scale' && x.what === 'proportion') {
    const [a, b, c] = vals.map(v => v[0]); text = a + ' boxes hold ' + b + ' pens. How many pens do ' + c + ' boxes hold, at the same rate?'; nm.slip = Q(b + c - a > 0 ? b + c - a : b * c);   /* the slip: adding the difference */
  } else if (x.rule === 'scale') {
    const [o, n] = vals.map(v => v[0]); text = 'A price changes from ' + o + 'p to ' + n + 'p. What is the percentage change? (A fall is negative.)'; nm.slip = Q(n - o);   /* the slip: the change, not per hundred */
  } else if (x.rule === 'shape' && x.measure === 'cuboid') {
    const [l, w, h] = vals.map(v => v[0]); text = 'A cuboid is ' + l + ' cm long, ' + w + ' cm wide and ' + h + ' cm tall. What is its volume, in cm³?'; nm.slip = Q(l * w);   /* the slip: one layer only */
  } else if (x.rule === 'shape' && (x.measure === 'parallelogram' || x.measure === 'trapezium')) {
    const [p, q, r] = vals.map(v => v[0]);
    if (x.measure === 'parallelogram') { const b = p + 1, h = q, sft = r; nm.diagram = { kind: 'grid-points', size: { w: String(b + sft + 2), h: String(h + 2), pts: [1, 1, 1 + b, 1, 1 + b + sft, 1 + h, 1 + sft, 1 + h].map(String), poly: '1' }, label: { names: '' } };
      text = 'What is the area of this parallelogram, in squares?'; nm.slip = Q(b * h + sft * h); }   /* the slip: its slant counted as width */
    else { const a = p, b = q, h = r; nm.diagram = { kind: 'grid-points', size: { w: String(b + 2), h: String(h + 2), pts: [1, 1, 1 + b, 1, 1 + a, 1 + h, 1, 1 + h].map(String), poly: '1' }, label: { names: '' } };
      text = 'What is the area of this trapezium, in squares?'; nm.slip = Q(b * h); }   /* the slip: the long side times the height */
  } else if (x.rule === 'expand') {
    const [a, b, c] = vals.map(v => v[0]), e = (a * b) + 'x + ' + (a * c); text = 'Expand ' + a + '(' + (b === 1 ? '' : b) + 'x + ' + c + ')';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: (a * b) + 'x + ' + c, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'round') {
    const [b, c] = vals.map(v => v[0]); text = 'Work out ' + c + ' ÷ ' + b + ',' + accSay(x.acc).replace(' Give your answer', ' giving your answer').replace(/\.$/, '.');
    nm.slip = Q(Math.floor(ans[0] / ans[1] * 0 + ans[0] - (ans[0] % 1)) - 1, ans[1]);   /* the slip: one unit off, cut not rounded */
  } else if (x.rule === 'solve') {
    const [a, xx, c, r] = vals.map(v => v[0]); text = a + 'x + ' + c + ' = ' + r + '. What is x?'; nm.slip = Q(r - c);   /* the slip: only the adding undone */
  } else if (x.rule === 'sequence' && x.seq === 'square') {
    const a = vals[0][0]; text = 'What is the next square number: ' + [0, 1, 2, 3].map(i => (a + i) ** 2).join(', ') + ', …?'; nm.slip = Q((a + 3) ** 2 + (a + 3) ** 2 - (a + 2) ** 2);   /* the slip: the last gap added again */
  } else if (x.rule === 'sequence' && x.seq === 'times') {
    const [a, d] = vals.map(v => v[0]); text = 'Each term is the last one multiplied by the same number. What is the next term: ' + [0, 1, 2, 3].map(i => a * d ** i).join(', ') + ', …?'; nm.slip = Q(2 * a * d ** 3 - a * d ** 2);
  } else if (x.rule === 'sequence') {
    const [a, d] = vals.map(v => v[0]); text = 'What is the next term: ' + [0, 1, 2, 3].map(i => a + i * d).join(', ') + ', …?'; nm.slip = Q(a + 3 * d + 1);
  } else if (x.rule === 'nth' && x.seq === 'times') {
    const [a, d] = vals.map(v => v[0]), e = nthGeo(a, d); text = 'A sequence starts ' + [0, 1, 2, 3].map(i => a * d ** i).join(', ') + ', … Write its nth term.';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: a + ' × ' + d + '^n', nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'nth' && x.seq === 'square') {
    const a = vals[0][0], e = nthSq(a); text = 'A sequence starts ' + [0, 1, 2, 3].map(i => (a + i) ** 2).join(', ') + ', … Write its nth term.';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: 'n^2 + ' + (a * a - 1), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'nth') {
    const [a, d] = vals.map(v => v[0]), e = nthOf(a, d); text = 'A sequence starts ' + [0, 1, 2, 3].map(i => a + i * d).join(', ') + ', … Write its nth term.';
    return { text, key: e + ' | rule: expr ' + e, typed: [e], wrong: (a) + 'n + ' + d, nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'tri') {
    text = 'Work out ' + x.text(vals.slice(0, 4));
  } else if (x.rule === 'shape' && x.measure === 'u-shape') {
    const [w, h, g, d] = vals.map(v => v[0]), left = Math.floor((w - g) / 2), pts = [1, 1, 1 + w, 1, 1 + w, 1 + h, 1 + left + g, 1 + h, 1 + left + g, 1 + h - d, 1 + left, 1 + h - d, 1 + left, 1 + h, 1, 1 + h];
    nm.diagram = { kind: 'grid-points', size: { w: String(w + 2), h: String(h + 2), pts: pts.map(String), poly: '1' }, label: { names: '' } };
    text = 'What is the area of this U-shape, in squares?'; nm.slip = Q(w * h);   /* the slip: the notch not taken away */
  } else if (x.rule === 'shape' && x.measure === 'triangle-any') {
    const t = vals.slice(0, 6).map(v => v[0]); nm.diagram = { kind: 'grid-points', size: { w: String(Math.max(t[0], t[2], t[4]) + 1), h: String(Math.max(t[1], t[3], t[5]) + 1), pts: t.map(String), poly: '1' }, label: { names: 'ABC' } };
    text = 'Triangle ABC has no side along a grid line. What is its area, in squares?'; nm.slip = Q((Math.max(t[0], t[2], t[4]) - Math.min(t[0], t[2], t[4])) * (Math.max(t[1], t[3], t[5]) - Math.min(t[1], t[3], t[5])), 2);   /* the slip: half the box */
    if (!whole(ans)) nm.half = true;
  } else if (x.rule === 'slant') {
    const [a, b, c, d] = vals.map(v => v[0]); nm.slip = x.approx ? Q(Math.floor(vals[4][0] / 10 * 1) + 0, 1) : Q((c - a) + (d - b));   /* the slip: across and up added, not the straight line */
    if (k.shown === 'grid') { nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(d + 1), pts: [a, b, c, d].map(String), seg: '1' }, label: { names: 'AB' } };
      text = 'How long is the straight line from A to B, in squares?' + (x.approx ? accSay(x.acc) : ''); }
    else text = 'How far is it in a straight line from (' + a + ', ' + b + ') to (' + c + ', ' + d + ')?' + (x.approx ? accSay(x.acc) : '');
    if (x.approx) nm.slip = Q(Math.floor(ans[0] / ans[1]), 1);   /* the slip: the whole part only */
  } else if (x.rule === 'shape' && x.measure === 'triangle-perimeter') {
    const [a, b, c, d] = vals.map(v => v[0]); nm.slip = Q((c - a) + (d - b));   /* the slip: the slant side left out */
    text = 'A triangle has corners (' + a + ', ' + b + '), (' + c + ', ' + b + ') and (' + a + ', ' + d + '). What is its perimeter?' + (x.approx ? accSay({ places: 1 }) : '');
    if (k.shown === 'grid') { nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(d + 1), pts: [a, b, c, b, a, d].map(String), poly: '1' }, label: { names: 'ABC' } };
      text = 'What is the perimeter of triangle ABC, in squares?' + (x.approx ? accSay({ places: 1 }) : ''); }
  } else if (x.rule === 'shape' && x.measure === 'triangle') {
    const [a, b, c, d] = vals.map(v => v[0]); nm.slip = Q((c - a) * (d - b));   /* the slip: the whole rectangle */
    if (!whole(ans)) nm.half = true;
    if (k.shown === 'grid') { nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(d + 1), pts: [a, b, c, b, a, d].map(String), poly: '1' }, label: { names: 'ABC' } };
      text = 'What is the area of triangle ABC, in squares?'; }
    else text = 'A triangle has corners (' + a + ', ' + b + '), (' + c + ', ' + b + ') and (' + a + ', ' + d + '). What is its area?';
  } else if (x.rule === 'shape' && /^compound/.test(x.measure)) {
    const [a, b, c, d, e, f] = vals.map(v => v[0]);
    nm.slip = x.measure === 'compound' ? Q((c - a) * (d - b)) /* the slip: the corner not taken away */ : Q(2 * ((c - a) + (d - b)) - 2 * Math.min(c - e, d - f));   /* the slip: a cut side missed */
    nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(d + 1), pts: [a, b, c, b, c, f, e, f, e, d, a, d].map(String), poly: '1' }, label: { names: '' } };
    text = x.measure === 'compound' ? 'What is the area of this shape, in squares?' : 'What is the perimeter of this shape (the length all the way round), in squares?';
  } else if (x.rule === 'shape') {
    const [a, b, c, d] = vals.map(v => v[0]), what = x.measure === 'area' ? 'area (how many squares it covers)' : 'perimeter (the length all the way round)';
    nm.slip = x.measure === 'area' ? Q(2 * ((c - a) + (d - b))) : Q((c - a) * (d - b));   /* the slip: the other measure */
    if (k.shown === 'grid') { nm.diagram = { kind: 'grid-points', size: { w: String(c + 1), h: String(d + 1), pts: [a, b, c, d].map(String), rect: '1' }, label: { names: 'AB' } };
      text = 'The rectangle has corners A and B. What is its ' + what + '?'; }
    else text = 'A rectangle has opposite corners (' + a + ', ' + b + ') and (' + c + ', ' + d + '). What is its ' + what + '?';
  } else if (x.rule === 'pair' && k.shown === 'grid') {
    const [a, b, xx] = vals.map(v => v[0]);
    nm.diagram = { kind: 'grid-points', size: { w: String(xx + 1), h: String(b + 1), pts: [xx, a, xx, b].map(String), rect: '0' }, label: { names: 'AB' } };
    text = 'How many squares apart are A and B?'; nm.slip = Q(a + b);
  } else if (x.rule === 'pair') {
    text = 'A point is a pair of numbers (across, up). How far apart are the points (' + vals[0][0] + ', ' + vals[2][0] + ') and (' + vals[1][0] + ', ' + vals[2][0] + ')?';
    nm.slip = Q(vals[0][0] + vals[1][0]);
  } else if (x.rule === 'place') {
    const d = Math.floor(vals[0][0] / DIGITS ** vals[1][0]) % DIGITS;
    text = 'In ' + vals[0][0] + ', what is the ' + d + ' worth?'; nm.slip = Q(d);   /* the slip: the digit, not its worth */
  } else if (x.rule === 'write') {
    const sh = vals[0][0] + '/' + 10 ** vals[1][0], d = dec(vals[2]);
    if (k.unknown === 2) { text = 'Write ' + sh + ' as a decimal.'; key = d; typed = [d]; return { text, key, typed, wrong: dec(Q(vals[2][0], vals[2][1] * 10)), nums: vals, args: argsOf(x, nm) }; }
    /* backwards: the pointed number given, the top of its writing over that power of DIGITS asked */
    text = d + ' = ?/' + 10 ** vals[1][0] + '. What number is ?'; key = String(vals[0][0]); typed = [key];
    return { text, key, typed, wrong: String(vals[0][0] * 10), nums: vals, args: argsOf(x, nm) };
  } else if (x.rule === 'least') {
    text = 'Write ' + vals[0][0] + '/' + vals[1][0] + ' in its simplest form.';
  } else if (k.shown === 'line') {
    /* the jumps drawn from the numbers: start, jump size and count from the idea's own roles; the unknown is labelled ? (a start or end), or
       its jumps are left for the reader to count */
    const [a, b, r] = vals.map(v => v[0]), base = x.base == null, start = base ? a : 0, step = base ? 1 : a, hops = base ? b : b, end = r;
    const L = { start: k.unknown === 0 && base ? '?' : String(start), end: k.unknown === 2 ? '?' : String(end) };
    nm.diagram = { kind: 'number-line', size: { from: '0', to: String(Math.max(end, start) + (base ? 1 : step)), step: String(step), start: String(start), end: String(end), hops: String(hops), num: String(Math.max(end, start) + (base ? 1 : step)) }, label: L }; /* only the first number written: the rest are counted */
    const each = base ? 'Each jump is one step on. ' : 'Each jump is ' + step + '. ';
    text = [base ? each + 'The jumps end at ' + end + '. Where do they start?' : 'The jumps are all the same size. How big is each jump?',
      each + 'How many jumps are there?', each + 'Where do the jumps end?'][k.unknown];
  } else if (k.shown === 'symbols' || k.shown === 'letter') {
    /* a power's base bracketed when it is more than one sign (-5, 1/8): (-5)^2, never -5^2 */
    if (sign === '^') { const b0 = k.unknown === 0 ? '?' : sv(vals[0]); text = (vals[0][0] < 0 || (vals[0][1] !== 1 && x.kind !== 'point')) && k.unknown !== 0 ? '(' + b0 + ')' : b0;
      text += '^' + (k.unknown === 1 ? '?' : sv(vals[1])) + ' = ' + (k.unknown === 2 ? '?' : sv(vals[2])); }
    /* an undo is written result-first: c − b = ?, c ÷ b = ? (its inputs are [b, c]) */
    else { const o = (x.rule === 'undo' || x.rule === 'extend' || (x.rule === 'carry' && x.over.rule === 'undo')) ? [1, 0, 2] : [0, 1, 2]; text = fmt(vals[o[0]], o[0], true) + ' ' + sign + ' ' + fmt(vals[o[1]], o[1]) + ' = ' + fmt(vals[o[2]], o[2], true); }
    /* a number times the letter written number first, no sign (8x): multiplying is what writing them together means */
    if (k.shown === 'letter') text = text.replace('?', 'x').replace(/^x × (\d+)/, '$1x').replace(/^(\d+) × x/, '$1x') + '. What is x?';
    else text = 'Work out the missing number: ' + text;
  } else text = wordsOf(x, k, vals, byId, W);
  /* a share is also right in any equal form (6/8 for 3/4), by the one marker's own equal-form rule; asked in its simplest writing (the web
     has it once shares have a simplest form: a carried share's result, and the simplest-form idea itself), only that writing scores */
  const simplest = x.rule === 'least' || (x.rule === 'carry' && x.kind === 'share' && k.unknown === x.arity && LEAST.has(x.from) && ans[1] !== 1);
  if (simplest) { key = show(ans) + ' | rule: lowest, sum ' + show(ans); if (x.rule === 'carry') text += (/[.?]$/.test(text) ? '' : '.') + ' Give your answer in its simplest form.'; }
  else if (nm.half) { key = dec(ans) + ' | ' + show(ans) + ' | rule: expr ' + show(ans); typed = [dec(ans), show(ans)]; }   /* a half: 7.5 or 15/2 */
  else if (ans[1] !== 1) key = show(ans) + ' | rule: expr ' + show(ans);
  nm.simplest = simplest;
  /* MORE THAN ONE ANSWER once numbers below the first exist: a power's base asked (?^2 = 4) is also its negative ((-2)^2 = 4), both right */
  const PW = x.base === 1 ? x : x.rule === 'carry' && x.over.base === 1 ? x.over : null;
  if (PW && k.unknown === 0 && BELOW && ans[0] > 0 && x.kind !== 'point' && same(PW.fast([Q(-ans[0], ans[1]), vals[1]]), vals[2])) {
    const ng = show(Q(-ans[0], ans[1])); key = show(ans) + ' | ' + ng + (ans[1] !== 1 ? ' | rule: expr ' + show(ans) + ' | rule: expr ' + ng : ''); typed = [show(ans), ng]; nm.both = true; }
  if (x.kind === 'point') { const d = dec(ans); if (!d) return null; key = d; typed = [d]; return { text, key, typed, wrong: nm.slip ? dec(nm.slip) || show(nm.slip) : dec(Q(ans[0] + ans[1], ans[1])) || show(Q(ans[0] + ans[1], ans[1])), nums: vals, args: argsOf(x, nm), simplest: false }; }
  const wrong = nm.slip ? show(nm.slip) : show(Q(ans[0] + ans[1], ans[1]));
  return { text, key, typed, wrong, /* never the unsimplified fraction: an equal value always counts (owner, 25 Dec) */ nums: vals, args: argsOf(x, nm), diagram: nm.diagram, simplest };
}
/* A QUESTION'S NUMBERS AS ITS ID SAYS THEM: whole inputs as they are; a carried idea's inputs as top and bottom each (-1/2 is -1, 2) */
const argsOf = (x, nm) => (x.rule === 'carry' ? [].concat(...nm.args) : nm.args.map(a => a[0]));
/* THE WORDS: the forward idea's own sentence from its rule (the idea it came from named in it), the unknown left as ? and asked for */
function wordsOf(x, k, v, byId, W) {
  const verb = id => (W.verbs || {})[id], slot = (q, i) => (i === k.unknown ? '?' : show(q));
  /* an undo (or its extension) is its forward idea with an input unknown: [rest, c] -> x is o(x, rest) = c (or o(rest, x) = c) */
  const y = x.rule === 'extend' || x.rule === 'carry' ? x.over : x;
  let o = y, A, B, R;
  if (y.rule === 'undo') { o = y.over;
    if (o.arity === 1) { A = slot(v[1], 1); R = slot(v[0], 0); }
    else { const xs = slot(v[2], 2), rest = slot(v[0], 0); R = slot(v[1], 1); if (y.input === 0) { A = xs; B = rest; } else { A = rest; B = xs; } } }
  else if (o.arity === 1) { A = slot(v[0], 0); R = slot(v[1], 1); }
  else { A = slot(v[0], 0); B = slot(v[1], 1); R = slot(v[2], 2); }
  /* THE SENTENCE BY THE ROLE THAT IS UNKNOWN (one sentence per rule and role, never per idea): the next number (after / just before),
     a repeat of the next number (steps on from a start), a repeat with a base (doing the idea below with a number, so many times) */
  const q = [A, B, R].indexOf('?'), vb = o.base == null ? '' : verb(o.from);
  if (o.rule === 'premise') {
    if (y.rule === 'undo') return q === 0 ? 'Which number comes just before ' + R + '?' : A + ' comes just before which number?';
    return q === 2 ? 'Which number comes next after ' + A + '?' : R + ' comes next after which number?';
  }
  if (o.base == null) return [
    'You start at a number and take ' + B + ' steps on. You reach ' + R + '. Which number did you start at?',
    'You start at ' + A + ' and take some steps on. You reach ' + R + '. How many steps did you take?',
    'Start at ' + A + ' and take ' + B + ' steps on. Which number do you reach?'][q];
  return [
    'Start at ' + o.base + ' and ' + vb + ' the same number ' + B + ' times. You reach ' + R + '. Which number was it?',
    'Start at ' + o.base + ' and ' + vb + ' ' + A + ' again and again until you reach ' + R + '. How many times?',
    'Start at ' + o.base + ' and ' + vb + ' ' + A + ', ' + B + ' times. Which number do you reach?'][q];
}

/* ---------- AS A CURRICULUM FILE AND ITS TEMPLATES ---------- */
const STEM = 'web.ma.';
const nodeId = x => STEM + x.id;
/* THE FINDER'S STEPS (owner, 22 Dec: a layer is a step only where the web branches; a straight chain collapses): an idea's heading is the
   nearest idea it came from that more than one idea came from. */
/* a blank no derivation filled (the maths and science webs both refuse one) */
const holed = t => /\bundefined\b|\bNaN\b/.test(String(t));
function web(S, read) {
  S = S || settings();
  const W = (S.mathsWeb || {}).value || {}, P = premiseOf(S, read);
  const all = ideas(S, read), byId = new Map(all.map(x => [x.id, x]));
  const kids = id => all.filter(y => y.from === id).length;
  const heading = x => { for (let p = byId.get(x.from); p; p = byId.get(p.from)) if (kids(p.id) > 1) return p; return null; };
  const nodes = [], templates = {}, questions = [], shapes = new Set(), VIEW = ukView(all, byId, S, W), UKOF = {}, UKV = {};
  all.forEach(x => {
    const h = heading(x), steps = stepsOf(x, byId);
    const node = { id: nodeId(x), name: nameOf(x, byId, W), parent: h ? nodeId(h) : '', rule: x.rule, from: x.from ? [nodeId(byId.get(x.from))] : [],
      premise: x.rule === 'premise' ? P.id : undefined, def: defOf(x, byId, W, P), steps, levels: ['Level ' + steps] }; /* the web's own: what it rests on and its steps; a stage only in a country's view (`view`) */
    if (VIEW.of(x)) UKOF[node.id] = VIEW.of(x); UKV[node.id] = VIEW.views ? VIEW.views(x).map(id => 'uk:' + id) : [];
    if (node.premise === undefined) delete node.premise;
    nodes.push(node);
    const ids = [];
    kindsOf(x, W).forEach(k => {
      const q = placesSaid(questionOf(x, k, byId, W)); if (!q) return;
      /* NOT A NEW KIND if an earlier idea already asks it in the same words, numbers aside (an undo in words is its forward idea with an input unknown) */
      const shape = (q.text + ' = ' + q.key).replace(/\d+/g, '#').replace(/[● ]+/g, ' '); if (shapes.has(shape)) return; shapes.add(shape);
      const marks = steps + (k.unknown === x.arity ? 0 : 1) + (q.simplest && x.rule !== 'least' ? 1 : 0);   /* writing it simplest is one more step */
      const id = 'maw-' + x.id.replace(/\./g, '-') + '-' + (k.unknown === x.arity ? 'result' : 'input' + (k.unknown + 1)) + '-' + k.shown;
      questions.push(Object.assign({ id, answer_type: 'short', marks, depth: marks, derived: { idea: x.id, unknown: k.unknown, shown: k.shown, nums: q.nums.map(show), simplest: !!q.simplest },
        /* its numbers are its inputs (the question's id says them, as every generated id does); its words and key are already worked out */
        vars: Object.fromEntries(q.args.map((n, i) => ['n' + (i + 1), [n, n]])), text: q.text, key: q.key, typed: q.typed, wrong: q.wrong }, q.diagram ? { diagram: q.diagram } : {}));
      ids.push(id);
    });
    if (ids.length) templates[node.id] = ids;
  });
  /* AN IDEA NO UK STATEMENT TEACHES: no key stage; its level only its own, its steps from the premise ("Level 4") */
  const rowsAll = {}, levelsAll = [];
  nodes.forEach(n => { const l = n.levels[0]; if (!rowsAll[l]) rowsAll[l] = { key_stage: '', band_type: 'level', band_value: l, level: l }; if (!levelsAll.includes(l)) levelsAll.push(l); });
  /* A BLANK NO DERIVATION FILLS IS NEVER SHOWN: a definition or question saying undefined or NaN (a figure's too) stops the build here */
  nodes.forEach(n => { if (holed(n.name + ' ' + n.def)) throw new Error('maths web: ' + n.id + ' says ' + (n.name + ' ' + n.def).slice(0, 160)); });
  questions.forEach(q => { const t = [q.text, q.key, q.wrong, JSON.stringify(q.diagram || '')].join(' | '); if (holed(t)) throw new Error('maths web: ' + q.id + ' says ' + t.slice(0, 160)); });
  return { about: 'THE MATHS WEB, DERIVED (tools/lib/maths-derive.js): built every time from the one premise, never stored.',
    premises: { [P.id]: P.statement }, levels: [], docs: {}, ideas: {}, set: {}, spec: {},
    /* its level is its steps from the premise (web_level, tools/lib/qgen.js); its key stage only the UK view (VIEW) */
    gen: { set_prefix: 'P-FAM-GEN-WEB-MA-', row_prefix: 'Q-GEN-WEB-MA-', strip: STEM, key: 'node', level: levelsAll, rows: rowsAll, row: { key_stage: '', band_type: '', band_value: '', level: '' } },
    nodes, templates, questions,
    /* THE UK VIEW (owner, 1 Jan: "On the learning web it doesn't recognize key stage. That's purely arbitrary and for UK"): the web's ideas hold no
       stage; the UK's stages and the statements each idea meets are the UK view's, worked out from data/curriculum/uk (ukView), read where a
       question's row is written (tools/lib/qgen.js). Another country's view is its own (js/shell.js curriculumOf_). tools/checks/web-stageless.js */
    view: { uk: { of: UKOF, views: UKV, level: VIEW.levels.slice(), rows: Object.assign({}, VIEW.rows) } } };
}
/* THE HAND TEMPLATES THE WEB REPLACES (owner, 22 Dec: hand-written templates are a stopgap only where the derivation cannot yet produce them):
   a hand template (settings.json qgen) is covered when every question of its fixed set is one derived idea in symbols, "Work out a s b" with s
   that idea's sign, its key the idea's own answer for those whole numbers (the same skill: the idea works for any whole numbers); a covered template is
   `retired` (tools/lib/qgen.js table), its questions kept inactive under their ids. Nothing listed by hand. */
function retired(hand, S) {
  S = S || settings();
  const W = (S.mathsWeb || {}).value || {}, all = ideas(S), bySign = new Map();
  all.forEach(x => { const g = (W.signs || {})[x.id]; if (g && x.rule !== 'compare' && x.rule !== 'extend' && !bySign.has(g)) bySign.set(g, x); });
  const QG = require('./qgen.js'), out = {}, carried = new Map(all.filter(y => y.rule === 'carry' && y.kind === 'share').map(y => [y.over.id, y])), pcarried = new Map(all.filter(y => y.rule === 'carry' && y.kind === 'point').map(y => [y.over.id, y]));
  (hand || []).forEach(t => {
    let qs; try { qs = QG.fixed(Object.assign({}, t, { _node: '' }), { nodes: [] }); } catch (e) { return; }
    const by = new Set();
    const num = '(\\d+(?:\\.\\d+)?(?:/\\d+)?)', RE = new RegExp('^Work out ' + num + ' (\\S) ' + num + '(,? giving your answer as a decimal)?\\.?(?: Give your answer (?:as a fraction )?in its simplest form\\.)?$');
    const read = w => { if (/\./.test(w)) { const k = w.split('.')[1].length; return Q(Math.round(+w * 10 ** k), 10 ** k); } const [n, d] = w.split('/').map(Number); return Q(n, d || 1); };
    const ok = qs.length && qs.every(q => { const tx = String(q.text).trim().replace(/ - /g, ' − '); /* a hyphen between numbers is the minus sign */
      const L = /^Work out (.+?)\.?$/.exec(tx), line = L && lineValue(L[1], all, W);
      if (line && line.ops > 1) { /* several ideas in one line: read by the web's own binding, and the web joins ideas so (compose) */
        if (!all.some(y => y.rule === 'compose' && (!line.brackets || y.side >= 2))) return false;
        if (String(q.key).split('|')[0].trim() !== show(line.value)) return false; line.ideas.forEach(id => by.add(id)); return true; }
      /* an equation with a letter (Solve 5x - 3 = 12): solved by undoing, as the web's equations are; an answer below the first number or a
         share needs the web's equations on those numbers */
      const se = /^Solve (\d+)x ([+−]) (\d+) = (-?\d+)$/.exec(tx);
      if (se) { const sv = all.find(y => y.rule === 'solve' && !y.solveKind); if (!sv) return false;
        const a = +se[1], b = (se[2] === '+' ? 1 : -1) * +se[3], c = +se[4], xv = Q(c - b, a), need = !whole(xv) ? 'share' : xv[0] < 0 ? 'below' : null;
        const v2 = need ? all.find(y => y.rule === 'solve' && y.solveKind === need) : sv; if (!v2) return false;
        if (String(q.key).split('|')[0].trim() !== 'x = ' + show(xv)) return false; by.add(v2.id); return true; }
      /* writing with letters (Simplify y + y + y, Write 5 × y ...): any single letter, the web's collecting */
      const col = all.find(y => y.rule === 'collect' && !y.two), col2 = all.find(y => y.rule === 'collect' && y.two);
      const an = /^(?:Simplify|Write) (?:([a-z])((?: \+ \1)+)|(\d+) × ([a-z]))(?: as simply as you can using algebraic notation)?\.$/.exec(tx);
      if (an) { if (!col) return false; const n = an[1] ? an[2].split('+').length : +an[3], v = an[1] || an[4]; if (String(q.key).split('|')[0].trim() !== n + v) return false; by.add(col.id); return true; }
      /* collecting like terms in two letters (Simplify 3x + 2y − 4x + 5y) */
      const cl = /^Simplify (\d*)x \+ (\d*)y ([+−]) (\d*)x ([+−]) (\d*)y$/.exec(tx);
      if (cl) { if (!col2) return false; const n = v => (v === '' ? 1 : +v), p = n(cl[1]) + (cl[3] === '+' ? 1 : -1) * n(cl[4]), r = n(cl[2]) + (cl[5] === '+' ? 1 : -1) * n(cl[6]);
        const k = String(q.key).split('|')[0].replace(/\s+/g, ''), m = /^(-?\d*)x([+-]\d*)y$/.exec(k); if (!m) return false;
        const c = w => (w === '' || w === '+' ? 1 : w === '-' ? -1 : +w); if (c(m[1]) !== p || c(m[2]) !== r) return false; by.add(col2.id); return true; }
      /* a fraction in its simplest form (Write 12/18 in its simplest form.) */
      const fs = /^Write (\d+)\/(\d+) in its simplest form\.$/.exec(tx);
      if (fs) { const ls = all.find(y => y.rule === 'least'); if (!ls) return false; if (String(q.key).split('|')[0].trim() !== show(Q(+fs[1], +fs[2]))) return false; by.add(ls.id); return true; }
      const key0 = String(q.key).split('|')[0].trim(), idea = (r, f) => all.find(y => y.rule === r && (!f || f(y)));
      /* the highest common factor */
      const hc = /^Find the highest common factor \(HCF\) of (\d+) and (\d+)\.$/.exec(tx);
      if (hc) { const h = idea('hcf'); if (!h || key0 !== String(hcfOf(+hc[1], +hc[2]))) return false; by.add(h.id); return true; }
      /* factorising (Factorise fully 6x − 9): the highest common factor outside the bracket */
      const fz = /^Factorise fully (\d+)x ([+−]) (\d+)$/.exec(tx);
      if (fz) { const f = idea('factorise'); if (!f) return false; const A = +fz[1], B = +fz[3], g = hcfOf(A, B), m = /^(\d+)\((\d*)x ([+-]) (\d+)\)$/.exec(key0);
        if (!m || +m[1] !== g || +(m[2] || 1) !== A / g || +m[4] !== B / g || (m[3] === '+') !== (fz[2] === '+')) return false; by.add(f.id); return true; }
      /* an equation with a bracket (Solve 3(x − 2) = 12) */
      const lb = /^Solve (\d+)\(x ([+−]) (\d+)\) = (-?\d+)$/.exec(tx);
      if (lb) { const sb = idea('solve', y => y.solveKind === 'bracket'); if (!sb) return false; const a = +lb[1], b = (lb[2] === '+' ? 1 : -1) * +lb[3], xv = Q(+lb[4] - a * b, a);
        const need = !whole(xv) ? 'share' : xv[0] < 0 ? 'below' : null; if (need && !idea('solve', y => y.solveKind === need)) return false;
        if (key0 !== 'x = ' + show(xv)) return false; by.add(sb.id); return true; }
      /* the power laws (Simplify x^3 × x^4, (x^2)^5, y^9 ÷ y^4): any letter */
      const il = /^Simplify (?:([a-z])\^(\d+) ([×÷]) \1\^(\d+)|\(([a-z])\^(\d+)\)\^(\d+))$/.exec(tx);
      if (il) { const law = il[1] ? (il[3] === '×' ? 'times' : 'divide') : 'power', L = idea('law', y => y.law === law); if (!L) return false;
        const v = il[1] || il[5], a = +(il[2] || il[6]), b = +(il[4] || il[7]), e = law === 'times' ? a + b : law === 'divide' ? a - b : a * b;
        if (key0 !== v + '^' + e) return false; by.add(L.id); return true; }
      /* a ratio in its simplest form */
      const ra = /^Write the ratio (\d+) : (\d+) in its simplest form\.$/.exec(tx);
      if (ra) { const R0 = idea('ratio'); if (!R0) return false; const g = hcfOf(+ra[1], +ra[2]); if (key0 !== (+ra[1] / g) + ' : ' + (+ra[2] / g)) return false; by.add(R0.id); return true; }
      const num0 = w => { const m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(w).trim()); return m ? Q(+m[1], +(m[2] || 1)) : null; };
      /* an inequality (Solve 3x − 4 < 11): undone as an equation, the order kept */
      const iq = /^Solve (\d+)x ([+−]) (\d+) < (-?\d+)$/.exec(tx);
      if (iq) { const I = idea('inequality'), S0 = idea('solve', y => !y.solveKind); if (!I || !S0) return false; const xv = Q(+iq[4] - (iq[2] === '+' ? 1 : -1) * +iq[3], +iq[1]);
        const need = !whole(xv) ? 'share' : xv[0] < 0 ? 'below' : null; if (need && !idea('solve', y => y.solveKind === need)) return false; if (key0 !== 'x < ' + show(xv)) return false; by.add(I.id); return true; }
      /* a quadratic solved (Solve x² − 7x + 12 = 0): its two roots, the web's factorising undone */
      const qs2 = /^Solve x² ([+−]) (\d+)x ([+−]) (\d+) = 0$/.exec(tx);
      if (qs2) { const S2 = idea('quad', y => y.what === 'solve'); if (!S2) return false; const b = (qs2[1] === '+' ? 1 : -1) * +qs2[2], c = (qs2[3] === '+' ? 1 : -1) * +qs2[4];
        const roots = []; for (let r = -100; r <= 100; r++) if (r * r + b * r + c === 0) roots.push(r); if (roots.length !== 2) return false;
        const got = key0.replace(/x\s*=\s*/g, '').split(/\s*,\s*/).map(Number).sort((u, v) => u - v); if (got.join() !== roots.join()) return false; by.add(S2.id); return true; }
      /* a circle in terms of π (radius or diameter given) */
      const cp = /^A circle has a (radius|diameter) of (\d+) cm\. Work out its (area|circumference)\. Give your answer in terms of π\.$/.exec(tx);
      if (cp) { const C = idea('circle', y => y.what === cp[3]); if (!C) return false; const r = cp[1] === 'radius' ? +cp[2] : +cp[2] / 2, v = cp[3] === 'area' ? r * r : 2 * r;
        if (key0.replace(/\s*cm²?$/, '') !== v + 'π') return false; by.add(C.id); return true; }
      /* a chance from counting (a bag of red and blue counters) */
      const pb = /^A bag holds (\d+) red counters and (\d+) blue counters only\. One counter is taken at random\. What is the probability that it is red\?$/.exec(tx);
      if (pb) { const P0 = idea('chance'); if (!P0) return false; const v = num0(key0); if (!v || !same(v, Q(+pb[1], +pb[1] + +pb[2]))) return false; by.add(P0.id); return true; }
      /* averages and spread */
      const mn = /^Work out the mean of (\d+), (\d+), (\d+), (\d+) and (\d+)\.$/.exec(tx), mr = /^Here are five numbers: (\d+), (\d+), (\d+), (\d+), (\d+)\. Work out the (median|range)\.$/.exec(tx);
      if (mn || mr) { const v = (mn || mr).slice(1, 6).map(Number), st = mn ? 'mean' : mr[6], S3 = idea('stat', y => y.st === st), r = S3 && statOf(st, v); if (!r || key0 !== show(r)) return false; by.add(S3.id); return true; }
      /* probability beyond one draw, and the mean from a frequency table: the numbers read with their point, worked by the web's own ideas */
      const dq = w => { const k = (String(w).split('.')[1] || '').length; return Q(Math.round(+w * 10 ** k), 10 ** k); }, D2 = '(\\d+(?:\\.\\d+)?)';
      const pn = new RegExp('^The probability that a bus is late is ' + D2 + '\\. What is the probability that it is not late\\?$').exec(tx);
      const pa = new RegExp('^The probability that Sam wins a game is ' + D2 + '\\. The probability that Ali wins a different game is ' + D2 + '\\. The games are independent\\. Work out the probability that both win\\.$').exec(tx);
      const pe = new RegExp('^The probability that a spinner lands on red is ' + D2 + '\\. It is spun (\\d+) times\\. How many times would you expect it to land on red\\?$').exec(tx);
      const fm = /^A frequency table shows the number of pets owned by some children: (\d+) own 0 pets, (\d+) own 1 pet, (\d+) own 2 pets and (\d+) own 3 pets\. Work out the mean number of pets per child\.$/.exec(tx);
      if (pn || pa || pe || fm) { const C2 = fm ? idea('stat', y => y.st === 'table') : idea('chance2', y => y.what === (pn ? 'not' : pa ? 'and' : 'expected')); if (!C2) return false;
        const v = pn ? qadd(Q(1), [-dq(pn[1])[0], dq(pn[1])[1]]) : pa ? qmul(dq(pa[1]), dq(pa[2])) : pe ? qmul(dq(pe[1]), Q(+pe[2])) : Q(+fm[2] + 2 * +fm[3] + 3 * +fm[4], +fm[1] + +fm[2] + +fm[3] + +fm[4]);
        const kv = new RegExp('^' + D2 + '$').test(key0) ? dq(key0) : null; if (!kv || !same(kv, v)) return false; by.add(C2.id); return true; }
      /* expanding a bracket (Expand 3(2x - 5)) */
      const ex = /^Expand (\d+)\((\d*)x ([+−]) (\d+)\)$/.exec(tx);
      if (ex) { const e = all.find(y => y.rule === 'expand'); if (!e) return false; const a = +ex[1], b = +(ex[2] || 1), c = +ex[4];
        const want = (a * b === 1 ? '' : a * b) + 'x ' + (ex[3] === '+' ? '+' : '-') + ' ' + a * c; if (String(q.key).split('|')[0].trim() !== want) return false; by.add(e.id); return true; }
      const m = RE.exec(tx); if (!m) return false;
      const x = bySign.get(m[2]); if (!x) return false; const a = read(m[1]), b = read(m[3]), lowest = /simplest form/.test(tx);
      const pointed = /\d\.\d/.test(m[1] + ' ' + m[3]) || !!m[4], shares = a[1] !== 1 || b[1] !== 1, c = shares && (pointed ? pcarried : carried).get(x.id);
      if (pointed && !all.some(y => y.rule === 'write')) return false;   /* written with a point, and the web does not write so yet */
      if (shares && !c) return false;                            /* shares in it, and the web has not carried the idea to them */
      if (lowest && !all.some(y => y.rule === 'least')) return false;
      if (lowest !== /rule:\s*lowest/.test(String(q.key))) return false;
      const args = x.rule === 'undo' ? [b, a] : [a, b], r = shares || pointed ? x.fast(args) : x.run(args);
      if (!r || String(q.key).split('|')[0].trim() !== (pointed ? dec(r) : show(r))) return false; by.add((c || x).id); if (pointed && !c) by.add(all.find(y => y.rule === 'write').id); if (lowest) by.add(all.find(y => y.rule === 'least').id); return true; });
    if (ok) out[t.id] = 'derived: ' + [...by].map(id => nodeId(all.find(x => x.id === id))).join(' ');
  });
  return out;
}
/* A WRITTEN LINE READ BY THE WEB (several ideas at once): its signs are the ideas' own (settings.json mathsWeb signs), ² and ³ a power, and
   the binding is derived: an idea binds tighter the more repeats it stands on (adding 1, multiplying 2, powers 3; an undo as its idea), a
   power to the right; brackets first. Each sign worked by its idea's exact path. { value, ideas, ops, brackets } or null. */
function lineValue(src, all, W) {
  const signs = new Map(); all.forEach(x => { const g = (W.signs || {})[x.id]; if (g && (x.rule === 'repeat' || x.rule === 'undo') && !signs.has(g)) signs.set(g, x); });
  const lvl = x => (x.rule === 'undo' ? lvl(x.over) : x.rule === 'repeat' && x.from ? 1 + lvl(all.find(y => y.id === x.from)) : 0);
  const toks = String(src).replace(/²/g, '^2').replace(/³/g, '^3').match(/\d+(?:\.\d+)?|[()^]|\S/g) || [];
  let i = 0, ops = 0, brackets = false; const ideas = new Set();
  const num = w => { if (/\./.test(w)) { const k = w.split('.')[1].length; return Q(Math.round(+w * 10 ** k), 10 ** k); } return Q(+w); };
  const atom = () => { const t = toks[i++]; if (t === '(') { brackets = true; const v = expr(0); if (toks[i++] !== ')') throw 0; return v; } if (/^\d/.test(t || '')) return num(t); throw 0; };
  const ideaOf = t => (t === '^' ? all.find(x => (W.signs || {})[x.id] === '^') : signs.get(t));
  const expr = min => { let a = atom();
    for (;;) { const t = toks[i], x = t && ideaOf(t); if (!x) break; const p = lvl(x); if (p < min) break; i++; ops++; ideas.add(x.id);
      const b = expr(t === '^' ? p : p + 1), r = x.rule === 'undo' ? x.fast([b, a]) : x.fast([a, b]); if (!r) throw 0; a = r; }
    return a; };
  try { const value = expr(0); if (i !== toks.length) return null; return { value, ideas, ops, brackets }; } catch (e) { return null; }
}
/* THE UK VIEW OF AN IDEA (owner, 21 Dec: curricula are only views mapped onto the web afterwards): the earliest UK level of any UK node bound
   to a hand template the idea retires; an idea retiring none, the earliest of the ideas built on it (what rests on it is not learnt before
   it); none of those either, the view of the idea it came from. */
/* A NAME'S WORDS AS A STATEMENT IS MATCHED BY THEM: words of four letters or more, each by its first seven (fractions meets fraction,
   factorising never meets factors) */
/* a text's word roots, its words' first three letters: the name's words of four letters or more (min = 4), a statement's of three or more (add) */
const ukRoots = (t, min = 4) => [...new Set((String(t || '').toLowerCase().match(new RegExp('[a-z]{' + min + ',}', 'g')) || []).map(w => w.slice(0, 3)))];
const ukStems = t => [...new Set((String(t || '').toLowerCase().match(/[a-z]{3,}/g) || []).map(w => w.slice(0, 7)))];
/* THE WEB AS THE UK SEES IT (for the UK view's own checks): each idea with the UK view's stage and statements laid on a copy; the web itself
   holds neither (tools/checks/web-stageless.js) */
function ukSeen(W) { const V = (W.view || {}).uk; if (!V) return W;
  return Object.assign({}, W, { nodes: W.nodes.map(n => Object.assign({}, n, { levels: V.of[n.id] ? [V.of[n.id]] : n.levels, views: V.views[n.id] || [] })), gen: Object.assign({}, W.gen, { rows: Object.assign({}, V.rows, W.gen.rows), level: V.level.concat(W.gen.level) }) }); }
function ukView(all, byId, S, W) {
  let U = null; try { U = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curriculum/uk/maths.json'), 'utf8')); } catch (e) { /* no UK file: no view */ }
  if (!U) return { of: () => null, levels: [], rows: {} };
  /* EACH LEVEL'S ROW: the UK file's own, else the generator's default row for a level beyond them (GCSE: KS4), less its tier (no tier on
     @family content); EARLIEST FIRST by key stage, then the UK file's own order within one (Foundation before Higher) */
  const L0 = [].concat((U.gen || {}).level || []), base = Object.assign({}, qgl().cfg({ country: 'uk', T: { nodes: [] } }).row); delete base.tier;
  const rows = Object.fromEntries(L0.map(l => [l, ((U.gen || {}).rows || {})[l] || base]));
  const stage = l => +(String(rows[l].key_stage).match(/\d+/) || [9])[0], order = L0.slice().sort((a, b) => stage(a) - stage(b) || L0.indexOf(a) - L0.indexOf(b)), rank = l => order.indexOf(l);
  const ret = retired((S.qgen || {}).value ? S.qgen.value.templates : [], S), own = new Map();
  Object.entries(ret).forEach(([tid, said]) => said.replace(/^derived: /, '').split(' ').forEach(nid => {
    Object.entries(U.templates || {}).filter(([, l]) => [].concat(l).includes(tid)).forEach(([n]) => { const nd = (U.nodes || []).find(y => y.id === n);
      const k = nid.slice(STEM.length); if (nd && (nd.levels || []).some(l => rank(l) !== -1)) (own.get(k) || own.set(k, new Set()).get(k)).add(nd.id); }); }));
  /* AND THE UK STATEMENTS THAT NAME IT: a statement whose words hold every word of the idea's name (each by its first four letters, words of
     four letters or more, so "fractions" meets "fraction"). An idea matched by neither shows no key stage, never one borrowed from another idea. */
  const stems = ukStems;
  const UKS = (U.nodes || []).filter(n => (n.levels || []).length).map(n => ({ n, st: new Set(stems(n.name)) }));
  const named = x => { const want = stems(nameOf(x, byId, W)); if (!want.length) return [];
    return UKS.filter(u => want.every(w => u.st.has(w))).map(u => u.n.id); };
  /* THE STATEMENTS AN IDEA IS MATCHED TO (kept on its node as `views`), and its key stage the earliest of theirs */
  /* a statement bound by a retired template counts only where it also speaks of the idea: every word of the idea's name among its words, by
     their first three letters (adding meets add); one that binds the template but is about something else (naming circle parts, for the
     area of a circle) does not */
  const speaks = (x, id) => { const want = ukRoots(nameOf(x, byId, W)), have = new Set(ukRoots(byNode.get(id).name, 3)); return want.length > 0 && want.every(w => have.has(w)); };
  const views = x => [...new Set([...(own.get(x.id) || [])].filter(id => speaks(x, id)).concat(named(x)))].sort();
  const byNode = new Map((U.nodes || []).map(n => [n.id, n]));
  const earliest = ls => ls.filter(Boolean).sort((a, b) => rank(a) - rank(b))[0] || null;
  /* NEVER BELOW A PARENT (1 Jan: Arc lengths, on the circumference, matched a KS1 perimeter statement and sat in KS1): an idea's stage is the
     earliest of its own statements', raised to the nearest ancestor's stage; one with no statement of its own still shows none */
  /* ITS MAIN STATEMENTS, DERIVED (1 Jan: Arc lengths matched a perimeter statement its circumference already held, and took its stage): the
     matched statements no idea beneath it also matches, what this idea adds; all of them if it adds none */
  const anc_ = x => { const out = new Set(); for (let P = x.from && byId.get(x.from), i = 0; P && i < all.length; P = P.from && byId.get(P.from), i++) views(P).forEach(v => out.add(v)); return out; };
  const mainOf_ = x => { const vs = views(x), below = anc_(x), mine = vs.filter(v => !below.has(v)); return mine.length ? mine : vs; };
  const own_ = x => earliest([].concat(...mainOf_(x).map(id => (byNode.get(id).levels || []).filter(l => rank(l) !== -1)))), OF_ = new Map();
  const floor_ = x => { for (let P = x.from && byId.get(x.from), i = 0; P && i < all.length; P = P.from && byId.get(P.from), i++) { const v = of(P); if (v) return v; } return null; };
  const of = x => { if (OF_.has(x.id)) return OF_.get(x.id); const mine = own_(x), up = mine && floor_(x), v = up && rank(up) > rank(mine) ? up : mine; OF_.set(x.id, v); return v; };
  return { of, views, main: mainOf_, levels: order.slice().reverse(), rows, stems };
}
/* a web built once per settings.json change (maths, science: each web's one cache) */
function memoOf(build) { let memo = null; return () => { const m = fs.statSync(path.join(ROOT, 'data/settings/settings.json')).mtimeMs; if (!memo || memo.m !== m) memo = { m, w: build() }; return memo.w; }; }
const cached = memoOf(web);
module.exports = { ukSeen, holed, memoOf, piTo, ukStems, ukRoots, nthGeo, nthSq, nthOf, lineValue, dec, retired, ideas, premiseOf, web: cached, build: web, Q, show, same, natural, kindsOf, numbersOf, questionOf, STEM };
