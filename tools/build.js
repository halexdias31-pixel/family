#!/usr/bin/env node
/* @family. — tools/build.js THE ONE BUILD (owner, 17 Nov): every generator's run(), in the order each reads what the last wrote, then the bundles, then the stamp. because: should.once */
/* It writes, then its checks (rule 1.75, owner 17 Nov) fail it if a child or parent would notice something wrong. Run it last, after any change to a source. The backend deploys by the clasp workflow on merge (pullFromGitHub, backend/sync.gs, the fallback). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
/* THE APP WALKS (facet-hues, finder-tags) hold the whole library in jsdom: one re-run with a bigger heap, not a crash at the default. */
const HEAP = '--max-old-space-size=4096';
if (!process.execArgv.some(a => a.startsWith('--max-old-space-size'))) {
  const r = spawnSync(process.execPath, [HEAP, __filename, ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status === null ? 1 : r.status);
}
/* THE STEPS: the order they run in is DERIVED (owner queue 29 Nov, 6), never typed. A step that writes declares `io` (module.exports.io =
   { reads, writes }, path globs, `#part` one generated block of a file, `!x` a read it does not take); a step with no `io` is a check, which reads
   everything and writes nothing. A step runs after every step that writes something it reads; ties go A–Z; a cycle is a stop that names it. */
/* EACH STEP DECLARES ITSELF (owner, 1 Dec: no list to edit, so parallel jobs never meet here): a tools/*.js whose header holds a
   `@step — what it does` comment line is a step; `@step fast` puts it in the fast set too. Found by glob, so adding a step edits only its own file. */
const HEAD_ = /^\/\* @step( fast)?\b/m;
/* choices:build-list */
const HEADS = fs.readdirSync(__dirname).filter(f => f.endsWith('.js')).sort()
  .map(f => [f.slice(0, -3), HEAD_.exec(fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').slice(0, 4).join('\n'))]).filter(([, m]) => m);
const STEPS = HEADS.map(([n]) => n);
const globRe_ = g => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
/* A READ MEETS A WRITE: the same path (either side a glob), and the same part when both name one (a whole-file read meets every part). */
function meets_(r, w) {
  const [rp, rf] = r.split('#'), [wp, wf] = w.split('#');
  return (globRe_(rp).test(wp) || globRe_(wp).test(rp)) && !(rf && wf && rf !== wf);
}
/* A NOT-READ (`!x`) takes away the writes it meets; `!file#part` only that part. */
function order_(names) {
  const io = {};
  names.forEach(n => { const f = path.join(__dirname, n + '.js'); io[n] = fs.existsSync(f) ? (require(f).io || { reads: ['**'], writes: [] }) : { reads: [], writes: [] }; });
  const reads = (n, w) => { const R = io[n].reads, yes = R.filter(r => r[0] !== '!'), no = R.filter(r => r[0] === '!').map(r => r.slice(1));
    return yes.some(r => meets_(r, w)) && !no.some(x => meets_(x, w)); };
  const need = Object.fromEntries(names.map(n => [n, names.filter(m => m !== n && io[m].writes.some(w => reads(n, w)))])), out = [];
  while (out.length < names.length) {
    const next = names.find(n => !out.includes(n) && need[n].every(m => out.includes(m)));
    if (!next) throw new Error('build: the steps\' reads and writes form a loop among ' + names.filter(n => !out.includes(n)).map(n => n + ' (after ' + need[n].filter(m => !out.includes(m)).join(', ') + ')').join('; '));
    out.push(next);
  }
  return out;
}
const ORDER = order_(STEPS);
if (process.argv.includes('--order')) { console.log(ORDER.join('\n')); process.exit(0); }
/* THE FAST SET (owner, 28 Nov: "switch to that now"): a change ships once its own checks pass with these — every step that writes what is served
   (generators, bundles, the stamp) and the few that prove the whole site still starts. `--fast a,b` runs FAST plus the named checks, in ORDER. */
const FAST = HEADS.filter(([, m]) => m[1]).map(([n]) => n);
/* NO PRIVATE WORDS (the deploy runner, LIB_PRIVATE=absent): a step that reads data-private/ is skipped and its committed output served as is. */
const NO_PRIVATE = process.env.LIB_PRIVATE === 'absent' || !fs.existsSync(path.join(__dirname, '..', 'data-private'));
const fastAt = process.argv.indexOf('--fast');
const PICK = fastAt < 0 ? null : new Set(FAST.concat(String(process.argv[fastAt + 1] || '').split(',').filter(Boolean)));
if (PICK) [...PICK].forEach(n => { if (ORDER.indexOf(n) < 0) throw new Error('build --fast: no step ' + n); });
/* NO STALE OUTPUT (14 Dec: a reused worktree kept an old build's SOURCE_NAMES block in js/shared.js beside the new js/shared-sources.js, and
   the page stopped on a name declared twice): before any step runs, every tracked file a step writes whole is put back as committed (the
   steps that run write it again; one that does not run serves it as committed), and in a file written by parts, a generated block
   (NAME:start ... NAME:end, in comment markers) that no step declares (`file#NAME`) is taken out. Never a file no step writes: sources are untouched. */
function unstale_() {
  const ROOT = path.join(__dirname, '..'), whole = [], parts = {}, inPlace = new Set();
  STEPS.forEach(n => { const f = path.join(__dirname, n + '.js'); ((fs.existsSync(f) && require(f).io) || { writes: [] }).writes.forEach(w => {
    const [p, part] = w.split('#'); if (part) (parts[p] = parts[p] || new Set()).add(part); else whole.push(p); });
    ((fs.existsSync(f) && require(f).io) || { reads: [] }).reads.forEach(r => inPlace.add(r.split('#')[0])); }); /* a file a step names to read is a source it edits in place (manifest.webmanifest), never put back */
  const r = spawnSync('git', ['ls-files', '-m'], { cwd: ROOT, encoding: 'utf8' }); if (r.status !== 0) return;
  const changed = r.stdout.split('\n').filter(Boolean).filter(f => !parts[f] && !inPlace.has(f) && whole.some(g => globRe_(g).test(f)));
  if (changed.length) { spawnSync('git', ['checkout', '--'].concat(changed), { cwd: ROOT }); console.log('build: ' + changed.length + ' generated file(s) put back as committed before the steps'); }
  Object.keys(parts).forEach(p => { const file = path.join(ROOT, p); if (!fs.existsSync(file) || /\.json$/.test(p)) return;
    const was = fs.readFileSync(file, 'utf8'), now = was.replace(/\n?\/\*\s*([A-Z][A-Z0-9_-]*):start\s*\*\/[\s\S]*?\/\*\s*\1:end\s*\*\//g, (m, n) => (parts[p].has(n) ? m : ''));
    if (now !== was) { fs.writeFileSync(file, now); console.log('build: ' + p + ': a block no step writes taken out'); } });
}
(async () => {
  const t0 = Date.now();
  unstale_();
  /* THE BUILD NEVER WRITES A COMMITTED FILE (tools/lib/build-clean.js): git's files noted before the steps, held after them. */
  const BC = require('./lib/build-clean.js'), ROOT_ = path.join(__dirname, '..'), before_ = BC.snap(ROOT_);
  /* ONE SERVER AND ONE BROWSER PER ENGINE for every browser check (tools/lib/site-browser.js), closed once at the end. */
  const SB = require('./lib/site-browser.js');
  SB.share();
  for (const name of ORDER) {
    if (PICK && !PICK.has(name)) continue;
    /* THE PUBLIC WORDS, FETCHED BESIDE THE BUILD (deploy speed, 26 Dec: pages.yml fetches them in the background while the steps before run): the
       first step that reads or writes data/q/w waits for them (tools/lib/build-wait.js; tools/checks/deploy-overlap.js). */
    await require('./lib/build-wait.js').before(name, process.env);
    const file = path.join(__dirname, name + '.js');
    if (!fs.existsSync(file)) { console.log(name + ': gone, skipped'); continue; }
    if (NO_PRIVATE && ((require(file).io || {}).reads || []).some(r => /^data-private\//.test(r))) { console.log(name + ': skipped, no private words here (its output stays as committed)'); continue; }
    const t = Date.now();
    await require(file).run();
    console.log('  (' + name + ' ' + ((Date.now() - t) / 1000).toFixed(1) + 's)');
  }
  await SB.closeAll();
  const after_ = before_ && BC.snap(ROOT_), w_ = after_ ? BC.wrote(before_, after_) : { bad: [], still: [] };
  if (w_.still.length) console.log('build: rewrote ' + w_.still.join(', ') + ' (still to move out of git: tools/lib/build-clean.js STILL)');
  if (w_.bad.length) { console.error('build: a step rewrote the committed ' + w_.bad.join(', ') + ' — a built file is never committed: write it to a file of its own (.gitignore), or put it back with git checkout'); process.exit(1); }
  console.log('build: done in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  process.exit(0);
})().catch(e => { console.error('build: ' + (e && e.stack || e)); process.exit(1); });
