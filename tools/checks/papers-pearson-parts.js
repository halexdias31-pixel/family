/* @family. — tools/checks/papers-pearson-parts.js A PAPER READ WHOLE IS MADE (1 Jan: of 190 crawled papers left in one local read, 112 fell short
   of their printed total and 73 had a part with no key; Pearson 1HI0, 1EN0, 1BI0, 1SC0 most). tools/gen/paper-pdfs.js: a question's total
   printed "(Total for Question 1 = 8 marks)" is read as "is 8 marks" is; a number starred for spelling and grammar ("*5 Write about…") is a
   question; a whole question after one ending "OR", worth the same, is its alternative, counted once (partsTotal skips `alt`). (A part its
   scheme gives no key still leaves its paper: a paper is offered whole or not at all.) Planted: "=" totals not read; the star kept;
   alternatives summed; the stated choices not applied; (c)(i) taken to hold (c)(ii). Also: a choice the paper states, "Answer EITHER
   Question 4 OR Question 5", "EITHER Question 4(c)(i) OR Question 4(c)(ii)" (Pearson 1HI0), its second option counted once (choiceAlts). because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = path.join(__dirname, '..', '..'), out = [];
  let js = fs.readFileSync(path.join(R, 'tools/gen/paper-pdfs.js'), 'utf8');
  if (plant === 'equals') js = js.split('(?:is|=)').join('is');
  if (plant === 'star') js = js.replace("text = text.replace(/^(\\s*)\\*(\\d{1,2} +[A-Z])/gm, '$1 $2')", 'text = text');
  if (plant === 'choice') js = js.replace('  choiceAlts(qpText, got);\n', '');
  if (plant === 'under') js = js.replace("(/\\d[a-z]$/.test(p) && /^[ivx]/.test(r))", '/^[ivx]/.test(r)');
  if (plant === 'alt') js = js.replace('(g.alt ? 0 : +g.marks || 0)', '(+g.marks || 0)');
  if ((js.match(/\(Total for Question \\d\+ \(\?:is\|=\) \\d\+ marks\?\\\)|\(Total for Question \(\\d\+\) \(\?:is\|=\) \(\\d\+\) marks\?\\\)/g) || []).length < 2) out.push('a question total printed "= 8 marks" is not read: the question has no marks');
  /* the live functions, from the (maybe planted) source */
  const m = {}; const tmp = path.join(R, 'tools/gen/.papers-pearson-parts.tmp.js'); fs.writeFileSync(tmp, js);
  try { delete require.cache[tmp]; Object.assign(m, require(tmp)); } finally { fs.rmSync(tmp, { force: true }); }
  const q = m.parts('1 Identify a word.\n   (Total for Question 1 = 1 mark)\nEITHER\n*2 Write about a time.\n   (Total for Question 2 = 40 marks)\nOR\n*3 Write about a secret.\n   (Total for Question 3 = 40 marks)\n', 'P-1EN0-1806-01');
  if (q.map(x => x.q).join() !== '1,2,3') out.push('the starred questions are not read as questions: read ' + JSON.stringify(q.map(x => x.q)));
  { const got = '1:8 2:8 3:16 4a:4 4b:12 4ci:16 4cii:16 5a:4 5b:12 5ci:16 5cii:16'.split(' ').map(x => ({ place: x.split(':')[0], marks: +x.split(':')[1] }));
    m.choiceAlts('Answer EITHER Question 4 OR Question 5.\nAnswer Question 4(a), Question 4(b) and EITHER Question 4(c)(i) OR Question 4(c)(ii).\nEITHER Question 5(c)(i) OR Question 5 (c)(ii)', got);
    if (m.partsTotal(got) !== 64) out.push('a choice the paper states ("Answer EITHER Question 4 OR Question 5", "EITHER Question 4(c)(i) OR Question 4(c)(ii)") is counted twice: 1HI0 reads ' + m.partsTotal(got) + ' of 64'); }
    if (!/\n  choiceAlts\(qpText, got\);\n/.test(js)) out.push('the reader does not apply the choices its paper states');
  if (m.partsTotal([{ marks: 1 }, { marks: 40 }, { marks: 40, alt: true }]) !== 41) out.push('an alternative question is counted twice in the paper\'s total');
  return out;
}
const PLANTS = ['equals', 'star', 'alt', 'choice', 'under'];
module.exports = { fail: 'a crawled paper read whole is left unmade', pass: 'a paper read whole is made: "=" totals, starred numbers, alternatives once',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-pearson-parts: ' + x)); console.log('papers-pearson-parts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
