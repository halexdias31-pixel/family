/* @family. — tools/lib/science-derive.js THE SCIENCE WEB, DERIVED (owner, 22 Dec: science rests on what happens can be seen or measured;
   settings.json webDefinitions science `premise`). What is written by hand is only settings.json scienceWeb: the quantities that are
   measured (each with its unit), the definitions that join them (a rate is a change per a time: speed is distance per time) and the
   recorded observations (laws found by measuring: force is mass times acceleration), as few as possible. Everything else is worked out
   here with the maths web's own ideas (tools/lib/maths-derive.js: dividing for "per", multiplying for "times", the mean of repeats):
   - THE IDEAS: one a relation, q = a ÷ b ("per") or q = a × b ("times"); its derivation the definition or observation and the maths idea
     it stands on; and the mean of repeated measurements (any measured quantity, from the maths web's mean);
   - THE KINDS: which quantity of the relation is unknown (q, a or b), one question each, in words built from the quantities' names and units;
   - ANSWERS AND MARKS: worked out by the relation (undone for an input: a = q × b, b = a ÷ q); one mark a step (the maths idea's steps, plus
     one to undo); the planted wrong answer the relation the wrong way round.
   - RETIRING: a hand template (settings.json qgen, `sc-*`) is covered when every question of its fixed set asks a quantity of a relation
     ("Calculate the speed"), its key the relation worked out from two of the question's own numbers (or, for "the mean", the mean of
     them); nothing listed by hand.
   Read as one more curriculum file (country web, subject science) by tools/lib/curriculum.js and its templates by tools/lib/qgen-store.js. */
'use strict';
/* THE PREMISE: id and name from settings.json webDefinitions science; its words only from the one tree (the premise data/web/science.json
   rests on, tools/lib/web-core.js start), so the root is said once (tools/checks/maths-start.js) */
function premiseOf(S) {
  const fs = require('fs'), path = require('path'), WC = require('./web-core.js'), ROOT = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const files = fs.readdirSync(path.join(ROOT, WC.DIR)).filter(f => f.endsWith('.json')).map(f => WC.DIR + f);
  return Object.assign({}, S.webDefinitions.value.subjects.science.premise, { statement: WC.start(WC.load(rd, files), WC.DIR + 'science.json') });
}
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const settings = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'));
const M = () => require('./maths-derive.js');
const STEM = 'web.sc.';

/* exact numbers from the maths web */
const Q = (n, d) => M().Q(n, d), show = q => M().show(q), dec = q => M().dec(q);
const say = q => (q[1] === 1 ? String(q[0]) : dec(q) || show(q));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const kq = (n, d) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
const kpow = (k, c) => (c >= 0 ? [k[0] ** c, k[1] ** c] : [k[1] ** -c, k[0] ** -c]);

/* A RELATION: { head, k, p } meaning the product of each quantity raised to its power p is k (speed = distance per time: speed¹ time¹ distance⁻¹ = 1) */
/* a quantity written with the unit this relation measures it in ("mass (g)": moles count grams; it is the same quantity as a kg mass) */
const nm = v => String(v).replace(/ \(([^)]+)\)$/, '');
const unitsOf = (...vs) => Object.fromEntries([].concat(...vs).map(v => /^(.*) \(([^)]+)\)$/.exec(String(v))).filter(Boolean).map(m => [m[1], m[2]]));
function relOf(q, op, a, b) {
  a = nm(a); const B = [].concat(b).map(nm), p = { [q]: 1 };
  if (op === 'per') { B.forEach(x => { p[x] = (p[x] || 0) + 1; }); p[a] = (p[a] || 0) - 1; } else { p[a] = (p[a] || 0) - 1; B.forEach(x => { p[x] = (p[x] || 0) - 1; }); }
  return { head: q, k: [1, 1], p };
}
const keyOf = r => Object.keys(r.p).sort().map(n => n + r.p[n]).join(',') + '|' + r.k.join('/');
const idOf = s => s.replace(/\s+/g, '-');

