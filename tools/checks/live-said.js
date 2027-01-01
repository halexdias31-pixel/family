/* @family. — tools/checks/live-said.js EVERY LIVE FAILURE IS SAID, AND KEPT (31 Dec: Live run 53041610792 went red with "1 failure(s)" and no
   failure's text anywhere in its log). tools/live-check.js, run on stand-ins, says each failure's text on stdout as a workflow error and
   writes them to live-check-failures.txt; the Live workflow keeps live-check's whole log and that file as an artifact on every run.
   Planted: the failures said only on stderr; the artifact step gone; the generated set named from the build only. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const LC = () => fs.readFileSync(path.join(ROOT, 'tools/live-check.js'), 'utf8'), WF = () => fs.readFileSync(path.join(ROOT, '.github/workflows/live.yml'), 'utf8');
function faults(plant) {
  const src = (plant && plant.lc) || LC(), wf = (plant && plant.wf) || WF(), out = [];
  /* the lines that say the failures, run with two made-up ones */
  const m = /\n  bad\.forEach\(b => \{[^\n]*\n  try \{ require\('fs'\)\.writeFileSync[^\n]*/.exec(src);
  if (!m) return ['tools/live-check.js has no failure lines that say each one and write live-check-failures.txt'];
  const said = [], err = [], files = {};
  const ctx = { bad: ['sign-in: made up one', 'WebKit sign-in: made up two'], console: { log: x => said.push(String(x)), error: x => err.push(String(x)) }, String,
    require: n => (n === 'fs' ? { writeFileSync: (f, t) => { files[path.basename(f)] = t; } } : require(n)), __dirname: path.join(ROOT, 'tools') };
  try { vm.runInNewContext(m[0], ctx); } catch (e) { return ['the failure lines do not run: ' + e.message]; }
  ctx.bad.forEach(b => { if (!said.some(x => /^::error::/.test(x) && x.includes(b))) out.push('the failure "' + b + '" is not said on stdout as a workflow error'); });
  if (!ctx.bad.every(b => String(files['live-check-failures.txt'] || '').includes(b))) out.push('the failures are not written to live-check-failures.txt');
  if (!/live-check\.js[^\n]*> live-check\.log 2>&1[^\n]*cat live-check\.log/.test(wf)) out.push('the Live workflow does not keep live-check\'s whole log (> live-check.log 2>&1, then shown)');
  const up = /- name: Live check log\n\s+if: always\(\)\n\s+uses: actions\/upload-artifact@v\d+[\s\S]*?path: \|\n\s+live-check\.log\n\s+live-check-failures\.txt/.test(wf);
  if (!up) out.push('the Live workflow does not keep live-check.log and live-check-failures.txt as an artifact on every run');
  /* AND NOTHING IT ASKS COMES ONLY FROM A BUILD (31 Dec: "no generated set" on every Live run, which walks a plain checkout): the generated set
     whose keys path must be 404 is named by the served finder first */
  /* AND AN ANSWER IS MARKED (live 1 Jan: guests' answers stayed "…" and no step answered anything): one question answered through the mark door, a score required */
  if (!/door: 'mark'[\s\S]*got\.ok !== true && got\.ok !== false/.test(src)) out.push('live-check answers no question and requires no score (marking can break unseen)');
  if (!/fetch\(SITE \+ 'data\/q\/find\.json/.test(src) || !/const genSet = \(\/P-FAM-GEN-\[A-Za-z0-9_-\]\+\/\.exec\(genLive\)/.test(src)) out.push('live-check names its generated set from the checkout\'s data/gen only (a plain checkout has none: every walk after it is skipped)');
  return out;
}
module.exports = { fail: "a live failure can go unsaid or unkept", pass: 'every live failure is said on stdout, written to a file, and kept as an artifact',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'no answer marked', lc: LC().replace("door: 'mark'", "door: 'none'") },
    { what: 'the failures said only on stderr', lc: LC().replace("console.log('::error::' + t); ", '') },
    { what: 'the generated set named from the build only', lc: LC().replace("fetch(SITE + 'data/q/find.json", "fetch(SITE + 'data/q/none.json") },
    { what: 'the artifact step gone', wf: WF().replace('uses: actions/upload-artifact@v4', 'run: true') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('live-said: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('live-said: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('live-said: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
