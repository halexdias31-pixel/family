/* @family. — tools/checks/walk-stem-rule.js THE WALK CALLS A SCHEME ITS QUESTION'S STEM ONLY WHEN IT IS LITTLE MORE THAN THE QUESTION (live walk,
   1 Jan: OCR H018 June 2023 01's schemes, the question restated inside a levels grid that reads on, "Level 4 (7-8 marks) Excellent
   knowledge ...", were counted "its Mark scheme shows the question itself"). tools/paper-cards.js's own rule is run here: the bare question,
   and the question with a word or two, are a stem; the question inside guidance is a scheme shown. Planted: any scheme holding its question
   called a stem. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  let src = fs.readFileSync(path.join(__dirname, '..', 'paper-cards.js'), 'utf8');
  if (plant && plant.p === 'any') src = src.replace('(w.includes(q) && rest.length <= q.length / 2)', 'w.includes(q)');
  const m = /(const rest = [^\n]*)\n\s*(return w\.length > 20 [^\n]*? \? 'stem' : 'shown';)/.exec(src);
  if (!m) return ['tools/paper-cards.js has no stem rule the check can read'];
  const judge = new Function('w', 'q', m[1] + '\n' + m[2]), out = [];
  const q = 'explain the differences between criminal and civil law';
  [[q, 'stem'], [q + ' 8 marks', 'stem'], ['8 use levels of response criteria ao1 ' + q + ' level 4 7 8 marks excellent knowledge and understanding of the english legal system', 'shown'],
   ['civil law is between private parties and criminal law is prosecuted by the state', 'shown']].forEach(([w, want]) => {
    const got = judge(w, q); if (got !== want) out.push('"' + w.slice(0, 60) + '" judged ' + got + ', not ' + want); });
  return out;
}
module.exports = { run, fail: 'the walk calls a scheme that reads on its question\'s stem', pass: 'the walk calls a scheme a stem only when it is little more than its question',
  breaks: [{ what: 'any scheme holding its question called a stem', p: 'any' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('walk-stem-rule: ' + x));
  miss.forEach(b => console.error('walk-stem-rule: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('walk-stem-rule: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