function ideas(S) {
  S = S || settings();
  const V = (S.scienceWeb || {}).value; if (!V) return [];
  const P = premiseOf(S);
  const maths = M().ideas(S), div = maths.find(x => x.rule === 'undo' && x.over && x.over.base === 0), mul = maths.find(x => x.rule === 'repeat' && x.base === 0);
  const mean = maths.find(x => x.rule === 'stat' && x.st === 'mean');
  const out = [{ id: 'measure', rule: 'premise', premise: P, name: 'Measuring', steps: 1 }];
  const used = new Set(), uid = (base, a) => { const id = used.has(base) ? base + '-from-' + idOf(a) : base; used.add(id); return id; };
  /* DEFINITIONS AND OBSERVATIONS: one idea each */
  const base = [];
  const plus = maths.find(x => x.rule === 'repeat' && x.base === 'next') || maths.find(x => x.rule === 'premise');
  [['definitions', 'definition'], ['observations', 'observation']].forEach(([k, why]) => (V[k] || []).forEach(([q0, op, a0, b0]) => {
    const q = nm(q0), units = unitsOf(q0, a0, b0), a = nm(a0), b = Array.isArray(b0) ? b0.map(nm) : nm(b0);
    if (op === 'plus') {   /* a whole that is its parts added (the maths web's adding) */
      out.push({ id: uid(idOf(q), a), rule: why, q, vars: [a, b], units, from: 'measure', stands: plus && plus.id, steps: 2 + (plus ? plus.gen || 0 : 0), f: ([u, v]) => u + v,
        gen: h => [2 + h % 59, 2 + (h >>> 6) % 59], def: q + ' is the ' + a + ' added to the ' + b }); return; }
    const m = op === 'per' ? div : mul, r = relOf(q, op, a, b);
    const x = Object.assign(r, { id: uid(idOf(q), a), rule: why, op, q, a, b, units, from: 'measure', stands: m && m.id, steps: 2 + (m ? m.gen : 0), excl: [] });
    out.push(x); if (!Object.keys(units).length) base.push(x);   /* a relation in its own units is never composed with the rest */
  }));
  /* FROM THE MATHS WEB'S SOLIDS: a volume is a base area in layers, one for each unit of height (the maths web's cuboid) */
  const cub = maths.find(x => x.rule === 'shape' && x.measure === 'cuboid');
  if (cub && V.quantities.volume && V.quantities.area && V.quantities.height) { const x = Object.assign(relOf('volume', 'times', 'area', 'height'), { id: uid('volume', 'area'), rule: 'maths', op: 'times', q: 'volume', a: 'area', b: 'height', from: 'measure', stands: cub.id, steps: 2 + cub.gen, excl: [] }); out.push(x); base.push(x); }
  /* KINDS: a weight is a force, a height a distance (a relation of two: the one is the other) */
  const kinds = Object.entries(V.kinds || {}).map(([y, x]) => ({ head: y, k: [1, 1], p: { [y]: 1, [x]: -1 }, rule: 'kind', steps: 0, excl: [] }));
  /* FROM REST: a rate of a rate over time (acceleration = speed per time, speed = distance per time). Steadily from rest, the inner rate's
     mean is half the rate reached (the maths web's mean of 0 and it), so distance = ½ × speed × time. The speed here is the speed reached,
     not the average speed the definition of speed uses: the two are never composed together, nor the outer rate with the inner. */
  const perTime = base.filter(x => x.rule === 'definition' && x.op === 'per' && x.b === 'time');
  perTime.forEach(A => { const B = perTime.find(y => y.q === A.a); if (!B || !mean) return;
    const x = { head: B.a, k: [1, 2], p: { [B.a]: 1, [B.q]: -1, time: -1 }, id: idOf(B.a) + '-from-rest', rule: 'rest', q: B.a, parts: [A.id, B.id], from: A.id, stands: mean.id,
      steps: Math.max(A.steps, B.steps) + 1, excl: [B] };
    A.excl.push(B); out.push(x); base.push(x); });
  /* COMPOSED: a relation the vocabulary names (scienceWeb `named`: its name, the quantity it is, and what it is found from) worked out by
     putting one relation into another (each relation solved for the quantity it shares), cancelling, until only the named quantities remain.
     Every way of reaching it must agree, else it is not derived. */
  const all = base.concat(kinds), seen = new Map(all.map(r => [keyOf(r), r])), found = [];
  let front = all.map(r => Object.assign({}, r, { path: [r], depth: 0 }));
  for (let d = 1; d <= 4; d++) {
    const next = [];
    front.forEach(R => Object.keys(R.p).forEach(X => { if (X === R.head) return;
      all.forEach(R2 => { if (R.path.includes(R2) || !(X in R2.p)) return;
        const c = -R.p[X] / R2.p[X]; if (!Number.isInteger(c)) return;
        const path = R.path.concat([R2]); if (path.some(u => path.some(v => (v.excl || []).includes(u)))) return;
        const p = Object.assign({}, R.p); Object.entries(R2.p).forEach(([n, v]) => { p[n] = (p[n] || 0) + c * v; if (!p[n]) delete p[n]; });
        if (!(R.head in p) || Object.keys(p).length > 5) return;
        const kc = kpow(R2.k, c), N = { head: R.head, k: kq(R.k[0] * kc[0], R.k[1] * kc[1]), p, path, depth: d }, K = keyOf(N);
        found.push(N); if (seen.has(K)) return; seen.set(K, N); next.push(N); }); }));
    front = next;
  }
  (V.named || []).forEach(([name, h, ...f]) => {
    const m = found.filter(r => r.head === h && Object.keys(r.p).length === f.length + 1 && f.every(n => n in r.p));
    const ks = [...new Set(m.map(keyOf))]; if (ks.length !== 1) return;   /* none, or ways that disagree: not derived */
    const r = m.sort((a, b) => a.depth - b.depth)[0], p = {}; Object.entries(r.p).forEach(([n, v]) => { p[n === h ? name : n] = v; });
    const parts = r.path.filter(x => x.id), from = parts.slice().sort((a, b) => b.steps - a.steps)[0];
    out.push({ head: name, k: r.k, p, id: uid(idOf(name), f.join(' ')), rule: 'composed', q: name, is: h, parts: parts.map(x => x.id), from: from.id, from2: parts.map(x => x.id),
      steps: Math.max(...parts.map(x => x.steps)) + r.depth });
  });
  /* A CHANGE: a rate of a rate (acceleration = speed per time) not from rest: the speed gained is the final speed less the initial (the maths
     web's subtracting), so acceleration = (final speed − initial speed) ÷ time */
  const minus = maths.find(x => x.rule === 'undo' && x.over && x.over.base === 'next');
  perTime.forEach(A => { const B = perTime.find(y => y.q === A.a); if (!B) return;
    out.push({ id: idOf(A.q) + '-from-change', rule: 'change', name: A.q.charAt(0).toUpperCase() + A.q.slice(1) + ' from a change in ' + A.a, q: A.q, of: A.a, vars: ['initial ' + A.a, 'final ' + A.a, 'time'], unit: n => V.quantities[n.replace(/^(initial|final) /, '')],
      from: A.id, stands: minus && minus.id, steps: A.steps + 1, f: ([u, v, t]) => (v - u) / t, pre: 'Speeding up steadily: ',
      gen: h => { const a = 2 + h % 5, t = 2 + (h >>> 4) % 8, u = 1 + (h >>> 8) % 15; return [u, u + a * t, t]; } }); });
  /* AN ECHO (scienceWeb `reflections`: a speed whose wave comes back from a wall): it goes there and back, twice the distance, so
     distance = speed × time ÷ 2 (the definition of speed, halved) */
  (V.reflections || []).forEach(sp => { const d = base.find(y => y.q === sp && y.op === 'per'); if (!d) return;
    out.push({ id: idOf(d.a) + '-from-echo', rule: 'echo', name: d.a.charAt(0).toUpperCase() + d.a.slice(1) + ' from an echo', q: d.a, vars: [sp, d.b], say: /\becho\b/i, from: d.id, stands: div && div.id, steps: d.steps + 1,
      f: ([v, t]) => v * t / 2, pre: 'An echo comes back from a wall: ', gen: h => [2 * (2 + h % 9), 2 + (h >>> 4) % 9] }); });
  /* BALANCE (scienceWeb `balances`: a recorded observation, a balance's turning effects equal on either side): force × distance on one side
     equals it on the other */
  (V.balances || []).forEach(([mo, f0, d0]) => { const d = out.find(y => y.q === mo && y.op); if (!d) return;
    out.push({ id: idOf(mo) + '-balanced', rule: 'balance', name: 'Balanced ' + mo + 's', q: d0 + ' on the other side', vars: [f0 + ' on one side', d0 + ' on one side', f0 + ' on the other side'],
      unit: n => V.quantities[n.replace(/ on (one|the other) side$/, '')], from: d.id, stands: div && div.id, steps: d.steps + 1, f: ([F, a, G]) => F * a / G, pre: 'Balanced: ',
      gen: h => { const G = 2 + h % 9, b = 2 + (h >>> 4) % 9, a = 2 + (h >>> 8) % 9; return [G * b / a, a, G]; } }); });
  /* A FORMULA'S MASS (scienceWeb `atomicMasses`: each element's relative atomic mass, recorded): each atom's mass times how many, added */
  /* the elements a topic uses, their standard atomic weights read from the recorded source (address, sha256, date): an interval's middle, rounded as recorded */
  const AM = V.atomicMasses || {}, AR = Object.fromEntries(Object.entries(AM.values || {}).map(([e, v]) => [e, +([].concat(v).reduce((a, b) => a + b, 0) / [].concat(v).length).toFixed(AM.round || 0)])), els = Object.keys(AR);
  if (els.length) out.push({ id: 'relative-formula-mass-from-a-formula', rule: 'formula', name: 'Relative formula mass from a formula', q: 'relative formula mass', from: 'measure', stands: plus && plus.id, steps: 3, AR,
    mass: f => { let t = 0, ok = true; f.replace(/([A-Z][a-z]?)(\d*)/g, (_, e, n) => { if (!(e in AR)) ok = false; t += AR[e] * (n ? +n : 1); return ''; }); return ok ? t : NaN; } });
  /* HALVING (scienceWeb `halvings`: a quantity that halves in each of a time, its half-life): repeated halving is dividing by 2 to the power
     of how many half-lives have passed (the maths web's powers) */
  const pow = maths.find(x => x.rule === 'law'), powId = pow && pow.from;
  (V.halvings || []).forEach(([q, h]) => out.push({ id: idOf(q) + '-after-halving', rule: 'halving', name: q.charAt(0).toUpperCase() + q.slice(1) + ' after halving', q, vars: ['starting ' + q, h, 'time'], unit: n => V.quantities[n.replace(/^starting /, '')] || V.quantities[n],
    from: 'measure', stands: powId, steps: 2 + (pow ? pow.gen : 0), f: ([n0, hl, t]) => (Number.isInteger(t / hl) ? n0 / 2 ** (t / hl) : NaN), pre: 'Halving every half-life: ',
    gen: h => { const k = 1 + (h >>> 4) % 3, hl = 2 + (h >>> 8) % 20, e = 5 + h % 50; return [e * 2 ** k, hl, k * hl]; } }));
  /* FROM THE MATHS WEB'S PROPORTION AND PERCENTAGE CHANGE: reacting masses scale together (more reactant, the same fraction more product);
     a number counted in samples scales to the whole area; a measurement's percentage change */
  const prop = maths.find(x => x.rule === 'scale' && x.what === 'proportion'), pchg = maths.find(x => x.rule === 'scale' && x.what === 'percent');
  if (prop) {
    out.push({ id: 'reacting-masses', rule: 'proportion', name: 'Reacting masses', q: 'mass of product', vars: ['mass of reactant', 'mass of product made', 'mass of reactant used'], unit: () => 'g',
      from: 'measure', stands: prop.id, steps: 2 + prop.gen, f: ([a, b, c]) => b * c / a, pre: 'Reacting in the same proportion: ', gen: h => { const a = 2 + h % 9, k = 2 + (h >>> 4) % 9, m = 2 + (h >>> 8) % 9; return [a, a * k, a * m]; } });
    out.push({ id: 'estimate-from-samples', rule: 'proportion', name: 'Estimating a number from samples', q: 'number', vars: ['number of 1 m² samples', 'number counted', 'area'], unit: n => (n === 'area' ? 'm²' : ''),
      from: 'measure', stands: prop.id, steps: 2 + prop.gen, f: ([sm, n, A]) => n * A / sm, pre: 'Counting in samples: ', gen: h => { const sm = 2 + h % 9, k = 2 + (h >>> 4) % 9, A = 10 * (2 + (h >>> 8) % 40); return [sm, sm * k, A]; } });
  }
  if (pchg) out.push({ id: 'percentage-change', rule: 'proportion', name: 'Percentage change in a measurement', q: 'percentage change', vars: ['starting value', 'final value'], unit: n => (n === 'percentage change' ? '%' : ''),
    from: 'measure', stands: pchg.id, steps: 2 + pchg.gen, f: ([o, n]) => (n - o) * 100 / o, pre: 'Measured twice: ', gen: h => { const o = 10 * (1 + h % 10), n = o + o * (1 + (h >>> 4) % 9) / 10; return [o, n]; } });
  /* EQUAL AMOUNTS (a reaction 1:1): the moles of one solution, concentration × volume, equal the other's, so concentration = c × V ÷ V' */
  const mc = out.find(x => x.q === 'number of moles' && x.op === 'times');
  if (mc) out.push({ id: 'concentration-from-titration', rule: 'titration', name: 'Concentration from a titration', q: 'concentration', vars: ['concentration of the other solution', 'volume of the other solution', 'volume'],
    unit: n => (/volume/.test(n) ? 'cm³' : 'mol/dm³'), say: /1:1/, from: mc.id, stands: div && div.id, steps: mc.steps + 1, f: ([c, v, w]) => c * v / w, pre: 'Reacting 1:1: ',
    gen: h => { const w = 5 * (2 + h % 9), a = 2 + (h >>> 4) % 9, c = 2 + (h >>> 8) % 9; return [c, a * w, w]; } });
  if (mean) out.push({ id: 'mean-of-repeats', rule: 'repeats', from: 'measure', stands: mean.id, steps: 2 + mean.gen, name: 'The mean of repeated measurements' });
  return out;
}

