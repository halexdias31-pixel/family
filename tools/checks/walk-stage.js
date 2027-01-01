/* @family. — tools/checks/walk-stage.js THE WALK'S ADDRESS TAKES EVERY SCHOOL STEP THE FINDER ASKS (live.yml run 53126884158, 1 Jan: STA KS1 and
   KS2 2024 "Paper 1: Arithmetic" shared one address, "2 papers share 1 addresses", because tools/paper-cards.js FIELDS held the exam step but
   not the key stage, the only thing telling them apart). Every task detail with a school sense of stage or exam is one of FIELDS. Planted:
   keyStage taken out. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function run(read, tracked, plant) {
  let src = R('tools/paper-cards.js'); if (plant && plant.p === 'stage') src = src.replace("'keyStage', ", '');
  const m = /const FIELDS = (\[[^\]]*\]);/.exec(src); if (!m) return ['tools/paper-cards.js has no FIELDS'];
  const F = JSON.parse(m[1].replace(/'/g, '"')), d = JSON.parse(R('data/settings/settings.json')).oneSchema.value.kinds.task.details;
  return Object.keys(d).filter(k => d[k] && (d[k].school === 'stage' || d[k].school === 'exam') && F.indexOf(k) < 0)
    .map(k => 'the walk\'s address leaves out the Finder\'s ' + k + ' step: papers it alone tells apart share one address');
}
module.exports = { run, fail: 'the walk\'s address leaves out a school step', pass: 'the walk\'s address takes every stage and exam step the Finder asks',
  breaks: [{ what: 'keyStage taken out', p: 'stage' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('walk-stage: ' + x));
  miss.forEach(b => console.error('walk-stage: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('walk-stage: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
