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
const RULES_ALL = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
/* THE CPU A PROCESS SPENT, ITS OWN AND ITS WAITED-FOR CHILDREN'S (the page processes a rule opens), in seconds, from Linux's /proc (utime,
   stime, cutime, cstime); null elsewhere. Read on the runner, so the three minutes are measured where they are spent. */
function cpuSpent_() { try { const f = fs.readFileSync('/proc/self/stat', 'utf8').split(') ')[1].split(' ');
  return [11, 12, 13, 14].reduce((n, i) => n + +f[i], 0) / 100; } catch (e) { return null; } }
/* ONE RULE, in its own process (`--rule <file>`): its faults and its planted breaks, said on stdout as JSON. */
function one(f) {
  const t = Date.now(), bad = []; let rule;
  try {
    rule = require(path.join(DIR, f));
    if (typeof rule.run !== 'function') throw new Error('exports no run');
    /* A PLANTED BREAK MUST APPLY (tools/lib/plant-strict.js): a search text its plant never found (beside those the unplanted run also missed),
       or a planted page that would not open for it, fails the rule; it is never counted as caught. */
    const P = require('./lib/plant-strict.js'), base = P.track(() => [].concat(rule.run(read, tracked, null) || [])), baseMiss = new Set(base.missed);
    base.out.forEach(x => bad.push(x));
    (rule.breaks || []).forEach(b => { let r; try { r = P.track(() => rule.run(read, tracked, b)); } catch (e) { r = { out: [e.message], missed: [] }; }
      const got = [].concat(r.out || []), miss = r.missed.filter(p => !baseMiss.has(p)), page = got.find(x => String(x).indexOf(P.MARK) !== -1);
      if (miss.length) bad.push('a planted break did not apply: ' + b.what + ' (not found: ' + JSON.stringify(miss[0].slice(0, 100)) + ')');
      else if (page) bad.push('a planted break did not apply in its page: ' + b.what + ' (' + String(page).slice(String(page).indexOf(P.MARK), String(page).indexOf(P.MARK) + 200) + ')');
      else if (!got.length) bad.push('a planted break was not caught: ' + b.what); });
  } catch (e) { bad.push(e && e.message || String(e)); }
  return { name: f.slice(0, -3), s: ((Date.now() - t) / 1000).toFixed(1) + 's', wall: (Date.now() - t) / 1000, cpu: cpuSpent_(), bad, fail: rule && rule.fail, pass: rule && rule.pass };
}
/* ONE WALK, timed here (`--walk <script> [args]`): run whole, its output passed on, then its CPU said on a last line. */
if (process.argv[2] === '--walk') { const r = spawnSync(process.execPath, process.argv.slice(3), { stdio: 'inherit' }); fs.writeSync(1, '\n@@cpu ' + cpuSpent_() + '\n'); process.exit(r.status == null ? 1 : r.status); }
else if (process.argv[2] === '--rule') { process.stdout.write('\n@@' + JSON.stringify(one(process.argv[3]))); process.exit(0); }
/* ALL AT ONCE (CLAUDE.md: the one check under 3 minutes): every rule its own process, a few at a time, beside the smoke test and the path
   walk with its planted breaks; nothing is skipped or weakened, each still runs whole. Said in the rules' order once all are in. */
