/* @family. — tools/checks/deploy-slot.js THE DEPLOY'S TURN IS ONLY THE DEPLOY (31 Dec: the live walk, the papers and the jobs' expiry held the
   pages concurrency group ~6 minutes a deploy, and merges reached live 60-75 minutes after merging): .github/workflows/pages.yml publishes and
   hands live.yml what it put live (the `deployed` artifact: commit.txt, stamp.txt); live.yml, started when Pages completes, walks live against
   them, opens the papers, says whether live holds the run's head, tells the owner when red, and expires the proven jobs. Read as text, less comments.
   Planted: the walk back in pages.yml; live.yml's red no longer told; live.yml not started by Pages. because: should.now */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let P = read('.github/workflows/pages.yml'), L = read('.github/workflows/live.yml');
  if (p === 'back') P = P.replace('      - uses: actions/upload-artifact@v4', '      - name: Live is this deploy\n        run: node tools/live-check.js "$(cat commit.txt)" "$(cat stamp.txt)"\n      - uses: actions/upload-artifact@v4');
  if (p === 'untold') L = L.replace('?alarm=ci&run=', '?run=');
  if (p === 'shared') L = L.replace('  group: live-${{ github.event.workflow_run.id }}', '  group: live');
  if (p === 'noretry') L = L.replace("grep -q 'too many scripts running simultaneously' ../papers.log", 'false');
  if (p === 'beside') L = L.replace('      - name: No backend push running\n', '      - name: Anything\n');
  if (p === 'unstarted') L = L.replace('    workflows: [Pages]', '    workflows: [Checks]');
  const code = t => t.split('\n').filter(l => !/^\s*#/.test(l)).join('\n'); /* the workflow less its comments */
  const pAll = code(P), lAll = code(L);
  ['tools/live-check.js', 'paper-cards.js --live', 'jobs-proven.js'].forEach(w => { if (pAll.indexOf(w) !== -1) out.push('.github/workflows/pages.yml runs ' + w + ' inside the deploy\'s turn (it holds the next deploy)'); if (lAll.indexOf(w) === -1) out.push('.github/workflows/live.yml does not run ' + w); });
  if (!/uses: actions\/upload-artifact@v4\n\s+with:\n\s+name: deployed\n\s+path: \|\n\s+commit\.txt\n\s+stamp\.txt/.test(pAll)) out.push('.github/workflows/pages.yml does not hand on what it put live (artifact `deployed`: commit.txt, stamp.txt)');
  if (!/^on:\n  workflow_run:\n    workflows: \[Pages\]\n    types: \[completed\]/m.test(lAll)) out.push('.github/workflows/live.yml is not started when Pages completes');
  if ((lAll.match(/-n deployed/g) || []).length < 2) out.push('.github/workflows/live.yml does not walk against what Pages put live (artifact `deployed`)');
  if (!/if: failure\(\)\n\s+run: curl[^\n]*\?alarm=ci&run=/.test(lAll)) out.push('.github/workflows/live.yml: a red walk does not tell the owner (alarm=ci on failure)');
  if (!/^concurrency:\n  group: live-\$\{\{ github\.event\.workflow_run\.id \}\}$/m.test(lAll)) out.push('.github/workflows/live.yml: its walks share one queue across Pages runs (a no-op run\'s walk replaces a real deploy\'s, which is never walked)');
  if (!/grep -q 'too many scripts running simultaneously' \.\.\/papers\.log; then[\s\S]{0,300}node tools\/paper-cards\.js --live/.test(lAll)) out.push('.github/workflows/live.yml: a busy backend (too many scripts) fails the papers with no second try');
  if (!/- name: No backend push running\n[\s\S]{0,400}startswith\("backend"\)[\s\S]{0,200}in_progress/.test(lAll)) out.push('.github/workflows/live.yml walks beside a running backend push');
  if (/^concurrency:\n  group: pages$/m.test(lAll)) out.push('.github/workflows/live.yml shares the pages concurrency group (it would hold the next deploy again)');
  return out;
}
module.exports = { run, fail: 'the live walk holds the deploy\'s turn, or is lost', pass: 'pages.yml only deploys; live.yml walks live once Pages completes, red told',
  breaks: [{ what: 'the walk back in pages.yml', p: 'back' }, { what: 'live.yml\'s red no longer told', p: 'untold' }, { what: 'live.yml not started by Pages', p: 'unstarted' }, { what: 'one walk queue for every Pages run', p: 'shared' }, { what: 'no second try on a busy backend', p: 'noretry' }, { what: 'the walk beside a backend push', p: 'beside' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('deploy-slot: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('deploy-slot: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
