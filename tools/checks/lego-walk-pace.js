/* @family. — tools/checks/lego-walk-pace.js THE LEGO WALK IN ITS 3 MINUTES (1 Jan, CI: the clean walk and six plants side by side on two CPUs
   slowed each reading past K.readWait; the clean walk failed and the step timed out before saying why). tools/lego-walk.js: each wait ends
   when the card's reading has ended (not at K.readWait), the clean walk runs alone and is said at once, the plants at most a CPU at a time.
   Planted: the waits blind to the reading's end; everything side by side. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = []; let s = fs.readFileSync(path.join(ROOT, 'tools/lego-walk.js'), 'utf8');
  if (p === 'blind') s = s.split(' && !(await done(').join(' && !(0 && done(');
  if (p === 'all') s = s.replace("say(['', await one(br, base, '')]);", "await Promise.all([''].concat(plants).map(async q => say([q, await one(br, base, q)])));");
  if (!/window\.__legoDone = \(window\.__legoDone \|\| 0\) \+ 1; \}; p\.then\(end, end\)/.test(s)) out.push("the walk does not count each reading's end");
  if ((s.match(/ && !\(await done\([12]\)\)/g) || []).length !== 2) out.push("a wait for the card's words runs to K.readWait after its reading has ended");
  if (!/say\(\['', await one\(br, base, ''\)\]\);/.test(s)) out.push('the clean walk does not run alone first, said at once');
  if (!/lanes = Math\.max\(1, require\('os'\)\.cpus\(\)\.length\)/.test(s) || /Promise\.all\(\[''\]\.concat\(plants\)/.test(s)) out.push('the plants run all side by side, not a CPU at a time');
  return out;
}
module.exports = { run, fail: 'the LEGO walk can pass its 3 minutes: waits blind to the reading, everything side by side', pass: 'the LEGO walk waits only for the reading, the clean walk alone, the plants a CPU at a time',
  breaks: [{ what: "the waits blind to the reading's end", p: 'blind' }, { what: 'everything side by side', p: 'all' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lego-walk-pace: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
