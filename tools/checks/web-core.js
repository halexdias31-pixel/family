/* @family. — tools/checks/web-core.js THE LEARNING WEB CAN ALWAYS GET DEEPER WITHOUT BREAKING (owner, 26 Dec), and it is ONE TREE.
   THE CORE API (tools/lib/web-core.js; small and stable, the subjects build on it):
     data/web/*.json        each { about, steps: [ { claim, on, rule, was? } ] }; one file per subject or part, any name.
       claim  what the step SAYS (its identity is the hash of its words, whitespace folded: key(claim)).
       on     the CLAIM, word for word, of the ONE step it rests on; null only for the one root (data/web/root.json).
       rule   its method (how it is reached from `on`); `given` for a premise taken as given for now.
       was    optional: older claims it still answers to, so a rename or a merge breaks nothing that names the old words.
     WC.load(read, files) -> steps;  WC.build(steps) -> { records, faults, root, parentOf, children };  WC.above(B, key);  WC.level(B, key).
   Rules (b): every step has exactly one parent route, there is one root, no cycles, no orphans, no claim said twice, no field but the four.
   Rule (a), proved here by simulation, on the real web and on a fixture: (0) a DEEPER ROOT beneath the one root changes only that root's record (every other step byte-identical, one root still); for every premise, (1) DEEPEN it (a new given step beneath it, the
   premise now derived from it), (2) RENAME it (new words, the old in `was`), (3) MERGE a sibling premise into it (the sibling's claim in its
   `was`); rebuild; every step above is byte-identical and the web has no fault. A step's record holds only its own fields, so what follows from
   a step depends on what it says, never on how it was reached. Levels (25 Dec: the number of derivation steps) are worked out, never stored.
   Planted: a step naming its parent by the parent's rule (its justification); a second root; a step with two parents; a build whose
   record carries its parent's justification (the simulation must see the steps above change). because: owner (26 Dec) */
'use strict';
const WC = require('../lib/web-core.js');
const FIXTURE = [{ claim: 'R', on: null, rule: 'given' }, { claim: 'A', on: 'R', rule: 'given' }, { claim: 'A2', on: 'R', rule: 'given' },
  { claim: 'B', on: 'A', rule: 'from A by one' }, { claim: 'C', on: 'B', rule: 'from B by one' }, { claim: 'D', on: 'A2', rule: 'from A2' }];
