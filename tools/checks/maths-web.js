/* @family. — tools/checks/maths-web.js THE MATHS WEB IS DERIVED, NOTHING TYPED (owner, 22 Dec: one premise only; no duplicated source of
   truth, nothing arbitrary or hand-written). Over tools/lib/maths-derive.js, as the build reads it:
   - the one premise is settings.json webDefinitions maths `premise`; settings.json mathsWeb holds only vocabulary and reach (`generations`,
     `names`, `verbs`, `signs`), each name, verb and sign for a path the rules derived — never an idea, a question, an answer or a mark typed;
   - every idea traces back to the premise through `from`, each idea after the one it came from, each by one of the rules;
   - each idea's fast exact path agrees with its own definition (repeat: iterate; undo: search) on the small numbers;
   - every question: its key is the evaluator's answer for its numbers worked out again; its marks are its steps (the idea's derivation steps,
     plus one when an input is unknown); one question per kind (unknown x how shown) per idea; through the site's one marker
     (tools/checks/key-self.js marker) its key scores, its wrong answer does not, and a fraction scores in an equal form (6/8 for 3/4).
   because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const ALLOWED = ['generations', 'names', 'verbs', 'signs'];
function faults(read, plant) {
  const out = [], R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'maths-derive.js'));
  const D = R('./maths-derive.js');
  const S = JSON.parse(read('data/settings/settings.json'));
  if (!S.mathsWeb) return ['settings.json has no mathsWeb'];
  if (plant === 'typed') S.mathsWeb.value.questions = [{ id: 'hand', text: '2 + 2 = ?', key: '4' }];
  const P = D.premiseOf(S);
  if (!P || !P.statement) out.push('the maths premise (webDefinitions maths premise, said by data/web) is missing');
  Object.keys(S.mathsWeb.value).forEach(k => { if (!ALLOWED.includes(k)) out.push('settings.json mathsWeb.' + k + ' is typed: only ' + ALLOWED.join(', ') + ' may be written; ideas, questions, answers and marks are derived'); });
  const ideas = D.ideas(S), byId = new Map(ideas.map(x => [x.id, x]));
  if (plant === 'fast') { const m = ideas.find(x => x.id === 'next.repeat'); const f = m.fast; m.fast = a => { const r = f(a); return r && D.Q(r[0] + 1, r[1]); }; }
  if (plant === 'orphan') ideas.push({ id: 'hand.typed', rule: 'repeat', from: 'nowhere', arity: 1, run: () => null, fast: () => null });
  ['names', 'verbs', 'signs'].forEach(k => Object.keys(S.mathsWeb.value[k] || {}).forEach(id => { if (!byId.has(id)) out.push('mathsWeb.' + k + ' names ' + id + ', which no rule derives'); }));
  const premises = ideas.filter(x => x.rule === 'premise');
  if (premises.length !== 1) out.push(premises.length + ' premises: maths has exactly one');
  const at = new Map(ideas.map((x, i) => [x.id, i]));
  ideas.forEach((x, i) => {
    if (!['premise', 'repeat', 'undo', 'extend', 'compare', 'carry', 'least', 'compose', 'write', 'place', 'pair', 'shape', 'tri', 'slant', 'solve', 'sequence', 'nth', 'expand', 'round', 'collect', 'hcf', 'factorise', 'ratio', 'law', 'graph', 'simul', 'quad', 'inequality', 'chance', 'stat', 'circle', 'unit', 'angle', 'trig', 'iterate', 'fn', 'chance2', 'scale', 'transform', 'vector', 'locus'].includes(x.rule)) out.push(x.id + ': made by no rule');
    if (x.rule !== 'premise' && !(at.has(x.from) && at.get(x.from) < i)) out.push(x.id + ': does not come from an earlier idea (' + x.from + ')');
    let p = x, n = 0; while (p && p.from && n++ < 100) p = byId.get(p.from) || ideas.find(y => y.id === p.from);
    if (!p || p.rule !== 'premise') out.push(x.id + ': does not trace back to the premise');
    /* the fast path is the definition */
    for (let a = 0; a < 10; a++) for (let b = 0; b < (x.arity === 2 ? 10 : 1); b++) {
      const t = (x.arity === 2 ? [a, b] : [a]).map(v => D.Q(v)), r = x.run(t);
      if (r && x.rule !== 'extend' && !D.same(r, x.fast(t))) { out.push(x.id + ': its fast path says ' + (x.fast(t) ? D.show(x.fast(t)) : 'nothing') + ' for ' + t.map(D.show) + ', its definition ' + D.show(r)); a = 10; break; }
    }
  });
  if (out.length) return out;
  const W = D.ukSeen(D.build(S)), Q = new Map(W.questions.map(q => [q.id, q]));
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  /* A KEY TO THE PLACES ASKED (tools/lib/maths-derive.js placesSaid): "to N decimal places" keyed with exactly N */
  { const Q0 = W.questions.filter(q => /to \d+ decimal places?/.test(q.text));
    if (plant === 'places' && Q0[0]) Q0[0].key = String(Q0[0].key).split('|')[0].trim() + '0';
    Q0.forEach(q => { const n = +/to (\d+) decimal places?/.exec(q.text)[1], k = String(q.key).split('|')[0].trim(), m = /^-?\d+(?:\.(\d+))?$/.exec(k);
      if (m && (m[1] || '').length !== n) out.push(q.id + ': asks for ' + n + ' decimal places, keyed ' + k); }); }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const nodeSteps = new Map(W.nodes.map(n => [n.id, n.steps]));
  W.nodes.forEach(n => { const kinds = new Set();
    (W.templates[n.id] || []).forEach(id => { const q = Q.get(id); if (!q) { out.push(n.id + ': template ' + id + ' is not made'); return; }
      const d = q.derived, x = byId.get(d.idea), k = d.unknown + '|' + d.shown;
      if (kinds.has(k)) out.push(id + ': a second question of one kind'); kinds.add(k);
      const vals = q.derived.nums, ans = vals[d.unknown], flat = Object.values(q.vars).map(v => v[0]), args = x.rule === 'carry' ? [D.Q(flat[0], flat[1]), D.Q(flat[2], flat[3])] : flat.map(v => D.Q(v)), again = x.run(args);
      if (!['transform', 'vector', 'locus'].includes(x.rule) && (!again || D.show(again) !== vals[x.arity])) out.push(id + ': its result ' + vals[x.arity] + ' is not what the idea works out (' + (again && D.show(again)) + ')');
      const pq = s => { const [n, dd] = String(s).split('/').map(Number); return D.Q(n, dd || 1); }, want = x.kind === 'point' && (x.rule !== 'write' || d.unknown === 2) ? D.dec(pq(ans)) : ans;
      if (x.rule === 'transform') { /* worked again from the words and the drawing, by the rule on two numbers, apart from the generator */
        const t = String(q.text), k0 = String(q.key).split('|')[0].trim(), P = q.diagram ? q.diagram.size.pts.map(Number) : [], n = re => (re.exec(t) || []).slice(1).map(Number), m0 = n(/point \((\d+), (\d+)\)/);
        const [ax, ay] = m0.length ? m0 : P.slice(0, 2), turns = /three quarter/.test(t) ? 3 : /half/.test(t) ? 2 : 1, turn = (c, v) => { let dx = v[0] - c[0], dy = v[1] - c[1]; for (let i = 0; i < turns; i++) [dx, dy] = [dy, -dx]; return [c[0] + dx, c[1] + dy]; };
        let ok, m;
        if (d.unknown === 0) { const D = P.slice(6, 8), kv = (/\((-?\d+), (-?\d+)\)/.exec(k0) || []).slice(1).map(Number);
          if (x.what === 'translate') ok = kv[0] === D[0] - ax && kv[1] === D[1] - ay;
          else if (x.what === 'reflect') { const tr = (/^x = (\d+)$/.exec(k0) || [])[1], ty = (/^y = (\d+)$/.exec(k0) || [])[1], f = v => (tr != null ? [2 * tr - v[0], v[1]] : ty != null ? [v[0], 2 * ty - v[1]] : k0 === 'y = x' ? [v[1], v[0]] : null);
            ok = [0, 1, 2].every(i => { const g = f(P.slice(2 * i, 2 * i + 2)); return g && g[0] === P[6 + 2 * i] && g[1] === P[7 + 2 * i]; }); }
          else if (x.what === 'enlarge') { const c = P.slice(12, 14), kk = Math.hypot(P[8] - P[6], P[9] - P[7]) / Math.hypot(P[2] - P[0], P[3] - P[1]); ok = +k0 === kk && D[0] === c[0] + kk * (ax - c[0]) && D[1] === c[1] + kk * (ay - c[1]); }
          else { const g = turn(kv, [ax, ay]); ok = kv.length === 2 && g[0] === D[0] && g[1] === D[1]; } }
        else { let im = null;
          if ((m = n(/vector \((-?\d+), (-?\d+)\)/)).length) im = [ax + m[0], ay + m[1]];
          else if ((m = n(/line x = (\d+)/)).length) im = [2 * m[0] - ax, ay]; else if ((m = n(/line y = (\d+)/)).length) im = [ax, 2 * m[0] - ay]; else if (/line y = x/.test(t)) im = [ay, ax];
          else if ((m = n(/scale factor (\d+) from the centre (?:P )?\((\d+), (\d+)\)/)).length) im = [m[1] + m[0] * (ax - m[1]), m[2] + m[0] * (ay - m[2])];
          else if ((m = n(/centre (?:P )?\((\d+), (\d+)\)/)).length) im = turn(m, [ax, ay]);
          ok = im && k0 === '(' + im[0] + ', ' + im[1] + ')'; }
        if (!ok) out.push(id + ': its key ' + q.key + ' is not worked again from its words and drawing'); }
      else if (x.rule === 'locus') { /* halfway between the drawn A and B, across the segment */
        const P = q.diagram.size.pts.map(Number), want = P[1] === P[3] ? 'x = ' + (P[0] + P[2]) / 2 : 'y = ' + (P[1] + P[3]) / 2;
        if (String(q.key).split('|')[0].trim() !== want) out.push(id + ': its key ' + q.key + ' is not ' + want); }
      else if (x.rule === 'vector') { /* the columns in the words added or multiplied again, number by number */
        const t = String(q.text), C = [...t.matchAll(/⟮(-?\d+), (-?\d+)⟯/g)].map(m => [+m[1], +m[2]]), k0 = String(q.key).split('|')[0].trim(), km = /(-?\d+)a/.exec(t);
        const want = x.what === 'multiple' ? [+km[1] * C[0][0], +km[1] * C[0][1]] : /a \+ b =/.test(t) ? [C[1][0] - C[0][0], C[1][1] - C[0][1]] : [C[0][0] + C[1][0], C[0][1] + C[1][1]];
        if (k0 !== '⟮' + want[0] + ', ' + want[1] + '⟯') out.push(id + ': its key ' + q.key + ' is not worked again (' + want + ')'); }
      else if (x.rule === 'nth') { const e = x.seq === 'square' ? D.nthSq(+vals[0]) : x.seq === 'times' ? D.nthGeo(+vals[0], +vals[1]) : D.nthOf(vals[0] ? +vals[0] : 0, +vals[1]); if (String(q.key).split('|')[0].trim() !== e) out.push(id + ': its rule ' + q.key + ' is not ' + e); }
      else if (x.rule === 'circle' && x.what !== 'pi') { /* π times the worked-out number: in terms of π, or to 1 place from the derived π */
        const k0 = String(q.key).split('|')[0].trim(); if (!(k0 === ans + 'π' || Math.abs(+k0 - +ans * Math.PI) < 0.06)) out.push(id + ': ' + k0 + ' is not π × ' + ans); }
      else if (['factorise', 'ratio', 'law', 'graph', 'simul', 'quad', 'inequality', 'chance', 'stat'].includes(x.rule) && x.kind !== 'point') { /* an expression or ratio: the worked-out number stands in it */
        if (!new RegExp('(^|[^\\d])' + ans + '([^\\d]|$)').test(String(q.key).split('|')[0])) out.push(id + ': ' + q.key + ' does not carry the worked-out ' + ans); }
      else if (x.rule === 'collect' || (x.rule === 'expand' && x.double)) { /* an expression: its worked-out number is the coefficient of its x */
        if (!new RegExp('(^|\\+ )' + ans + 'x( |$)').test(String(q.key).split('|')[0].trim())) out.push(id + ': ' + q.key + ' does not carry the worked-out ' + ans + 'x'); }
      else if (x.rule === 'expand') { if (!String(q.key).startsWith(ans + 'x + ' + (+vals[0] * +vals[2]))) out.push(id + ': its expansion ' + q.key + ' is not ' + ans + 'x + ' + (+vals[0] * +vals[2])); }
      else if (x.rule === 'unit' && x.what === 'sform') { /* standard form: A × 10^n is the worked-out number, A at least 1 and less than 10 */
        const m = String(q.key).split('|')[0].trim().match(/^(\d(?:\.\d+)?) × 10\^(\d+)$/); if (!m || +m[1] * Math.pow(10, +m[2]) !== +ans) out.push(id + ': ' + q.key + ' is not the worked-out ' + ans + ' in standard form'); }
      else if (x.rule !== 'compare' && ![want, D.dec(pq(ans))].includes(String(q.key).split('|')[0].trim()) && !(/decimal place/.test(q.text) && +String(q.key).split('|')[0] === +D.dec(pq(ans))))   /* a half may be written with its point (7.5) */ out.push(id + ': its key ' + q.key + ' is not the worked-out ' + want);
      if (+q.marks !== nodeSteps.get(n.id) + (d.unknown === x.arity ? 0 : 1) + (d.simplest && x.rule !== 'least' ? 1 : 0)) out.push(id + ': ' + q.marks + ' marks, not its steps');
      const X = { marks: +q.marks, answer: '<b>' + String(q.key).split('|')[0].trim() + '</b>', accept: q.key };
      if (mark(X, q.typed[0]) !== true) out.push(id + ': its own answer "' + q.typed[0] + '" does not score');
      const f = /^(-?\d+)\/(\d+)$/.exec(ans), eq = f && (2 * f[1]) + '/' + (2 * f[2]), Xs = X;
      if (mark(Xs, q.wrong) !== false) out.push(id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
      if (f && x.kind !== 'point' && mark(Object.assign({ html: q.text || '' }, X), eq) !== true) out.push(id + ': ' + ans + ' in an equal form does not score, even where the simplest form is asked (owner, 25 Dec)');
    }); });
  ['Counting', 'Adding', 'Subtracting', 'Multiplying', 'Dividing', 'Fractions', 'Order', 'The simplest form of fractions', 'Decimals', 'Adding decimals'].forEach(nm => { const n = W.nodes.find(y => y.name === nm); if (!n || !(W.templates[n.id] || []).length) out.push('phase 1 reaches no ' + nm + ' with questions'); });
  /* THE UK VIEW IS MATCHED, NEVER BORROWED: an idea's key stage is the earliest among the UK statements it is matched to (`views`: each
     binds a hand template the idea retires, or names every word of the idea's name); no match, no key stage */
  const UK = JSON.parse(read('data/curriculum/uk/maths.json')), ukNode = new Map(UK.nodes.map(n => [n.id, n])), ret = D.retired(S.qgen.value.templates, S);
  const order = R('./curriculum.js').levelsList(UK);   /* the UK file's levels, earliest first */
  W.nodes.forEach(n => { if (plant === 'borrow' && n.id === W.nodes[0].id) { n.levels = ['KS1']; n.views = []; }
    const vs = (n.views || []).map(v => ukNode.get(v.replace(/^uk:/, ''))).filter(Boolean), want = D.ukStems(n.name);
    vs.forEach(u => { const roots = D.ukRoots(n.name), binds = Object.entries(ret).some(([t, said]) => said.split(' ').includes(n.id) && [].concat(UK.templates[u.id] || []).includes(t)) && roots.length > 0 && roots.every(w => D.ukRoots(u.name, 3).includes(w)), names = want.length && want.every(w => D.ukStems(u.name).includes(w));
      if (!binds && !names) out.push(n.id + ': matched to ' + u.id + ', which neither binds a template it retires while speaking of it, nor names it'); });
    const anc = new Set(); for (let P = W.nodes.find(y => y.id === [].concat(n.from || [])[0]), i = 0; P && i < W.nodes.length; P = W.nodes.find(y => y.id === [].concat(P.from || [])[0]), i++) (P.views || []).forEach(v => anc.add(v));
    const adds = vs.filter(u => !anc.has('uk:' + u.id)), mainVs = adds.length ? adds : vs; /* what it adds (tools/checks/stage-parent.js) */
    const first = mainVs.flatMap(u => u.levels || []).filter(l => order.includes(l)).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
    /* raised to its nearest staged ancestor's, never below a parent (tools/checks/stage-parent.js) */
    const byN = id => W.nodes.find(y => y.id === id), up = (() => { for (let P = byN([].concat(n.from || [])[0]), i = 0; P && i < W.nodes.length; P = byN([].concat(P.from || [])[0]), i++) { const l = (P.levels || [])[0]; if (order.includes(l)) return l; } })();
    const okAt = first !== undefined && up !== undefined && order.indexOf(up) > order.indexOf(first) ? up : first;
    if (okAt !== undefined ? (n.levels || [])[0] !== okAt : (n.levels || []).some(l => order.includes(l))) out.push(n.id + ': shows ' + ((n.levels || [])[0] || 'no key stage') + ', not the earliest of its matched statements raised to its parent\'s (' + (okAt || 'none') + ')'); });
  /* EVERY LEVEL HAS ITS OWN ROW: a set's key stage is its level's, never a fallback (Multiplying powers once showed as KS1) */
  W.nodes.forEach(n => (n.levels || []).forEach(l => { if (!(W.gen.rows || {})[l]) out.push(n.id + ': its level ' + l + ' has no row of its own'); }));
  faults.count = { ideas: ideas.length, questions: W.questions.length };
  return out;
}
module.exports = {
  fail: 'the maths web is not wholly derived', pass: 'the maths web: one premise, every idea, answer and mark worked out from it, every key marked right and every wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a question typed into mathsWeb', p: 'typed' }, { what: 'a fast path that disagrees with its definition', p: 'fast' }, { what: 'an idea from nowhere', p: 'orphan' }, { what: 'the marker taking any answer', p: 'any' }, { what: 'a key stage borrowed with no matched statement', p: 'borrow' }, { what: 'a key not written to the places its question asks', p: 'places' }],
};
