/* @family. — tools/checks/key-cell.js A KEY IS ITS ANSWER, NOT ITS SCHEME'S PAGE (1 Jan: AQA 8582 PE keys holding the page's header, the question
   again and "Marks for this question: AO3 = 4 …"; "Answer key: B – (AO1) …"; "B u"). tools/lib/key-cell.js on made-up parts of one paper:
   each comes back as its answer alone; a key that is only a number, or whose one line is the frame, is kept; and the reader runs it on every
   paper's keys (tools/gen/paper-pdfs.js read). Gated by a before/after read of 46 papers read well today (AQA 7408, 8464B, 7356, 7366, 7367,
   7041, 7191, OCR J560, J257 …): no key changed. 1 Jan: the table's heading under the page's header ("AO / Question Answers … Spec Ref.",
   AQA 8461 and 7182 keys) goes with it, learnt from the paper's own pages. Planted: the frame kept; the page's head kept; the reader not calling it. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [];
  let src = rd('tools/lib/key-cell.js'); if (p === 'head') src = src.replace('under = under && head.has(masked(l));', 'under = false;');
  if (p === 'inside') src = src.replace('&& inside.has(l))', ')');
  if (p === 'band') src = src.replace('&& !band(l) &&', '&&');
  if (p === 'ends') src = src.replace('q.length * 2 > keyed &&', 'false &&');
  if (p === 'ao') src = src.replace("l.replace(/^\\s*(?:AO", "l.replace(/^\\s*(?:XX");
  if (p === 'foot') src = src.replace('(inHead(L[L.length - 1]) ||', '(false ||');
  if (p === 'pearson') src = src.replace('if (pr && /', 'if (false && pr && /');
  if (p === 'box') src = src.replace('if (box) a = box[1];', '');
  if (p === 'frame') src = src.replace('while (L.length && some(L.slice(1)) && framed(L[0]))', 'while (false)');
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, require); const K = m.exports;
  const parts = [{ place: '21a', marks: 1, words: 'Calculate the value of each shape.\n   =', answer: '1m\n=          36' }, { place: '21b', marks: 1, words: '   =', answer: '1m     Award ONE mark for an answer of • (147 – 2 × answer for box 1) ÷ 3\n=          25                    OR\n• (111 – answer for box 1) ÷ 3' }, { place: '13.3', marks: 4, words: 'Explain two effects of staying hydrated.', answer: 'MARK SCHEME – GCSE PHYSICAL EDUCATION – 8582/2 – JUNE 2025\nExplain two effects of staying hydrated.\nMarks for this question: AO3 = 4\nprevents cramp\nbetter focus' },
    { place: '14', marks: 1, words: 'Give one.', answer: 'Marks for this question: AO1 = 1\nbalance' }, { place: '9a', marks: 1, words: 'State it.', answer: 'States 16 B1 16\nSubtotal 1' }, { place: '9b', marks: 1, words: 'State it.', answer: 'States 12 B1 12\nSubtotal 1' }, { words: 'Which?\nA cells\nB nuclei\nC xylem', answer: 'Answer key: B – (AO1) statements 1, 2' },
    { words: 'Which?\nA a\nB b', answer: 'B u' }, { words: 'How many?', answer: '12' }, { place: '15', marks: 2, words: 'Name it.', answer: 'Marks for this question: AO1 = 2' },
    { place: '16', words: 'Name it.', answer: 'protein   1   AO1\nMARK SCHEME – 8582/2 – JUNE 2025\nAO /\nQuestion    Answers    Mark\nSpec Ref.' },
    { place: '17', words: 'How many?', answer: '6   1\nMARK SCHEME – 8582/2 – JUNE 2025\nAO /\nQuestion  Answers  Mark\nSpec Ref.\nallow 7' },
    { place: '18', words: 'Find x.', answer: 'x = 3\nSubtotal   1\nAO /\nQuestion    Answers   Mark\nSpec Ref.' }];
  const ao = [{ place: '2ai', marks: 1, words: 'Tick one box.', answer: 'AO1.1  ☑ First In First Out' }, { place: '2bi', marks: 3, words: 'Complete it.', answer: 'AO3.2 function pop()\nreturn item' }, { place: '3', marks: 1, words: 'Name it.', answer: 'AO1' }, { place: '4', marks: 6, words: 'Discuss.', answer: 'AO1   Candidates may show knowledge' }, { place: '5', marks: 1, words: 'Which?', answer: '✓ in top box' }];
  K.clean(ao, 'P-OCR-H046-2306-01'); const aoWant = ['First In First Out', 'function pop()\nreturn item', 'AO1', 'AO1   Candidates may show knowledge', '✓ in top box'];
  ao.forEach((x, i) => { if (x.answer !== aoWant[i]) out.push('a key opening with its assessment code read as ' + JSON.stringify(x.answer) + ', not ' + JSON.stringify(aoWant[i])); });
  const three = ['1', '2', '3']; /* three questions of one paper */
  /* a paper whose reader took its header lines: its keys ending in the next page's head */
  const bare = three.map(n => ({ place: n, marks: 1, words: 'Find it.', answer: 'x = ' + n + '   B1\nQuestion ' + n + ' Total   1\nQ   Marking instructions   AO   Marks   Typical solution' })).concat([{ place: '4', marks: 1, words: 'Find it.', answer: 'x = 4\nQ   Marking instructions   AO   Marks   Typical solution\nsee it\nignore units' }]);
  const lv = three.map(n => ({ place: n, marks: 20, words: 'Discuss.', answer: 'Level 1 some points   1-5\nLevel 0   Students either submit no evidence or fail to address the question   0' }));
  const cr = three.map(n => ({ place: n, marks: 20, words: 'Discuss.', answer: 'points ' + n + '\n•   This content is not exhaustive: credit other relevant material.' }));
  K.clean(cr, 'P-AQA-7182-2306-1'); cr.forEach(x => { if (!/credit/.test(x.answer)) out.push('an answer\'s own last line read as the page: ' + JSON.stringify(x.answer)); });
  K.clean(lv, 'P-AQA-8145-2306-1A'); lv.forEach(x => { if (!/question\s+0$/.test(x.answer)) out.push('a levels key\'s last band read as the page: ' + JSON.stringify(x.answer)); });
  K.clean(bare, 'P-AQA-7357-2206-1');
  bare.forEach((x, i) => { if ((i < 3 && /Marking instructions/.test(x.answer)) || (i === 3 && x.answer !== 'x = 4\nQ   Marking instructions   AO   Marks   Typical solution\nsee it\nignore units')) out.push('a key with no header line read as ' + JSON.stringify(x.answer)); });
  const kept = parts.filter(x => /^States/.test(x.answer)).map(x => x.answer); /* a key the frame rule must leave: its own text */
  K.clean(parts, 'P-AQA-8582-2506-2');
  const want = ['36', '25', 'prevents cramp\nbetter focus', 'balance', kept[0], kept[1], 'B', 'B', '12', 'Marks for this question: AO1 = 2', 'protein   1   AO1', '6   1\nallow 7', 'x = 3\nSubtotal   1'];
  parts.forEach((x, i) => { if (x.answer !== want[i]) out.push('key ' + (i + 1) + ' read as ' + JSON.stringify(x.answer) + ', not ' + JSON.stringify(want[i])); });
  /* a Pearson scheme row: its key is the Answer column (1MA1 June 2024 1H Q1), a row opening on its mark code keeps its cell */
  const pe = [{ place: '1', marks: 2, words: 'Find an expression for the nth term.', answer: '4n \u2013 3    B2    for 4n \u2013 3 oe          Accept un = 4n \u2013 3\n(B1    for 4n + k where k \u2260 \u2013 3)' },
    { place: '2', marks: 3, words: 'Work out.', answer: 'M1    for working with square root\nA1     cao\nPaper: 1MA1/1H\nQuestion     Answer      Mark      Mark scheme      Additional guidance' }];
  K.clean(pe, 'P-1MA1-2406-1H');
  if (pe[0].answer !== '4n \u2013 3') out.push('a Pearson scheme row keyed as the whole row, not its Answer column: ' + JSON.stringify(pe[0].answer));
  if (!/^M1/.test(pe[1].answer)) out.push('a Pearson row with no answer before its mark code keyed as a mark code: ' + JSON.stringify(pe[1].answer));
  let R = rd('tools/gen/paper-pdfs.js'); if (p === 'call') R = R.replace("require('../lib/key-cell.js').clean(got, pid);", '');
  if (R.indexOf("require('../lib/key-cell.js').clean(got, pid);") === -1) out.push('tools/gen/paper-pdfs.js does not clean its keys (key-cell clean)');
  return out;
}
module.exports = { run, fail: 'a key holds its scheme\'s page, not only its answer', pass: 'a key is its answer alone',
  breaks: [{ what: 'a Pearson row keyed whole', p: 'pearson' }, { what: 'a box after = keyed as its scheme page', p: 'box' }, { what: 'the frame kept', p: 'frame' }, { what: 'the page\'s head kept', p: 'head' }, { what: 'the head at a key\'s foot kept', p: 'foot' }, { what: 'the head no header shows kept', p: 'ends' }, { what: 'a mark band taken for the page', p: 'band' }, { what: 'an answer\'s own words taken for the page', p: 'inside' }, { what: 'the assessment code kept', p: 'ao' }, { what: 'the reader not calling it', p: 'call' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('key-cell: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('key-cell: break not caught: ' + b.what)); console.log('key-cell: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
