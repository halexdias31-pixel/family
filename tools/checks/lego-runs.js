/* @family. — tools/checks/lego-runs.js THE LEGO RUNS ARE BY HAND AND HAVE THE RUNNER'S MEMORY (owner: no hourly or nightly jobs; LEGO check, 26 Dec:
   a 100-set accuracy shard died at node's default ~4 GB heap while the runner has 16 GB). Every .github/workflows/lego-*.yml starts only by
   workflow_dispatch (no `schedule:`/`cron:`), and every one that runs a tools/lego-*.js sets NODE_OPTIONS --max-old-space-size. A rule of tools/ci.js. */
'use strict';
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  (files ? Object.keys(files) : tracked).filter(f => /^\.github\/workflows\/lego-[^/]+\.ya?ml$/.test(f)).forEach(f => {
    let t = ''; try { t = files ? files[f] : text(f); } catch (e) { return; }
    const body = t.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
    if (/^\s*(schedule|-\s*cron)\s*:/m.test(body)) bad.push(f + ': a scheduled LEGO run (run it by hand)');
    if (/node\s+tools\/lego-[\w-]+\.js/.test(body) && !/NODE_OPTIONS\s*:\s*['"]?--max-old-space-size=\d+/.test(body)) bad.push(f + ': runs a LEGO tool on node\'s default heap (set NODE_OPTIONS --max-old-space-size)');
  });
  return bad;
}
module.exports = { run,
  breaks: [{ what: 'a nightly LEGO run', files: { '.github/workflows/lego-x.yml': "on:\n  schedule:\n    - cron: '1 2 * * *'\nenv:\n  NODE_OPTIONS: --max-old-space-size=12288\n" },
  }, { what: 'a LEGO tool on the default heap', files: { '.github/workflows/lego-x.yml': 'on:\n  workflow_dispatch:\njobs:\n  a:\n    steps:\n      - run: node tools/lego-accuracy.js\n' } }],
  fail: 'LEGO runs start by hand and set NODE_OPTIONS --max-old-space-size', pass: 'LEGO runs by hand, with the runner\'s memory' };
