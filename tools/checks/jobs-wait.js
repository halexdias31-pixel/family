/* @family. — tools/checks/jobs-wait.js THE DEPLOY WAITS FOR THE ONE-OFF JOBS BEFORE READING THE CARDS (tools/jobs-wait.js; owner, 8 Dec): pages.yml
   runs it before `?cards=machine`, never failing the deploy; and its pending list leaves out jobs done or failed, keeps the rest. because: should.now */
'use strict';
function faults(plant) {
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', '..', f), 'utf8'), W = require('../jobs-wait.js');
  let pages = read('.github/workflows/pages.yml').replace('bash tools/ledger-cards.sh', () => read('tools/ledger-cards.sh')) /* the reading, as the deploy runs it */, pending = W.pending;
  if (plant && plant.after) pages = pages.replace(/( *- name: Wait for the one-off jobs\n.*\n.*\n)([\s\S]*?\?cards=machine.*\n)/, '$2$1');
  if (plant && plant.ignoreFailed) pending = a => W.pending(a && { done: a.done, pending: a.pending });
  let setup = read('backend/setup.gs');
  if (plant && plant.noList) setup = setup.replace("pending: MIGRATIONS.filter(m => !all['MIGRATED_' + m.id]", 'pending: [].filter(m => (m');
  const out = [], wait = pages.indexOf('node tools/jobs-wait.js'), cards = pages.indexOf('?cards=machine');
  if (wait < 0 || cards < 0 || wait > cards) out.push('pages.yml does not wait for the one-off jobs before reading the cards');
  if (/jobs-wait\.js[^\n]*(\|\||&&)/.test(pages) && !/jobs-wait\.js \|\| true/.test(pages)) out.push('the wait could fail the deploy');
  { const fn = (/^function jobsDone_\(\) \{[\s\S]*?\n\}/m.exec(setup) || [''])[0], J = { S: String, MIGRATIONS: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      PropertiesService: { getScriptProperties: () => ({ getProperties: () => ({ MIGRATED_a: '1', FAILED_b: 'no' }) }) } };
    J.scriptProps_ = () => J.PropertiesService.getScriptProperties(); /* (backend/props.gs, the one door to properties) */
    try { require('vm').runInNewContext(fn + '; this.r = jobsDone_().pending.join();', J); } catch (e) { J.r = 'throws ' + e.message; }
    if (J.r !== 'c') out.push('`?jobs=done` no longer names the jobs not run yet (neither migrated nor failed): ' + J.r); }
  if (pending({ done: ['a-1'], failed: ['c-3'], pending: ['a-1', 'b-2', 'c-3'] }).join() !== 'b-2') out.push('a job done or failed is still waited for, or a pending one is not');
  if (pending(null) !== null) out.push('with no answer, the wait does not ask again');
  if (pending({ done: [] }).length) out.push('an older backend with no pending list is waited on');
  return out;
}
module.exports = {
  fail: 'a deploy may read the cards before the one-off jobs have run', pass: 'the deploy waits (bounded) for every one-off job to be done or failed before reading the cards',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the wait after the cards', after: true }, { what: 'a failed job still waited for', ignoreFailed: true }, { what: 'no pending list served', noList: true }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('jobs-wait: ' + x)); console.log('jobs-wait: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
