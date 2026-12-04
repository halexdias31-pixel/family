#!/usr/bin/env node
/* @family. — tools/check.js ONE CHECK RUNNER (owner, 3 Dec: item 11). The kept checks are the tools whose own file ends with a
   `// @check` line (`// @check --prove` runs it with --prove, so its injected faults must be caught); found by glob, so adding a check edits
   only its own file. All run at once, as the old checks.yml loop did (CI time does not grow); each one's output is printed in its own group
   with its time, and the run fails if any fails. Step 2 folds them in: each module in tools/checks/ is a rule run in this process over the
   tracked files, each read once and shared; the runner first proves each rule catches its own breaks and passes its clean lines. A rule
   that judges the site whole exports run(text, tracked, plant) instead of scan, and each break is a plant it must catch.
   because: should.once (each change shows, by marks a person can follow, that the site still does all that follows from the facts) */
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
// rules(): the in-process checks, tools/checks/*.js and the cards tools/checks/*.json. because: should.once (the site derives all that follows from the facts; a change after which it does not is not made)
const rules = (root = ROOT) => fs.readdirSync(path.join(root, 'tools/checks')).filter(f => /\.js(on)?$/.test(f)).sort().map(f => f.replace(/\.js(on)?$/, ''));
/* A CHECK CARD (owner, 4 Dec: one check pattern): tools/checks/<id>.json is data, { rule, because, look, test, plant, clean }. `look` names the
   files (`files` regex, `skip` regex); `test` is a word of the shared vocabulary below, with its arguments; `plant` the breaks it must catch,
   `clean` the lines it must pass. A rule that needs real code keeps its own tools/checks/<id>.js. because: should.once (each check said once, as data) */
