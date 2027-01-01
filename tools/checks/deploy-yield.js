/* @family. — tools/checks/deploy-yield.js OUR OWN BACKGROUND JOBS YIELD TO A DEPLOY (tools/deploy-yield.js). A made-up GitHub answering "a
   Pages run in progress" twice: the job waits until it is done; one answering it always: the job goes on after --max; none: it goes on at
   once. And public-words.yml (each part, and fewer calls at once off the deploy) and paper-walk.yml (before the walk) run it. Planted: the
   wait skipped; the public-words part not yielding. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], Y = require('../deploy-yield.js'), decide = p === 'skip' ? () => 'go' : Y.decide;
  if (decide(true, 0, 10) !== 'wait') out.push('a job did not wait while a deploy ran');
  if (decide(true, 10, 10) !== 'give-up') out.push('a job waited past --max on a stuck deploy');
  if (decide(false, 0, 10) !== 'go') out.push('a job waited with no deploy running');
  if (!/decide\(await deploying/.test(fs.readFileSync(path.join(ROOT, 'tools/deploy-yield.js'), 'utf8'))) out.push('tools/deploy-yield.js does not look before it goes on');
  let pw = fs.readFileSync(path.join(ROOT, '.github/workflows/public-words.yml'), 'utf8'); if (p === 'pw') pw = pw.replace(/node tools\/deploy-yield\.js[^\n]*\n/, '\n');
  if (!/for part in[\s\S]{0,600}node tools\/deploy-yield\.js[\s\S]{0,200}node tools\/public-words\.js --fetch/.test(pw)) out.push('public-words.yml does not yield to a deploy before each part');
  if (!/PUBLIC_WORDS_WIDE:/.test(pw)) out.push('public-words.yml does not ask fewer calls at once off the deploy');
  const wk = fs.readFileSync(path.join(ROOT, '.github/workflows/paper-walk.yml'), 'utf8');
  if (!/\n  yield:[\s\S]{0,400}node tools\/deploy-yield\.js[\s\S]{0,200}\n  walk:\n    needs: yield\n/.test(wk)) out.push('paper-walk.yml does not yield to a deploy (its own job) before its walk');
  return out;
}
module.exports = { run, fail: 'a background job of ours starves the backend while a deploy checks it', pass: 'our background jobs wait while a deploy runs',
  breaks: [{ what: 'the wait skipped', p: 'skip' }, { what: 'public-words not yielding', p: 'pw' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('deploy-yield: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