/* A RELATION SOLVED: n = (k ÷ the product of the others to their powers) to the 1/p_n; values exact */
function solve(x, n, vals) {
  let num = x.k[0], den = x.k[1];
  Object.entries(x.p).forEach(([m, v]) => { if (m === n) return; const w = vals[m]; if (v > 0) den *= w ** v; else num *= w ** -v; });
  const pn = x.p[n]; if (pn < 0) [num, den] = [den, num];
  const e = Math.abs(pn), r = e === 1 ? 1 : 1 / e, a = Math.round((num / den) ** r);
  if (e !== 1) return Math.abs(a ** e * den - num) < 1e-9 ? Q(a) : null;
  return Q(num, den);
}
/* the same, in decimals (a hand question's 9.8) */
function solveNum(x, n, vals) { let v = x.k[0] / x.k[1]; Object.entries(x.p).forEach(([m, e]) => { if (m !== n) v /= vals[m] ** e; }); return v ** (1 / x.p[n]); }
/* the quantity alone on its side of the relation (q for times, a for per, energy for E = m c ΔT): worked out from the others' values */
const alone = x => { const ns = Object.keys(x.p), pos = ns.filter(n => x.p[n] > 0), neg = ns.filter(n => x.p[n] < 0);
  return pos.length === 1 && x.p[pos[0]] === 1 ? pos[0] : neg.length === 1 && x.p[neg[0]] === -1 ? neg[0] : null; };
