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
  return { name: f.slice(0, -3), s: ((Date.now() - t) / 1000).toFixed(1) + 's', bad, fail: rule && rule.fail, pass: rule && rule.pass };
}
if (process.argv[2] === '--rule') { process.stdout.write('\n@@' + JSON.stringify(one(process.argv[3]))); process.exit(0); }
/* ALL AT ONCE (CLAUDE.md: the one check under 3 minutes): every rule its own process, a few at a time, beside the smoke test and the path
   walk with its planted breaks; nothing is skipped or weakened, each still runs whole. Said in the rules' order once all are in. */
const { spawn } = require('child_process'), WIDE = Math.max(2, Math.min(8, require('os').cpus().length));
const child = (args, quiet) => new Promise(done => { let out = '', err = ''; const c = spawn(process.execPath, args, { stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  if (quiet) { c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { err += d; }); } c.on('close', code => done({ code, out, err })); });
/* ONE QUEUE, LONGEST FIRST (the runner has four cores; four walks beside four rule workers were eight processes on them, and a long rule
   that the alphabet put last ran alone at the end): the walks, then each rule that opens the site (tools/lib/site-browser.js or a page
   process of its own), then the rest, by the same few workers. */
const WALKS = [['smoke.js'], ['path-walk.js'], ['path-walk.js', '--breaks'], ['path-walk.js', '--fixed']].map(a => [path.join(__dirname, a[0])].concat(a.slice(1)));
const heavy = f => /site-browser|spawnSync\(process\.execPath|spawn\(process\.execPath/.test(fs.readFileSync(path.join(DIR, f), 'utf8'));
let ORDER = null; const order = () => ORDER || (ORDER = RULES.map((f, i) => i).sort((a, b) => heavy(RULES[b]) - heavy(RULES[a]) || a - b));
const walkDone = []; let results = null; let next = 0, nextWalk = 0;
const worker = async () => { for (;;) {
  if (nextWalk < WALKS.length) { walkDone.push(await child(WALKS[nextWalk++])); continue; }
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
  if (failed) console.error('ci: ' + failed + ' of ' + RULES.length + ' rules failed'); else console.log('ci: ' + RULES.length + ' rules held');
  const w = walkDone;
  process.exit(failed ? 1 : (w.find(x => x.code) || { code: 0 }).code);
});
