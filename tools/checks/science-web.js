/* @family. — tools/checks/science-web.js THE SCIENCE WEB IS DERIVED (owner, 22 Dec: science rests on what happens can be seen or measured;
   real-world facts are recorded observations, as few as possible). Over tools/lib/science-derive.js: settings.json scienceWeb holds only
   quantities with units, definitions and observations (never a question, answer or mark); every idea comes from the premise; every
   question's answer is its relation worked out again from its numbers (a per b: a ÷ b; a times b: a × b; undone for an input), its marks
   its steps; through the site's one marker (tools/checks/key-self.js marker) its key scores and its wrong answer does not; and the hand
   templates sc-mean and sc-rate-* are covered and retired. Relations of more than three (kinetic energy, power from current) are worked out by composing (`named` only names them); each observation carries its practical. Planted: a question typed into scienceWeb; the marker taking any answer. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const ALLOWED = ['about', 'quantities', 'definitions', 'observations', 'kinds', 'named', 'prefixes', 'conventions', 'halvings', 'constants', 'reflections', 'balances', 'atomicMasses'];
function faults(read, plant) {
  const R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'science-derive.js')), D = R('./science-derive.js'), out = [];
  const S = JSON.parse(read('data/settings/settings.json')); if (!S.scienceWeb) return ['settings.json has no scienceWeb'];
  if (plant === 'typed') S.scienceWeb.value.questions = [{ text: 'hand' }];
  Object.keys(S.scienceWeb.value).forEach(k => { if (!ALLOWED.includes(k)) out.push('settings.json scienceWeb.' + k + ' is typed: only ' + ALLOWED.join(', ') + ' may be written'); });
  const ideas = D.ideas(S); if (ideas.filter(x => x.rule === 'premise').length !== 1) out.push('science has not exactly one premise');
  const at = new Map(ideas.map(x => [x.id, x])), traces = (x, n) => !!x && n < 50 && (x.rule === 'premise' || traces(at.get(x.from), n + 1));
  ideas.forEach(x => { if (!traces(x, 0)) out.push(x.id + ': does not come from the premise'); });
  if (out.length) return out;
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (e) { return ['the marker does not load: ' + e.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const W = D.build(S), byId = new Map(ideas.map(x => [x.id, x]));
  const U = S.scienceWeb.value.quantities;
  W.questions.forEach(q => { const x = byId.get(q.derived.idea), k = parseFloat(String(q.key).split('|')[0]);
    if (x.p) { const pc = x.op === 'per' && U[x.q] === '%', vals = Object.fromEntries(q.derived.order.map((n, i) => [n, q.derived.nums[i] / (pc && n === x.q ? 100 : 1)]));
      const prod = Object.entries(x.p).reduce((v, [n, e]) => v * vals[n] ** e, 1); if (Math.abs(prod - x.k[0] / x.k[1]) > 1e-9) out.push(q.id + ': its numbers do not keep its relation');
      const ask = q.derived.order[q.derived.unknown], want = q.derived.nums[q.derived.unknown]; if (k !== want) out.push(q.id + ': its key ' + k + ' is not the worked-out ' + want);
      if (+q.marks !== x.steps + (ask === x.q ? 0 : 1) + (Math.abs(x.p[ask]) === 2 ? 1 : 0)) out.push(q.id + ': ' + q.marks + ' marks, not its steps'); }
    else if (x.f) { const n = q.derived.nums, last = n[n.length - 1]; if (Math.abs(x.f(n.slice(0, -1)) - last) > 1e-9) out.push(q.id + ': its numbers do not keep its working');
      if (k !== n[q.derived.unknown]) out.push(q.id + ': its key is not the worked-out ' + n[q.derived.unknown]); if (+q.marks !== x.steps + (q.derived.unknown === n.length - 1 ? 0 : 1)) out.push(q.id + ': marks not its steps'); }
    else if (x.mass) { if (k !== x.mass(q.derived.formula)) out.push(q.id + ': its key is not the formula\'s mass'); if (+q.marks !== x.steps) out.push(q.id + ': marks not its steps'); }
    else { if (k !== (q.derived.nums.reduce((s, v) => s + v, 0) / q.derived.nums.length)) out.push(q.id + ': its key is not the mean'); if (+q.marks !== x.steps) out.push(q.id + ': marks not its steps'); }
    const X = { marks: +q.marks, answer: '<b>' + String(q.key).split('|')[0].trim() + '</b>', accept: q.key };
    if (mark(X, q.typed[0]) !== true) out.push(q.id + ': its own answer does not score'); if (mark(X, q.wrong) !== false) out.push(q.id + ': the wrong answer "' + q.wrong + '" is not marked wrong'); });
  /* every named relation is worked out (one way, every path agreeing), never written; every observation has its practical */
  (S.scienceWeb.value.named || []).forEach(([nm, h, ...f]) => { if (!ideas.some(x => x.rule === 'composed' && x.q === nm && f.every(n => n in x.p) && Object.keys(x.p).length === f.length + 1)) out.push(nm + ' from ' + f.join(', ') + ': not worked out from the definitions and observations'); });
  W.nodes.filter(n => n.rule === 'observation').forEach(n => { if (!n.practical || !n.practical.length) out.push(n.id + ': no practical'); });
  /* relative atomic masses: read from a recorded source (address, sha256, date), and only the elements a topic's formula uses */
  const AM = S.scienceWeb.value.atomicMasses || {}, src = AM.source || {};
  if (AM.values && !(src.url && String(src.sha256 || '').length === 64 && !/[^0-9a-f]/.test(src.sha256) && src.read)) out.push('atomicMasses: not read from a recorded source (url, sha256, date)');
  const forms = S.qgen.value.templates.filter(t => /^sc-/.test(t.id) && /formula/i.test(t.text)).map(t => String(t.text));
  Object.keys(AM.values || {}).forEach(e => { if (!forms.some(t => new RegExp('\\b' + e + ' = \\d').test(t))) out.push('atomicMasses.' + e + ': no topic\'s formula uses it'); });
  const ret = D.retired(S.qgen.value.templates, S); ['sc-mean', 'sc-rate-mass', 'sc-rate-gas', 'sc-ke', 'sc-gpe', 'sc-efficiency', 'sc-shc-energy', 'sc-piv', 'sc-power-i2r', 'sc-liquid-pressure', 'sc-moles', 'sc-conc', 'sc-magnification', 'sc-hooke-force', 'sc-moment', 'sc-accel', 'sc-half-life', 'sc-photo-rate', 'sc-heart-rate', 'sc-percent-yield', 'sc-atom-economy', 'sc-stopping', 'sc-echo', 'sc-conservation', 'sc-mr', 'sc-gas-volume', 'sc-bmi', 'sc-cardiac-output', 'sc-mass-moles', 'sc-reacting-mass', 'sc-osmosis', 'sc-quadrat', 'sc-biomass-eff', 'sc-titration', 'sc-wave-speed', 'sc-actual-size', 'sc-moment-balance', 'sc-gas-moles'].forEach(t => { if (!ret[t]) out.push(t + ': not covered by the science web'); });
  return out;
}
module.exports = { fail: 'the science web is not wholly derived', pass: 'the science web: one premise, every relation worked out, every key right and wrong answer wrong, its hand templates retired',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'a question typed into scienceWeb', p: 'typed' }, { what: 'the marker taking any answer', p: 'any' }] };