/* a part of a whole: a per measured in % (the maths web's per hundred) */
const partOf = (x, U) => x.op === 'per' && U[x.q] === '%';

/* A QUANTITY'S REAL RANGE (owner, 25 Dec: no impossible values, "height 9 m, mass 162 kg"): the values that quantity takes in the hand
   science questions this web covers (settings.json qgen `sc-*`, written from the boards' papers), read off by retired() as each question's
   numbers are fitted to its relation, in that relation's units. A relation's own questions give its range (a height in a BMI is a person's);
   else every question measuring the quantity in that unit. Nothing listed by hand: a quantity no source question measures gets no question. */
function ranges(S) {
  S = S || settings(); const by = {}, pool = {}, add = (o, k, v) => { if (!isFinite(v)) return; const r = o[k] = o[k] || Object.assign([v, v], { whole: true }); r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v); r.whole = r.whole && Number.isInteger(v); };
  const U = (S.scienceWeb.value || {}).quantities || {}, unitIn = (x, n) => ((x.units || {})[n] || (x.unit ? x.unit(n) : '') || U[n] || '');
  retired(((S.qgen || {}).value || {}).templates || [], S, (vals, x) => Object.entries(vals).forEach(([n, v]) => { add(by[x.id] = by[x.id] || {}, n, v); add(pool, n + '|' + unitIn(x, n), v); }));
  return { by, pool, of: (x, n) => (by[x.id] || {})[n] || pool[n + '|' + unitIn(x, n)] || null };
}
const inR = (r, v) => !!r && (!r.whole || Number.isInteger(v)) && v >= r[0] - 1e-9 * Math.max(1, Math.abs(r[0])) && v <= r[1] + 1e-9 * Math.max(1, Math.abs(r[1]));
/* a value drawn inside a range, to one or two significant figures (a reading a pupil is given), as its exact decimal string */
function draw(r, h) {
  const [lo, hi] = r; if (lo === hi) return String(lo);
  const u = (h % 10007) / 10007, v = lo > 0 ? lo * (hi / lo) ** u : lo + (hi - lo) * u, sf0 = 1 + ((h >>> 14) & 1);
  let t = NaN; for (let sf = sf0; sf <= 4 && !(t >= lo && t <= hi); sf++) t = +v.toPrecision(sf);   /* rounded, yet still inside */
  if (!(t >= lo && t <= hi)) return 'none';
  const out = String(r.whole ? Math.min(Math.max(Math.round(t), Math.ceil(lo)), Math.floor(hi)) : t);
  return /e|\.\d{7,}/.test(out) ? 'none' : out;   /* a reading written in six decimal places at most (else no reading: the quantity wants another unit) */   /* a count (every source value whole) stays whole */
}
/* EXACT DECIMALS: a decimal string as a fraction of BigInts; a fraction back to its decimal string if it ends within six places, with at most four significant figures */
const bg = (a, b) => (b ? bg(b, a % b) : a < 0n ? -a : a);
const fr = t => { const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(t)); if (!m) return null; const d = 10n ** BigInt((m[3] || '').length); return [BigInt(m[1] + m[2] + (m[3] || '')), d]; };
function decOf([n, d]) {
  if (d < 0n) { n = -n; d = -d; } const g = bg(n, d) || 1n; n /= g; d /= g;
  for (let k = 0; k <= 6; k++) { const t = 10n ** BigInt(k); if ((t % d) !== 0n) continue; const v = n * (t / d), neg = v < 0n, a = (neg ? -v : v).toString().padStart(k + 1, '0');
    const str = (neg ? '-' : '') + (k ? a.slice(0, -k) + '.' + a.slice(-k) : a), sig = a.replace(/^0+/, '').replace(/0+$/, '').length; return sig <= 4 ? str : null; }
  return null;
}
function isqrt(n) { if (n < 0n) return null; if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x * x === n ? x : null; }
function solveExact(x, n, vals) {
  let num = BigInt(x.k[0]), den = BigInt(x.k[1]);
  for (const [m, e] of Object.entries(x.p)) { if (m === n) continue; const [a, b] = vals[m], E = BigInt(Math.abs(e)); if (a === 0n) return null; if (e > 0) { den *= a ** E; num *= b ** E; } else { num *= a ** E; den *= b ** E; } }
  if (x.p[n] < 0) [num, den] = [den, num];
  if (Math.abs(x.p[n]) === 2) { if (den < 0n) { num = -num; den = -den; } const g = bg(num, den) || 1n; const a = isqrt(num / g), b = isqrt(den / g); return a == null || b == null ? null : [a, b]; }
  return Math.abs(x.p[n]) === 1 ? [num, den] : null;
}

