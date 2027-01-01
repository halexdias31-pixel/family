/* @family. — tools/checks/word-fraction.js A FORMULA IN WORDS SET AS A FRACTION IS ONE LINE (GCSE maths audit, 1 Jan: AQA 8300 June 2019 2F Q18's
   "force" over "Use   pressure =" over "area", shown as three lines): tools/gen/paper-pdfs.js words joins them "Use pressure = force/area";
   two short lines not under each other, or not right of an "=", stay apart; and a table's heading over a sentence never takes the sentence
   (8300 Nov 2017 3H Q7's "Here is some information … a form." read as its table's head). Planted: the join taken out; the sentence taken. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let src = fs.readFileSync(path.join(__dirname, '../gen/paper-pdfs.js'), 'utf8');
  if (p === 'join') src = src.replace("const all = joinWordFrac(joinRemoved(text.split('\\n')));", "const all = joinRemoved(text.split('\\n'));");
  if (p === 'head') src = src.replace(" && !cellsOf(L[i - 1]).some(c => /[.?!]$/.test(c.trim()))", '');
  const f = path.join(__dirname, '../gen/.plant-word-fraction.js'); let P; try { fs.writeFileSync(f, src); P = require(f); } finally { try { fs.unlinkSync(f); } catch (e) { /* gone */ } delete require.cache[f]; }
  const w = P.words('     Work out the pressure.\n                        force\n     Use   pressure =\n                        area\n');
  if (!/Use\s+pressure = force\/area/.test(w)) out.push('a formula in words set as a fraction is read as ' + JSON.stringify(w));
  const k = P.words('     Tick one box.\n     Apple\n     Pear\n');
  if (!/Apple\n.*Pear/.test(k)) out.push('two short lines with no "=" between them were joined: ' + JSON.stringify(k));
  const t = P.wordsHtml('Here is some information about the times taken by 40 people to fill in a form.\nTime, t minutes     Number of people\n0 < t ⩽ 5     3\n5 < t ⩽ 10     9\n10 < t ⩽ 15     11');
  if (/<th>Here is some/.test(t) || !/<p>Here is some/.test(t)) out.push('the sentence over a table is read as its head: ' + t.slice(0, 120));
  return out;
}
module.exports = { run, fail: 'a formula in words is split, or a sentence is a table\'s head', pass: 'a formula in words is one line; the sentence above a table is its own', breaks: [{ what: 'the join taken out', p: 'join' }, { what: 'the sentence taken as the head', p: 'head' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('word-fraction: ' + x));
  console.log('word-fraction: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
