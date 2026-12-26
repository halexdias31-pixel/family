/* @family. — tools/checks/maths-one-route.js EVERY MATHS STEP HAS ONE ROUTE, DOWN TO "ONE MORE" (owner, 26 Dec: the web deepens without
   breaking; one root, one route per step, the fewest premises: maths from the single premise "one more"). Over tools/lib/maths-derive.js, as
   the build reads it:
   - the one premise says "one more" in its statement (settings.json webDefinitions maths `premise`) and is the only step made by no rule;
   - each other step has exactly one route: one `from`, a single earlier step (never a list), so walking `from` reaches the premise with no
     loop; what else it uses (an operation it carries, `over`) is itself a step that reaches the premise;
   - no two steps make one claim: the same rule over the same parent and the same operation, giving the same answers, is one step said twice
     (two routes to a claim; when two orders seem possible the step names the one that derives from the other).
   Planted: a step with two routes (a second parent; one claim made twice); a step that does not reach "one more". because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(read, plant) {
  const out = [], D = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'maths-derive.js'))('./maths-derive.js');
  const S = JSON.parse(read('data/settings/settings.json')), P = (((S.webDefinitions || {}).value || {}).subjects || {}).maths;
  if (!P || !P.premise || !/\bone more\b/i.test(P.premise.statement || '')) out.push('the maths premise does not say "one more"');
  const ideas = D.ideas(S);
  if (plant === 'two') { const x = ideas.find(y => y.id === 'next.repeat.repeat'); x.from = [x.from, 'next.undo']; }
  if (plant === 'twice') { const x = ideas.find(y => y.id === 'next.repeat.undo'); ideas.push(Object.assign({}, x, { id: x.id + '-again' })); }
  if (plant === 'cut') { const x = ideas.find(y => y.id === 'next.repeat.compare'); x.from = 'counting.by.hand'; }
  const by = new Map(ideas.map(x => [x.id, x])), at = new Map(ideas.map((x, i) => [x.id, i]));
  const roots = ideas.filter(x => x.rule === 'premise');
  if (roots.length !== 1) out.push(roots.length + ' steps made by no rule: maths has one root');
  const reaches = id => { const seen = new Set(); let p = by.get(id);
    while (p && p.rule !== 'premise') { if (seen.has(p.id) || typeof p.from !== 'string') return false; seen.add(p.id); p = by.get(p.from); }
    return !!p; };
  const sample = x => { const r = []; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) { let v; try { v = x.run((x.arity === 2 ? [a, b] : Array(x.arity || 1).fill(a)).map(n => D.Q(n))); } catch (e) { v = 'err'; } r.push(v && v !== 'err' ? D.show(v) : String(v)); } return r.join(','); };
  const claims = new Map();
  ideas.forEach(x => {
    if (x.rule === 'premise') return;
    if (typeof x.from !== 'string') { out.push(x.id + ': ' + [].concat(x.from).length + ' routes (' + [].concat(x.from).join(', ') + '); a step rests on one parent'); return; }
    if (!(at.has(x.from) && at.get(x.from) < at.get(x.id))) out.push(x.id + ': its parent ' + x.from + ' is no earlier step');
    if (!reaches(x.id)) out.push(x.id + ': does not reach "one more"');
    if (x.over && x.over.id && !reaches(x.over.id)) out.push(x.id + ': the operation it carries (' + x.over.id + ') does not reach "one more"');
    const k = JSON.stringify(Object.keys(x).filter(f => f !== 'id' && f !== 'gen' && f !== 'name' && x[f] != null && typeof x[f] !== 'function' && f !== 'over' && f !== 'made').sort().map(f => [f, x[f]])) + '|' + (x.over ? x.over.id : '') + '|' + sample(x);
    if (claims.has(k)) out.push(x.id + ': makes the same claim as ' + claims.get(k) + ' (two routes to one step)'); else claims.set(k, x.id);
  });
  faults.count = { steps: ideas.length };
  return out;
}
module.exports = {
  fail: 'a maths step has two routes, or does not reach the one premise "one more"',
  pass: 'every maths step rests on one parent, down to the one premise "one more"; no claim is made twice',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a step with two parents', p: 'two' }, { what: 'one claim made twice', p: 'twice' }, { what: 'a step that does not reach "one more"', p: 'cut' }],
};
if (require.main === module) { const fs = require('fs'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), o = faults(read);
  o.slice(0, 20).forEach(x => console.error('maths-one-route: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length);
  console.log('maths-one-route: ' + (o.length || !caught ? 'FAIL (' + o.length + (caught ? '' : ', a plant not caught') + ')' : module.exports.pass + ' (' + faults.count.steps + ' steps)')); process.exit(o.length || !caught ? 1 : 0); }
