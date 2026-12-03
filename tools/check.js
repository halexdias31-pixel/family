#!/usr/bin/env node
/* @family. — tools/check.js ONE CHECK RUNNER (owner, 3 Dec: item 11). The kept checks are the tools whose own file ends with a
   `// @check` line (`// @check --prove` runs it with --prove, so its injected faults must be caught); found by glob, so adding a check edits
   only its own file. All run at once, as the old checks.yml loop did (CI time does not grow); each one's output is printed in its own group
   with its time, and the run fails if any fails. Step 1 of folding them into one: the runner calls the old tools.
   because: should (each change shows, by marks a person can follow, that the site still does all that follows from the facts) */
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
// checks(): [{ name, args }] for each tools/*.js that ends with its @check line.
function checks(root = ROOT) {
  return fs.readdirSync(path.join(root, 'tools')).filter(f => /\.js$/.test(f)).sort().map(f => {
    const m = /^\/\/ @check( --prove)?\b/m.exec(fs.readFileSync(path.join(root, 'tools', f), 'utf8'));
    return m && { name: f.replace(/\.js$/, ''), args: m[1] ? ['--prove'] : [] };
  }).filter(Boolean);
}
function run(c) {
  return new Promise(res => {
    const t = Date.now(), p = spawn(process.execPath, [path.join('tools', c.name + '.js'), ...c.args], { cwd: ROOT }); let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    p.on('close', code => res({ ...c, code, out, s: Math.round((Date.now() - t) / 1000) }));
  });
}
if (require.main === module) {
  const gh = !!process.env.GITHUB_ACTIONS, list = checks();
  Promise.all(list.map(run)).then(rs => {
    let fail = 0;
    rs.forEach(r => {
      console.log((gh ? '::group::' : '== ') + r.name + ' (' + r.code + ', ' + r.s + 's)'); process.stdout.write(r.out); if (gh) console.log('::endgroup::');
      if (r.code !== 0) { console.log((gh ? '::error::' : 'FAILED: ') + r.name + ' failed'); fail = 1; }
    });
    console.log('check: ' + (rs.length - rs.filter(r => r.code).length) + '/' + rs.length + ' green');
    process.exit(fail);
  });
}
module.exports = { checks };
