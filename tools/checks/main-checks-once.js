/* @family. — tools/checks/main-checks-once.js CHECKS RUN ONCE (owner, 1 Jan: skip the repeat on main). checks.yml runs on pull requests and by
   hand, not on main's push; pages.yml deploys on main's push, picking a green merge (tools/deploy-tip.js), and never falls back to an unchecked
   head. Planted: main's push runs Checks again; pages not started by main's push; the unchecked-head fallback. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = []; let c = R('.github/workflows/checks.yml'), g = R('.github/workflows/pages.yml');
  if (p === 'push') c = c.replace('on:\n  pull_request:\n', 'on:\n  pull_request:\n  push:\n    branches: [main]\n');
  if (p === 'pages') g = g.replace('  push:\n    branches: [main]\n  workflow_run:', '  workflow_run:');
  if (p === 'fallback') g = g.replace("[ -n \"$sha\" ] || { echo \"no green commit to deploy\"; exit 0; }", '[ -n "$sha" ] || sha="${{ github.sha }}"');
  const on = (/\non:\n([\s\S]*?)\n(?:permissions|concurrency|jobs):/.exec(c) || [])[1] || '';
  if (!/pull_request:/.test(on)) out.push('checks.yml does not run on pull requests');
  if (/\n\s*push:/.test('\n' + on)) out.push("checks.yml runs again on main's push (owner, 1 Jan: once, on the PR)");
  const gon = (/\non:\n([\s\S]*?)\n(?:permissions|concurrency|jobs):/.exec(g) || [])[1] || '';
  if (!/push:\s*\n\s*branches: \[main\]/.test(gon)) out.push("pages.yml is not started by main's push, so a merge never deploys");
  if (!/deploy-tip\.js/.test(g)) out.push('pages.yml does not pick a green merge (tools/deploy-tip.js)');
  if (!/\[ -n "\$sha" \] \|\| \{ echo "no green commit to deploy"; exit 0; \}/.test(g)) out.push('pages.yml can fall back to deploying an unchecked head');
  return out;
}
module.exports = { run, fail: "Checks run twice, or main's push does not deploy a green merge", pass: "Checks run once, on the PR; main's push deploys its green merge",
  breaks: [{ what: "main's push runs Checks again", p: 'push' }, { what: "pages not started by main's push", p: 'pages' }, { what: 'the unchecked-head fallback', p: 'fallback' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('main-checks-once: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
