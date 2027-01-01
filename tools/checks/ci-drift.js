/* @family. — tools/checks/ci-drift.js A STALE SHARD WEIGHT IS NAMED (1 Jan: shard 7 cancelled for every PR; finder-country weighed 47 s and ran
   154). tools/lib/shard-deal.js drift: a rule past twice its weight by more than the mean weight is named; one near its weight, a short one doubled,
   or every rule of a slow runner alike, is not. Planted: the guard dropped; noise named; the runner's pace ignored. because: should.now */
'use strict';
function run(t, tracked, plant) {
  const SD = require('../lib/shard-deal.js'), d = plant && plant.p === 'off' ? () => [] : plant && plant.p === 'noise' ? (rows, w) => rows.filter(r => r.wall > (w.wall[r.name] || 0)).map(r => r.name) : plant && plant.p === 'flat' ? (r, w) => SD.drift(r, w, true) : SD.drift;
  const J = { wall: { slow: 47, near: 100, tiny: 0.2, a: 10, b: 10 } }, out = [];
  const got = d([{ name: 'slow', wall: 154 }, { name: 'near', wall: 120 }, { name: 'tiny', wall: 0.9 }], J);
  if (!got.some(x => /^slow\b/.test(x))) out.push('a rule at 154 s weighed 47 s is not named');
  if (got.some(x => /^(near|tiny)\b/.test(x))) out.push('noise named: ' + got.join('; '));
  const slow = d(Object.keys(J.wall).map(k => ({ name: k, wall: J.wall[k] * 2.2 })), J);
  if (slow.length) out.push('a slow runner (every rule 2.2x) named: ' + slow.join('; '));
  return out;
}
module.exports = { run, fail: 'a stale shard weight is not named', pass: 'a rule past twice its weight is named', breaks: [{ what: 'the guard dropped', p: 'off' }, { what: 'noise named', p: 'noise' }, { what: 'the runner\'s pace ignored', p: 'flat' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('ci-drift: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('ci-drift: break not caught: ' + b.what)); console.log('ci-drift: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
