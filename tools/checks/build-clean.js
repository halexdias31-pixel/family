/* @family. — tools/checks/build-clean.js THE BUILD LEAVES GIT'S FILES AS COMMITTED (26 Dec; tools/lib/build-clean.js, run at the end of every
   tools/build.js): a tracked file a step rewrote is a fault, so a fast build never makes a worktree dirty. Its break: a step rewrites js/shared.js. A rule of tools/ci.js. */
'use strict';
const B = require('../lib/build-clean.js');
function run(text, tracked, plant) {
  const before = { 'js/shared.js': 'a', 'index.src.html': 'b', 'data/questions.json': 'c' };
  const after = Object.assign({}, before, { 'data/questions.json': 'd' }, plant && plant.write ? { [plant.write]: 'x' } : {});
  const out = B.wrote(before, after).bad.map(f => 'the build rewrote the committed ' + f + ': write its built part to a file of its own (.gitignore)');
  if (B.wrote(before, after).still.indexOf('data/questions.json') < 0) out.push('a file still to move (STILL) is said as a fault');
  B.STILL.forEach(f => { if (/^(index\.html|js\/)/.test(f)) out.push(f + ' is in STILL, but the page and js/ are built whole now'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'a step rewrote js/shared.js', write: 'js/shared.js' }],
  fail: 'the build rewrites a committed file', pass: 'a build leaves every committed file as it was' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('build-clean: ' + x)); console.log('build-clean: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
