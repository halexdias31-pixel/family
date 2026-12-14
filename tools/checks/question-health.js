/* @family. — tools/checks/question-health.js NO MORE BROKEN QUESTIONS THAN TODAY (owner, 14 Dec): tools/question-health.js sorts every question
   the site shows into its broken classes (missing content, a figure named and not shown, empty, garbled or escaped text, a placeholder left
   in, a list said twice, no key where one is expected, choices not drawn); tools/question-health.json holds each class's count, which may
   only go down: above it fails, below it fails until the number is lowered. Counted only where the held words are (data-private/, never in CI),
   as figure-shown is; 'no-words' (rows whose words this machine does not hold) is reported, never held. A rule of tools/ci.js. */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const ROOT = process.env.LIB_ROOT || path.join(__dirname, '../..');
  if (!fs.existsSync(path.join(ROOT, 'data-private/questions.json'))) return [];
  const r = require('../question-health.js').audit(read), max = JSON.parse(read('tools/question-health.json')).max, out = [];
  if (plant) r.by[plant.cls] = r.by[plant.cls].concat(['Q-PLANTED']);
  Object.keys(max).forEach(c => { const n = (r.by[c] || []).length;
    if (n > max[c]) out.push(c + ': ' + n + ' questions, above the ' + max[c] + ' allowed (' + (r.by[c] || []).slice(0, 5).join(', ') + ')');
    else if (!plant && n < max[c]) out.push(c + ': only ' + n + ' left: lower tools/question-health.json from ' + max[c] + ' to ' + n); });
  return out;
}
module.exports = { run, breaks: [{ what: 'one more question with a figure named and not shown', cls: 'figure-lost' }, { what: 'one more question left a placeholder', cls: 'placeholder-text' }],
  fail: 'more broken questions than the ratchet allows (node tools/question-health.js)', pass: 'broken questions only go down, class by class' };
