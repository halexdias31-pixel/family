/* @family. — tools/ci-weights.js THE SHARD WEIGHTS FROM THE RUNNER'S OWN TIMES (14 Dec: a shard ran past its 6 minutes while another idled):
   reads every shard's `ci: time` table from the newest green Checks run on main (or the run id given), and writes each rule's and walk's
   wall and CPU seconds into tools/ci-weights.json, keeping any name that run did not time. tools/ci.js shardOf_ deals the shards from it.
   Usage: node tools/ci-weights.js [run id]. Needs gh. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), FILE = path.join(ROOT, 'tools/ci-weights.json'), REPO = process.env.REPO || 'halexdias31-pixel/family';
const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
/* one `ci: time` row: wall seconds, CPU seconds (or -), the rule's or walk's name */
const ROW = /ci: time +(\d+(?:\.\d+)?) +(-|\d+(?:\.\d+)?) +(\S.*)$/;
function parse(log) { const out = {}; log.split('\n').forEach(l => { const m = ROW.exec(l); if (m) out[m[3].trim()] = { wall: +m[1], cpu: m[2] === '-' ? null : +m[2] }; }); return out; }
function main() {
  const run = process.argv[2] || JSON.parse(gh('repos/' + REPO + '/actions/runs?branch=main&status=success&per_page=20')).workflow_runs.find(r => r.name === 'Checks').id;
  const jobs = JSON.parse(gh('repos/' + REPO + '/actions/runs/' + run + '/jobs')).jobs.filter(j => /shard/.test(j.name));
  const logs = jobs.map(j => gh('repos/' + REPO + '/actions/jobs/' + j.id + '/logs')), got = Object.assign({}, ...logs.map(parse));
  /* A SHARD'S OWN SETUP (checkout, install, build): its job's seconds less its rules' whole run, the most of any shard; ci-headroom holds the rest of the limit. */
  const setup = Math.max(0, ...jobs.map((j, i) => { const m = /the whole run (\d+(?:\.\d+)?) s/.exec(logs[i]); return m ? (Date.parse(j.completed_at) - Date.parse(j.started_at)) / 1000 - +m[1] : 0; }));
  const J = JSON.parse(fs.readFileSync(FILE, 'utf8')); J.cpu = J.cpu || {}; J.wall = J.wall || {};
  Object.entries(got).forEach(([k, v]) => { J.wall[k] = v.wall; if (v.cpu != null) J.cpu[k] = v.cpu; });
  if (setup > 0) J.setup = Math.round(setup);
  fs.writeFileSync(FILE, JSON.stringify(J, null, 1) + '\n');
  console.log('ci-weights: ' + Object.keys(got).length + ' rules and walks timed from run ' + run);
}
if (require.main === module) main();
module.exports = { parse, ROW };