/* ONE QUESTION OF A KIND: which quantity is unknown; numbers drawn by a hash so every value is whole and none is 1 */
const hash = s => require('./qgen.js').hash(s);
function questionOf(x, unknown, V, R) {
  const U = V.quantities;
  if (x.rule === 'formula') { const h = hash(x.id), els = Object.keys(x.AR), f = els.map((e, i) => e + (i === 0 ? 1 + h % 6 : 1 + (h >>> (4 * i)) % 9)).map(t => t.replace(/([A-Z][a-z]?)1$/, '$1')).join(''), m = x.mass(f);
    return { text: 'The formula of a compound is ' + f + '. Relative atomic masses: ' + els.map(e => e + ' = ' + x.AR[e]).join(', ') + '. Calculate the relative formula mass.', key: String(m), typed: [String(m)], wrong: String(els.reduce((t, e) => t + x.AR[e], 0)), nums: [m], order: [x.q], formula: f }; }
  if (x.f) { const all = x.vars.concat([x.q]), un = n => (x.units && x.units[n]) || (x.unit ? x.unit(n) : '') || U[n] || (x.rule === 'change' && n === x.q ? U[x.vars[0].replace(/^initial /, '')] + '/s' : '');
    const rg = all.map(n => R.of(x, n)); if (rg.some(r => !r)) return null;
    for (let j = 0; j < 20000; j++) { const h0 = hash(x.id + '|' + unknown + '|' + j), v = x.vars.map((n, i) => +draw(rg[i], hash(h0 + '|' + i))), raw = x.f(v), ans0 = +(+raw.toPrecision(4)).toFixed(6);
      if (!isFinite(raw) || Math.abs(ans0 - raw) > 1e-9 * Math.max(1, Math.abs(raw)) || ans0 === 0 || v.some(y => y === 0) || !inR(rg[rg.length - 1], ans0)) continue;
      const vals = v.concat([ans0]), ask = all[unknown], ans = vals[unknown], given = all.filter((n, i) => i !== unknown);
      if (new Set(vals).size < vals.length) continue;
      const list = given.map((n, k) => (k ? (k === given.length - 1 ? ' and ' : ', ') + 'the ' : 'the ') + n + ' is ' + vals[all.indexOf(n)] + (un(n) ? (un(n) === '%' ? '' : ' ') + un(n) : '')).join('');
      const gv = given.map(n => vals[all.indexOf(n)]), f6 = v => String(+(+v.toFixed(8)).toPrecision(6)), wrong = f6(gv.reduce((a, b) => a + b, 0) !== ans ? gv.reduce((a, b) => a + b, 0) : gv.reduce((a, b) => a * b, 1));
      if (wrong === String(ans)) continue;
      const pre = x.pre || '', text = (pre ? pre + list : list.charAt(0).toUpperCase() + list.slice(1)) + '. Calculate the ' + ask + (un(ask) ? ' in ' + un(ask) : '') + '.';
      return { text, key: ans + (un(ask) ? (un(ask) === '%' ? '' : ' ') + un(ask) : '') + ' | ' + ans, typed: [String(ans)], wrong, nums: vals, order: all }; } return null; }
  if (x.rule === 'repeats') { const h = hash(x.id), t = [10 + h % 20, 10 + (h >>> 5) % 20, 10 + (h >>> 10) % 20]; const s = t[0] + t[1] + t[2]; if (s % 3) t[2] += 3 - (s % 3);
    const m = (t[0] + t[1] + t[2]) / 3; return { text: 'A time was measured three times: ' + t[0] + ' s, ' + t[1] + ' s and ' + t[2] + ' s. Calculate the mean time.', key: m + ' s | ' + m, typed: [String(m)], wrong: String(t[0] + t[1] + t[2]), nums: t, order: [] }; }
  const order = Object.keys(x.p), w = alone(x), pc = partOf(x, U);
  /* a quantity's unit: as measured, else made from its relation's */
  const u = n => x.units && x.units[n] ? x.units[n] : n in U ? (U[n] === '%' ? '' : U[n]) : n === x.q && x.op && !pc ? (U[x.a] || '') + (x.op === 'per' ? '/' : ' ') + [].concat(x.b).map(y => U[y] || '').join(' ') : '';
  if (!w) return null;
  /* each value drawn inside its quantity's real range (a percentage as a part: retired() reads "40%" as 0.4), the one alone worked out exactly and kept only if it lands in its own */
  const CS = V.constants || {}, rg = Object.fromEntries(order.map(n => [n, n in CS ? [CS[n], CS[n]] : R.of(x, n)])); if (order.some(n => !rg[n])) return null;
  const pcR = n => (pc && n === x.q ? rg[n].map(v => (v <= 1 ? v * 100 : v)) : rg[n]);
  for (let j = 0; j < 20000; j++) {
    const h = hash(x.id + '|' + unknown + '|' + j), vals = {}, ex = {};
    order.forEach((n, i) => { if (n === w) return; const t = n in CS ? String(CS[n]) : draw(pcR(n), hash(h + '|' + i)); vals[n] = +t; ex[n] = fr(t); });
    if (order.some(n => n !== w && !ex[n])) continue;
    if (pc) ex[x.q] = [ex[x.q][0], ex[x.q][1] * 100n];
    const r = solveExact(x, w, ex), rs = r && decOf(r); if (rs == null || +rs === 0 || !inR(pcR(w), +rs)) continue;
    vals[w] = +rs; const pcv = pc ? Object.assign({}, vals, { [x.q]: vals[x.q] / 100 }) : vals;
    if (new Set(order.map(n => vals[n])).size < order.length) continue;
    const ask = order[unknown], given = order.filter(n => n !== ask), shown = n => (pc && n === x.q ? vals[n] + '%' : vals[n] + (u(n) ? ' ' + u(n) : ''));
    const list = given.map((n, k) => (k ? (k === given.length - 1 ? ' and ' : ', ') + 'the ' : 'The ') + n + ' is ' + shown(n)).join('');
    const pre = x.rule === 'rest' ? 'Starting from rest and speeding up steadily: ' : '';
    const text = pre + (pre ? list.charAt(0).toLowerCase() + list.slice(1) : list) + '. Calculate the ' + ask + (pc && ask === x.q ? ' as a percentage' : u(ask) ? ' in ' + u(ask) : '') + '.';
    const ans = vals[ask];
    /* the planted wrong answer: the relation without its number (½), or a square not undone, or every given value multiplied (else added) */
    const gv = given.map(n => pcv[n]), prod = gv.reduce((a, b) => a * b, 1), sum = gv.reduce((a, b) => a + b, 0);
    const num = q => (q ? q[0] / q[1] : NaN), fmt = v => String(+(+v.toFixed(8)).toPrecision(6));
    const wv = x.k[1] !== 1 ? num(solve(Object.assign({}, x, { k: [1, 1] }), ask, pcv)) : Math.abs(x.p[ask]) === 2 ? ans * ans : Math.abs(prod - (pc && ask === x.q ? ans / 100 : ans)) > 1e-9 ? prod : sum;
    if (!isFinite(wv)) continue; const wrong = fmt(pc && ask === x.q ? wv * 100 : wv);
    if (wrong === String(ans)) continue;
    const key = pc && ask === x.q ? ans + '% | ' + ans : ans + (u(ask) ? ' ' + u(ask) : '') + ' | ' + ans;
    return { text, key, typed: [String(ans)], wrong, nums: order.map(n => vals[n]), order };
  }
  return null;
}

/* A PRACTICAL (owner, 22 Dec: a practical is the way to see an observation yourself, its method following from what it measures): steps to
   follow, read off the relation. Each quantity is measured, or, where a definition makes it of others, those are measured and worked
   together; repeated and its mean taken; then the law checked. */
