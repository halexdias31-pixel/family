/* @family. — tools/checks/science-web.js THE SCIENCE WEB IS DERIVED (owner, 22 Dec: science rests on what happens can be seen or measured;
   real-world facts are recorded observations, as few as possible). Over tools/lib/science-derive.js: settings.json scienceWeb holds only
   quantities with units, definitions and observations (never a question, answer or mark); every idea comes from the premise; every
   question's answer is its relation worked out again from its numbers (a per b: a ÷ b; a times b: a × b; undone for an input), its marks
   its steps; through the site's one marker (tools/checks/key-self.js marker) its key scores and its wrong answer does not; and the hand
   templates sc-mean and sc-rate-* are covered and retired. Planted: a question typed into scienceWeb; the marker taking any answer. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const ALLOWED = ['about', 'quantities', 'definitions', 'observations'];
function faults(read, plant) {
  const R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'science-derive.js')), D = R('./science-derive.js'), out = [];
  const S = JSON.parse(read('data/settings/settings.json')); if (!S.scienceWeb) return ['settings.json has no scienceWeb'];
  if (plant === 'typed') S.scienceWeb.value.questions = [{ text: 'hand' }];
  Object.keys(S.scienceWeb.value).forEach(k => { if (!ALLOWED.includes(k)) out.push('settings.json scienceWeb.' + k + ' is typed: only ' + ALLOWED.join(', ') + ' may be written'); });
  const ideas = D.ideas(S); if (ideas.filter(x => x.rule === 'premise').length !== 1) out.push('science has not exactly one premise');
  ideas.forEach(x => { if (x.rule !== 'premise' && x.from !== 'measure') out.push(x.id + ': does not come from the premise'); });
  if (out.length) return out;
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (e) { return ['the marker does not load: ' + e.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const W = D.build(S), byId = new Map(ideas.map(x => [x.id, x]));
  W.questions.forEach(q => { const x = byId.get(q.derived.idea), [a, b, r] = q.derived.nums, k = parseFloat(String(q.key).split('|')[0]);
    if (x.op) { const ok = x.op === 'per' ? a === r * b : r === a * b; if (!ok) out.push(q.id + ': its numbers do not keep its relation'); const want = [a, b, r][q.derived.unknown]; if (k !== want) out.push(q.id + ': its key ' + k + ' is not the worked-out ' + want); }
    else if (k !== (q.derived.nums.reduce((s, v) => s + v, 0) / q.derived.nums.length)) out.push(q.id + ': its key is not the mean');
    if (+q.marks !== x.steps + (q.derived.unknown === 2 ? 0 : 1)) out.push(q.id + ': ' + q.marks + ' marks, not its steps');
    const X = { marks: +q.marks, answer: '<b>' + String(q.key).split('|')[0].trim() + '</b>', accept: q.key };
    if (mark(X, q.typed[0]) !== true) out.push(q.id + ': its own answer does not score'); if (mark(X, q.wrong) !== false) out.push(q.id + ': the wrong answer "' + q.wrong + '" is not marked wrong'); });
  const ret = D.retired(S.qgen.value.templates, S); ['sc-mean', 'sc-rate-mass', 'sc-rate-gas'].forEach(t => { if (!ret[t]) out.push(t + ': not covered by the science web'); });
  return out;
}
module.exports = { fail: 'the science web is not wholly derived', pass: 'the science web: one premise, every relation worked out, every key right and wrong answer wrong, its hand templates retired',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'a question typed into scienceWeb', p: 'typed' }, { what: 'the marker taking any answer', p: 'any' }] };
