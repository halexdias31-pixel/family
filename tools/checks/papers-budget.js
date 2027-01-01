/* @family. — tools/checks/papers-budget.js THE PAPERS READER STOPS INSIDE ITS BUDGET, AND NO PUSH DROPS A WAITING DISPATCH (papers run
   52405464270, 28 Dec: the papers stopped at 55 minutes, the booklets after them ran on until the step was killed at 75 and the run's progress
   was lost; and a push run queued in the one papers group replaced a waiting dispatch). The reader's papers stop before its budget and its
   booklets at it; the step's own timeout ends the reader before the step's limit; pushes and dispatches wait in ONE group (1 Jan: side by side, each saved its own cache
   and the later save dropped the other's progress), and a replaced run's asks carry over (tools/lib/papers-asks.js: a push that replaces a
   dispatch keeps its papers; a full run replaced makes the next full). Planted: booklets read past the budget; papers read to the whole
   budget; a group per event; a replaced dispatch's papers dropped; a replaced full run read as named only. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = path.join(__dirname, '..', '..'), out = [], NOW = ['Date', 'now()'].join('.'), now = NOW.replace(/[.()]/g, '\\$&');
  let js = fs.readFileSync(path.join(R, 'tools/gen/paper-pdfs.js'), 'utf8'), wf = fs.readFileSync(path.join(R, '.github/workflows/papers.yml'), 'utf8');
  if (plant === 'booklets') js = js.replace('if (' + NOW + " > end) { console.log('paper-parse --words: budget spent; ' + (bks.length", "if (false) { console.log(''+(bks.length");
  if (plant === 'papers') js = js.replace('if (' + NOW + ' > readEnd)', 'if (' + NOW + ' > end)');
  if (plant === 'hung') js = js.replace('if (hung[pids[i]]) pids.splice(i, 1)', 'if (false) pids.splice(i, 1)');
  if (plant === 'killed') wf = wf.replace('if [ "$s" = 124 ] || grep', 'if grep');
  let imp = fs.readFileSync(path.join(R, 'tools/import.js'), 'utf8'), ct = fs.readFileSync(path.join(R, 'tools/lib/call-timeout.js'), 'utf8');
  if (plant === 'untimed') imp = imp.replace("'--require', './tools/lib/call-timeout.js', ", '');
  if (plant === 'untimed2') ct = ct.replace("for (const name of ['execFileSync', 'spawnSync'])", "for (const name of [])");
  if (plant === 'watch') imp = imp.replace("c.kill('SIGKILL');", '');
  if (plant === 'watched') imp = imp.replace('read(args) { return readWatched(args); }', 'read(args) { }');
  if (plant === 'threads') imp = imp.replace("{ OMP_THREAD_LIMIT: '1' }", '{}');
  if (plant === 'leftnew') js = js.replace('if (leftNew[pids[i]] && leftNew[pids[i]].v === leftStamp(pids[i])) pids.splice(i, 1)', 'if (false) pids.splice(i, 1)');
  if (plant === 'stampall') js = js.replace('[...readerFiles(__filename)]', "fs.readdirSync(path.join(__dirname, '..', 'lib'))");
  if (plant === 'booklet') js = js.replace("if (!e) continue; fs.writeFileSync(readingF, JSON.stringify({ pid, at: " + NOW + " }));", 'if (!e) continue;');
  if (plant === 'group') wf = wf.replace('group: papers,', "group: 'papers-${{ github.event_name }}',");
  { const A = require('../lib/papers-asks.js').asks, t = (id, m, c, e, n) => ({ id, created_at: '2027-01-01T1' + m + ':00:00Z', conclusion: c, event: e, display_title: n });
    const carry = A([t(3, 3, null, 'push', 'papers'), t(2, 2, 'cancelled', 'workflow_dispatch', 'papers [p:X-1]'), t(1, 1, 'success', 'push', 'papers')], 3, [], []);
    const named = A([t(3, 3, null, 'workflow_dispatch', 'papers [p:Y-1]'), t(2, 2, 'cancelled', 'workflow_dispatch', 'papers [p:X-1]'), t(1, 1, 'success', 'push', 'papers')], 3, ['Y-1'], []);
    const full = A([t(3, 3, null, 'workflow_dispatch', 'papers [p:Y-1]'), t(2, 2, 'cancelled', 'push', 'papers')], 3, ['Y-1'], []);
    if (plant === 'dropped') carry.full = false;
    if (plant === 'fullnamed') full.papers = ['Y-1'];
    if (!carry.full || carry.papers.length) out.push('a push that replaced a waiting dispatch does not read everything (its papers included)');
    if (named.papers.sort().join() !== 'X-1,Y-1') out.push('a dispatch that replaced one reads ' + named.papers.join(' ') + ', not both runs\' papers');
    if (full.papers.length) out.push('a run that replaced a full one reads only ' + full.papers.join(' ')); }
  if (!/require\("\.\/tools\/lib\/papers-asks\.js"\)\.asks\(/.test(wf)) out.push('papers.yml does not read the replaced runs\' asks through tools/lib/papers-asks.js');
  /* (and a push never cancels a read in progress: a newer push waits, the one waiting replaced by the newest, which holds every change; 31 Dec) */
  if (plant === 'cancel') wf = wf.replace('cancel-in-progress: false }', 'cancel-in-progress: true }');
  if (!new RegExp('const readEnd = end === Infinity \\? Infinity : end - \\(end - ' + now + '\\) \\* 0\\.\\d+;').test(js) || !new RegExp('if \\(' + now + ' > readEnd\\) \\{ left \\+= pids\\.length - n;').test(js)) out.push('the papers are read to the whole budget: nothing is left for the booklets and packs after them');
  if (!new RegExp('for \\(const \\[k, pid\\] of bks\\.entries\\(\\)\\)[^\\n]*\\n\\s*if \\(' + now + ' > end\\) \\{ console\\.log\\(\'paper-parse --words: budget spent').test(js)) out.push('the reading booklets are read with no budget: the step can be killed before the packs are written');
  const st = /name: Read the papers[\s\S]*?timeout-minutes: (\d+)[\s\S]*?timeout -s INT (\d+)m node tools\/import\.js read [^\n]*--budget (\d+)/.exec(wf);
  if (!st || !(+st[3] < +st[2] && +st[2] < +st[1])) out.push('the reader is not ended before its step\'s limit (budget < timeout < timeout-minutes)');
  if (!/concurrency: \{ group: papers, cancel-in-progress: false \}/.test(wf)) out.push('pushes and dispatches wait in separate groups: two runs side by side, the later cache save drops the other\'s progress');
  if (!/fs\.writeFileSync\(readingF, JSON\.stringify\(\{ pid, at: Date\.now\(\) \}\)\); try \{ got = await read\(chain, pid\)/.test(js) || !/if \(hung\[pids\[i\]\]\) pids\.splice\(i, 1\)/.test(js)) out.push('a paper whose read hung is read again every run: each run is killed at its timeout and the papers after it never read');
  if (!/if \[ "\$s" = 124 \] \|\| grep -q "budget spent"[^\n]*more\.txt/.test(wf)) out.push('a reader killed at its timeout asks for no next run: the papers waiting are never read again');
  if (!/spawn\(process\.execPath, \['--require', '\.\/tools\/lib\/call-timeout\.js', 'tools\/content\.js'/.test(imp) || !/for \(const name of \['execFileSync', 'spawnSync'\]\)/.test(ct)) out.push('a child program of the papers read has no timeout: one that hangs holds the read past its budget');
  if (!/spawn\(process\.execPath, \[[^\n]*\{ OMP_THREAD_LIMIT: '1' \}\) \}\);/.test(imp)) out.push('the read runs tesseract on every thread: a figure\'s OCR takes minutes, not a second, and a run reads a few dozen papers');
  if (!/if \(leftNew\[pids\[i\]\] && leftNew\[pids\[i\]\]\.v === leftStamp\(pids\[i\]\)\) pids\.splice\(i, 1\)/.test(js) || !/leftNew\[pid\] = \{ v: leftStamp\(pid\), at: /.test(js) || !/const leftStamp = pid => leftStampOf\(READER_V\(\), /.test(js)) out.push('a new paper left unmade is read again every run under the same reader: the budget goes on papers that will be left again');
  if (!/update\(\[\.\.\.readerFiles\(__filename\)\]\.sort\(\)/.test(js)) out.push('the reader\'s stamp is not the reader\'s own files: every edit to main reads every left paper again');
  if (!/read\(args\) \{ return readWatched\(args\); \}/.test(imp) || !/Date\.now\(\) - r\.at > PAPER_MS\) \{[^\n]*c\.kill\('SIGKILL'\);/.test(imp) || !/JSON\.stringify\(\{ pid, at: Date\.now\(\) \}\)/.test(js)) out.push('one paper\'s read has no wall-clock limit: a hang in the reader\'s own code holds the run past its budget');
  if (!new RegExp("if \\(!e\\) continue; fs\\.writeFileSync\\(readingF, JSON\\.stringify\\(\\{ pid, at: " + now + " \\}\\)\\);").test(js)) out.push('a booklet\'s read is not watched: one that hangs holds the run past its budget');
  return out;
}
module.exports = { fail: 'the papers reader can overrun its budget, or a push can drop a waiting dispatch', pass: 'the papers reader stops inside its budget; every run waits in one group, the asks of a replaced run kept',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a push cancels the read in progress', p: 'cancel' }, { what: 'booklets read past the budget', p: 'booklets' }, { what: 'papers read to the whole budget', p: 'papers' }, { what: 'a group per event', p: 'group' }, { what: 'a replaced dispatch\'s papers dropped', p: 'dropped' }, { what: 'a replaced full run read as named only', p: 'fullnamed' }, { what: 'a hung paper read again', p: 'hung' }, { what: 'a killed reader asks no next run', p: 'killed' }, { what: 'the read loaded without call timeouts', p: 'untimed' }, { what: 'call timeouts patch nothing', p: 'untimed2' }, { what: 'tesseract on every thread', p: 'threads' }, { what: 'a new paper left unmade read again each run', p: 'leftnew' }, { what: 'the stamp taken of every library', p: 'stampall' }, { what: 'a stuck paper never killed', p: 'watch' }, { what: 'the read not watched', p: 'watched' }, { what: 'a booklet read unwatched', p: 'booklet' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('papers-budget: ' + x)); console.log('papers-budget: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
