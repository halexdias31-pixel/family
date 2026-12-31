/* @family. — tools/checks/deploy-tip.js THE NEWEST GREEN GOES LIVE, A MERGED PULL REQUEST'S GREEN COUNTING (tools/deploy-tip.js; 31 Dec: main's
   own Checks cancelled under merges, the backend pushed was an hour behind). Main as made-up commits: the newest merge whose PR head passed is
   chosen over an older commit green on main; a commit green on main is chosen when no newer merge passed; a merge whose PR did not pass is
   not; and pages.yml's tip job asks tools/deploy-tip.js. Planted: PR greens not counted; pages.yml back to main's own Checks alone. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], { pick: real } = require('../deploy-tip.js'), pick = p === 'pr' ? (c, g) => real(c, g, () => false) : real;
  const C = [{ sha: 'm3', parents: ['m2', 'pr3'] }, { sha: 'm2', parents: ['m1', 'pr2'] }, { sha: 'm1', parents: ['m0', 'pr1'] }];
  if (pick(C, new Set(['m1']), s => s === 'pr2') !== 'm2') out.push('the newest merge whose pull request passed is not the one chosen');
  if (pick(C, new Set(['m1']), () => false) !== 'm1') out.push('with no newer merge passed, the commit green on main is not chosen');
  if (pick(C, new Set(), s => s === 'pr1') !== 'm1') out.push('a merge whose pull request did not pass was chosen');
  let y = fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8'); if (p === 'yml') y = y.replace(/node tools\/deploy-tip\.js/, 'true');
  if (!/git rev-list --parents[^\n]*node tools\/deploy-tip\.js/.test(y)) out.push("pages.yml's tip job does not ask tools/deploy-tip.js");
  return out;
}
module.exports = { run, fail: 'the deploy pushes an older commit than the newest green merge', pass: 'the newest green merge goes live, its pull request\'s green counting',
  breaks: [{ what: 'PR greens not counted', p: 'pr' }, { what: 'pages.yml on main Checks alone', p: 'yml' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('deploy-tip: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
