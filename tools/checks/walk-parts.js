/* @family. — tools/checks/walk-parts.js EVERY PART OF THE WALK REPORTS (paper walk, 31 Dec: paper-walk.yml's four parts overwrote one artifact
   and a part stopped at its time wrote no report, so the issue said "No report: the walk did not finish" and three parts' faults were lost):
   each part keeps its own tally (--classes paper-walk-N.json) in its own artifact (paper-walk-part-N); tools/paper-cards.js writes it when
   stopped too; tools/walk-report.js joins all four, each part's faults counted (tools/lib/walk-report.js). Planted: one artifact for all
   parts; no tally when stopped; a part dropped from the join. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let wf = read('.github/workflows/paper-walk.yml'), pc = read('tools/paper-cards.js'), lib = read('tools/lib/walk-report.js');
  if (p === 'one') wf = wf.replace(/name: paper-walk-part-\d/g, 'name: paper-walk');
  if (p === 'stop') pc = pc.replace('KEEP.write(walk); tally(walk, true);', 'KEEP.write(walk);');
  if (p === 'drop') lib = lib.replace('const merge = parts => parts.reduce(', 'const merge = parts => parts.slice(1).reduce(');
  [1, 2, 3, 4].forEach(n => { if (!new RegExp('--part ' + n + '/4 [^\\n]*--classes paper-walk-' + n + '\\.json').test(wf) || !new RegExp('name: paper-walk-part-' + n + '\\n\\s*path: \\|\\n(?:\\s+\\S+\\n)*?\\s+paper-walk-' + n + '\\.json').test(wf)) out.push('part ' + n + ' of the walk keeps no tally of its own in its own artifact');
    if (!new RegExp('tools/walk-report\\.js paper-walk\\.md[^\\n]*paper-walk-' + n + '\\.json').test(wf)) out.push('the report does not join part ' + n + '\'s tally'); });
  if (!/process\.once\('SIGTERM', \(\) => \{[^\n]*tally\(walk, true\)/.test(pc)) out.push('a part stopped at its time writes no tally');
  const M = {}; try { new Function('module', lib)(M); } catch (e) { return out.concat(['tools/lib/walk-report.js does not run: ' + e.message]); }
  const T = M.exports.merge([{ passed: 9, walked: 10, listed: 50, classes: { 'scheme-partial': ['P-A: 1 of 3'] } }, { passed: 4, walked: 5, listed: 50, stopped: true, classes: { 'scheme-partial': ['P-B: 2 of 3'], 'card-shape': ['P-C: Q6'] } }]);
  const md = M.exports.md(T);
  if (T.walked !== 15 || T.passed !== 13 || !/\| scheme-partial \| 2 \|/.test(md) || !/P-C: Q6/.test(md)) out.push('the parts\' tallies are not all counted: ' + JSON.stringify(T));
  return out;
}
module.exports = { run, fail: 'a part of the paper walk reports nothing', pass: 'every part of the paper walk keeps its tally, and the report joins them all',
  breaks: [{ what: 'one artifact for all parts', p: 'one' }, { what: 'no tally when stopped', p: 'stop' }, { what: 'a part dropped from the join', p: 'drop' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read), caught = module.exports.breaks.every(b => run(read, null, b).length); o.forEach(x => console.error('walk-parts: ' + x));
  console.log('walk-parts: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
