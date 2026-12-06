/* @family. — tools/checks/deploy-tip.js A GREEN MAIN ALWAYS DEPLOYS (6 Dec: an API merge started no push run of Checks, and pages.yml took only
   push runs as green, so that commit never went live until the next merge): the deploy's tip is the newest commit of main with a green Checks
   run that ran main's own code, pushed or started by hand on main (workflow_dispatch), never a pull-request run; and Checks can be started by
   hand. because: should.now */
'use strict';
function faults(plant) {
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', '..', f), 'utf8');
  let pages = read('.github/workflows/pages.yml'), checks = read('.github/workflows/checks.yml');
  if (plant && plant.pushOnly) pages = pages.replace('select(.event == "push" or .event == "workflow_dispatch")', 'select(.event == "push")');
  if (plant && plant.anyEvent) pages = pages.replace('select(.event == "push" or .event == "workflow_dispatch")', 'select(true)');
  const out = [], line = (pages.split('\n').find(l => /green=\$\(gh api .*checks\.yml\/runs/.test(l)) || '');
  if (!line) out.push('pages.yml no longer finds its tip from the Checks runs');
  if (!/branch=main/.test(line)) out.push('the tip is not taken from main\'s runs');
  if (/event=push/.test(line) || !/\.event == "workflow_dispatch"/.test(line)) out.push('a Checks run started by hand on main does not count as green');
  if (!/select\(\.event == "push" or \.event == "workflow_dispatch"\)/.test(line)) out.push('a run that is not main\'s own (a pull request) could count as green');
  if (!/^\s*workflow_dispatch:/m.test(checks)) out.push('Checks cannot be started by hand');
  return out;
}
module.exports = {
  fail: 'a green commit of main might never deploy', pass: 'the deploy takes main\'s newest green Checks run, pushed or started by hand, never a pull request\'s',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'push runs only', pushOnly: true }, { what: 'any run counts', anyEvent: true }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('deploy-tip: ' + x)); console.log('deploy-tip: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
