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
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const settings = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'));
const M = () => require('./maths-derive.js');
const STEM = 'web.sc.';

/* exact numbers from the maths web */
const Q = (n, d) => M().Q(n, d), show = q => M().show(q), dec = q => M().dec(q);
const say = q => (q[1] === 1 ? String(q[0]) : dec(q) || show(q));

function ideas(S) {
  S = S || settings();
  const V = (S.scienceWeb || {}).value; if (!V) return [];
  const P = S.webDefinitions.value.subjects.science.premise;
  const maths = M().ideas(S), div = maths.find(x => x.rule === 'undo' && x.over && x.over.base === 0), mul = maths.find(x => x.rule === 'repeat' && x.base === 0);
  const mean = maths.find(x => x.rule === 'stat' && x.st === 'mean');
  const out = [{ id: 'measure', rule: 'premise', premise: P, name: 'Measuring', steps: 1 }];
  [['definitions', 'definition'], ['observations', 'observation']].forEach(([k, why]) => (V[k] || []).forEach(([q, op, a, b]) => {
    const m = op === 'per' ? div : mul;
    const base = q.replace(/\s+/g, '-'), id = out.some(y => y.id === base) ? base + '-from-' + a.replace(/\s+/g, '-') : base;   /* one quantity from two measures: each its own idea */
    out.push({ id, rule: why, op, q, a, b, from: 'measure', stands: m && m.id, steps: 2 + (m ? m.gen : 0),
      run: (A, B) => (op === 'per' ? (B[0] ? Q(A[0] * B[1], A[1] * B[0]) : null) : Q(A[0] * B[0], A[1] * B[1])) });
  }));
  if (mean) out.push({ id: 'mean-of-repeats', rule: 'repeats', from: 'measure', stands: mean.id, steps: 2 + mean.gen, name: 'The mean of repeated measurements' });
  return out;
}

/* ONE QUESTION OF A KIND: the unknown is q (2), a (0) or b (1); numbers drawn by a hash so the asked answer is whole and none is 1 */
const hash = s => require('./qgen.js').hash(s);
function questionOf(x, unknown, V) {
  /* a quantity's unit: as measured, else made from its relation's (a per b: a's unit/b's unit) */
  const U = V.quantities, u = n => U[n] || (n === x.q ? (U[x.a] || '') + (x.op === 'per' ? '/' : ' ') + (U[x.b] || '') : '');
  if (x.rule === 'repeats') { const h = hash(x.id), t = [10 + h % 20, 10 + (h >>> 5) % 20, 10 + (h >>> 10) % 20]; const s = t[0] + t[1] + t[2]; if (s % 3) t[2] += 3 - (s % 3);
    const m = (t[0] + t[1] + t[2]) / 3; return { text: 'A time was measured three times: ' + t[0] + ' s, ' + t[1] + ' s and ' + t[2] + ' s. Calculate the mean time.', key: m + ' s | ' + m, typed: [String(m)], wrong: String(t[0] + t[1] + t[2]), nums: t }; }
  for (let j = 0; j < 500; j++) {
    const h = hash(x.id + '|' + unknown + '|' + j), p = 2 + h % 9, r = 2 + (h >>> 4) % 9;
    /* a per b: a = q × b; a times b: q = a × b; whole numbers every way */
    const vals = x.op === 'per' ? { q: p, b: r, a: p * r } : { a: p, b: r, q: p * r };
    if (new Set([vals.q, vals.a, vals.b]).size < 3) continue;
    const ask = ['a', 'b', 'q'][unknown], name = x[ask], given = ['a', 'b', 'q'].filter(k => k !== ask);
    const text = given.map((k, i) => (i ? 'the ' : 'The ') + x[k] + ' is ' + vals[k] + ' ' + u(x[k])).join(' and ') + '. Calculate the ' + name + ' in ' + u(name) + '.';
    const ans = vals[ask], wrong = x.op === 'per' ? (ask === 'q' ? Q(vals.b, vals.a) : ask === 'a' ? Q(vals.q, vals.b) : Q(vals.q, vals.a)) : (ask === 'q' ? Q(vals.a + vals.b) : Q(vals.q * vals[given.find(k => k !== 'q')]));
    if (say(wrong) === String(ans)) continue;
    return { text, key: ans + ' ' + u(name) + ' | ' + ans, typed: [String(ans)], wrong: say(wrong), nums: [vals.a, vals.b, vals.q] };
  }
  return null;
}