const clone = s => s.map(x => Object.assign({}, x));
/* THE SIMULATION over one web: the faults if any change beneath a premise moves a byte above it */
function simulate(steps, recordOf) {
  const out = [], B0 = WC.build(steps, recordOf);
  const same = (B1, k, what) => { if (B1.faults.length) out.push(what + ': the changed web has faults: ' + B1.faults[0]);
    WC.above(B0, k).forEach(a => { if (JSON.stringify(B0.records.get(a)) !== JSON.stringify(B1.records.get(a))) out.push(what + ': ' + JSON.stringify(B0.records.get(a).claim) + ' above it changed'); }); };
  /* (0) A DEEPER ROOT: a new root beneath the current one; only the old root's own record may change, and only its file */
  { const r = steps.find(s => s.on == null);
    if (r) { const S = clone(steps), q = S.find(s => s.claim === r.claim), deeper = 'beneath ' + WC.norm(r.claim);
      S.push({ claim: deeper, on: null, rule: 'given', file: r.file }); q.on = deeper; q.rule = 'from the step beneath it';
      const B1 = WC.build(S, recordOf), rk = WC.key(r.claim);
      if (B1.faults.length) out.push('a deeper root: the changed web has faults: ' + B1.faults[0]);
      B0.records.forEach((rec, k) => { if (k !== rk && JSON.stringify(rec) !== JSON.stringify(B1.records.get(k))) out.push('a deeper root: ' + JSON.stringify(rec.claim) + ' changed'); });
      if (B1.root !== WC.key(deeper)) out.push('a deeper root did not become the one root'); } }
  steps.filter(s => s.on != null && s.rule === 'given').forEach(p => { const k = WC.key(p.claim), name = JSON.stringify(WC.norm(p.claim).slice(0, 50));
    { const S = clone(steps), q = S.find(s => s.claim === p.claim), deeper = 'beneath ' + WC.norm(p.claim);
      S.push({ claim: deeper, on: q.on, rule: 'given' }); q.on = deeper; q.rule = 'from the step beneath it'; same(WC.build(S, recordOf), k, 'deepening ' + name); }
    { const S = clone(steps), q = S.find(s => s.claim === p.claim); q.was = (q.was || []).concat(q.claim); q.claim = 'renamed ' + q.claim; same(WC.build(S, recordOf), k, 'renaming ' + name); }
    const sib = steps.find(s => s !== p && s.rule === 'given' && s.on === p.on);
    if (sib) { const S = clone(steps).filter(s => s.claim !== sib.claim), q = S.find(s => s.claim === p.claim); q.was = (q.was || []).concat(sib.claim, sib.was || []);
      const B1 = WC.build(S, recordOf); same(B1, k, 'merging into ' + name); WC.above(B0, WC.key(sib.claim)).forEach(a => { if (JSON.stringify(B0.records.get(a)) !== JSON.stringify(B1.records.get(a))) out.push('merging into ' + name + ': ' + B0.records.get(a).claim + ' above the merged one changed'); }); } });
  return out;
}
function faults(read, tracked, plant) {
  let steps = WC.load(read, tracked), fix = clone(FIXTURE), recordOf;
  const p = plant && plant.p, root = steps.find(s => s.on == null), first = steps.find(s => s.on != null && s.rule === 'given');
  if (p === 'justification') steps.push({ claim: 'a step that names how its parent was reached', on: first.rule, rule: 'from it' });
  if (p === 'root2') steps.push({ claim: 'a second source of truth', on: null, rule: 'given' });
  if (p === 'two') steps.push({ claim: 'a step on two parents', on: [root.claim, first.claim], rule: 'from both' });
  if (p === 'leak') recordOf = (s, all) => { const par = all.find(x => x.claim === s.on); return Object.assign(WC.record(s), { via: par ? par.rule : null }); };
  if (p === 'depth') recordOf = (s, all) => { let n = 0, x = s; while (x && x.on != null) { x = all.find(y => y.claim === x.on); n++; } return Object.assign(WC.record(s), { level: n }); };
  const B = WC.build(steps, recordOf);
  faults.count = { steps: steps.length, given: steps.filter(s => s.rule === 'given').length };
  return B.faults.concat(simulate(fix, recordOf).map(x => 'fixture: ' + x), B.faults.length ? [] : simulate(steps, recordOf));
}
module.exports = { fail: 'the learning web is not one tree that can get deeper without breaking (a second root, two parents, an orphan, a cycle, or a step above a deepened premise changed)',
  pass: 'the learning web is one tree under one root, each step on one parent named by its claim; deepening, renaming or merging a premise leaves every step above byte-identical',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'a step naming its parent by its justification', p: 'justification' }, { what: 'a second root', p: 'root2' },
    { what: 'a step with two parents', p: 'two' }, { what: 'a record carrying its parent\'s justification', p: 'leak' },
    { what: 'a record storing its level (a deeper root would shift every step)', p: 'depth' }] };
if (require.main === module) {
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files -co --exclude-standard data/web', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const o = faults(read, tracked), missed = module.exports.breaks.filter(b => !faults(read, tracked, b).length);
  o.slice(0, 20).forEach(x => console.error('web-core: ' + x)); missed.forEach(b => console.error('web-core: plant not caught: ' + b.what));
  console.log('web-core: ' + (o.length || missed.length ? 'FAIL (' + o.length + ')' : module.exports.pass + ' (' + faults.count.steps + ' steps, ' + faults.count.given + ' given)'));
  process.exit(o.length || missed.length ? 1 : 0);
}