const T0_ = Date.now(), { spawn } = require('child_process'), WIDE = +process.env.CI_WIDE || Math.max(2, Math.min(8, require('os').cpus().length)); /* CI_WIDE: fewer workers on a shared machine */
const child = (args, quiet) => new Promise(done => { let out = '', err = ''; const c = spawn(process.execPath, args, { stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  if (quiet) { c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { err += d; }); } c.on('close', code => done({ code, out, err })); });
/* ONE QUEUE, LONGEST FIRST (the runner has four cores; four walks beside four rule workers were eight processes on them, and a long rule
   that the alphabet put last ran alone at the end): the walks, then each rule that opens the site (tools/lib/site-browser.js or a page
   process of its own), then the rest, by the same few workers. */
const WALKS_ALL = [['smoke.js'], ['path-walk.js'], ['path-walk.js', '--breaks'], ['path-walk.js', '--fixed'], ['path-walk.js', '--fixed', 'the slice limit over only the slices not in hand'], ['path-walk.js', '--fixed', 'seed 791915: Ideas a facet skipped'], ['path-walk.js', '--fixed', 'seed 313289: any work, then its book'], ['path-walk.js', '--fixed', 'seed 337453: words short hid a row'], ['path-walk.js', '--fixed', 'seed 202981: slices in hand, not the address'], ['path-walk.js', '--fixed', 'seed 370886: Texts split by work']].map(a => [path.join(__dirname, a[0])].concat(a.slice(1)));
const heavy = f => /site-browser|spawnSync\(process\.execPath|spawn\(process\.execPath/.test(fs.readFileSync(path.join(DIR, f), 'utf8'));
/* ONE OF n SHARDS (CI_SHARD=i/n, checks.yml: the runs side by side, one `checks` status over them): every walk and rule is in exactly one
   shard, dealt by shardDeal_ from its measured wall and CPU seconds (tools/ci-weights.json, refreshed by tools/ci-weights.js; unmeasured: 10 s if it opens pages, else 0.5 s).
   No shard given: all of them, as before. */
const SHARD_ = /^(\d+)\/(\d+)$/.exec(process.env.CI_SHARD || '');
const walkName_ = a => a.map(x => path.basename(x)).join(' ').replace(/\.js/, '');
/* ONE RULE, BY THE RUNNER'S TIME (14 Dec: a shard holding one long rule and its share of CPU ran past 6 minutes): a shard lasts as long as its
   longest single rule, or its CPU spread over its workers, whichever is more; each rule, longest wall first, goes where that end comes soonest. */
const shardDeal_ = (items, n, wall, cpu, wide) => { const S = Array.from({ length: n }, () => ({ wall: 0, cpu: 0 })), at = {}, end = s => Math.max(s.wall, s.cpu / wide);
  items.slice().sort((a, b) => wall(b) - wall(a) || cpu(b) - cpu(a) || (a < b ? -1 : 1)).forEach(k => {
    let best = 0; S.forEach((s, i) => { const t = x => Math.max(x.wall, wall(k), (x.cpu + cpu(k)) / wide); if (t(s) < t(S[best]) || (t(s) === t(S[best]) && end(s) < end(S[best]))) best = i; });
    S[best].wall = Math.max(S[best].wall, wall(k)); S[best].cpu += cpu(k); at[k] = best + 1; });
  return { at, ends: S.map(end) }; };
const shardOf_ = (() => { if (!SHARD_) return () => true; const n = +SHARD_[2], J = JSON.parse(read('tools/ci-weights.json')), W = J.cpu || {}, V = J.wall || {};
  const items = WALKS_ALL.map(a => walkName_(a)).concat(RULES_ALL.map(f => f.slice(0, -3)));
  const cpu = k => (W[k] != null ? W[k] : RULES_ALL.indexOf(k + '.js') !== -1 && heavy(k + '.js') ? 10 : 0.5), wall = k => (V[k] != null ? V[k] : cpu(k));
  const { at } = shardDeal_(items, n, wall, cpu, 4 /* the runner's workers (ubuntu-latest: 4 cores, WIDE there) */);
  return k => at[k] === +SHARD_[1]; })();
const WALKS = WALKS_ALL.filter(a => shardOf_(walkName_(a)));
const RULES = RULES_ALL.filter(f => shardOf_(f.slice(0, -3)));
/* `--shards`: what this shard runs, and its measured weight, then stop (to see the split: CI_SHARD=1/2 node tools/ci.js --shards). */
if (process.argv[2] === '--shards') { const J = JSON.parse(read('tools/ci-weights.json')), W = J.cpu || {}, V = J.wall || {}, names = WALKS.map(walkName_).concat(RULES.map(f => f.slice(0, -3)));
  const cpu = names.reduce((n, k) => n + (W[k] || 0), 0), wall = Math.max(0, ...names.map(k => V[k] || 0));
  console.log(names.length + ' items, ' + cpu.toFixed(1) + ' s CPU, longest ' + wall.toFixed(1) + ' s, ends about ' + Math.max(wall, cpu / 4).toFixed(1) + ' s: ' + names.join(', ')); process.exit(0); }
let ORDER = null; const order = () => ORDER || (ORDER = RULES.map((f, i) => i).sort((a, b) => heavy(RULES[b]) - heavy(RULES[a]) || a - b));
const walkDone = []; let results = null; let next = 0, nextWalk = 0;
const worker = async () => { for (;;) {
  if (nextWalk < WALKS.length) { const a = WALKS[nextWalk++], t = Date.now(), r = await child([__filename, '--walk'].concat(a), true), m = /\n@@cpu (\S+)\n?$/.exec(r.out);
    process.stdout.write(r.out.replace(/\n@@cpu \S+\n?$/, '\n')); process.stderr.write(r.err);
    r.name = walkName_(a); r.wall = (Date.now() - t) / 1000; r.cpu = m && m[1] !== 'null' ? +m[1] : null; walkDone.push(r); continue; }
  if (!results) results = new Array(RULES.length);
  if (next >= order().length) return;
  const i = order()[next++], r = await child([__filename, '--rule', RULES[i]], true);
  const at = r.out.lastIndexOf('\n@@'); let o; try { o = JSON.parse(r.out.slice(at + 3)); } catch (e) { o = { name: RULES[i].slice(0, -3), s: '?', bad: ['the rule did not finish: ' + (r.err || r.out).slice(-400)] }; }
  o.log = (at >= 0 ? r.out.slice(0, at) : r.out).trim(); results[i] = o; } };
Promise.all(Array.from({ length: WIDE }, worker)).then(async () => {
  let failed = 0;
  results.forEach(o => { if (o.log) console.log(o.log);
    if (o.bad.length) { failed++; console.error('ci: ' + o.name + ' FAILED (' + o.s + ')' + (o.fail ? ': ' + o.fail : '')); o.bad.forEach(b => console.error('  ' + b)); }
    else console.log('ci: ' + o.name + ' (' + o.s + ')' + (o.pass ? ': ' + o.pass : '')); });
  /* THE TABLE (owner, 7 Dec: the runner's own times): each rule and walk by wall time, longest first, with the CPU it and its pages spent */
  const T = results.map(o => ({ name: o.name, wall: o.wall || 0, cpu: o.cpu })).concat(walkDone.map(w => ({ name: w.name, wall: w.wall, cpu: w.cpu })))
    .sort((a, b) => b.wall - a.wall), sum = T.reduce((n, r) => n + (r.cpu || 0), 0);
  console.log('ci: time   wall s    cpu s  rule'); T.forEach(r => console.log('ci: time ' + r.wall.toFixed(1).padStart(7) + ' ' + (r.cpu == null ? '-' : r.cpu.toFixed(1)).padStart(8) + '  ' + r.name));
  console.log('ci: time  total rule cpu ' + sum.toFixed(1) + ' s over ' + WIDE + ' workers; the whole run ' + ((Date.now() - T0_) / 1000).toFixed(1) + ' s');
  if (failed) console.error('ci: ' + failed + ' of ' + RULES.length + ' rules failed'); else console.log('ci: ' + RULES.length + ' rules held');
  /* A FAILED WALK IS SAID LAST, BESIDE THE RULES (CI, 13 Dec: "81 rules held", then exit 1 from a walk whose failure was far up the log) */
  const wBad = walkDone.filter(x => x.code);
  wBad.forEach(x => console.error('ci: walk ' + x.name + ' FAILED (exit ' + x.code + ')' + ((x.out + x.err).match(/path-walk: (the page never settled.*|seed \d+.*failure.*|seed \d+ \(walk it again.*)/g) || []).map(l => '\n  ' + l).join('')));
  if (wBad.length) console.error('ci: ' + wBad.length + ' of ' + walkDone.length + ' walks failed'); else console.log('ci: ' + walkDone.length + ' walks held');
  process.exit(failed ? 1 : wBad.length ? (wBad[0].code || 1) : 0);
});
