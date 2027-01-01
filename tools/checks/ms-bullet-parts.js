/* @family. — tools/checks/ms-bullet-parts.js A SCHEME'S PART WHOSE ANSWER IS A POINT IS READ AS ITS PART (1 Jan: AQA 7447, A-level
   Environmental Science, "02    1     • energy per unit area/ volume/ mass": a part set apart from its boxed number was read as a part only
   where a letter followed, so every part whose answer opens with a bullet, and every part of questions 10 and over, was read into its
   question with no answer, and 289 AQA papers were left). tools/gen/paper-pdfs.js: "NN   N   •" is part NN.N, and in a scheme that boxes its
   numbers, "10   1   One mark" is 10.1. Gated by a before/after read of 46 papers read well today (AQA 7408, 8464B, 7356, 7191, 7366 …,
   OCR J560, J257, H422 …): no answer changed. Planted: the bullet not taken; questions of 10 and over not split. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  let js = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8'); const out = [];
  if (plant === 'bullet') js = js.split("[A-Za-z‘'“\\u2022]").join("[A-Za-z‘'“]");
  if (plant === 'ten') js = js.replace("(m, q, p) => (boxedMs ? q + '.' + p : m))", '(m) => m)');
  const rx = [...js.matchAll(/\.replace\(\/\^\(0\\d\)\[ \\t\]\{2,8\}\(\\d\{1,2\}\)\(\?=\[ \\t\]\{2,\}(\[[^\]]*\])\)\/gm/g)].map(m => new RegExp('^(0\\d)[ \\t]{2,8}(\\d{1,2})(?=[ \\t]{2,}' + m[1] + ')', 'gm'));
  const line = '02    1     \u2022 energy per unit area/ volume/ mass        1     AO1 1a';
  if (!rx.length || line.replace(rx[0], '$1.$2') !== line.replace(/^02    1/, '02.1')) out.push('a scheme\'s part whose answer opens with a point ("02  1  • energy") is read into its question, with no answer');
  if (!/\.replace\(\/\^\(\[1-9\]\\d\)\[ \\t\]\{2,8\}\(\\d\{1,2\}\)\(\?=\[ \\t\]\{2,\}\[A-Za-z‘'“\\u2022\]\)\/gm, \(m, q, p\) => \(boxedMs \? q \+ '\.' \+ p : m\)\)/.test(js)) out.push('a boxed scheme\'s question of 10 and over ("10  1  One mark") is read with no parts');
  return out;
}
const PLANTS = ['bullet', 'ten'];
module.exports = { fail: 'a scheme\'s part set apart from its number is lost when its answer opens with a point, or its question is 10 or over', pass: 'a scheme\'s part set apart from its number is read, a point or a question of 10 and over too',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('ms-bullet-parts: ' + x)); console.log('ms-bullet-parts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
