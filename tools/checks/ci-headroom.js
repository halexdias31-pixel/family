/* @family. — tools/checks/ci-headroom.js EVERY SHARD WITH ROOM TO SPARE (coordinator, 15 Dec: shards cancelled at the limit, aim each at 70%):
   the shards as tools/lib/shard-deal.js deals them from the runner's own times (tools/ci-weights.json), each one's estimated end (its longest
   rule, or its CPU over its workers) held under SHARE of what the job's limit (.github/workflows/checks.yml timeout-minutes) leaves after its
   measured setup (ci-weights `setup`: checkout, install, build). A rule too long for any shard fails here before it fails on the runner;
   cut its cost or split it (signed-person, owner-tap). Its break makes one rule take the whole limit. A rule of tools/ci.js. */
'use strict';
const SHARE = 0.7;
function run(read, tracked, plant) {
  const SD = require('../lib/shard-deal.js'), yml = read('.github/workflows/checks.yml'), lim = SD.shardLimit(yml), n = ((/shard:\s*\[([^\]]*)\]/.exec(yml) || [])[1] || '').split(',').filter(Boolean).length;
  if (!lim || !n) return ['.github/workflows/checks.yml: no shard matrix or timeout-minutes to read'];
  /* THE MEASURED GUARD (tools/ci.js, each shard at its end): a shard estimated at its end plus setup must not trip it; a shard that ran the
     whole limit must */
  if (plant && plant.p === 'ran') return SD.overrun([{ name: 'made-up', wall: lim * 60 }], lim * 60, lim, JSON.parse(read('tools/ci-weights.json')));
  const R = plant && plant.rule ? f => (f === 'tools/ci-weights.json' ? JSON.stringify((J => (J.wall[plant.rule] = lim * 60, J))(JSON.parse(read(f)))) : read(f)) : read;
  const d = SD.deal(R, n), room = (lim * 60 - d.setup) * SHARE, out = [];
  d.ends.forEach((e, i) => SD.overrun([], e + d.setup, lim, { setup: d.setup }).forEach(x => out.push('shard ' + (i + 1) + ' (estimated): ' + x)));
  d.ends.forEach((e, i) => { if (e > room) out.push('shard ' + (i + 1) + ' ends about ' + Math.round(e) + ' s, over ' + Math.round(room) + ' s (' + SHARE * 100 + '% of ' + lim + ' min less ' + d.setup + ' s setup): cut or split its longest rule'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'one rule as long as the whole limit', rule: 'smoke' }, { what: 'a shard that ran its whole limit, not caught at its end', p: 'ran' }],
  fail: 'a CI shard is estimated close to its time limit', pass: 'every CI shard is estimated within ' + SHARE * 100 + '% of what its limit leaves after setup' };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'); const o = run(read); o.forEach(x => console.error('ci-headroom: ' + x)); console.log('ci-headroom: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
