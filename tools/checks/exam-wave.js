/* @family. — tools/checks/exam-wave.js A SET'S SERIES FROM THE EXAM CALENDAR (owner, 7 Dec): no library row carries a typed `exam_wave` (278 November
   papers were typed "First wave"), no settings or schema file types a list of waves, and a set with a month has its series from it (Ofqual's
   summer and autumn series, js/shared-levels.js seriesOf_). because: should.once+world */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(plant) {
  const out = [];
  let q = fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'); if (plant && plant.row) q += '\n{"row_id":"X","exam_wave":"First wave"}';
  const typed = (q.match(/"exam_wave"\s*:/g) || []).length; if (typed) out.push(typed + ' library row(s) type an exam_wave (the month says the series)');
  const files = ['data/settings/settings.json', 'data/settings/schema.json', 'tools/lib/library-schema.js'].map(f => [f, (f === 'data/settings/schema.json' ? require('../lib/schema-text.js').text() : fs.readFileSync(path.join(ROOT, f), 'utf8')) + (plant && plant.list && /settings\.json$/.test(f) ? '"exam_wave":["First wave","Second wave"]' : '')]);
  files.forEach(([f, t]) => { if (/["']exam_wave["']\s*:\s*\[|["']First wave["']\s*,\s*["']Second wave["']|"exam_wave",/.test(t)) out.push(f + ' types exam waves (the exam calendar says them)'); });
  const B = require('../lib/backend-vm.js').load({ at: true }), say = m => B.$('(() => seriesOf_(' + JSON.stringify(m) + '))()');
  if (say('6') !== 'Summer' || say('11') !== 'Autumn' || say('5') !== 'Summer') out.push('seriesOf_ no longer gives Summer for May and June, Autumn for November');
  return out;
}
module.exports = { fail: 'an exam wave is typed by hand', pass: 'every set\'s series from its month by the exam calendar; no wave typed',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a row with a typed exam_wave', row: true }, { what: 'a wave list typed in settings', list: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('exam-wave: ' + x)); console.log('exam-wave: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
