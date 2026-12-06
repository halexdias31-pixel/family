#!/usr/bin/env node
/* @family. — tools/ci.js THE ONE CHECK RUNNER (owner, 4 Dec; Mark 2, 39: one runner, a list of small rules), after `node tools/build.js --fast`.
   The list is every tools/checks/*.js, found by glob (no hand list): each exports `run(text, tracked, plant)`, which returns its faults (never
   throws), with `fail` and `pass` words and, where it can, `breaks`: plants that must each be caught (`run` with that plant), so a rule that
   stopped looking fails too. Then the smoke test (tools/smoke.js: the guest home, Learn and Maths, and a made-up child's Docket, no page error). */
'use strict';
const fs = require('fs'), path = require('path'), { execSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tracked = execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
const DIR = path.join(__dirname, 'checks');
const RULES = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
let failed = 0;
for (const f of RULES) {
  const name = f.slice(0, -3), t = Date.now(), bad = [];
  let rule;
  try {
    rule = require(path.join(DIR, f));
    if (typeof rule.run !== 'function') throw new Error('exports no run');
    [].concat(rule.run(read, tracked, null) || []).forEach(x => bad.push(x));
    (rule.breaks || []).forEach(b => { let got; try { got = rule.run(read, tracked, b); } catch (e) { got = [e.message]; } if (!got || !got.length) bad.push('a planted break was not caught: ' + b.what); });
  } catch (e) { bad.push(e && e.message || String(e)); }
  const s = ((Date.now() - t) / 1000).toFixed(1) + 's';
  if (bad.length) { failed++; console.error('ci: ' + name + ' FAILED (' + s + ')' + (rule && rule.fail ? ': ' + rule.fail : '')); bad.forEach(b => console.error('  ' + b)); }
  else console.log('ci: ' + name + ' (' + s + ')' + (rule && rule.pass ? ': ' + rule.pass : ''));
}
if (failed) { console.error('ci: ' + failed + ' of ' + RULES.length + ' rules failed'); process.exit(1); }
console.log('ci: ' + RULES.length + ' rules held');
/* then the path walk (tools/path-walk.js: the screen a pure function of address and data, the body never empty, a pill taken off the screen before it). */
/* and its planted breaks (path-walk --breaks: each a code change the walk must catch), beside it. */
const smoke = spawnSync(process.execPath, [path.join(__dirname, 'smoke.js')], { stdio: 'inherit' }).status;
if (smoke) process.exit(smoke);
const run = a => new Promise(done => require('child_process').spawn(process.execPath, [path.join(__dirname, 'path-walk.js')].concat(a), { stdio: 'inherit' }).on('close', done));
Promise.all([run([]), run(['--breaks'])]).then(c => process.exit(c.find(Boolean) || 0));