function web(S) {
  S = S || settings();
  const V = (S.scienceWeb || {}).value || {}, P = S.webDefinitions.value.subjects.science.premise, all = ideas(S);
  const nodes = [], templates = {}, questions = [];
  const nameOf = x => x.name || (x.q.charAt(0).toUpperCase() + x.q.slice(1)) + (all.filter(y => y.q === x.q).length > 1 ? ' from ' + x.a : '');
  all.forEach(x => {
    const def = x.rule === 'premise' ? P.statement : x.rule === 'repeats' ? 'A measurement repeated and its values added, then shared by how many times it was made (the maths web\'s mean).'
      : nameOf(x) + ' is ' + x.a + ' ' + (x.op === 'per' ? 'divided by' : 'times') + ' ' + x.b + (x.rule === 'observation' ? ': a law found by measuring.' : ': its definition.');
    nodes.push({ id: STEM + x.id, name: nameOf(x), parent: x.from ? STEM + x.from : '', rule: x.rule, from: x.from ? [STEM + x.from] : [], def, steps: x.steps, levels: ['Level ' + x.steps] });
    if (x.rule === 'premise') return;
    const ids = [];
    (x.rule === 'repeats' ? [2] : [2, 0, 1]).forEach(k => { const q = questionOf(x, k, V); if (!q) return;
      const id = 'scw-' + x.id + '-' + ['input1', 'input2', 'result'][k], marks = x.steps + (k === 2 ? 0 : 1);
      questions.push({ id, answer_type: 'short', marks, depth: marks, derived: { idea: x.id, unknown: k, nums: q.nums },
        vars: Object.fromEntries(q.nums.map((n, i) => ['n' + (i + 1), [n, n]])), text: q.text, key: q.key, typed: q.typed, wrong: q.wrong });
      ids.push(id); });
    if (ids.length) templates[STEM + x.id] = ids;
  });
  const lv = [...new Set(nodes.map(n => n.levels[0]))];
  return { about: 'THE SCIENCE WEB, DERIVED (tools/lib/science-derive.js): built every time from its premise and its recorded observations.',
    premises: { [P.id]: P.statement }, levels: [], docs: {}, ideas: {}, set: {}, spec: {},
    gen: { set_prefix: 'P-FAM-GEN-WEB-SC-', row_prefix: 'Q-GEN-WEB-SC-', strip: STEM, key: 'node', level: lv,
      rows: Object.fromEntries(lv.map(l => [l, { key_stage: '', band_type: 'level', band_value: l, level: l }])), row: { key_stage: '', band_type: '', band_value: '', level: '' } },
    nodes, templates, questions };
}

/* THE HAND TEMPLATES THE WEB COVERS: every question of a template's fixed set asks "Calculate the <quantity>" of a relation the web has, its
   key that relation worked from two of the question's own numbers (in any arrangement the relation allows), or "the mean" of its numbers. */
function retired(hand, S) {
  S = S || settings(); const all = ideas(S), QG = require('./qgen.js'), out = {};
  const rel = all.filter(x => x.op), hasMean = all.some(x => x.rule === 'repeats');
  (hand || []).filter(t => /^sc-/.test(t.id)).forEach(t => {
    let qs; try { qs = QG.fixed(Object.assign({}, t, { _node: '' }), { nodes: [] }); } catch (e) { return; }
    const by = new Set();
    const ok = qs.length && qs.every(q => { const tx = String(q.text), ph = (/Calculate (?:the|its) ([^.]*?)(?: in [^.]*)?\.?$/i.exec(tx) || [])[1]; if (!ph) return false;
      /* the quantity asked: the longest the web names inside what is asked to calculate ("the resultant force", "the mean rate of reaction") */
      const names = [...new Set(rel.flatMap(x => [x.q, x.a, x.b]))].sort((a, b) => b.length - a.length), askedName = /\bmean time\b/i.test(ph) ? 'mean time' : (names.find(n => new RegExp('\\b' + n + '\\b', 'i').test(ph)) || ''), m = [askedName, askedName];
      if (!askedName) return false;
      const nums = (tx.replace(/\d+(?:\.\d+)?\s*(?:N\/kg|J\/kg)/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number), k = parseFloat(String(q.key).split('|')[0]); if (!isFinite(k)) return false;
      if (askedName === 'mean time') { if (!hasMean || !nums.length) return false; const v = nums.reduce((a, b) => a + b, 0) / nums.length; if (Math.abs(v - k) > 1e-9) return false; by.add('mean-of-repeats'); return true; }
      /* the relation the question is about: the asked quantity is one of its three, and each of the other two is named, or its unit written */
      const V = S.scienceWeb.value, U = V.quantities, says = n => new RegExp('\\b' + n + '\\b', 'i').test(tx) || (U[n] && tx.indexOf(' ' + U[n]) !== -1) || (U[n] && U[n].length > 1 && tx.indexOf(U[n]) !== -1);
      const asked = askedName.toLowerCase(), R = rel.find(x => { const three = [x.q, x.a, x.b]; return three.includes(asked) && three.filter(n => n !== asked).every(says); }); if (!R) return false;
      const isQ = asked === R.q, fits = nums.some((u, i) => nums.some((v, j) => i !== j && (isQ ? Math.abs((R.op === 'per' ? u / v : u * v) - k) < 1e-9
        : asked === R.a ? Math.abs((R.op === 'per' ? u * v : u / v) - k) < 1e-9 : Math.abs((R.op === 'per' ? u / v : u / v) - k) < 1e-9)));
      if (!fits) return false; by.add(R.id); return true; });
    if (ok) out[t.id] = 'derived: ' + [...by].map(id => STEM + id).join(' ');
  });
  return out;
}
let memo = null;
function cached() { const f = path.join(ROOT, 'data/settings/settings.json'), m = fs.statSync(f).mtimeMs; if (!memo || memo.m !== m) memo = { m, w: web() }; return memo.w; }
module.exports = { ideas, web: cached, build: web, retired, STEM };
