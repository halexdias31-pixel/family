/* @family. — tools/checks/answer-lines.js AN ANSWER LINE READ AS UNKNOWN CHARACTERS IS NO WORDS (audit walk, 29 Dec: question words showing a run
   of replacement characters where the paper prints its dotted line). js/learn.js learnLines_, run before learnHtml_ draws a question's words,
   on made-up words: a run of three or more goes, one alone stays. Planted: the run kept. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let L = read('js/learn.js'); if (plant) L = L.replace("h.replace(/\\uFFFD{3,}/g, '')", 'h');
  const m = /const learnLines_ = [^\n]*/.exec(L); if (!m) return ['js/learn.js: learnLines_ not found'];
  const b = {}; vm.runInNewContext(m[0] + '\nthis.f = learnLines_;', b); const out = [], R = '\uFFFD';
  const said = [['<p>Lipids ' + R.repeat(40) + '</p>', '<p>Lipids </p>'], ['<p>1 ' + R.repeat(3) + '</p><p>2 ' + R.repeat(9) + '</p>', '<p>1 </p><p>2 </p>'], ['<p>\u03bd' + R + 'e</p>', '<p>\u03bd' + R + 'e</p>']];
  said.forEach(([a, want]) => { const got = b.f(a); if (got !== want) out.push(JSON.stringify(a.slice(0, 20)) + ' drew ' + JSON.stringify(got.slice(0, 40)) + ', not ' + JSON.stringify(want)); });
  if (!/learnHtml_ = h => [^\n]*learnLines_\(h\)/.test(L.replace(/\s+/g, ' '))) out.push('learnHtml_ does not draw through learnLines_');
  return out;
}
module.exports = { run, fail: 'an answer line shows as unknown characters', pass: 'an answer line of unknown characters is dropped; a lone one stays', breaks: [{ what: 'the run kept' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('answer-lines: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('answer-lines: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
