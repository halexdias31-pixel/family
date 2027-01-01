/* @family. — tools/checks/maths-start.js THE MATHS (AND SCIENCE AND ENGLISH) ROOT IS SAID ONCE AND CAN GET DEEPER WITHOUT BREAKING (owner, 26 Dec). The derived
   maths web (tools/lib/maths-derive.js, what the Finder shows) says its premise only as the one tree does: the one step outside
   data/web/maths.json that its steps rest on (tools/lib/web-core.js start; "After any amount there is one more."). settings.json
   webDefinitions maths premise keeps only its id and name, never its words. Proved by simulation: a new premise is put beneath the start in
   the tree (one new step, the start's `on` pointed at it); the derived web (every idea's id, Finder path, level, words, question) is
   byte-identical. Planted: the premise's words copied into settings; maths.json resting equally on two steps outside it (no one start); a web whose
   output reads the start's depth in the tree (a deeper root would shift every level). because: owner (26 Dec) */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(read, tracked, plant) {
  const p = plant && plant.p, R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'maths-derive.js'));
  const D = R('./maths-derive.js'), WC = R('./web-core.js'), out = [];
  const S = JSON.parse(read('data/settings/settings.json')), P = S.webDefinitions.value.subjects.maths.premise;
  if (p === 'copy') P.statement = 'There is a first number, and every number has a next one.';
  if ('statement' in P) out.push('settings.json webDefinitions maths premise holds its words: they are said once, by data/web');
  ['science', 'english'].forEach(k => { if ('statement' in (S.webDefinitions.value.subjects[k].premise || {}) || (p === 'sci' && k === 'science') || (p === 'eng' && k === 'english')) out.push('settings.json webDefinitions ' + k + ' premise holds its words: they are said once, by data/web'); });
  const files = tracked.filter(f => f.startsWith(WC.DIR) && f.endsWith('.json'));
  const over = (f, fn) => x => { const t = read(x); if (x !== f) return t; const J = JSON.parse(t); fn(J); return JSON.stringify(J); };
  let rd = read;
  if (p === 'two') rd = over(WC.DIR + 'maths.json', J => { J.steps = [{ claim: 'x on one more', on: J.steps[0].on, rule: 'r' }, { claim: 'x on matter', on: 'There is matter, and it changes.', rule: 'r' }]; });
  let start; try { start = WC.start(WC.load(rd, files), WC.DIR + 'maths.json'); } catch (e) { return out.concat(e.message); }
  const shown = r => { const W = D.build(S, r); const o = JSON.stringify(W);
    if (p !== 'depth') return o; const B = WC.build(WC.load(r, files)); return o + WC.level(B, WC.key(start)); };
  const deep = over(tracked.find(f => WC.load(rd, [f]).some(s => WC.norm(s.claim) === start)), J => {
    const s = J.steps.find(x => WC.norm(x.claim) === start); J.steps.push({ claim: 'beneath ' + start, on: s.on, rule: 'given' }); s.on = 'beneath ' + start; s.rule = 'from the step beneath it'; });
  const B1 = WC.build(WC.load(deep, files)); if (B1.faults.length) out.push('the deepened tree has faults: ' + B1.faults[0]);
  if (shown(rd) !== shown(deep)) out.push('a premise put beneath "' + start + '" changed the derived maths web');
  faults.start = start;
  return out;
}
module.exports = { fail: 'the maths root is said twice, or deepening it changes the derived maths web',
  pass: 'the maths web says its premise once, as the one tree does, and a premise put beneath it leaves every idea byte-identical',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the premise\'s words copied into settings', p: 'copy' }, { what: 'maths resting on two starts', p: 'two' }, { what: 'a web reading its start\'s depth', p: 'depth' }, { what: 'the science premise\'s words copied into settings', p: 'sci' }, { what: 'the English premise\'s words copied into settings', p: 'eng' }] };
if (require.main === module) {
  const fs = require('fs'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files -co --exclude-standard data/web', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const o = faults(read, tracked), missed = module.exports.breaks.filter(b => !faults(read, tracked, b).length);
  o.forEach(x => console.error('maths-start: ' + x)); missed.forEach(b => console.error('maths-start: plant not caught: ' + b.what));
  console.log('maths-start: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass + ' (' + faults.start + ')'));
  process.exit(o.length || missed.length ? 1 : 0);
}