function practicalOf(x, all, V) {
  const U = V.quantities, steps = [];
  /* a unit made of other units (m/s, m/s²) is measured through them; a named unit (N, V, Hz) is read off its meter */
  const made = n => /[\/²³]/.test(U[n] || ''), done = new Set();
  const measure = (n, seen) => { if (done.has(n)) return; done.add(n);
    const d = made(n) && all.find(y => y.rule === 'definition' && y.q === n && !seen.includes(n));
    if (!d) { steps.push('Measure the ' + n + (U[n] ? ' in ' + U[n] : '') + '.'); return; }
    [d.a].concat(d.b).forEach(y => measure(y, seen.concat([n])));
    steps.push('Work out the ' + n + ': the ' + d.a + ' ' + (d.op === 'per' ? 'divided by' : 'times') + ' the ' + [].concat(d.b).join(' times the ') + '.'); };
  (x.vars ? [x.q].concat(x.vars) : [x.q, x.a, x.b]).forEach(n => measure(n, []));
  steps.push('Repeat each measurement three times and take the mean.');
  steps.push(x.vars ? 'Do it again with other amounts: each time the ' + x.q + ' is the ' + x.vars.join(' added to the ') + '.' : 'Change the ' + x.a + ' and measure again, keeping the ' + x.b + ' the same: each time the ' + x.q + ' is the ' + x.a + ' times the ' + x.b + '.');
  return steps;
}

function web(S) {
  S = S || settings();
  const V = (S.scienceWeb || {}).value || {}, P = premiseOf(S), all = ideas(S), R = ranges(S);
  const nodes = [], templates = {}, questions = [];
  /* THE UK STATEMENTS A NODE IS SEEN IN (`views`, 29 Dec, as the maths web's: curricula are views mapped on afterwards): the science
     tree's taught statements whose words hold every word of the quantity the node works out (four letters or more, by the maths web's stems) */
  const MS = require('./maths-derive.js'), UT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curriculum/uk/science.json'), 'utf8'));
  const UKS = (UT.nodes || []).filter(n => (n.levels || []).length).map(n => ({ id: n.id, st: new Set(MS.ukStems(n.name)) }));
  const viewsOf = q => { const want = MS.ukStems(q); return want.length ? UKS.filter(u => want.every(w => u.st.has(w))).map(u => 'uk:' + u.id).sort() : []; };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const nameOf = x => x.name || (x.rule === 'rest' ? cap(x.q) + ' from rest' : cap(x.q) + (all.filter(y => y.q === x.q).length > 1 ? ' from ' + (x.rule === 'composed' ? Object.keys(x.p).filter(n => n !== x.q).join(' and ') : x.a) : ''));
  const formula = x => { const w = x.q, rest = Object.keys(x.p).filter(n => n !== w), kk = x.k[1] !== 1 ? x.k[0] + '/' + x.k[1] + ' × ' : x.k[0] !== 1 ? x.k[0] + ' × ' : '';
    /* w = k × others to the minus their power over w's */
    const up = rest.filter(n => -x.p[n] / x.p[w] > 0), dn = rest.filter(n => -x.p[n] / x.p[w] < 0), pw = n => { const e = Math.abs(x.p[n] / x.p[w]); return e === 1 ? n : n + ' squared'; };
    return w + ' = ' + kk + up.map(pw).join(' × ') + (dn.length ? ' ÷ (' + dn.map(pw).join(' × ') + ')' : ''); };
  all.forEach(x => {
    let def = x.rule === 'premise' ? P.statement : x.rule === 'repeats' ? 'A measurement repeated and its values added, then shared by how many times it was made (the maths web\'s mean).'
      : x.rule === 'echo' ? 'An echo goes to the wall and back, twice the ' + x.q + ', so ' + x.q + ' = ' + x.vars[0] + ' × ' + x.vars[1] + ' ÷ 2.'
      : x.rule === 'balance' ? 'Balanced, the turning effect on one side equals the other (a law found by measuring): force × distance on one side = force × distance on the other.'
      : x.rule === 'formula' ? 'Each atom\'s relative atomic mass, times how many of it, added (relative atomic masses recorded: ' + Object.keys(x.AR).map(e => e + ' = ' + x.AR[e]).join(', ') + ').'
      : x.def ? x.def.charAt(0).toUpperCase() + x.def.slice(1) + ' (the maths web\'s adding).'
      : x.f && x.vars ? cap(x.name || x.q) + ': the ' + x.q + ' worked out from the ' + x.vars.slice(0, -1).join(', the ') + ' and the ' + x.vars[x.vars.length - 1] + ' (' + ({ proportion: 'the maths web\'s proportion', titration: 'equal amounts reacting 1:1' }[x.rule] || 'the maths web') + ').'
      : x.rule === 'change' ? 'Not from rest, the ' + x.of + ' gained is the final ' + x.of + ' less the initial (the maths web\'s subtracting), so ' + x.q + ' = (final ' + x.of + ' − initial ' + x.of + ') ÷ time.'
      : x.rule === 'halving' ? 'The ' + x.q + ' halves in each ' + x.vars[1] + ', so after a time it is the starting ' + x.q + ' divided by 2 to the power of how many of them have passed (the maths web\'s powers).'
      : x.rule === 'maths' ? cap(x.q) + ' is ' + x.a + ' times ' + x.b + ': a base in layers, one for each unit of height (the maths web\'s cuboid).'
      : x.rule === 'rest' ? 'Starting from rest and speeding up steadily, the mean speed is half the speed reached (the maths web\'s mean of 0 and it), so ' + formula(x) + '.'
      : x.rule === 'composed' ? cap(x.q) + ' is the ' + x.is + ' worked out by putting ' + x.parts.map(id => nameOf(all.find(y => y.id === id)).toLowerCase()).join(', ') + ' together: ' + formula(x) + '.'
      : nameOf(x) + ' is ' + x.a + ' ' + (x.op === 'per' ? 'divided by' : 'times') + ' ' + [].concat(x.b).join(' times ') + (x.rule === 'observation' ? ': a law found by measuring.' : ': its definition.');
    const practical = x.rule === 'observation' ? practicalOf(x, all, V) : null;
    nodes.push({ id: STEM + x.id, name: nameOf(x), parent: x.from ? STEM + x.from : '', rule: x.rule, from: x.rule === 'composed' ? x.parts.map(id => STEM + id) : x.from ? [STEM + x.from] : [], def, steps: x.steps, levels: ['Level ' + x.steps], practical, views: viewsOf(x.q) });
    if (x.rule === 'premise') return;
    const ids = [], kinds = x.rule === 'repeats' || x.rule === 'formula' ? [0] : x.vars ? x.vars.concat([x.q]).map((n, i) => i) : Object.keys(x.p).map((n, i) => i).filter(i => !((V.constants || {})[Object.keys(x.p)[i]] != null));
    kinds.forEach(k => { const q = questionOf(x, k, V, R); if (!q) return;
      const ask = x.rule === 'repeats' ? x.id : q.order[k], id = 'scw-' + x.id + '-' + (x.rule === 'repeats' || x.rule === 'formula' ? 'result' : idOf(ask));
      const marks = x.steps + (x.rule === 'repeats' || x.rule === 'formula' || ask === x.q ? 0 : 1) + (x.p && Math.abs(x.p[ask]) === 2 ? 1 : 0);
      questions.push({ id, answer_type: 'short', marks, depth: marks, derived: { idea: x.id, unknown: k, nums: q.nums, order: q.order, formula: q.formula },
        vars: Object.fromEntries(q.nums.map((n, i) => ['n' + (i + 1), [n, n]])), text: q.text, key: q.key, typed: q.typed, wrong: q.wrong });
      ids.push(id); });
    if (ids.length) templates[STEM + x.id] = ids;
  });
  /* A BLANK NO DERIVATION FILLS IS NEVER SHOWN: a definition, step or question saying undefined or NaN stops the build here */
  nodes.forEach(n => { const t = [n.name, n.def].concat(n.practical || []).join(' | '); if (M().holed(t)) throw new Error('science web: ' + n.id + ' says ' + t.slice(0, 160)); });
  questions.forEach(q => { const t = [q.text, q.key, q.wrong].join(' | '); if (M().holed(t)) throw new Error('science web: ' + q.id + ' says ' + t.slice(0, 160)); });
  const lv = [...new Set(nodes.map(n => n.levels[0]))];
  return { about: 'THE SCIENCE WEB, DERIVED (tools/lib/science-derive.js): built every time from its premise and its recorded observations.',
    premises: { [P.id]: P.statement }, levels: [], docs: {}, ideas: {}, set: {}, spec: {},
    gen: { set_prefix: 'P-FAM-GEN-WEB-SC-', row_prefix: 'Q-GEN-WEB-SC-', strip: STEM, key: 'node', level: lv,
      rows: Object.fromEntries(lv.map(l => [l, { key_stage: '', band_type: 'level', band_value: l, level: l }])), row: { key_stage: '', band_type: '', band_value: '', level: '' } },
    nodes, templates, questions };
}

