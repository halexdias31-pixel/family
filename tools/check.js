#!/usr/bin/env node
/* @family. — tools/check.js ONE CHECK RUNNER (owner, 3 Dec: item 11). The kept checks are the tools whose own file ends with a
   `// @check` line (`// @check --prove` runs it with --prove, so its injected faults must be caught); found by glob, so adding a check edits
   only its own file. All run at once, as the old checks.yml loop did (CI time does not grow); each one's output is printed in its own group
   with its time, and the run fails if any fails. Step 2 folds them in: each module in tools/checks/ is a rule run in this process over the
   tracked files, each read once and shared; the runner first proves each rule catches its own breaks and passes its clean lines. A rule
   that judges the site whole exports run(text, tracked, plant) instead of scan, and each break is a plant it must catch.
   because: should.true (each change shows, by marks a person can follow, that the site still does all that follows from the facts) */
'use strict';
const fs = require('fs'), path = require('path'), { spawn, execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
// checks(): [{ name, args }] for each tools/*.js that ends with its @check line.
function checks(root = ROOT) {
  return fs.readdirSync(path.join(root, 'tools')).filter(f => /\.js$/.test(f)).sort().map(f => {
    const m = /^\/\/ @check( --prove)?\b/m.exec(fs.readFileSync(path.join(root, 'tools', f), 'utf8'));
    return m && { name: f.replace(/\.js$/, ''), args: m[1] ? ['--prove'] : [] };
  }).filter(Boolean).concat(rules(root).map(name => ({ name, rule: true })));
}
// rules(): the in-process checks, tools/checks/*.js. because: should.true (the site derives all that follows from the facts; a change after which it does not is not made)
const rules = (root = ROOT) => fs.readdirSync(path.join(root, 'tools/checks')).filter(f => /\.js$/.test(f)).sort().map(f => f.replace(/\.js$/, ''));
/* runRule(): one rule over the shared files; its breaks must each be caught and its clean lines pass, or it fails. because: should.true (the site derives all that follows from the facts; a change after which it does not is not made) */
function runRule(c, tracked, text) {
  const t = Date.now(), r = require(path.join(ROOT, 'tools/checks', c.name + '.js')), out = [];
  /* a whole-site rule (run(text, tracked, plant)) is proved by planting each break in the real site; a line rule by scanning each break. */
  const whole = !!r.run, hit = b => whole ? r.run(text, tracked, b).length : r.scan(b[0], b[1]).length;
  const missed = r.breaks.filter(b => !hit(b)).map(b => whole ? b.what : b[1]), wrong = (r.clean || []).filter(hit).map(b => b[1]);
  if (missed.length || wrong.length) out.push(c.name + ' --prove: missed ' + missed.join(' | ') + (wrong.length ? '; flagged clean ' + wrong.join(' | ') : ''));
  const files = whole ? tracked : tracked.filter(r.files), bad = whole ? r.run(text, tracked, null) : [].concat(...files.map(f => r.scan(f, text(f))));
  if (bad.length) out.push(c.name + ': ' + r.fail + ':\n  ' + bad.join('\n  '));
  if (!out.length) out.push(c.name + ': ' + files.length + ' files, ' + r.pass + '; ' + r.breaks.length + ' breaks caught');
  return { ...c, code: out.length > 1 || missed.length || wrong.length || bad.length ? 1 : 0, out: out.join('\n') + '\n', s: Math.round((Date.now() - t) / 1000) };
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
  const tracked = execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f))), cache = {};
  const text = f => cache[f] !== undefined ? cache[f] : (cache[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'));
  Promise.all(list.map(c => c.rule ? runRule(c, tracked, text) : run(c))).then(rs => {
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