const TESTS = {
  /* no-match: no line of a looked-at file matches any `match` regex ({ re, files } limits one to some files), unless an `except` regex
     matches it too; `code: true` reads each line without its comments. */
  'no-match': (t, flags) => {
    const ms = [].concat(t.match).map(m => typeof m === 'string' ? { re: m } : m).map(m => ({ re: new RegExp(m.re, flags), files: m.files && new RegExp(m.files) }));
    const ex = [].concat(t.except || []).map(e => new RegExp(e, flags)), strip = l => t.code ? l.replace(/\/\/.*|\/\*.*?\*\//g, '') : l;
    return (f, text) => { const use = ms.filter(m => !m.files || m.files.test(f));
      return text.split('\n').map((l, i) => { const c = strip(l), m = use.map(u => c.match(u.re)).find(Boolean);
        return m && !ex.some(e => e.test(c)) ? f + ':' + (i + 1) + (t.show ? ' ' + m[0] : '') : null; }).filter(Boolean); };
  }
};
function card(name) {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/checks', name + '.json'), 'utf8')), t = c.test, files = new RegExp(c.look.files), skip = c.look.skip && new RegExp(c.look.skip);
  if (!TESTS[t.is]) throw new Error(name + '.json: no test ' + t.is);
  return { files: f => files.test(f) && !(skip && skip.test(f)), scan: TESTS[t.is](t, t.flags || ''), breaks: c.plant, clean: c.clean, fail: c.rule + ' (because: ' + c.because + ')', pass: 'kept' };
}
/* runRule(): one rule over the shared files; its breaks must each be caught and its clean lines pass, or it fails. because: should.once (the site derives all that follows from the facts; a change after which it does not is not made) */
function runRule(c, tracked, text) {
  const t = Date.now(), r = fs.existsSync(path.join(ROOT, 'tools/checks', c.name + '.json')) ? card(c.name) : require(path.join(ROOT, 'tools/checks', c.name + '.js')), out = [];
  /* a whole-site rule (run(text, tracked, plant)) is proved by planting each break in the real site; a line rule by scanning each break. */
  const whole = !!r.run, hit = b => whole ? r.run(text, tracked, b).length : r.scan(b[0], b[1]).length;
  const missed = r.breaks.filter(b => !hit(b)).map(b => whole ? b.what : b[1]), wrong = (r.clean || []).filter(hit).map(b => b[1]);
  if (missed.length || wrong.length) out.push(c.name + ' --prove: missed ' + missed.join(' | ') + (wrong.length ? '; flagged clean ' + wrong.join(' | ') : ''));
  const files = whole ? tracked : tracked.filter(r.files), bad = whole ? r.run(text, tracked, null) : [].concat(...files.map(f => r.scan(f, text(f))));
  if (bad.length) out.push(c.name + ': ' + r.fail + ':\n  ' + bad.join('\n  '));
  if (!out.length) out.push(c.name + ': ' + files.length + ' files, ' + r.pass + '; ' + r.breaks.length + ' breaks caught');
  return { ...c, code: out.length > 1 || missed.length || wrong.length || bad.length ? 1 : 0, out: out.join('\n') + '\n', s: Math.round((Date.now() - t) / 1000) };
}
/* WHAT A CHECK READS, DERIVED (owner, 4 Dec: faster CI, no hand list): its own file and every local file it requires, and the top-level areas
   (js, data, backend, ...) whose names those files spell as paths. A file that serves or lists the whole tree (an http server, git ls-files,
   a readdir of the root) makes it read everything. js, css and index.html are built from data/ by tools/, so naming one names both too.
   because: should (fewest steps: a change runs only the checks it can reach) */
function inputs(name, root = ROOT) {
  const tops = fs.readdirSync(root).filter(e => !e.startsWith('.')), seen = new Set(), todo = [path.join(root, 'tools', name + '.js')];
  let whole = false; const areas = new Set();
  while (todo.length) { const f = todo.pop(); if (seen.has(f) || !fs.existsSync(f)) continue; seen.add(f);
    const t = fs.readFileSync(f, 'utf8');
    if (/createServer|git ls-files|readdirSync\(\s*(ROOT|root)\s*\)/.test(t)) whole = true;
    for (const m of t.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) { const r = path.resolve(path.dirname(f), m[1]); todo.push(/\.js(on)?$/.test(r) ? r : r + '.js'); }
    tops.forEach(e => { if (new RegExp('[\'"`]' + e.replace(/\./g, '\\.') + '([\'"`/]|$)').test(t)) areas.add(e); });
  }
  if (['js', 'css', 'index.html'].some(e => areas.has(e))) areas.add('data').add('tools');
  return { whole, areas, files: [...seen].map(f => path.relative(root, f).split(path.sep).join('/')) };
}
/* reaches(c, changed): does a change to these files reach this check? A rule (in-process, cheap) always runs. */
function reaches(c, changed) {
  if (c.rule || !changed) return true;
  const i = inputs(c.name);
  return i.whole || changed.some(f => i.files.includes(f) || i.areas.has(f.split('/')[0]));
}
function run(c) {
  return new Promise(res => {
    const t = Date.now(), p = spawn(process.execPath, [path.join('tools', c.name + '.js'), ...c.args], { cwd: ROOT }); let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    p.on('close', code => res({ ...c, code, out, s: Math.round((Date.now() - t) / 1000) }));
  });
}
if (require.main === module) {
  /* CHECK_BASE (a PR's merge base): only the checks its changed files reach; unset (main, by hand), all. */
  const base = process.env.CHECK_BASE, changed = base ? execSync('git diff --name-only ' + base + ' HEAD', { cwd: ROOT }).toString().split('\n').filter(Boolean) : null;
  const all = checks(), gh = !!process.env.GITHUB_ACTIONS, list = all.filter(c => reaches(c, changed));
  if (changed) console.log('check: ' + list.length + '/' + all.length + ' reached by ' + changed.length + ' changed file(s); skipped ' + all.filter(c => !list.includes(c)).map(c => c.name).join(', '));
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
module.exports = { checks, card, TESTS, inputs, reaches };