/* THE HAND TEMPLATES THE WEB COVERS: every question of a template's fixed set asks "Calculate the <quantity>" of a relation the web has, the
   other quantities of that relation named (or their units written), and its key that relation solved from the question's own numbers (in
   any arrangement; "as a percentage" a hundred times the part), or "the mean" of its numbers. */
function retired(hand, S, rec) {
  S = S || settings(); const out0 = rec || (() => {}); let buf = [];
  /* every arrangement of a question's numbers that fits is gathered, less those putting a number written with a unit on a quantity of another unit (an echo's 340 m/s is never its time); each kept one recorded (stopping distance = thinking + braking fits either way: both are such distances) */
  rec = (v, x) => buf.push([v, x]); const any = (xs, f) => xs.map(f).reduce((a, b) => a || b, false);
  const flush = () => { const g = new Map(); buf.forEach(([v, x]) => { const k = x.id; g.set(k, (g.get(k) || []).concat([v])); });
    if (g.size === 1) { const [[id, vs]] = [...g], x = buf[0][1]; vs.forEach(v => out0(v, x)); } buf = []; }; const all = ideas(S), QG = require('./qgen.js'), out = {}, V = S.scienceWeb.value, U = V.quantities;
  /* A UNIT READ: its base units and how many of them (a prefix a power of ten, scienceWeb `prefixes`; cm³ = (1/100)³ m³); null if not a unit */
  const PF = V.prefixes || {}, bases = new Set([].concat(...Object.values(U).map(x => String(x).split(/[\/ ]/))).map(x => x.replace(/[²³]$/, '')).filter(Boolean));
  [...bases].forEach(b => { if (PF[b.charAt(0)] && bases.has(b.slice(1))) bases.delete(b); });   /* mm, dm, kg: a prefix on a unit */
  const CV = V.conventions || {}, word = t => { const w = t.toLowerCase().replace(/s$/, ''); return CV[w] ? [CV[w][1] + '1', CV[w][0]] : null; };
  const part = t => { if (word(t)) return word(t); const e = /³$/.test(t) ? 3 : /²$/.test(t) ? 2 : 1, b = t.replace(/[²³]$/, ''); if (bases.has(b)) return [b + e, 1]; const p = b.charAt(0), r = b.slice(1);
    return PF[p] && bases.has(r) ? [r + e, PF[p] ** e] : null; };
  const unit = t => { if (!t) return null; const sides = String(t).split('/'); let base = [], f = 1;
    for (let i = 0; i < sides.length; i++) for (const w of sides[i].split(' ').filter(Boolean)) { const r = part(w); if (!r) return null; base.push((i ? '/' : '') + r[0]); f = i ? f / r[1] : f * r[1]; }
    return { base: base.join(','), f }; };
  /* a number written with a unit, in the units of quantity n: scaled, or null where the units are of another kind */
  const conv = (v, t, n, un) => { un = un || U[n]; if (t && (un === t || String(un).startsWith(t + ' '))) return v; const a = unit(t), b = unit(un); if (!a) return v; if (!b || a.base !== b.base) return null; return v * a.f / b.f; };
  const rel = all.filter(x => x.p), hasMean = all.some(x => x.rule === 'repeats');
  const names = [...new Set(rel.flatMap(x => Object.keys(x.p)).concat(...all.filter(x => x.f || x.mass).map(x => [x.q].concat(x.vars || []))))].sort((a, b) => b.length - a.length);
  const perms = (xs, n) => (n === 0 ? [[]] : xs.flatMap((v, i) => perms(xs.slice(0, i).concat(xs.slice(i + 1)), n - 1).map(r => [v].concat(r))));
  (hand || []).filter(t => /^sc-/.test(t.id)).forEach(t => {
    let qs; try { qs = QG.fixed(Object.assign({}, t, { _node: '' }), { nodes: [] }); } catch (e) { return; }
    const by = new Set();
    const ok = qs.length && qs.every(q => { const tx = String(q.text), ph0 = (/(?:Calculate|Estimate) (?:the |its |their |(?=how far))(.*?)(?:\.\s|\.?$)/i.exec(tx) || [])[1]; if (!ph0) return false;
      /* "the speed of the wave" names the wave speed */
      /* "how far" asks a distance; a kind's name (amount: the number of moles) asks what it is */
      const ph = ph0.replace(/^how far\b/i, 'distance').replace(/^(\w+) of the (\w+)\b/, (m, a, b) => (names.includes(b + ' ' + a) ? b + ' ' + a : m));
      /* the quantity asked: the longest the web names inside what is asked to calculate ("the resultant force", "the mean rate of reaction") */
      const KD = V.kinds || {}, askedName0 = /\bmean time\b/i.test(ph) ? 'mean time' : (names.concat(Object.keys(KD)).map(n => [n, ph.toLowerCase().search(new RegExp('\\b' + n + '\\b'))]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1] || b[0].length - a[0].length).map(([n]) => n)[0] || '');   /* the earliest named, the longest there */
      const askedName = !names.includes(askedName0) && KD[askedName0] && names.includes(KD[askedName0]) ? KD[askedName0] : askedName0;
      if (!askedName) return false;
      const nums = QG.numbersIn(tx), toks = [...tx.matchAll(/(\d+(?:\.\d+)?)\s*([^\s.,;:()]*)/g)].map(m => [+m[1], m[2]]);
      const ks = String(q.key).split('|')[0].trim(), km = /(-?\d+(?:\.\d+)?)\s*(.*)$/.exec(ks), k0 = km ? +km[1] : NaN; if (!isFinite(k0)) return false;
      if (askedName === 'mean time') { if (!hasMean || !nums.length) return false; const v = nums.reduce((a, b) => a + b, 0) / nums.length; if (Math.abs(v - k0) > 1e-9) return false; by.add('mean-of-repeats'); return true; }
      const pct = /\bpercentage\b/i.test(ph) || U[askedName.toLowerCase()] === '%', kraw = pct ? k0 / 100 : k0;
      const says = n => new RegExp('\\b' + n + '\\b', 'i').test(tx) || (U[n] && tx.indexOf(' ' + U[n]) !== -1) || (U[n] && U[n].length > 1 && tx.indexOf(U[n]) !== -1) || (unit(U[n]) && toks.some(([, t]) => unit(t) && unit(t).base === unit(U[n]).base)) || (U[n] === '' && toks.some(([, t]) => !unit(t)));
      /* AN IDEA WORKED BY ITS OWN RULE (a change, a halving, an echo, a balance, a sum): the asked quantity is one of its own, and its working
         holds with the key in that place and the question's numbers in the others (any arrangement); a condition (an echo) the question says */
      const asked0 = askedName.toLowerCase();
      if (all.some(x => x.mass && x.q === asked0)) { const fm = /formula[^.]*? is ((?:[A-Z][a-z]?\d*)+)\b/.exec(tx), x = all.find(y => y.mass); if (fm && Math.abs(x.mass(fm[1]) - k0) < 1e-9) { by.add(x.id); return true; } }
      const fits = (n) => n === asked0 || n.startsWith(asked0 + ' on ');   /* "distance" asks a distance on one side or the other */
      const own = all.filter(x => x.f && x.vars.concat([x.q]).some(fits) && (!x.say || x.say.test(tx))).find(x => { const pl = x.vars.concat([x.q]);
        return any(pl.map((n, i) => i).filter(i => fits(pl[i])), at => any(perms(nums, pl.length - 1), vs => { const v = vs.slice(); v.splice(at, 0, k0); const good = Math.abs(x.f(v.slice(0, -1)) - v[v.length - 1]) < 1e-9 * Math.max(1, Math.abs(v[v.length - 1])); if (good) rec(Object.fromEntries(pl.map((n, i) => [n, v[i]])), x); return good; })); });
      if (own) { const ou = n => (own.units || {})[n] || (own.unit ? own.unit(n) : '') || U[n] || '';   /* a number written with a unit is only that unit's quantity */
        buf = buf.filter(([v, x]) => x === own && Object.entries(v).every(([n, val]) => { const ts = toks.filter(([a]) => a === val).map(([, t]) => t); return !ts.length || !ou(n) || ts.some(t => t === ou(n) || !unit(t) || (unit(ou(n)) && unit(t).base === unit(ou(n)).base)); })); flush(); by.add(own.id); return true; } buf = [];
      const asked = askedName.toLowerCase(), hit = rel.find(x => { const ns = Object.keys(x.p); if (!ns.includes(asked) || (x.rule === 'rest' && !/\brest\b/i.test(tx))) return false;   /* a condition (from rest) the question must say */ const others = ns.filter(n => n !== asked && !(n in (V.constants || {})));
        const per = /\bper (second|minute|hour)\b/i.exec(ph), inU = /\bin ([^()]+?)\s*(?:\(|$)/.exec(ph), CS = V.constants || {}, uq = n => ((x.units || {})[n] || (n in U ? U[n] : n === x.q && x.op ? U[x.a] + '/' + [].concat(x.b).map(y => U[y]).join(' ') : '')), k = pct ? kraw : conv(kraw, km[2] || (inU && unit(inU[1].replace(/ per /g, '/')) ? inU[1].replace(/ per /g, '/') : per ? '/' + per[1] : ''), asked, uq(asked)), dp = /to (\d+) decimal place/i.exec(tx); if (k == null || !others.every(says) || toks.length < others.length) return false;
        return any(perms(toks, others.length), vs => { const vals = Object.assign(Object.fromEntries(others.map((n, i) => [n, conv(vs[i][0], vs[i][1], n, uq(n))])), Object.fromEntries(ns.filter(n => n !== asked && n in CS).map(n => [n, CS[n]]))); if (Object.values(vals).some(v => v == null)) return false; const r = solveNum(x, asked, vals), good = isFinite(r) && (dp ? Math.abs(+r.toFixed(+dp[1]) - k) < 1e-9 * Math.max(1, Math.abs(k)) : Math.abs(r - k) < 1e-9 * Math.max(1, Math.abs(k))); if (good) rec(Object.assign({ [asked]: pct ? k0 : k }, vals), x); return good; }); });
      if (!hit) { buf = []; return false; } buf = buf.filter(([, x]) => x === hit); flush(); by.add(hit.id); return true; });
    if (ok) out[t.id] = 'derived: ' + [...by].map(id => STEM + id).join(' ');
  });
  return out;
}
const cached = require('./maths-derive.js').memoOf(web);
module.exports = { premiseOf, ideas, web: cached, build: web, retired, ranges, inR, solve, STEM };
