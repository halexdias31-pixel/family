/* @family. — tools/checks/walk-parts.js EVERY PART OF THE WALK REPORTS (paper walk, 31 Dec: paper-walk.yml's four parts overwrote one artifact
   and a part stopped at its time wrote no report, so the issue said "No report: the walk did not finish" and three parts' faults were lost):
   each part keeps its own tally (--classes paper-walk-N.json) in its own artifact (paper-walk-part-N); tools/paper-cards.js writes it when
   stopped too; tools/walk-report.js joins all four, each part's faults counted (tools/lib/walk-report.js). Planted: one artifact for all
   parts; no tally when stopped; a part dropped from the join. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let wf = read('.github/workflows/paper-walk.yml'), pc = read('tools/paper-cards.js'), lib = read('tools/lib/walk-report.js');
  if (p === 'one') wf = wf.replace(/name: paper-walk-part-\$\{\{ matrix\.part \}\}/g, 'name: paper-walk');
  if (p === 'stop') pc = pc.replace('KEEP.write(walk); tally(walk, true);', 'KEEP.write(walk);');
  if (p === 'drop') lib = lib.replace('const merge = parts => parts.reduce(', 'const merge = parts => parts.slice(1).reduce(');
  /* (31 Dec: four parts one after another, each stopped at its 30 minutes, walked 2,538 of 3,462 papers) the parts run side by side, a
     matrix, each on its own runner, so every listed paper is walked in the same 30 minutes a part */
  if (p === 'serial') wf = wf.replace(/\n    strategy:\n(?:      [^\n]*\n)+/, '\n');
  if (p === 'crowd') wf = wf.replace('max-parallel: 1', 'max-parallel: 8');
  const m = wf.match(/\n    strategy:\n      fail-fast: false\n(?:      #[^\n]*\n)*      max-parallel: 1\n      matrix:\n        part: \[([\d, ]+)\]\n/), N = m ? m[1].split(',').length : 0;
  if (N < 2) out.push('the walk is not eight parts of a matrix, one at a time (more at once overload the backend: 31 Dec, 318 papers falsely hidden)');
  const M_ = '\\$\\{\\{ matrix\\.part \\}\\}';
  if (!new RegExp('--part ' + M_ + '/' + N + ' [^\\n]*--classes paper-walk-' + M_ + '\\.json').test(wf) || !new RegExp('name: paper-walk-part-' + M_ + '\\n\\s*path: \\|\\n(?:\\s+[^\\n]+\\n)*?\\s+paper-walk-' + M_ + '\\.json').test(wf)) out.push('a part of the walk keeps no tally of its own in its own artifact');
  for (let n = 1; n <= N; n++) { if (!new RegExp('tools/walk-report\\.js paper-walk\\.md[^\\n]*paper-walk-' + n + '\\.json').test(wf)) out.push('the report does not join part ' + n + '\'s tally');
    if (!new RegExp('tools/walk-hidden\\.js papers-hidden\\.json papers-hidden\\.prev\\.json[^\\n]*papers-hidden-' + n + '\\.json').test(wf)) out.push('the hidden file does not join part ' + n + '\'s'); }
  if (!/process\.once\('SIGTERM', \(\) => \{[^\n]*tally\(walk, true\)/.test(pc)) out.push('a part stopped at its time writes no tally');
  const M = {}; try { new Function('module', lib)(M); } catch (e) { return out.concat(['tools/lib/walk-report.js does not run: ' + e.message]); }
  const T = M.exports.merge([{ passed: 9, walked: 10, listed: 50, classes: { 'scheme-partial': ['P-A: 1 of 3'] } }, { passed: 4, walked: 5, listed: 50, stopped: true, classes: { 'scheme-partial': ['P-B: 2 of 3'], 'card-shape': ['P-C: Q6'] } }]);
  const md = M.exports.md(T);
  if (T.walked !== 15 || T.passed !== 13 || !/\| scheme-partial \| 2 \|/.test(md) || !/P-C: Q6/.test(md)) out.push('the parts\' tallies are not all counted: ' + JSON.stringify(T));
  return out;
}
module.exports = { run, fail: 'a part of the paper walk reports nothing', pass: 'every part of the paper walk keeps its tally, and the report joins them all',
  breaks: [{ what: 'one artifact for all parts', p: 'one' }, { what: 'no tally when stopped', p: 'stop' }, { what: 'a part dropped from the join', p: 'drop' }, { what: 'no matrix of parts', p: 'serial' }, { what: 'all parts at once', p: 'crowd' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read), caught = module.exports.breaks.every(b => run(read, null, b).length); o.forEach(x => console.error('walk-parts: ' + x));
  console.log('walk-parts: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
